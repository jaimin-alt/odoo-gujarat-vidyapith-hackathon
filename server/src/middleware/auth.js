const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "fleetflow-secret-key-change-in-production";

// Verify JWT token
function authenticateToken(req, res, next) {
    const authHeader = req.headers["authorization"];
    const token = (authHeader && authHeader.split(" ")[1]) || req.query.token; // Support header or query param

    if (!token) {
        return res.status(401).json({ error: "Access denied. No token provided." });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(403).json({ error: "Invalid or expired token." });
    }
}

// Role-based access control
function authorizeRoles(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                error: "Access denied. Insufficient permissions.",
            });
        }
        next();
    };
}

module.exports = { authenticateToken, authorizeRoles, JWT_SECRET };
