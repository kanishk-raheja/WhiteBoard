const express = require("express");
const {
  createRoom,
  joinRoom,
  getRoom,
  getMyRooms,
  leaveRoom
} = require("../controllers/roomController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);
router.get("/", getMyRooms);
router.post("/", createRoom);
router.post("/join/:roomId", joinRoom);
router.get("/:roomId", getRoom);
router.post("/leave/:roomId", leaveRoom);

module.exports = router;
