const jwt = require("jsonwebtoken");
const db = require("../config/database");

const authMiddleware = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                message: "Token tidak ditemukan"
            });
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                message: "Token tidak valid"
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        db.query("SELECT is_active FROM users WHERE user_id = ?", [decoded.user_id], (error, rows) => {
            if (error) {
                console.error(error);
                return res.status(500).json({ message: "Gagal memvalidasi status akun" });
            }
            if (rows.length === 0 || Number(rows[0].is_active) === 0) {
                return res.status(403).json({ message: "Akun ini tidak aktif" });
            }

            req.user = decoded;
            next();
        });

    } catch (error) {
        return res.status(401).json({
            message: "Token tidak valid atau sudah expired"
        });
    }
};

module.exports = authMiddleware;