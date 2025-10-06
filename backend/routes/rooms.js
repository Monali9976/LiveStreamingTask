const express = require('express');
const router = express.Router();
const Chat = require('../models/Chat');
const Participant = require('../models/Participant');

router.get('/:roomId/chats', async (req, res) => {
  const { roomId } = req.params;
  const chats = await Chat.find({ roomId }).sort({ timestamp: 1 }).limit(100);
  res.json(chats);
});

router.get('/:roomId/participants', async (req, res) => {
  const { roomId } = req.params;
  const parts = await Participant.find({ roomId }).sort({ joinedAt: 1 }).limit(200);
  res.json(parts);
});

module.exports = router;
