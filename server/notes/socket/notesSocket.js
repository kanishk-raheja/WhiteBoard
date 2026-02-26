const jwt = require("jsonwebtoken");
const User = require("../../models/User");
const NoteDocument = require("../models/NoteDocument");
const NoteOperationLog = require("../models/NoteOperationLog");
const Permissions = require("../models/Permissions");
const {
  normalizeRoomId,
  getRoomOrThrow,
  ensureNoteDocument,
  ensurePermission,
  getEffectiveRole,
  assertRoomParticipant,
  isHost
} = require("../utils/notesAccess");

const MAX_STACK = 120;

const trimStack = (arr) => (arr.length > MAX_STACK ? arr.slice(arr.length - MAX_STACK) : arr);

const mapPermissions = async (roomId) => {
  const permissionDocs = await Permissions.find({ roomId }).populate("userId", "name email");
  return permissionDocs.map((perm) => ({
    id: perm._id,
    userId: perm.userId?._id || perm.userId,
    userName: perm.userId?.name || perm.userId?.email || "Unknown User",
    role: perm.role,
    updatedAt: perm.updatedAt
  }));
};

const createActivityLog = async ({ roomId, userId, actionType, payload = {} }) => {
  const log = await NoteOperationLog.create({
    roomId,
    userId,
    actionType,
    payload,
    timestamp: new Date()
  });

  const user = await User.findById(userId).select("name email");

  return {
    id: log._id,
    roomId,
    userId,
    userName: user?.name || user?.email || "Unknown User",
    actionType,
    payload,
    timestamp: log.timestamp
  };
};

const canEditRoom = async (room, roomId, userId, noteDoc) => {
  if (isHost(room, userId)) return true;
  const role = await getEffectiveRole(room, roomId, userId);
  if (role !== "can_edit") return false;
  if (noteDoc.isLocked) return false;
  return true;
};

