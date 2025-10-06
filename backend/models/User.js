const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const UserSchema = new mongoose.Schema({
  username: { type: String, unique: true },
  passwordHash: String,
  createdAt: { type: Date, default: Date.now }
});
UserSchema.methods.verify = function(password){ return bcrypt.compareSync(password, this.passwordHash); }
module.exports = mongoose.model('User', UserSchema);
