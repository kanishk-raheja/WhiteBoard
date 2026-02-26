const Room = require("../models/Room");
const generateRoomId = require("../utils/generateRoomId");
const asyncHandler = require("../utils/asyncHandler");

const createRoom = asyncHandler(async (req, res) => {
  let roomId = generateRoomId();
  while (await Room.exists({ roomId })) {
    roomId = generateRoomId();
  }

  const room = await Room.create({
    roomId,
    host: req.user._id,
    participants: [req.user._id]
  });

  res.status(201).json({
    message: "Room created",
    room: {
      roomId: room.roomId,
      host: req.user._id,
      role: "host"
    }
  });
});

const joinRoom = asyncHandler(async (req, res) => {
  const roomId = req.params.roomId.toUpperCase();
  const room = await Room.findOne({ roomId }).populate("host", "name email");

  if (!room) {
    return res.status(404).json({ message: "Room not found" });
  }

  const alreadyParticipant = room.participants.some((p) => p.toString() === req.user._id.toString());
  if (!alreadyParticipant) {
    room.participants.push(req.user._id);
    await room.save();
  }

  const role = room.host._id.toString() === req.user._id.toString() ? "host" : "participant";

  res.json({
    message: "Joined room",
    room: {
      roomId: room.roomId,
      host: room.host,
      role
    }
  });
});

const getRoom = asyncHandler(async (req, res) => {
  const roomId = req.params.roomId.toUpperCase();
  const room = await Room.findOne({ roomId })
    .populate("host", "name email")
    .populate("participants", "name email");

  if (!room) {
    return res.status(404).json({ message: "Room not found" });
  }

  res.json({ room });
});

const getMyRooms = asyncHandler(async (req, res) => {
  const rooms = await Room.find({ participants: req.user._id })
    .sort({ updatedAt: -1 })
    .select("roomId host participants createdAt updatedAt");

  res.json({ rooms });
});

const leaveRoom = asyncHandler(async (req, res) => {
  const roomId = req.params.roomId.toUpperCase();
  const room = await Room.findOne({ roomId });

  if (!room) {
    return res.status(404).json({ message: "Room not found" });
  }

  room.participants = room.participants.filter((p) => p.toString() !== req.user._id.toString());

  if (room.participants.length === 0) {
    await room.deleteOne();
    return res.json({ message: "Room deleted because no participants remain" });
  }

  if (room.host.toString() === req.user._id.toString()) {
    room.host = room.participants[0];
  }

  await room.save();
  res.json({ message: "Left room" });
});

module.exports = {
  createRoom,
  joinRoom,
  getRoom,
  getMyRooms,
  leaveRoom
};
