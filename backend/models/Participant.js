const mongoose = require('mongoose');
const ParticipantSchema = new mongoose.Schema({
  roomId: String,
  username: String,
  socketId: String,
  joinedAt: Date,
  leftAt: Date
});
module.exports = mongoose.model('Participant', ParticipantSchema);
