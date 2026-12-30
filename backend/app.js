const express = require("express");
const cors = require("cors");

const requestLogger = require("./middleware/requestLogger");
const errorMiddleware = require("./middleware/errorMiddleware");

const authRoutes = require("./routes/authRoutes");
const noteRoutes = require("./routes/noteRoutes");

const pool = require("./config/db");

const app = express();

// CORS must run before the parser and routes.
app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(requestLogger);
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/notes", noteRoutes);

app.get("/", (req, res) => {
    res.send("Notes App Backend is running!");
});

app.get("/db-test", async (req, res, next) => {
    try {
        await pool.query("SELECT NOW()");
        res.send("Database connected successfully!");
    } catch (error) {
        next(error);
    }
});

app.use((req, res, next) => {
    const error = new Error("Route not found");
    error.statusCode = 404;
    next(error);
});

app.use(errorMiddleware);

module.exports = app;
