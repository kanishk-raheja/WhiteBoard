const jwt = require("jsonwebtoken");
const Room = require("../models/Room");
const User = require("../models/User");
const Message = require("../models/Message");
const WhiteboardSession = require("../models/WhiteboardSession");

const roomUsers = new Map();
const roomStates = new Map();

const getRoomUserList = (roomId) => {
  const users = roomUsers.get(roomId);
  if (!users) return [];
  return Array.from(users.values());
};

const broadcastRoomUsers = (io, roomId) => {
  io.to(roomId).emit("room:users", getRoomUserList(roomId));
};

const getOrLoadRoomState = async (roomId) => {
  if (roomStates.has(roomId)) return roomStates.get(roomId);

  const session = await WhiteboardSession.findOne({ roomId });
  const state = {
    strokes: session?.strokes || [],
    undoneStrokes: session?.undoneStrokes || []
  };
  roomStates.set(roomId, state);
  return state;
};

const persistRoomState = async (roomId, userId) => {
  const state = roomStates.get(roomId);
  if (!state) return;

  await WhiteboardSession.findOneAndUpdate(
    { roomId },
    {
      roomId,
      strokes: state.strokes,
      undoneStrokes: state.undoneStrokes,
      updatedBy: userId
    },
    { upsert: true, setDefaultsOnInsert: true }
  );
};

const initSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) return next(new Error("Unauthorized: token missing"));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select("name email");
      if (!user) return next(new Error("Unauthorized: user missing"));

      socket.user = { id: user._id.toString(), name: user.name, email: user.email };
      next();
    } catch (error) {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("room:join", async ({ roomId }) => {
      try {
        const normalizedRoomId = String(roomId || "").toUpperCase();
        const room = await Room.findOne({ roomId: normalizedRoomId });
        if (!room) {
          socket.emit("room:error", { message: "Room not found" });
          return;
        }

        socket.join(normalizedRoomId);
        socket.data.roomId = normalizedRoomId;

        const role = room.host.toString() === socket.user.id ? "host" : "participant";

        if (!room.participants.some((p) => p.toString() === socket.user.id)) {
          room.participants.push(socket.user.id);
          await room.save();
        }

        if (!roomUsers.has(normalizedRoomId)) {
          roomUsers.set(normalizedRoomId, new Map());
        }

        roomUsers.get(normalizedRoomId).set(socket.id, {
          socketId: socket.id,
          userId: socket.user.id,
          name: socket.user.name,
          email: socket.user.email,
          role
        });

        const state = await getOrLoadRoomState(normalizedRoomId);

        socket.emit("room:joined", {
          roomId: normalizedRoomId,
          role,
          state,
          users: getRoomUserList(normalizedRoomId)
        });

        socket.to(normalizedRoomId).emit("room:user-joined", {
          socketId: socket.id,
          userId: socket.user.id,
          name: socket.user.name,
          email: socket.user.email,
          role
        });

        broadcastRoomUsers(io, normalizedRoomId);
      } catch (error) {
        socket.emit("room:error", { message: "Unable to join room" });
      }
    });

    socket.on("chat:send", async ({ roomId, content }) => {
      const normalizedRoomId = String(roomId || "").toUpperCase();
      if (!content || !content.trim()) return;

      const message = await Message.create({
        roomId: normalizedRoomId,
        sender: socket.user.id,
        content: content.trim()
      });

      const payload = {
        _id: message._id,
        roomId: normalizedRoomId,
        content: message.content,
        createdAt: message.createdAt,
        sender: {
          _id: socket.user.id,
          name: socket.user.name,
          email: socket.user.email
        }
      };

      io.to(normalizedRoomId).emit("chat:new", payload);
    });

    socket.on("whiteboard:draw", async ({ roomId, stroke }) => {
      const normalizedRoomId = String(roomId || "").toUpperCase();
      if (!stroke) return;

      const state = await getOrLoadRoomState(normalizedRoomId);
      state.strokes.push(stroke);
      state.undoneStrokes = [];

      socket.to(normalizedRoomId).emit("whiteboard:draw", stroke);
      await persistRoomState(normalizedRoomId, socket.user.id);
    });

    socket.on("whiteboard:undo", async ({ roomId }) => {
      const normalizedRoomId = String(roomId || "").toUpperCase();
      const state = await getOrLoadRoomState(normalizedRoomId);
      if (!state.strokes.length) return;

      const lastStroke = state.strokes.pop();
      state.undoneStrokes.push(lastStroke);

      io.to(normalizedRoomId).emit("whiteboard:undo");
      await persistRoomState(normalizedRoomId, socket.user.id);
    });

    socket.on("whiteboard:redo", async ({ roomId }) => {
      const normalizedRoomId = String(roomId || "").toUpperCase();
      const state = await getOrLoadRoomState(normalizedRoomId);
      if (!state.undoneStrokes.length) return;

      const stroke = state.undoneStrokes.pop();
      state.strokes.push(stroke);

      io.to(normalizedRoomId).emit("whiteboard:redo", stroke);
      await persistRoomState(normalizedRoomId, socket.user.id);
    });

    socket.on("whiteboard:clear", async ({ roomId }) => {
      const normalizedRoomId = String(roomId || "").toUpperCase();
      const state = await getOrLoadRoomState(normalizedRoomId);
      state.strokes = [];
      state.undoneStrokes = [];

      io.to(normalizedRoomId).emit("whiteboard:clear");
      await persistRoomState(normalizedRoomId, socket.user.id);
    });

    socket.on("whiteboard:sync", async ({ roomId, strokes = [], undoneStrokes = [] }) => {
      const normalizedRoomId = String(roomId || "").toUpperCase();
      const state = await getOrLoadRoomState(normalizedRoomId);
      state.strokes = strokes;
      state.undoneStrokes = undoneStrokes;
      await persistRoomState(normalizedRoomId, socket.user.id);
    });

    socket.on("file:share", ({ roomId, file }) => {
      const normalizedRoomId = String(roomId || "").toUpperCase();
      io.to(normalizedRoomId).emit("file:new", {
        ...file,
        sharedBy: socket.user
      });
    });

    socket.on("webrtc:offer", ({ targetSocketId, offer, roomId }) => {
      io.to(targetSocketId).emit("webrtc:offer", {
        fromSocketId: socket.id,
        offer,
        roomId
      });
    });

    socket.on("webrtc:answer", ({ targetSocketId, answer }) => {
      io.to(targetSocketId).emit("webrtc:answer", {
        fromSocketId: socket.id,
        answer
      });
    });

    socket.on("webrtc:ice-candidate", ({ targetSocketId, candidate }) => {
      io.to(targetSocketId).emit("webrtc:ice-candidate", {
        fromSocketId: socket.id,
        candidate
      });
    });

    socket.on("webrtc:screen-share", ({ roomId, isSharing }) => {
      const normalizedRoomId = String(roomId || "").toUpperCase();
      socket.to(normalizedRoomId).emit("webrtc:screen-share", {
        socketId: socket.id,
        userId: socket.user.id,
        name: socket.user.name,
        isSharing
      });
    });

    socket.on("disconnect", () => {
      const roomId = socket.data.roomId;
      if (!roomId || !roomUsers.has(roomId)) return;

      roomUsers.get(roomId).delete(socket.id);
      socket.to(roomId).emit("room:user-left", {
        socketId: socket.id,
        userId: socket.user.id
      });

      if (roomUsers.get(roomId).size === 0) {
        roomUsers.delete(roomId);
      } else {
        broadcastRoomUsers(io, roomId);
      }
    });
  });
};

module.exports = initSocket;
