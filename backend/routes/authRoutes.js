const express = require("express");
const { rateLimit } = require("express-rate-limit");
const router = express.Router();

const {
    signup,
    login,
    getProfile
} = require("../controllers/authController");

const authenticateToken = require("../middleware/authMiddleware");

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many authentication attempts. Please try again later."
    }
});

router.post("/signup", authLimiter,signup);
router.post("/login",authLimiter, login);
router.get("/profile",authenticateToken, getProfile);

module.exports = router;
