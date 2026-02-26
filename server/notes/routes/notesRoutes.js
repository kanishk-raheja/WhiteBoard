const express = require("express");
const { body, param } = require("express-validator");
const { protect } = require("../../middleware/authMiddleware");
const validate = require("../../middleware/validateMiddleware");
const {
  getNotesDocument,
  getActivityLogs,
  getPermissions,
  updatePermission,
  setDocumentLock,
  restoreVersion
} = require("../controllers/notesController");

const router = express.Router();

router.use(protect);

router.get("/:roomId/document", [param("roomId").notEmpty()], validate, getNotesDocument);
router.get("/:roomId/activity", [param("roomId").notEmpty()], validate, getActivityLogs);
router.get("/:roomId/permissions", [param("roomId").notEmpty()], validate, getPermissions);

router.patch(
  "/:roomId/permissions/:userId",
  [
    param("roomId").notEmpty(),
    param("userId").notEmpty(),
    body("role").isIn(["view_only", "can_edit"]).withMessage("role must be view_only or can_edit")
  ],
  validate,
  updatePermission
);

router.patch(
  "/:roomId/lock",
  [param("roomId").notEmpty(), body("isLocked").isBoolean().withMessage("isLocked must be boolean")],
  validate,
  setDocumentLock
);

router.post("/:roomId/restore/:logId", [param("roomId").notEmpty(), param("logId").isMongoId()], validate, restoreVersion);

module.exports = router;
