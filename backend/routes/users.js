const express = require('express');
const User = require('../models/User');

const router = express.Router();

// Get all users (excluding the current user)
router.get('/', async (req, res) => {
  try {
    const currentUserId = req.userId;
    
    const users = await User.find({
      _id: { $ne: currentUserId }
    }).select('-password');
    
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get a specific user
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;