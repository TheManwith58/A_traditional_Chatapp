require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const connectDB = require('./config/database');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const messageRoutes = require('./routes/messages');
const User = require('./models/User');
const Conversation = require('./models/Conversation');
const Message = require('./models/Message');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: true, // Match Express CORS settings
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Check required environment variables
const requiredEnvVars = ['JWT_SECRET', 'MONGODB_URI'];
requiredEnvVars.forEach(envVar => {
  if (!process.env[envVar]) {
    console.error(`Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
});

// Connect to database
connectDB();

// Middleware
app.use(cors({
  origin: true, // Allow all origins in development
  credentials: true
}));
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/messages', messageRoutes);

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    // Simple database query to verify connection
    const userCount = await User.countDocuments();

    res.json({
      message: 'Chat API Server is running!',
      timestamp: new Date().toISOString(),
      database: 'Connected',
      userCount: userCount
    });
  } catch (error) {
    res.status(500).json({
      message: 'Server error',
      database: 'Disconnected',
      error: error.message
    });
  }
});

// Socket.IO authentication middleware
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);

    if (!user) {
      return next(new Error('Authentication error: User not found'));
    }

    // Update user's online status and socket ID
    user.isOnline = true;
    user.socketId = socket.id;
    await user.save();

    socket.userId = user._id.toString();
    socket.user = user;

    next();
  } catch (error) {
    console.log('Socket authentication error:', error);
    next(new Error('Authentication error'));
  }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  // Verify the socket has user information
  if (!socket.userId || !socket.user) {
    console.error('Socket connected without proper authentication');
    socket.disconnect();
    return;
  }

  console.log('User connected:', socket.userId, socket.id);

  // Add error handling for the connection
  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });

  // Join user to their own room for private messaging
  socket.join(socket.userId);

  // Notify others that this user is online
  socket.broadcast.emit('user:online', { userId: socket.userId });

  // Handle sending messages
  socket.on('message:send', async (data) => {
    try {
      const { recipientId, content } = data;

      // Validate recipient ID
      if (!recipientId || !mongoose.Types.ObjectId.isValid(recipientId)) {
        return socket.emit('error', { message: 'Invalid recipient ID' });
      }

      // Check if recipient exists
      const recipient = await User.findById(recipientId);
      if (!recipient) {
        return socket.emit('error', { message: 'Recipient not found' });
      }

      // Check if trying to send message to yourself
      if (recipientId === socket.userId) {
        return socket.emit('error', { message: 'Cannot send message to yourself' });
      }

      // Find or create conversation
      const conversation = await Conversation.findOrCreate(socket.userId, recipientId);

      // Create and save message
      const message = new Message({
        conversation: conversation._id,
        sender: socket.userId,
        content
      });

      await message.save();

      // Update conversation's last message and activity
      conversation.lastMessage = message._id;
      conversation.lastActivity = new Date();
      await conversation.save();

      // Populate message with sender info
      await message.populate('sender', 'username');

      // Emit to recipient
      socket.to(recipientId).emit('message:new', message);

      // Send delivery receipt to sender
      socket.emit('message:delivered', {
        messageId: message._id,
        conversationId: conversation._id
      });
    } catch (error) {
      console.error('Message send error:', error);
      socket.emit('error', { message: 'Failed to send message: ' + error.message });
    }
  });

  // Handle typing indicators
  socket.on('typing:start', (data) => {
    socket.to(data.recipientId).emit('typing:start', {
      senderId: socket.userId,
      senderName: socket.user.username
    });
  });

  socket.on('typing:stop', (data) => {
    socket.to(data.recipientId).emit('typing:stop', { senderId: socket.userId });
  });

  // Handle message read receipts
  socket.on('message:read', async (data) => {
    try {
      const { conversationId } = data;

      // Mark messages as read
      await Message.updateMany(
        {
          conversation: conversationId,
          sender: { $ne: socket.userId },
          read: false
        },
        { $set: { read: true, readAt: new Date() } }
      );

      // Notify sender that messages were read
      const conversation = await Conversation.findById(conversationId);
      const recipientId = conversation.participants.find(
        id => id.toString() !== socket.userId
      );

      socket.to(recipientId.toString()).emit('message:read', {
        conversationId,
        readerId: socket.userId
      });
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  });

  // Handle disconnect
  socket.on('disconnect', async () => {
    console.log('User disconnected:', socket.userId, socket.id);

    try {
      // Update user's online status
      const user = await User.findById(socket.userId);
      if (user) {
        user.isOnline = false;
        user.lastSeen = new Date();
        user.socketId = null;
        await user.save();
      }

      // Notify others that this user is offline
      socket.broadcast.emit('user:offline', { userId: socket.userId });
    } catch (error) {
      console.error('Error handling disconnect:', error);
    }
  });
});

// Handle 404 errors
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ message: 'Server error', error: error.message });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});