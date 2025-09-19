import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const MessageItem = ({ message, isMyMessage }) => {
  return (
    <View style={[
      styles.container,
      isMyMessage ? styles.myMessage : styles.theirMessage
    ]}>
      <Text style={styles.messageText}>{message.content}</Text>
      <View style={styles.footer}>
        <Text style={styles.timeText}>
          {new Date(message.createdAt).toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </Text>
        {isMyMessage && (
          <Text style={styles.statusText}>
            {message.read ? 'Read' : message.delivered ? 'Delivered' : 'Sent'}
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 12,
    borderRadius: 18,
    marginBottom: 10,
    maxWidth: '80%',
  },
  myMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#0084ff',
    borderBottomRightRadius: 4,
  },
  theirMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#f0f0f0',
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    color: '#000',
    marginBottom: 4,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 12,
    color: '#666',
    marginRight: 5,
  },
  statusText: {
    fontSize: 10,
    color: '#666',
    fontStyle: 'italic',
  },
});

// For my messages, we want white text
StyleSheet.flatten(styles.myMessage).messageText = {
  fontSize: 16,
  color: '#fff',
  marginBottom: 4,
};

StyleSheet.flatten(styles.myMessage).timeText = {
  fontSize: 12,
  color: 'rgba(255, 255, 255, 0.7)',
  marginRight: 5,
};

StyleSheet.flatten(styles.myMessage).statusText = {
  fontSize: 10,
  color: 'rgba(255, 255, 255, 0.7)',
  fontStyle: 'italic',
};

export default MessageItem;