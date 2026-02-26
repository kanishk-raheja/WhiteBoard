const mongoose = require("mongoose");

const noteOperationLogSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      index: true,
      uppercase: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    actionType: {
      type: String,
      required: true,
      trim: true
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("NoteOperationLog", noteOperationLogSchema);
