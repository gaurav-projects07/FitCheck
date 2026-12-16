
const authService = require("../services/authService");

// Validate request body
const validateBody = (body) => {
    return (
        body &&
        typeof body === "object" &&
        !Array.isArray(body)
    );
};

// Validate bcrypt password byte length
const isValidPasswordLength = (password) => {
    return (
        typeof password === "string" &&
        Buffer.byteLength(password, "utf8") <= 72
    );
};

// Register a new user
const register = async (req, res) => {
    if (!validateBody(req.body)) {
        return res.status(400).json({
            message: "Request body must be a valid JSON object"
        });
    }

    const allowedFields = ["name", "email", "password"];

    const invalidFields = Object.keys(req.body).filter(
        field => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
        return res.status(400).json({
            message: `Invalid field(s): ${invalidFields.join(", ")}`
        });
    }

    let { name, email, password } = req.body;

    if (
        typeof name !== "string" ||
        !name.trim() ||
        name.trim().length > 100
    ) {
        return res.status(400).json({
            message: "Name must be a non-empty string of at most 100 characters"
        });
    }

    if (
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
        return res.status(400).json({
            message: "A valid email address is required"
        });
    }

    if (
        typeof password !== "string" ||
        password.length < 8 ||
        !isValidPasswordLength(password)
    ) {
        return res.status(400).json({
            message: "Password must contain at least 8 characters and at most 72 UTF-8 bytes"
        });
    }

    name = name.trim();
    email = email.trim().toLowerCase();

    const existingUser = await authService.findUserByEmail(email);

    if (existingUser) {
        return res.status(409).json({
            message: "An account with this email already exists"
        });
    }

    try {
        const result = await authService.registerUser({
            name,
            email,
            password
        });

        return res.status(201).json({
            message: "Account created successfully",
            user: result.user,
            token: result.token
        });
    } catch (error) {
        if (error.statusCode === 409) {
            return res.status(409).json({
                message: error.message
            });
        }

        throw error;
    }
};

// Log in an existing user
const login = async (req, res) => {
    if (!validateBody(req.body)) {
        return res.status(400).json({
            message: "Request body must be a valid JSON object"
        });
    }

    const allowedFields = ["email", "password"];

    const invalidFields = Object.keys(req.body).filter(
        field => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
        return res.status(400).json({
            message: `Invalid field(s): ${invalidFields.join(", ")}`
        });
    }

    const { email, password } = req.body;

    if (
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
        return res.status(400).json({
            message: "A valid email address is required"
        });
    }

    if (
        typeof password !== "string" ||
        !password.length ||
        !isValidPasswordLength(password)
    ) {
        return res.status(400).json({
            message: "A valid password is required"
        });
    }

    const result = await authService.loginUser(
        email.trim().toLowerCase(),
        password
    );

    if (!result) {
        return res.status(401).json({
            message: "Invalid email or password"
        });
    }

    return res.status(200).json({
        message: "Login successful",
        user: result.user,
        token: result.token
    });
};

// Get the currently authenticated user's account
const getCurrentUser = async (req, res) => {
    const user = await authService.findUserById(req.user.id);

    if (!user) {
        return res.status(404).json({
            message: "User account not found"
        });
    }

    return res.status(200).json({
        user
    });
};

module.exports = {
    register,
    login,
    getCurrentUser
};
