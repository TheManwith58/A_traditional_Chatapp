import React from 'react';
import { FlatList, StyleSheet } from 'react-native';
import MessageItem from './MessageItem';

const MessageList = ({ messages, currentUserId, listRef, onContentSizeChange, onLayout }) => {
  const renderMessage = ({ item }) => {
    const isMyMessage = item.sender._id === currentUserId;
    
    return (
      <MessageItem
        message={item}
        isMyMessage={isMyMessage}
      />
    );
  };

  return (
    <FlatList
      ref={listRef}
      data={messages}
      renderItem={renderMessage}
      keyExtractor={item => item._id}
      onContentSizeChange={onContentSizeChange}
      onLayout={onLayout}
      style={styles.list}
      contentContainerStyle={styles.contentContainer}
    />
  );
};

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  contentContainer: {
    padding: 10,
  },
});

export default MessageList;