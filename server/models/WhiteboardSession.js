const mongoose = require("mongoose");

const whiteboardSessionSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    strokes: {
      type: [mongoose.Schema.Types.Mixed],
      default: []
    },
    undoneStrokes: {
      type: [mongoose.Schema.Types.Mixed],
      default: []
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("WhiteboardSession", whiteboardSessionSchema);
