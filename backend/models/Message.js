const express = require('express');
const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');

const router = express.Router();

// Get or create a conversation with a specific user
router.get('/conversation/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.userId;

    // Validate user IDs
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: 'Invalid user ID format' });
    }

    if (!mongoose.Types.ObjectId.isValid(currentUserId)) {
      return res.status(400).json({ message: 'Invalid current user ID' });
    }

    // Check if the target user exists
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if trying to create a conversation with yourself
    if (userId === currentUserId) {
      return res.status(400).json({ message: 'Cannot create a conversation with yourself' });
    }

    // Find or create conversation
    const conversation = await Conversation.findOrCreate(currentUserId, userId);

    // Populate the conversation data
    await conversation.populate('participants', 'username email isOnline lastSeen');
    await conversation.populate('lastMessage');

    res.json(conversation);
  } catch (error) {
    console.error('Get conversation error:', error);

    if (error.message.includes('Both user IDs are required') ||
        error.message.includes('Failed to create conversation')) {
      return res.status(400).json({ message: error.message });
    }

    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Other routes remain the same...