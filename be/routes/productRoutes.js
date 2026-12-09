
const express = require("express");
const router = express.Router();

const productController = require("../controllers/productController");
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const productImageUpload = require("../middleware/productImageUpload");

// Melihat semua produk (public)
router.get("/", productController.getAllProducts);

// Melihat detail produk (public)
router.get("/:id", productController.getProductById);

router.patch("/:id/status", authMiddleware, roleMiddleware("admin"), productController.updateAdminProductStatus);
router.post("/:id/notify-po", authMiddleware, roleMiddleware("brand", "admin"), productController.notifyPOWishlist);

router.post(
    "/upload-image",
    authMiddleware,
    roleMiddleware("brand"),
    productImageUpload,
    productController.uploadProductImage
);

// Membuat produk
router.post(
    "/",
    authMiddleware,
    roleMiddleware("brand"),
    productController.createProduct
);

// Mengedit produk
router.put(
    "/:id",
    authMiddleware,
    roleMiddleware("brand"),
    productController.updateProduct
);

// Menghapus produk
router.delete(
    "/:id",
    authMiddleware,
    roleMiddleware("brand", "admin"),
    productController.deleteProduct
);

module.exports = router;
