const express = require("express");
const router = express.Router();

const userModel = require("../models/userModel");
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const userController = require("../controllers/userController");

router.get("/profile", authMiddleware, userController.getProfile);
router.put("/profile", authMiddleware, userController.updateProfile);

router.get("/", authMiddleware, roleMiddleware("admin"), (req, res) => {
    userModel.getAllUsers((err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Gagal mengambil data users",
            });
        }

        res.json(results);
    });
});

router.patch("/:id/status", authMiddleware, roleMiddleware("admin"), userController.setUserActive);

router.delete("/:id", authMiddleware, roleMiddleware("admin"), (req, res) => {
    if (String(req.params.id) === String(req.user.user_id)) {
        return res.status(400).json({ message: "Tidak bisa menghapus akun sendiri" });
    }

    userModel.deleteUser(req.params.id, (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: "Gagal menghapus user" });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "User tidak ditemukan" });
        }

        res.json({ message: "User berhasil dihapus" });
    });
});

router.post("/register", userController.register);
router.post("/login", userController.login);

module.exports = router;