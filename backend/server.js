require("dotenv").config();

const authRoutes = require("./routes/auth");
const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");

const app = express();
const PORT = process.env.PORT || 5000;

const blogRoutes = require("./routes/blogs");

const requiredEnvironmentVariables = ["MONGODB_URI", "JWT_SECRET"];
const missingEnvironmentVariables = requiredEnvironmentVariables.filter(
    variableName => !process.env[variableName]?.trim()
);

if (missingEnvironmentVariables.length > 0) {
    console.error(
        `Missing required environment variable(s): ${missingEnvironmentVariables.join(", ")}`
    );
    process.exit(1);
}

const defaultFrontendOrigins = [
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "http://localhost:5500",
    "http://127.0.0.1:5500"
];

const configuredFrontendOrigins = (process.env.FRONTEND_ORIGINS || "")
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);

const allowedFrontendOrigins = new Set([
    ...defaultFrontendOrigins,
    ...configuredFrontendOrigins
]);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedFrontendOrigins.has(origin)) {
            return callback(null, true);
        }

        const error = new Error(`Origin not allowed by CORS: ${origin}`);
        error.status = 403;
        return callback(error);
    }
}));
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/blogs", blogRoutes);

app.use((error, req, res, next) => {
    if (error && error.status === 403) {
        return res.status(403).json({
            message: "Origin not allowed"
        });
    }

    return next(error);
});

app.get("/", (req, res) => {
    res.json({
        message: "Welcome to BlogSpace Backend!",
        status: "success"
    });
});

app.get("/api/health", (req, res) => {
    res.json({
        status: "OK",
        service: "BlogSpace API"
    });
});

const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`BlogSpace server running on port ${PORT}`);
    });
};

startServer();