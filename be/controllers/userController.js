const bcrypt = require("bcrypt");
const userModel = require("../models/userModel");

const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Nama, email, dan password wajib diisi"
            });
        }

        if (
            typeof name !== "string" || typeof email !== "string" || typeof password !== "string" ||
            name.length > 100 || email.length > 255 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {
            return res.status(400).json({ message: "Data tidak valid" });
        }

        if (password.length < 8 || password.length > 72) {
            return res.status(400).json({ message: "Password harus 8-72 karakter" });
        }

        userModel.findUserByEmail(email, async (err, results) => {
            if (err) {
                console.error(err);
                return res.status(500).json({
                    message: "Terjadi kesalahan pada database",
                });
            }

            if (results.length > 0) {
                return res.status(400).json({
                    message: "Email sudah terdaftar"
                });
            }

            const hashedPassword = await bcrypt.hash(password, 10);

            userModel.createUser(
                name,
                email,
                hashedPassword,
                (err, result) => {
                    if (err) {
                        console.error(err);
                        return res.status(500).json({
                            message: "Gagal membuat akun",
                        });
                    }

                    res.status(201).json({
                        message: "Registrasi berhasil",
                        user_id: result.insertId
                    });
                }
            );
        });

    } catch (error) {
        res.status(500).json({
            message: "Terjadi kesalahan pada server",
        });
    }
};

const jwt = require("jsonwebtoken");

const login = (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            message: "Email dan password wajib diisi"
        });
    }

    if (typeof email !== "string" || typeof password !== "string") {
        return res.status(400).json({ message: "Data tidak valid" });
    }

    userModel.findUserByEmail(email, async (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Terjadi kesalahan pada database"
            });
        }

        if (results.length === 0) {
            return res.status(401).json({
                message: "Email atau password salah"
            });
        }

        const user = results[0];

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Email atau password salah"
            });
        }
        if (Number(user.is_active) === 0) {
            return res.status(403).json({ message: "Akun ini sedang dinonaktifkan" });
        }

        const token = jwt.sign(
            {
                user_id: user.user_id,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        res.json({
            message: "Login berhasil",
            token: token,
            user: {
                user_id: user.user_id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                city: user.city,
                role: user.role
            }
        });
    });
};

const setUserActive = (req, res) => {
    const rawActive = req.body?.is_active;
    if (![true, false, 0, 1].includes(rawActive)) {
        return res.status(400).json({ message: "Status aktif user tidak valid" });
    }

    const isActive = rawActive === true || rawActive === 1;
    if (!isActive && String(req.params.id) === String(req.user.user_id)) {
        return res.status(400).json({ message: "Admin tidak dapat menonaktifkan akunnya sendiri" });
    }

    userModel.setUserActive(req.params.id, isActive ? 1 : 0, (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: "Gagal mengubah status user" });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "User tidak ditemukan atau status tidak berubah" });
        }
        res.json({ message: isActive ? "Akun user diaktifkan" : "Akun user dinonaktifkan" });
    });
};

const getProfile = (req, res) => {
    userModel.getProfileById(req.user.user_id, (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: "Gagal mengambil profil" });
        }

        if (results.length === 0) {
            return res.status(404).json({ message: "User tidak ditemukan" });
        }

        res.json({ user: results[0] });
    });
};

const updateProfile = (req, res) => {
    const { name: rawName, phone: rawPhone, city: rawCity } = req.body || {};

    if (
        typeof rawName !== "string" ||
        (rawPhone != null && typeof rawPhone !== "string") ||
        (rawCity != null && typeof rawCity !== "string")
    ) {
        return res.status(400).json({ message: "Data profil tidak valid" });
    }

    const name = rawName.trim();
    const phone = typeof rawPhone === "string" ? rawPhone.trim() || null : null;
    const city = typeof rawCity === "string" ? rawCity.trim() || null : null;

    if (
        !name ||
        name.length > 100 ||
        (phone && (phone.length > 30 || !/^\+?[0-9\s()-]+$/.test(phone))) ||
        (city && city.length > 100)
    ) {
        return res.status(400).json({ message: "Data profil tidak valid" });
    }

    userModel.updateProfile(req.user.user_id, name, phone, city, (err) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ message: "Gagal memperbarui profil" });
        }

        userModel.getProfileById(req.user.user_id, (profileError, results) => {
            if (profileError) {
                console.error(profileError);
                return res.status(500).json({ message: "Profil tersimpan, tetapi gagal mengambil data terbaru" });
            }

            if (results.length === 0) {
                return res.status(404).json({ message: "User tidak ditemukan" });
            }

            const user = results[0];
            const token = jwt.sign(
                { user_id: user.user_id, email: user.email, role: user.role },
                process.env.JWT_SECRET,
                { expiresIn: "1d" }
            );

            res.json({ message: "Profil berhasil diperbarui", token, user });
        });
    });
};

module.exports = {
    register,
    login,
    getProfile,
    updateProfile,
    setUserActive
};