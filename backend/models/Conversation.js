const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    validate: {
      validator: function(participants) {
        return participants && participants.length === 2;
      },
      message: 'A conversation must have exactly two participants'
    }
  }],
  lastMessage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  lastActivity: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index to ensure each pair of users has only one conversation
conversationSchema.index({ participants: 1 }, { unique: true });

// Static method to find or create a conversation between two users
conversationSchema.statics.findOrCreate = async function(user1Id, user2Id) {
  // Validate input
  if (!user1Id || !user2Id) {
    throw new Error('Both user IDs are required to create a conversation');
  }

  // Sort participant IDs to ensure consistency
  const sortedParticipants = [user1Id, user2Id].sort();

  let conversation = await this.findOne({
    participants: { $all: sortedParticipants }
  }).populate('lastMessage');

  if (!conversation) {
    try {
      conversation = await this.create({
        participants: sortedParticipants
      });
    } catch (error) {
      if (error.name === 'ValidationError') {
        throw new Error(`Failed to create conversation: ${error.message}`);
      }
      throw error;
    }
  }
  
  return conversation;
};

module.exports = mongoose.model('Conversation', conversationSchema);