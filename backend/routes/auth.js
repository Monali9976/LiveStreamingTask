const express = require('express');
const router = express.Router();
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

router.post('/signup', async (req, res) => {
  const { username, password } = req.body;
  const existing = await User.findOne({ username });
  if(existing) return res.status(400).json({ error: 'User exists' });
  const hash = bcrypt.hashSync(password, 8);
  const user = await User.create({ username, passwordHash: hash });
  const token = jwt.sign({ id: user._id, username: user.username }, process.env.JWT_SECRET || 'secret');
  res.json({ token, username: user.username });
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ username });
  if(!user) return res.status(400).json({ error: 'Invalid credentials' });
  const ok = user.verify(password);
  if(!ok) return res.status(400).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ id: user._id, username: user.username }, process.env.JWT_SECRET || 'secret');
  res.json({ token, username: user.username });
});

module.exports = router;
