const express = require("express");
const { getRoomMessages } = require("../controllers/chatController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);
router.get("/:roomId", getRoomMessages);

module.exports = router;
