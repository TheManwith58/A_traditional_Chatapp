import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { socket } from '../services/socket';
import { messageAPI } from '../services/api';
import MessageList from '../components/Chat/MessageList';
import InputBox from '../components/Chat/InputBox';
import TypingIndicator from '../components/Chat/TypingIndicator';

const ChatScreen = ({ route }) => {
  const { user: currentUser } = useAuth();
  const { recipientId, userName } = route.params;
  
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUser, setTypingUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const flatListRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    loadMessages();
    setupSocketListeners();

    return () => {
      cleanupSocketListeners();
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [recipientId]);

  const loadMessages = async () => {
    try {
      setLoading(true);
      // First get or create the conversation
      const conversationResponse = await messageAPI.getConversation(recipientId);
      const conversationId = conversationResponse.data._id;
      
      // Then get the messages for this conversation
      const messagesResponse = await messageAPI.getMessages(conversationId);
      setMessages(messagesResponse.data);
      
      // Mark messages as read
      await messageAPI.markAsRead(null, conversationId);
    } catch (error) {
      console.error('Error loading messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupSocketListeners = () => {
    socket.on('message:new', (message) => {
      if (message.sender._id === recipientId) {
        setMessages(prev => [...prev, message]);
        scrollToBottom();
        
        // Mark message as read
        socket.emit('message:read', {
          conversationId: message.conversation,
          senderId: message.sender._id
        });
      }
    });

    socket.on('message:delivered', (data) => {
      setMessages(prev =>
        prev.map(msg =>
          msg._id === data.messageId ? { ...msg, delivered: true } : msg
        )
      );
    });

    socket.on('message:read', (data) => {
      setMessages(prev =>
        prev.map(msg =>
          msg.conversation === data.conversationId && 
          msg.sender._id === currentUser.id
            ? { ...msg, read: true }
            : msg
        )
      );
    });

    socket.on('typing:start', (data) => {
      if (data.senderId === recipientId) {
        setIsTyping(true);
        setTypingUser(data.senderName || userName);
      }
    });

    socket.on('typing:stop', (data) => {
      if (data.senderId === recipientId) {
        setIsTyping(false);
      }
    });
  };

  const cleanupSocketListeners = () => {
    socket.off('message:new');
    socket.off('message:delivered');
    socket.off('message:read');
    socket.off('typing:start');
    socket.off('typing:stop');
  };

  const handleSendMessage = (messageText) => {
    socket.emit('message:send', {
      recipientId,
      content: messageText
    });
  };

  const handleTypingStart = () => {
    socket.emit('typing:start', { recipientId });
    
    // Clear previous timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // Set new timeout to stop typing indicator
    typingTimeoutRef.current = setTimeout(() => {
      handleTypingStop();
    }, 3000);
  };

  const handleTypingStop = () => {
    socket.emit('typing:stop', { recipientId });
  };

  const scrollToBottom = () => {
    if (flatListRef.current && messages.length > 0) {
      flatListRef.current.scrollToEnd({ animated: true });
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      <View style={styles.messagesContainer}>
        <MessageList
          messages={messages}
          currentUserId={currentUser.id}
          listRef={flatListRef}
          onContentSizeChange={scrollToBottom}
          onLayout={scrollToBottom}
        />
        
        {isTyping && (
          <TypingIndicator userName={typingUser} />
        )}
      </View>
      
      <InputBox
        onSendMessage={handleSendMessage}
        onTypingStart={handleTypingStart}
        onTypingStop={handleTypingStop}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  messagesContainer: {
    flex: 1,
  },
});

export default ChatScreen;