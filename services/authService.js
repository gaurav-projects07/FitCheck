
const pool = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const SALT_ROUNDS = 12;

// Validate JWT configuration.
const getJwtSecret = () => {
    const secret = process.env.JWT_SECRET;

    if (!secret || secret.length < 32) {
        throw new Error(
            "JWT_SECRET must be configured with at least 32 characters"
        );
    }

    return secret;
};

// Generate JWT token.
const generateToken = (user) => {
    return jwt.sign(
        {
            id: user.id,
            email: user.email,
            role: user.role
        },
        getJwtSecret(),
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "1d"
        }
    );
};

// Find user by email.
const findUserByEmail = async (email) => {
    const [rows] = await pool.execute(
        `SELECT id, name, email, password_hash, role, created_at
         FROM users
         WHERE email = ?`,
        [email]
    );

    return rows[0] || null;
};

// Find user by ID without exposing password hash.
const findUserById = async (id) => {
    const [rows] = await pool.execute(
        `SELECT id, name, email, role, created_at
         FROM users
         WHERE id = ?`,
        [id]
    );

    return rows[0] || null;
};

// Register a new user.
const registerUser = async ({ name, email, password }) => {
    const jwtSecret = getJwtSecret();

    const passwordHash = await bcrypt.hash(
        password,
        SALT_ROUNDS
    );

    try {
        const [result] = await pool.execute(
            `INSERT INTO users (name, email, password_hash)
             VALUES (?, ?, ?)`,
            [name, email, passwordHash]
        );

        const user = {
            id: result.insertId,
            name,
            email,
            role: "student"
        };

        return {
            user,
            token: jwt.sign(
                {
                    id: user.id,
                    email: user.email,
                    role: user.role
                },
                jwtSecret,
                {
                    expiresIn: process.env.JWT_EXPIRES_IN || "1d"
                }
            )
        };
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            const duplicateError = new Error(
                "An account with this email already exists"
            );

            duplicateError.statusCode = 409;
            throw duplicateError;
        }

        throw error;
    }
};

// Authenticate an existing user.
const loginUser = async (email, password) => {
    const user = await findUserByEmail(email);

    if (!user) {
        return null;
    }

    const passwordMatches = await bcrypt.compare(
        password,
        user.password_hash
    );

    if (!passwordMatches) {
        return null;
    }

    const safeUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
    };

    return {
        user: safeUser,
        token: generateToken(safeUser)
    };
};

module.exports = {
    findUserByEmail,
    findUserById,
    registerUser,
    loginUser
};
