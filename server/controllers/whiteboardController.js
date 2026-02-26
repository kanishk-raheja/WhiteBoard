const WhiteboardSession = require("../models/WhiteboardSession");
const asyncHandler = require("../utils/asyncHandler");

const getSession = asyncHandler(async (req, res) => {
  const roomId = req.params.roomId.toUpperCase();
  const session = await WhiteboardSession.findOne({ roomId });

  if (!session) {
    return res.json({
      roomId,
      strokes: [],
      undoneStrokes: []
    });
  }

  res.json({
    roomId: session.roomId,
    strokes: session.strokes,
    undoneStrokes: session.undoneStrokes,
    updatedAt: session.updatedAt
  });
});

const saveSession = asyncHandler(async (req, res) => {
  const roomId = req.params.roomId.toUpperCase();
  const { strokes = [], undoneStrokes = [] } = req.body;

  const session = await WhiteboardSession.findOneAndUpdate(
    { roomId },
    { roomId, strokes, undoneStrokes, updatedBy: req.user._id },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.json({
    message: "Whiteboard session saved",
    session: {
      roomId: session.roomId,
      updatedAt: session.updatedAt
    }
  });
});

module.exports = { getSession, saveSession };
