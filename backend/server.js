require("dotenv").config();

const jwtSecret = process.env.JWT_SECRET;

if (
    !jwtSecret ||
    jwtSecret.length < 32 ||
    jwtSecret === "My_secret_key"
) {
    console.error("JWT_SECRET is missing, too short, or using an example value.");
    process.exit(1);
}

const express = require("express");
const pool = require("./config/db");
const initializeDatabase = require("./config/initDb");
const app = express();
const PORT = process.env.PORT || 5000;

const authRoutes = require("./routes/authRoutes");
const noteRoutes = require("./routes/noteRoutes");

app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/notes', noteRoutes);

app.get("/", (req, res) => {
    res.send("Notes App Backend is running!");
});

app.get("/db-test", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");
        res.send("Database connected successfully!");
    } catch (error) {
        console.error("Database connection failed:", error.message);
        res.status(500).send("Database connection failed.");
    }
});

const startServer = async () => {
    try {
        await initializeDatabase();

        const server = app.listen(PORT);

        server.on("listening", () => {
            console.log(`Server running on port ${PORT}`);
        });

        server.on("error", (error) => {
            console.error("Server startup failed:", error.message);
            process.exit(1);
        });

    } catch (error) {
        console.error("Failed to initialize database:", error.message);
        process.exit(1);
    }
};

startServer();
