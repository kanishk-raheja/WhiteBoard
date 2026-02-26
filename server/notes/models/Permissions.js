const mongoose = require("mongoose");

const permissionsSchema = new mongoose.Schema(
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
    role: {
      type: String,
      enum: ["view_only", "can_edit"],
      default: "can_edit"
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  },
  { timestamps: true }
);

permissionsSchema.index({ roomId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model("Permissions", permissionsSchema);
