const mongoose = require("mongoose");

const noteDocumentSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      uppercase: true
    },
    content: {
      type: mongoose.Schema.Types.Mixed,
      default: { blocks: [] }
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    lastUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    isLocked: {
      type: Boolean,
      default: false
    },
    undoStack: {
      type: [mongoose.Schema.Types.Mixed],
      default: []
    },
    redoStack: {
      type: [mongoose.Schema.Types.Mixed],
      default: []
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("NoteDocument", noteDocumentSchema);
