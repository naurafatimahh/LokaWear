
const db = require("../config/database");

const activateDueComingSoonProducts = (callback) => {
    const sql = `
        UPDATE products
        SET status = 'available', po_start = NULL, po_end = NULL
        WHERE status = 'coming_soon'
        AND po_start IS NOT NULL
        AND po_start <= CURDATE()
    `;

    db.query(sql, callback);
};

// Mengambil semua produk
const getAllProducts = (callback) => {
    const sql = `
        SELECT
            products.product_id,
            products.product_name,
            products.description,
            products.category,
            products.price,
            products.image,
            products.instagram_url,
            products.tiktok_url,
            products.status,
            DATE_FORMAT(products.po_start, '%Y-%m-%d') AS po_start,
            DATE_FORMAT(products.po_end, '%Y-%m-%d') AS po_end,
            products.po_notification_sent_at,
            products.created_at,
            brands.brand_id,
            brands.brand_name
        FROM products
        JOIN brands
            ON products.brand_id = brands.brand_id
        ORDER BY products.created_at DESC
    `;

    db.query(sql, callback);
};

// Mengambil produk berdasarkan ID
const getProductById = (productId, callback) => {
    const sql = `
        SELECT
            products.product_id,
            products.product_name,
            products.description,
            products.category,
            products.price,
            products.image,
            products.instagram_url,
            products.tiktok_url,
            products.status,
            DATE_FORMAT(products.po_start, '%Y-%m-%d') AS po_start,
            DATE_FORMAT(products.po_end, '%Y-%m-%d') AS po_end,
            products.created_at,
            brands.brand_id,
            brands.brand_name
        FROM products
        JOIN brands
            ON products.brand_id = brands.brand_id
        WHERE products.product_id = ?
    `;

    db.query(sql, [productId], callback);
};

// Membuat produk hanya untuk brand milik user yang login
const createProduct = (
    brandId,
    userId,
    productName,
    description,
    category,
    price,
    image,
    instagramUrl,
    tiktokUrl,
    status,
    poStart,
    poEnd,
    callback
) => {
    const sql = `
        INSERT INTO products
        (
            brand_id,
            product_name,
            description,
            category,
            price,
            image,
            instagram_url,
            tiktok_url,
            status,
            po_start,
            po_end
        )
        SELECT
            brand_id, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        FROM brands
        WHERE brand_id = ?
        AND user_id = ?
    `;

    db.query(
        sql,
        [
            productName,
            description,
            category,
            price,
            image,
            instagramUrl,
            tiktokUrl,
            status,
            poStart,
            poEnd,
            brandId,
            userId
        ],
        callback
    );
};

// Mengedit produk milik sendiri
const updateProduct = (
    productId,
    userId,
    productName,
    description,
    category,
    price,
    image,
    instagramUrl,
    tiktokUrl,
    status,
    poStart,
    poEnd,
    callback
) => {
    const sql = `
        UPDATE products AS p
        JOIN brands AS b
            ON p.brand_id = b.brand_id
        SET
            p.po_notification_sent_at = IF(
                p.status <> ? OR NOT (p.po_start <=> ?) OR NOT (p.po_end <=> ?),
                NULL,
                p.po_notification_sent_at
            ),
            p.product_name = ?,
            p.description = ?,
            p.category = ?,
            p.price = ?,
            p.image = ?,
            p.instagram_url = ?,
            p.tiktok_url = ?,
            p.status = ?,
            p.po_start = ?,
            p.po_end = ?
        WHERE p.product_id = ?
        AND b.user_id = ?
    `;

    db.getConnection((connectionError, connection) => {
        if (connectionError) return callback(connectionError);

        connection.beginTransaction((transactionError) => {
            if (transactionError) {
                connection.release();
                return callback(transactionError);
            }

            const finish = (error, result) => {
                if (error || (result && result.affectedRows === 0)) {
                    return connection.rollback(() => {
                        connection.release();
                        callback(error, result);
                    });
                }

                connection.commit((commitError) => {
                    connection.release();
                    callback(commitError, commitError ? undefined : result);
                });
            };

            connection.query(
                `SELECT p.status
                 FROM products AS p
                 JOIN brands AS b ON p.brand_id = b.brand_id
                 WHERE p.product_id = ? AND b.user_id = ?
                 FOR UPDATE`,
                [productId, userId],
                (selectError, rows) => {
                    if (selectError) return finish(selectError);
                    if (rows.length === 0) return finish(null, { affectedRows: 0 });

                    const previousStatus = rows[0].status;
                    connection.query(
                        sql,
                        [
                            status,
                            poStart,
                            poEnd,
                            productName,
                            description,
                            category,
                            price,
                            image,
                            instagramUrl,
                            tiktokUrl,
                            status,
                            poStart,
                            poEnd,
                            productId,
                            userId
                        ],
                        (updateError, result) => {
                            if (updateError || result.affectedRows === 0) {
                                return finish(updateError, result);
                            }

                            if (previousStatus !== "restock" && status === "restock") {
                                return connection.query(
                                    `INSERT INTO notifications
                                        (user_id, product_id, title, message, type)
                                     SELECT DISTINCT
                                        wishlist.user_id,
                                        products.product_id,
                                        ?,
                                        CONCAT('Produk ', products.product_name, ' yang kamu wishlist tersedia kembali.'),
                                        ?
                                     FROM wishlist
                                     JOIN products ON products.product_id = wishlist.product_id
                                     WHERE products.product_id = ?`,
                                    ["Stok kembali", "restock", productId],
                                    (notificationError) => finish(notificationError, result)
                                );
                            }

                            finish(null, result);
                        }
                    );
                }
            );
        });
    });
};

