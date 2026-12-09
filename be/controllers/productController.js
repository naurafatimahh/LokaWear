
const productModel = require("../models/productModel");
const PRODUCT_STATUSES = new Set(["available", "pre_order", "coming_soon", "restock", "sold_out"]);
const ADMIN_PO_STATUSES = new Set(["available", "restock", "sold_out"]);

const todayDateString = () => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
};

const isDateOnly = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const scheduleError = (status, poStart, poEnd) => {
    if (status === "pre_order") {
        if (!isDateOnly(poStart) || !isDateOnly(poEnd)) {
            return "Pre-order wajib memiliki tanggal buka dan tutup yang valid";
        }
        if (poStart < todayDateString()) return "Tanggal buka PO tidak boleh sebelum hari ini";
        if (poEnd < poStart) return "Tanggal tutup PO tidak boleh sebelum tanggal buka PO";
    }

    if (status === "coming_soon") {
        if (!isDateOnly(poStart) || poStart <= todayDateString()) {
            return "Tanggal rilis Coming Soon harus setelah hari ini";
        }
    }

    return null;
};

const scheduleForStatus = (status, poStart, poEnd) => {
    if (status === "pre_order") return { poStart, poEnd };
    if (status === "coming_soon") return { poStart, poEnd: null };
    return { poStart: null, poEnd: null };
};

const isValidUrlOrNull = (v) =>
    v == null || v === "" ||
    (typeof v === "string" && v.length <= 500 && (
        /^https?:\/\//i.test(v) ||
        /^\/uploads\/products\/[a-f0-9-]+\.(?:jpe?g|png|webp)$/i.test(v)
    ));

const isValidWebUrlOrNull = (value) =>
    value == null || value === "" ||
    (typeof value === "string" && value.length <= 500 && /^https?:\/\//i.test(value));

const isValidOptionalText = (value, maxLength) =>
    value == null || value === "" || (typeof value === "string" && value.length <= maxLength);

const isValidProductInput = (b) =>
    typeof b.product_name === "string" && b.product_name.length <= 255 &&
    Number.isFinite(Number(b.price)) && Number(b.price) >= 0 &&
    (b.status == null || (typeof b.status === "string" && PRODUCT_STATUSES.has(b.status))) &&
    isValidUrlOrNull(b.image) &&
    isValidOptionalText(b.category, 100) &&
    isValidWebUrlOrNull(b.instagram_url) &&
    isValidWebUrlOrNull(b.tiktok_url);

// Mengambil semua produk (public)
const getAllProducts = (req, res) => {
    productModel.getAllProducts((err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Gagal mengambil data product",
            });
        }

        res.json({
            message: "Data product berhasil diambil",
            data: results
        });
    });
};

// Mengambil detail produk (public)
const getProductById = (req, res) => {
    const { id } = req.params;

    productModel.getProductById(id, (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Gagal mengambil data product",
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: "Product tidak ditemukan"
            });
        }

        res.json({
            message: "Data product berhasil diambil",
            data: results[0]
        });
    });
};

const uploadProductImage = (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: "Pilih foto produk terlebih dahulu" });
    }

    res.status(201).json({
        message: "Foto produk berhasil diunggah",
        image: `/uploads/products/${req.file.filename}`
    });
};

