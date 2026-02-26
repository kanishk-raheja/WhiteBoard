const Message = require("../models/Message");
const asyncHandler = require("../utils/asyncHandler");

const getRoomMessages = asyncHandler(async (req, res) => {
  const roomId = req.params.roomId.toUpperCase();

  const messages = await Message.find({ roomId })
    .populate("sender", "name email")
    .sort({ createdAt: 1 })
    .limit(500);

  res.json({ messages });
});

module.exports = { getRoomMessages };
