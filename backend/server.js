require("dotenv").config();

const jwtSecret = process.env.JWT_SECRET;

if (
    !jwtSecret ||
    jwtSecret.length < 32 ||
    jwtSecret === "My_secret_key"
) {
    console.error(
        "JWT_SECRET is missing, too short, or using an example value."
    );
    process.exit(1);
}

const app = require("./app");
const cors = require("cors");
const initializeDatabase = require("./config/initDb");

const PORT = process.env.PORT || 5000;

app.use(cors({
    origin: "http://localhost:5173"
}));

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