const initNotesSocket = (notesNsp) => {
  notesNsp.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) return next(new Error("Unauthorized: token missing"));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select("name email");
      if (!user) return next(new Error("Unauthorized: user missing"));

      socket.user = { id: user._id.toString(), name: user.name, email: user.email };
      return next();
    } catch (error) {
      return next(new Error("Unauthorized"));
    }
  });

  notesNsp.on("connection", (socket) => {
    socket.on("joinNotesRoom", async ({ roomId }) => {
      try {
        const normalizedRoomId = normalizeRoomId(roomId);
        const room = await getRoomOrThrow(normalizedRoomId);
        assertRoomParticipant(room, socket.user.id);

        const noteDoc = await ensureNoteDocument(normalizedRoomId, room.host);
        const role = await getEffectiveRole(room, normalizedRoomId, socket.user.id);
        await ensurePermission(normalizedRoomId, socket.user.id, role);

        socket.join(normalizedRoomId);
        socket.data.notesRoomId = normalizedRoomId;

        const permissions = await mapPermissions(normalizedRoomId);
        const logs = await NoteOperationLog.find({ roomId: normalizedRoomId }).sort({ timestamp: -1 }).limit(50);
        const mappedLogs = await Promise.all(
          logs.map(async (log) => {
            const user = await User.findById(log.userId).select("name email");
            return {
              id: log._id,
              roomId: log.roomId,
              userId: log.userId,
              userName: user?.name || user?.email || "Unknown User",
              actionType: log.actionType,
              payload: log.payload,
              timestamp: log.timestamp
            };
          })
        );

        socket.emit("joinNotesRoom", {
          roomId: normalizedRoomId,
          content: noteDoc.content,
          isLocked: noteDoc.isLocked,
          role,
          isHost: isHost(room, socket.user.id),
          permissions,
          activityLogs: mappedLogs
        });
      } catch (error) {
        socket.emit("notes:error", { message: error.message || "Unable to join notes room" });
      }
    });

    socket.on("noteContentChange", async ({ roomId, content, actionType, payload = {} }) => {
      try {
        const normalizedRoomId = normalizeRoomId(roomId);
        const room = await getRoomOrThrow(normalizedRoomId);
        assertRoomParticipant(room, socket.user.id);

        const noteDoc = await ensureNoteDocument(normalizedRoomId, room.host);
        const canEdit = await canEditRoom(room, normalizedRoomId, socket.user.id, noteDoc);
        if (!canEdit) {
          socket.emit("notes:error", { message: "Permission denied for editing" });
          return;
        }

        const previousContent = noteDoc.content || { blocks: [] };
        noteDoc.undoStack = trimStack([...(noteDoc.undoStack || []), previousContent]);
        noteDoc.redoStack = [];
        noteDoc.content = content;
        noteDoc.lastUpdatedBy = socket.user.id;
        await noteDoc.save();

        const activity = await createActivityLog({
          roomId: normalizedRoomId,
          userId: socket.user.id,
          actionType: actionType || "Edited text",
          payload: {
            ...payload,
            prevContent: previousContent,
            nextContent: content
          }
        });

        notesNsp.to(normalizedRoomId).emit("noteContentChange", {
          roomId: normalizedRoomId,
          content,
          updatedBy: socket.user
        });
        notesNsp.to(normalizedRoomId).emit("activityLogUpdate", activity);
      } catch (error) {
        socket.emit("notes:error", { message: error.message || "Failed to apply content change" });
      }
    });

    socket.on("addMedia", async ({ roomId, content, mediaType, payload = {} }) => {
      try {
        const normalizedRoomId = normalizeRoomId(roomId);
        const room = await getRoomOrThrow(normalizedRoomId);
        assertRoomParticipant(room, socket.user.id);

        const noteDoc = await ensureNoteDocument(normalizedRoomId, room.host);
        const canEdit = await canEditRoom(room, normalizedRoomId, socket.user.id, noteDoc);
        if (!canEdit) {
          socket.emit("notes:error", { message: "Permission denied for editing" });
          return;
        }

        const previousContent = noteDoc.content || { blocks: [] };
        noteDoc.undoStack = trimStack([...(noteDoc.undoStack || []), previousContent]);
        noteDoc.redoStack = [];
        noteDoc.content = content;
        noteDoc.lastUpdatedBy = socket.user.id;
        await noteDoc.save();

        const action = mediaType === "video" ? "Inserted video" : "Inserted image";
        const activity = await createActivityLog({
          roomId: normalizedRoomId,
          userId: socket.user.id,
          actionType: action,
          payload: {
            ...payload,
            mediaType,
            prevContent: previousContent,
            nextContent: content
          }
        });

        notesNsp.to(normalizedRoomId).emit("addMedia", {
          roomId: normalizedRoomId,
          content,
          mediaType,
          updatedBy: socket.user
        });
        notesNsp.to(normalizedRoomId).emit("activityLogUpdate", activity);
      } catch (error) {
        socket.emit("notes:error", { message: error.message || "Failed to add media" });
      }
    });

    socket.on("permissionUpdate", async ({ roomId, targetUserId, role, isLocked }) => {
      try {
        const normalizedRoomId = normalizeRoomId(roomId);
        const room = await getRoomOrThrow(normalizedRoomId);
        assertRoomParticipant(room, socket.user.id);

        if (!isHost(room, socket.user.id)) {
          socket.emit("notes:error", { message: "Only host can update permissions" });
          return;
        }

        if (typeof isLocked === "boolean") {
          const noteDoc = await ensureNoteDocument(normalizedRoomId, room.host);
          noteDoc.isLocked = isLocked;
          noteDoc.lastUpdatedBy = socket.user.id;
          await noteDoc.save();
        }

        if (targetUserId && role) {
          if (!["view_only", "can_edit"].includes(role)) {
            socket.emit("notes:error", { message: "Invalid permission role" });
            return;
          }

          await Permissions.findOneAndUpdate(
            { roomId: normalizedRoomId, userId: targetUserId },
            { role, updatedBy: socket.user.id },
            { upsert: true, new: true, setDefaultsOnInsert: true }
          );
        }

        const noteDoc = await ensureNoteDocument(normalizedRoomId, room.host);
        const permissions = await mapPermissions(normalizedRoomId);

        const activity = await createActivityLog({
          roomId: normalizedRoomId,
          userId: socket.user.id,
          actionType: "Permission changed",
          payload: {
            targetUserId: targetUserId || null,
            role: role || null,
            isLocked: noteDoc.isLocked
          }
        });

        notesNsp.to(normalizedRoomId).emit("permissionUpdate", {
          roomId: normalizedRoomId,
          permissions,
          isLocked: noteDoc.isLocked
        });
        notesNsp.to(normalizedRoomId).emit("activityLogUpdate", activity);
      } catch (error) {
        socket.emit("notes:error", { message: error.message || "Failed to update permission" });
      }
    });

    socket.on("undoOperation", async ({ roomId }) => {
      try {
        const normalizedRoomId = normalizeRoomId(roomId);
        const room = await getRoomOrThrow(normalizedRoomId);
        assertRoomParticipant(room, socket.user.id);

        const noteDoc = await ensureNoteDocument(normalizedRoomId, room.host);
        const canEdit = await canEditRoom(room, normalizedRoomId, socket.user.id, noteDoc);
        if (!canEdit) {
          socket.emit("notes:error", { message: "Permission denied for undo" });
          return;
        }

        if (!noteDoc.undoStack?.length) return;

        const currentContent = noteDoc.content;
        const previousContent = noteDoc.undoStack[noteDoc.undoStack.length - 1];

        noteDoc.undoStack = noteDoc.undoStack.slice(0, -1);
        noteDoc.redoStack = trimStack([...(noteDoc.redoStack || []), currentContent]);
        noteDoc.content = previousContent;
        noteDoc.lastUpdatedBy = socket.user.id;
        await noteDoc.save();

        const activity = await createActivityLog({
          roomId: normalizedRoomId,
          userId: socket.user.id,
          actionType: "Undo action",
          payload: {
            nextContent: noteDoc.content
          }
        });

        notesNsp.to(normalizedRoomId).emit("undoOperation", {
          roomId: normalizedRoomId,
          content: noteDoc.content,
          updatedBy: socket.user
        });
        notesNsp.to(normalizedRoomId).emit("activityLogUpdate", activity);
      } catch (error) {
        socket.emit("notes:error", { message: error.message || "Failed to undo" });
      }
    });

    socket.on("redoOperation", async ({ roomId }) => {
      try {
        const normalizedRoomId = normalizeRoomId(roomId);
        const room = await getRoomOrThrow(normalizedRoomId);
        assertRoomParticipant(room, socket.user.id);

        const noteDoc = await ensureNoteDocument(normalizedRoomId, room.host);
        const canEdit = await canEditRoom(room, normalizedRoomId, socket.user.id, noteDoc);
        if (!canEdit) {
          socket.emit("notes:error", { message: "Permission denied for redo" });
          return;
        }

        if (!noteDoc.redoStack?.length) return;

        const currentContent = noteDoc.content;
        const redoContent = noteDoc.redoStack[noteDoc.redoStack.length - 1];

        noteDoc.redoStack = noteDoc.redoStack.slice(0, -1);
        noteDoc.undoStack = trimStack([...(noteDoc.undoStack || []), currentContent]);
        noteDoc.content = redoContent;
        noteDoc.lastUpdatedBy = socket.user.id;
        await noteDoc.save();

        const activity = await createActivityLog({
          roomId: normalizedRoomId,
          userId: socket.user.id,
          actionType: "Redo action",
          payload: {
            nextContent: noteDoc.content
          }
        });

        notesNsp.to(normalizedRoomId).emit("redoOperation", {
          roomId: normalizedRoomId,
          content: noteDoc.content,
          updatedBy: socket.user
        });
        notesNsp.to(normalizedRoomId).emit("activityLogUpdate", activity);
      } catch (error) {
        socket.emit("notes:error", { message: error.message || "Failed to redo" });
      }
    });
  });
};

module.exports = initNotesSocket;
