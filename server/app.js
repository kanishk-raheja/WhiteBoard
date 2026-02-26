const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const path = require("path");

const authRoutes = require("./routes/authRoutes");
const roomRoutes = require("./routes/roomRoutes");
const chatRoutes = require("./routes/chatRoutes");
const whiteboardRoutes = require("./routes/whiteboardRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const notesRoutes = require("./notes/routes/notesRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");
const { isOriginAllowed } = require("./config/cors");

const app = express();

app.use(
  cors({
    origin(origin, cb) {
      if (isOriginAllowed(origin)) return cb(null, true);
      return cb(new Error(`CORS: origin not allowed (${origin || "unknown"})`));
    },
    credentials: true
  })
);
app.set("trust proxy", 1);
app.use(helmet());
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/whiteboard", whiteboardRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/notes", notesRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
