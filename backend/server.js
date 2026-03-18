require("dotenv").config();

const http = require("http");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const { notFoundHandler, errorHandler } = require("./middlewares/errorHandler");
const { registerIO } = require("./utils/eventBus");

const authRoutes = require("./routers/authRoutes");
const profileRoutes = require("./routers/profileRoutes");
const userRoutes = require("./routers/userRoutes");
const scholarshipRoutes = require("./routers/scholarshipRoutes");
const courseRoutes = require("./routers/courseRoutes");
const recommendationRoutes = require("./routers/recommendationRoutes");
const applicationRoutes = require("./routers/applicationRoutes");
const studentRoutes = require("./routers/studentRoutes");

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;
const allowedOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(",").map((origin) => origin.trim())
    : ["http://localhost:5173"];

const io = new Server(server, {
    cors: {
        origin: allowedOrigins,
        credentials: true,
    },
});

io.on("connection", (socket) => {
    console.log(`Realtime client connected: ${socket.id}`);
    socket.on("disconnect", () => {
        console.log(`Realtime client disconnected: ${socket.id}`);
    });
});

registerIO(io);

connectDB();

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(helmet());
app.use(morgan("dev"));

app.get("/health", (req, res) => {
    res.json({ status: "ok", timestamp: Date.now() });
});

app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/users", userRoutes);
app.use("/api/scholarships", scholarshipRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/students", studentRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});