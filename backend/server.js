const dns = require("node:dns");

// Use Google's public DNS for MongoDB SRV lookups
dns.setServers(["8.8.8.8", "8.8.4.4"]);
const authRoutes = require("./routes/auth");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");

const app = express();
const PORT = process.env.PORT || 5000;

const blogRoutes = require("./routes/blogs");

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/blogs", blogRoutes);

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
        console.log(`BlogSpace server running at http://localhost:${PORT}`);
    });
};

startServer();