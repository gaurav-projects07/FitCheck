
const jwt = require("jsonwebtoken");

// Verify the JWT sent by the client.
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Authentication token is required"
        });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            message: "Authentication token is required"
        });
    }

    const secret = process.env.JWT_SECRET;

    if (!secret || secret.length < 32) {
        return res.status(500).json({
            message: "Authentication service is not configured"
        });
    }

    try {
        const decoded = jwt.verify(token, secret, {
            algorithms: ["HS256"]
        });

        if (
            !Number.isSafeInteger(decoded.id) ||
            decoded.id <= 0 ||
            typeof decoded.email !== "string" ||
            !["student", "admin"].includes(decoded.role)
        ) {
            return res.status(401).json({
                message: "Invalid or expired authentication token"
            });
        }

        req.user = {
            id: decoded.id,
            email: decoded.email,
            role: decoded.role
        };

        next();
    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired authentication token"
        });
    }
};

module.exports = authenticateToken;
