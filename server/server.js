require("dotenv").config();
const http = require("http");
const { Server } = require("socket.io");
const app = require("./app");
const connectDB = require("./config/db");
const validateEnv = require("./config/env");
const { isOriginAllowed } = require("./config/cors");
const initSocket = require("./sockets");
const initNotesSocket = require("./notes/socket/notesSocket");

const PORT = process.env.PORT || 5000;

const start = async () => {
  try {
    validateEnv();
    await connectDB();

    const server = http.createServer(app);
    const io = new Server(server, {
      cors: {
        origin(origin, cb) {
          if (isOriginAllowed(origin)) return cb(null, true);
          return cb(new Error(`Socket CORS: origin not allowed (${origin || "unknown"})`));
        },
        methods: ["GET", "POST", "PUT", "DELETE"],
        credentials: true
      }
    });

    initSocket(io);
    initNotesSocket(io.of("/notes"));

    server.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server", error);
    process.exit(1);
  }
};

start();
