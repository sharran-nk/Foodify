import jwt from "jsonwebtoken";

// Requires a valid JWT issued by /api/user/admin-login (role: "admin")
const adminAuth = (req, res, next) => {
    const token = req.headers.token || (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token) {
        return res.json({ success: false, message: "Not Authorized Login Again" });
    }
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded.role !== "admin") {
            return res.json({ success: false, message: "Admin access required" });
        }
        next();
    } catch (error) {
        return res.json({ success: false, message: error.message });
    }
};

export default adminAuth;