// Membuat produk untuk brand milik sendiri
const createProduct = (req, res) => {
    const userId = req.user.user_id;

    const {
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
    } = req.body;

    if (!brand_id || !product_name || price == null) {
        return res.status(400).json({
            message: "brand_id, product_name, dan price wajib diisi"
        });
    }

    if (!isValidProductInput(req.body)) {
        return res.status(400).json({ message: "Data product tidak valid" });
    }

    const statusValue = status || "available";
    const validationMessage = scheduleError(statusValue, po_start, po_end);
    if (validationMessage) return res.status(400).json({ message: validationMessage });
    const schedule = scheduleForStatus(statusValue, po_start, po_end);

    productModel.createProduct(
        brand_id,
        userId,
        product_name,
        description || null,
        category || null,
        price,
        image || null,
        instagram_url || null,
        tiktok_url || null,
        statusValue,
        schedule.poStart,
        schedule.poEnd,
        (err, result) => {
            if (err) {
                console.error(err);
                return res.status(500).json({
                    message: "Gagal membuat product",
                });
            }

            if (result.affectedRows === 0) {
                return res.status(403).json({
                    message: "Brand tidak ditemukan atau bukan milik kamu"
                });
            }

            res.status(201).json({
                message: "Product berhasil dibuat",
                product_id: result.insertId
            });
        }
    );
};

// Mengedit produk milik sendiri
const updateProduct = (req, res) => {
    const productId = req.params.id;
    const userId = req.user.user_id;

    const {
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
    } = req.body;

    if (!product_name || price == null) {
        return res.status(400).json({
            message: "product_name dan price wajib diisi"
        });
    }

    if (!isValidProductInput(req.body)) {
        return res.status(400).json({ message: "Data product tidak valid" });
    }

    const statusValue = status || "available";
    const validationMessage = scheduleError(statusValue, po_start, po_end);
    if (validationMessage) return res.status(400).json({ message: validationMessage });
    const schedule = scheduleForStatus(statusValue, po_start, po_end);

    productModel.updateProduct(
        productId,
        userId,
        product_name,
        description || null,
        category || null,
        price,
        image || null,
        instagram_url || null,
        tiktok_url || null,
        statusValue,
        schedule.poStart,
        schedule.poEnd,
        (err, result) => {
            if (err) {
                console.error(err);
                return res.status(500).json({
                    message: "Gagal mengedit product",
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Product tidak ditemukan, bukan milik kamu, atau tidak ada perubahan"
                });
            }

            res.json({
                message: "Product berhasil diperbarui"
            });
        }
    );
};

const updateAdminProductStatus = async (req, res) => {
    const { status } = req.body || {};
    if (!ADMIN_PO_STATUSES.has(status)) {
        return res.status(400).json({ message: "Status PO admin tidak valid" });
    }

    try {
        const result = await productModel.updateAdminProductStatus(req.params.id, status);
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Produk tidak ditemukan atau status tidak berubah" });
        }
        res.json({ message: "Status produk berhasil diperbarui" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Gagal memperbarui status produk" });
    }
};

const notifyPOWishlist = async (req, res) => {
    try {
        const userId = req.user.role === "admin" ? null : req.user.user_id;
        const result = await productModel.notifyPOWishlist(req.params.id, userId);
        if (result.notFound) return res.status(404).json({ message: "Produk tidak ditemukan" });
        if (result.notOpen) return res.status(409).json({ message: "Notifikasi hanya dapat dikirim saat PO sedang dibuka" });
        if (result.alreadySent) return res.status(409).json({ message: "Notifikasi PO untuk periode ini sudah dikirim" });
        res.json({ message: `Notifikasi PO terkirim ke ${result.notifiedCount} peminat wishlist`, count: result.notifiedCount });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Gagal mengirim notifikasi PO" });
    }
};

// Menghapus produk milik sendiri
const deleteProduct = (req, res) => {
    const productId = req.params.id;
    const userId = req.user.role === "admin" ? null : req.user.user_id;

    productModel.deleteProduct(
        productId,
        userId,
        (err, result) => {
            if (err) {
                console.error(err);
                return res.status(500).json({
                    message: "Gagal menghapus product",
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Product tidak ditemukan atau bukan milik kamu"
                });
            }

            res.json({
                message: "Product berhasil dihapus"
            });
        }
    );
};

module.exports = {
    getAllProducts,
    getProductById,
    uploadProductImage,
    createProduct,
    updateProduct,
    updateAdminProductStatus,
    notifyPOWishlist,
    deleteProduct
};
