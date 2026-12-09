const db = require("../config/database");

const getAllUsers = (callback) => {
    const sql = "SELECT user_id, name, email, role, is_active, created_at FROM users";

    db.query(sql, callback);
};

const setUserActive = (userId, isActive, callback) => {
    db.query("UPDATE users SET is_active = ? WHERE user_id = ?", [isActive, userId], callback);
};

const createUser = (name, email, password, callback) => {
    const sql = `
        INSERT INTO users (name, email, password)
        VALUES (?, ?, ?)
    `;

    db.query(sql, [name, email, password], callback);
};

const findUserByEmail = (email, callback) => {
    const sql = `
        SELECT * FROM users
        WHERE email = ?
    `;

    db.query(sql, [email], callback);
};

const getProfileById = (userId, callback) => {
    const sql = `
        SELECT user_id, name, email, phone, city, role
        FROM users
        WHERE user_id = ?
    `;

    db.query(sql, [userId], callback);
};

const updateProfile = (userId, name, phone, city, callback) => {
    const sql = `
        UPDATE users
        SET name = ?, phone = ?, city = ?
        WHERE user_id = ?
    `;

    db.query(sql, [name, phone, city, userId], callback);
};

const deleteUser = (userId, callback) => {
    db.query("DELETE FROM users WHERE user_id = ?", [userId], callback);
};

module.exports = {
    getAllUsers,
    setUserActive,
    createUser,
    findUserByEmail,
    getProfileById,
    updateProfile,
    deleteUser
};