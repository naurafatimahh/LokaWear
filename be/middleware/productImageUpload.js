const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const uploadDirectory = path.join(__dirname, "..", "uploads", "products");
const extensions = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp"
};

fs.mkdirSync(uploadDirectory, { recursive: true });

const upload = multer({
    storage: multer.diskStorage({
        destination: uploadDirectory,
        filename: (req, file, callback) => {
            callback(null, `${crypto.randomUUID()}${extensions[file.mimetype]}`);
        }
    }),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, callback) => {
        if (!extensions[file.mimetype]) {
            return callback(new Error("Foto harus berformat JPG, PNG, atau WebP"));
        }
        callback(null, true);
    }
});

const productImageUpload = (req, res, next) => {
    upload.single("image")(req, res, (error) => {
        if (!error) return next();

        if (error instanceof multer.MulterError) {
            const tooLarge = error.code === "LIMIT_FILE_SIZE";
            return res.status(tooLarge ? 413 : 400).json({
                message: tooLarge ? "Ukuran foto maksimal 5 MB" : "Upload foto tidak valid"
            });
        }

        if (error.message === "Foto harus berformat JPG, PNG, atau WebP") {
            return res.status(400).json({ message: error.message });
        }

        next(error);
    });
};

module.exports = productImageUpload;
