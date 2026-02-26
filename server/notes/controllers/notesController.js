const asyncHandler = require("../../utils/asyncHandler");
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

const formatLog = async (logDoc) => {
  const user = await User.findById(logDoc.userId).select("name email");
  return {
    id: logDoc._id,
    roomId: logDoc.roomId,
    userId: logDoc.userId,
    userName: user?.name || user?.email || "Unknown User",
    actionType: logDoc.actionType,
    payload: logDoc.payload,
    timestamp: logDoc.timestamp
  };
};

const getNotesDocument = asyncHandler(async (req, res) => {
  const roomId = normalizeRoomId(req.params.roomId);
  const room = await getRoomOrThrow(roomId);
  assertRoomParticipant(room, req.user._id);

  const doc = await ensureNoteDocument(roomId, room.host);
  const role = await getEffectiveRole(room, roomId, req.user._id);

  await ensurePermission(roomId, req.user._id, role);

  const permissions = await Permissions.find({ roomId }).populate("userId", "name email");

  res.json({
    document: {
      roomId: doc.roomId,
      content: doc.content,
      isLocked: doc.isLocked,
      updatedAt: doc.updatedAt
    },
    role,
    isHost: isHost(room, req.user._id),
    permissions: permissions.map((perm) => ({
      id: perm._id,
      userId: perm.userId?._id || perm.userId,
      userName: perm.userId?.name || perm.userId?.email || "Unknown User",
      role: perm.role,
      updatedAt: perm.updatedAt
    }))
  });
});

const getActivityLogs = asyncHandler(async (req, res) => {
  const roomId = normalizeRoomId(req.params.roomId);
  const room = await getRoomOrThrow(roomId);
  assertRoomParticipant(room, req.user._id);

  const logs = await NoteOperationLog.find({ roomId }).sort({ timestamp: -1 }).limit(200);
  const mapped = await Promise.all(logs.map((log) => formatLog(log)));

  res.json({ logs: mapped });
});

const getPermissions = asyncHandler(async (req, res) => {
  const roomId = normalizeRoomId(req.params.roomId);
  const room = await getRoomOrThrow(roomId);
  assertRoomParticipant(room, req.user._id);

  const permissions = await Permissions.find({ roomId }).populate("userId", "name email");
  res.json({
    permissions: permissions.map((perm) => ({
      id: perm._id,
      userId: perm.userId?._id || perm.userId,
      userName: perm.userId?.name || perm.userId?.email || "Unknown User",
      role: perm.role,
      updatedAt: perm.updatedAt
    }))
  });
});

const updatePermission = asyncHandler(async (req, res) => {
  const roomId = normalizeRoomId(req.params.roomId);
  const targetUserId = req.params.userId;
  const { role } = req.body;

  if (!["view_only", "can_edit"].includes(role)) {
    return res.status(400).json({ message: "Invalid role" });
  }

  const room = await getRoomOrThrow(roomId);
  assertRoomParticipant(room, req.user._id);

  if (!isHost(room, req.user._id)) {
    return res.status(403).json({ message: "Only host can update permissions" });
  }

  const updated = await Permissions.findOneAndUpdate(
    { roomId, userId: targetUserId },
    { role, updatedBy: req.user._id },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await NoteOperationLog.create({
    roomId,
    userId: req.user._id,
    actionType: "Permission changed",
    payload: {
      targetUserId,
      role
    }
  });

  res.json({
    permission: {
      id: updated._id,
      roomId,
      userId: updated.userId,
      role: updated.role,
      updatedAt: updated.updatedAt
    }
  });
});

const setDocumentLock = asyncHandler(async (req, res) => {
  const roomId = normalizeRoomId(req.params.roomId);
  const { isLocked } = req.body;
  const room = await getRoomOrThrow(roomId);
  assertRoomParticipant(room, req.user._id);

  if (!isHost(room, req.user._id)) {
    return res.status(403).json({ message: "Only host can lock/unlock" });
  }

  const doc = await ensureNoteDocument(roomId, room.host);
  doc.isLocked = Boolean(isLocked);
  doc.lastUpdatedBy = req.user._id;
  await doc.save();

  await NoteOperationLog.create({
    roomId,
    userId: req.user._id,
    actionType: "Permission changed",
    payload: {
      lockState: doc.isLocked
    }
  });

  res.json({ isLocked: doc.isLocked });
});

const restoreVersion = asyncHandler(async (req, res) => {
  const roomId = normalizeRoomId(req.params.roomId);
  const { logId } = req.params;
  const room = await getRoomOrThrow(roomId);
  assertRoomParticipant(room, req.user._id);

  if (!isHost(room, req.user._id)) {
    return res.status(403).json({ message: "Only host can restore versions" });
  }

  const log = await NoteOperationLog.findOne({ _id: logId, roomId });
  if (!log) {
    return res.status(404).json({ message: "Log entry not found" });
  }

  if (!log.payload || !log.payload.nextContent) {
    return res.status(400).json({ message: "Selected log does not contain restorable content" });
  }

  const doc = await ensureNoteDocument(roomId, room.host);
  doc.undoStack = trimStack([...(doc.undoStack || []), doc.content]);
  doc.redoStack = [];
  doc.content = log.payload.nextContent;
  doc.lastUpdatedBy = req.user._id;
  await doc.save();

  const restoreLog = await NoteOperationLog.create({
    roomId,
    userId: req.user._id,
    actionType: "Undo action",
    payload: {
      restoredFromLogId: log._id,
      nextContent: doc.content
    }
  });

  res.json({
    content: doc.content,
    restoredLog: await formatLog(restoreLog)
  });
});

module.exports = {
  getNotesDocument,
  getActivityLogs,
  getPermissions,
  updatePermission,
  setDocumentLock,
  restoreVersion
};
