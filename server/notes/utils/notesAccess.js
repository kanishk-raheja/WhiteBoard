const Room = require("../../models/Room");
const Permissions = require("../models/Permissions");
const NoteDocument = require("../models/NoteDocument");

const normalizeRoomId = (roomId) => String(roomId || "").trim().toUpperCase();

const getRoomOrThrow = async (roomId) => {
  const normalizedRoomId = normalizeRoomId(roomId);
  const room = await Room.findOne({ roomId: normalizedRoomId });
  if (!room) {
    const error = new Error("Room not found");
    error.statusCode = 404;
    throw error;
  }
  return room;
};

const ensureNoteDocument = async (roomId, createdBy) => {
  const normalizedRoomId = normalizeRoomId(roomId);
  const existing = await NoteDocument.findOne({ roomId: normalizedRoomId });
  if (existing) return existing;

  return NoteDocument.create({
    roomId: normalizedRoomId,
    createdBy,
    lastUpdatedBy: createdBy,
    content: { blocks: [] }
  });
};

const ensurePermission = async (roomId, userId, defaultRole = "can_edit") => {
  const normalizedRoomId = normalizeRoomId(roomId);
  const existing = await Permissions.findOne({ roomId: normalizedRoomId, userId });
  if (existing) return existing;

  return Permissions.create({
    roomId: normalizedRoomId,
    userId,
    role: defaultRole,
    updatedBy: userId
  });
};

const isHost = (room, userId) => room.host.toString() === userId.toString();

const getEffectiveRole = async (room, roomId, userId) => {
  if (isHost(room, userId)) return "can_edit";
  const permission = await Permissions.findOne({ roomId: normalizeRoomId(roomId), userId });
  return permission?.role || "can_edit";
};

const assertRoomParticipant = (room, userId) => {
  const inRoom = room.participants.some((participantId) => participantId.toString() === userId.toString());
  if (!inRoom && !isHost(room, userId)) {
    const error = new Error("Not a room participant");
    error.statusCode = 403;
    throw error;
  }
};

module.exports = {
  normalizeRoomId,
  getRoomOrThrow,
  ensureNoteDocument,
  ensurePermission,
  getEffectiveRole,
  assertRoomParticipant,
  isHost
};