const updateAdminProductStatus = async (productId, status) => {
    const connection = await db.promise().getConnection();
    try {
        await connection.beginTransaction();
        const [products] = await connection.query(
            "SELECT status FROM products WHERE product_id = ? FOR UPDATE",
            [productId]
        );
        if (products.length === 0) {
            await connection.rollback();
            return { affectedRows: 0 };
        }

        const previousStatus = products[0].status;
        const [result] = await connection.query(
            `UPDATE products
             SET status = ?, po_start = NULL, po_end = NULL, po_notification_sent_at = NULL
             WHERE product_id = ?`,
            [status, productId]
        );

        if (previousStatus !== "restock" && status === "restock") {
            await connection.query(
                `INSERT INTO notifications (user_id, product_id, title, message, type)
                 SELECT DISTINCT wishlist.user_id, products.product_id, ?,
                        CONCAT('Produk ', products.product_name, ' yang kamu wishlist tersedia kembali.'), ?
                 FROM wishlist
                 JOIN products ON products.product_id = wishlist.product_id
                 WHERE products.product_id = ?`,
                ["Stok kembali", "restock", productId]
            );
        }

        await connection.commit();
        return result;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

const notifyPOWishlist = async (productId, userId = null) => {
    const connection = await db.promise().getConnection();
    try {
        await connection.beginTransaction();
        const [products] = await connection.query(
            `SELECT p.product_id, p.product_name, p.status, p.po_start, p.po_end, p.po_notification_sent_at,
                    (p.status = 'pre_order' AND p.po_end IS NOT NULL AND p.po_end >= CURDATE()
                     AND (p.po_start IS NULL OR p.po_start <= CURDATE())) AS is_open
             FROM products AS p
             JOIN brands AS b ON b.brand_id = p.brand_id
             WHERE p.product_id = ?
             AND (? IS NULL OR b.user_id = ?)
             FOR UPDATE`,
            [productId, userId, userId]
        );
        if (products.length === 0) {
            await connection.rollback();
            return { notFound: true };
        }

        const product = products[0];
        if (!product.is_open) {
            await connection.rollback();
            return { notOpen: true };
        }
        if (product.po_notification_sent_at) {
            await connection.rollback();
            return { alreadySent: true };
        }

        const [result] = await connection.query(
            `INSERT INTO notifications (user_id, product_id, title, message, type)
             SELECT DISTINCT wishlist.user_id, products.product_id, ?,
                    CONCAT('Pre-order untuk ', products.product_name, ' sudah dibuka.'), ?
             FROM wishlist
             JOIN products ON products.product_id = wishlist.product_id
             WHERE products.product_id = ?`,
            ["Pre-order dibuka", "po", productId]
        );
        await connection.query(
            "UPDATE products SET po_notification_sent_at = NOW() WHERE product_id = ?",
            [productId]
        );
        await connection.commit();
        return { notifiedCount: result.affectedRows };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

// Menghapus produk milik sendiri
const deleteProduct = (productId, userId, callback) => {
    const sql = `
        DELETE p
        FROM products AS p
        JOIN brands AS b
            ON p.brand_id = b.brand_id
        WHERE p.product_id = ?
        AND (? IS NULL OR b.user_id = ?)
    `;

    db.query(sql, [productId, userId, userId], callback);
};

module.exports = {
    activateDueComingSoonProducts,
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    updateAdminProductStatus,
    notifyPOWishlist,
    deleteProduct
};
