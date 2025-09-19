import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const TypingIndicator = ({ userName }) => {
  return (
    <View style={styles.container}>
      <View style={styles.indicator}>
        <View style={styles.dot} />
        <View style={styles.dot} />
        <View style={styles.dot} />
      </View>
      <Text style={styles.text}>{userName} is typing...</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    marginBottom: 10,
  },
  indicator: {
    flexDirection: 'row',
    marginRight: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#999',
    marginHorizontal: 2,
  },
  text: {
    color: '#666',
    fontSize: 14,
    fontStyle: 'italic',
  },
});

export default TypingIndicator;