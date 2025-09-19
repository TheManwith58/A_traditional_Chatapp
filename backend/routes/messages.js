const express = require('express');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');

const router = express.Router();

// Get all conversations for the authenticated user
router.get('/conversations', async (req, res) => {
  try {
    const userId = req.userId;
    
    const conversations = await Conversation.find({
      participants: userId
    })
    .populate('participants', 'username email isOnline lastSeen')
    .populate('lastMessage')
    .sort({ lastActivity: -1 });
    
    res.json(conversations);
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get messages for a specific conversation
router.get('/conversations/:conversationId/messages', async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    
    // Check if user is part of the conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.includes(req.userId)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const messages = await Message.getMessages(conversationId, parseInt(page), parseInt(limit));
    
    res.json(messages);
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get or create a conversation with a specific user
router.get('/conversation/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.userId;
    
    // Check if the target user exists
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Find or create conversation
    const conversation = await Conversation.findOrCreate(currentUserId, userId);
    
    // Populate the conversation data
    await conversation.populate('participants', 'username email isOnline lastSeen');
    await conversation.populate('lastMessage');
    
    res.json(conversation);
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Mark messages as read
router.patch('/messages/read', async (req, res) => {
  try {
    const { messageIds, conversationId } = req.body;
    const userId = req.userId;
    
    if (messageIds && messageIds.length > 0) {
      // Mark specific messages as read
      await Message.updateMany(
        { 
          _id: { $in: messageIds },
          sender: { $ne: userId }, // Only mark others' messages as read
          read: false 
        },
        { $set: { read: true, readAt: new Date() } }
      );
    } else if (conversationId) {
      // Mark all unread messages in conversation as read
      await Message.updateMany(
        { 
          conversation: conversationId,
          sender: { $ne: userId },
          read: false 
        },
        { $set: { read: true, readAt: new Date() } }
      );
    } else {
      return res.status(400).json({ message: 'Message IDs or conversation ID required' });
    }
    
    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    console.error('Mark messages as read error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;