const express = require("express");
const { getSession, saveSession } = require("../controllers/whiteboardController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);
router.get("/:roomId", getSession);
router.put("/:roomId", saveSession);

module.exports = router;
