
const brandModel = require("../models/brandModel");

const isValidBrandInput = (body = {}) => {
    const optionalText = (value, limit) => value == null || value === "" ||
        (typeof value === "string" && value.length <= limit);
    const optionalUrl = (value, allowUpload = false) => value == null || value === "" ||
        (typeof value === "string" && value.length <= 500 && (
            /^https?:\/\//i.test(value) ||
            (allowUpload && /^\/uploads\/products\/[a-f0-9-]+\.(?:jpe?g|png|webp)$/i.test(value))
        ));

    return typeof body.brand_name === "string" && body.brand_name.trim().length > 0 &&
        body.brand_name.length <= 255 &&
        optionalText(body.city, 100) &&
        optionalText(body.description, 2000) &&
        optionalUrl(body.logo, true) &&
        optionalUrl(body.instagram_url) &&
        optionalUrl(body.tiktok_url) &&
        optionalUrl(body.website_url);
};

// Mengambil semua brand
const getAllBrands = (req, res) => {
    brandModel.getAllBrands((err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Gagal mengambil data brand",
            });
        }

        res.json({
            message: "Data brand berhasil diambil",
            data: results
        });
    });
};

// Mengambil detail brand
const getBrandById = (req, res) => {
    const { id } = req.params;

    brandModel.getBrandById(id, (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Gagal mengambil data brand",
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: "Brand tidak ditemukan"
            });
        }

        res.json({
            message: "Data brand berhasil diambil",
            data: results[0]
        });
    });
};

const getAdminBrandById = (req, res) => {
    brandModel.getAdminBrandById(req.params.id, (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: "Gagal mengambil detail verifikasi brand" });
        }

        if (results.length === 0) {
            return res.status(404).json({ message: "Brand tidak ditemukan" });
        }

        res.json({ message: "Detail verifikasi brand berhasil diambil", data: results[0] });
    });
};

// Membuat brand
const createBrand = (req, res) => {
    const userId = req.user.user_id;

    const {
        brand_name,
        city,
        description,
        logo,
        instagram_url,
        tiktok_url,
        website_url
    } = req.body;

    if (!isValidBrandInput(req.body)) {
        return res.status(400).json({
            message: "Data brand tidak valid"
        });
    }

    brandModel.createBrand(
        userId,
        brand_name.trim(),
        city || null,
        description || null,
        logo || null,
        instagram_url || null,
        tiktok_url || null,
        website_url || null,
        (err, result) => {
            if (err) {
                console.error(err);
                return res.status(500).json({
                    message: "Gagal membuat brand",
                });
            }

            res.status(201).json({
                message: "Brand berhasil dibuat",
                brand_id: result.insertId
            });
        }
    );
};

// Mengedit brand milik sendiri
const updateBrand = (req, res) => {
    const brandId = req.params.id;
    const userId = req.user.user_id;

    const {
        brand_name,
        city,
        description,
        logo,
        instagram_url,
        tiktok_url,
        website_url
    } = req.body;

    if (!isValidBrandInput(req.body)) {
        return res.status(400).json({
            message: "Data brand tidak valid"
        });
    }

    brandModel.updateBrand(
        brandId,
        userId,
        brand_name.trim(),
        city || null,
        description || null,
        logo || null,
        instagram_url || null,
        tiktok_url || null,
        website_url || null,
        (err, result) => {
            if (err) {
                console.error(err);
                return res.status(500).json({
                    message: "Gagal mengedit brand",
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Brand tidak ditemukan atau bukan milik kamu"
                });
            }

            res.json({
                message: "Brand berhasil diperbarui"
            });
        }
    );
};

// Menghapus brand milik sendiri
const deleteBrand = (req, res) => {
    const brandId = req.params.id;
    const userId = req.user.role === "admin" ? null : req.user.user_id;

    brandModel.deleteBrand(brandId, userId, (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Gagal menghapus brand",
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Brand tidak ditemukan atau bukan milik kamu"
            });
        }

        res.json({
            message: "Brand berhasil dihapus"
        });
    });
};

// Dashboard brand milik user yang login
const getMyDashboard = async (req, res) => {
    try {
        const data = await brandModel.getDashboardByUser(req.user.user_id);

        res.json({
            message: "Dashboard brand berhasil diambil",
            data
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Gagal mengambil dashboard brand"
        });
    }
};

// Daftar brand yang menunggu verifikasi (admin)
const getPendingBrands = (req, res) => {
    brandModel.getPendingBrands((err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Gagal mengambil brand yang menunggu verifikasi"
            });
        }

        res.json({
            message: "Data brand pending berhasil diambil",
            data: results
        });
    });
};

// Admin memverifikasi atau menolak brand
const verifyBrand = (req, res) => {
    const { status, note: rawNote } = req.body || {};
    const note = typeof rawNote === "string" ? rawNote.trim() : "";

    if (!["verified", "rejected"].includes(status)) {
        return res.status(400).json({
            message: "status harus 'verified' atau 'rejected'"
        });
    }
    if (status === "rejected" && !note) {
        return res.status(400).json({ message: "Keterangan penolakan wajib diisi" });
    }
    if (note.length > 1000) {
        return res.status(400).json({ message: "Keterangan maksimal 1000 karakter" });
    }

    brandModel.setVerification(req.params.id, status, status === "rejected" ? note : null, (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Gagal memperbarui status brand"
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Brand tidak ditemukan"
            });
        }

        res.json({
            message: "Status brand berhasil diperbarui"
        });
    });
};

module.exports = {
    getPendingBrands,
    verifyBrand,
    getAdminBrandById,
    getMyDashboard,
    getAllBrands,
    getBrandById,
    createBrand,
    updateBrand,
    deleteBrand
};
