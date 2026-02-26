const path = require("path");
const UploadedFile = require("../models/UploadedFile");
const asyncHandler = require("../utils/asyncHandler");

const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  const roomId = req.params.roomId.toUpperCase();
  const baseUrl = `${req.protocol}://${req.get("host")}`;
  const url = `${baseUrl}/uploads/${path.basename(req.file.filename)}`;

  const saved = await UploadedFile.create({
    roomId,
    uploadedBy: req.user._id,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    url
  });

  res.status(201).json({
    message: "File uploaded",
    file: {
      id: saved._id,
      roomId: saved.roomId,
      originalName: saved.originalName,
      mimeType: saved.mimeType,
      size: saved.size,
      url: saved.url,
      uploadedAt: saved.createdAt
    }
  });
});

module.exports = { uploadFile };
