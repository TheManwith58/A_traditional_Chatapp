import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { userAPI, messageAPI } from '../services/api';
import UserListItem from '../components/Chat/UserListItem';
import { socket } from '../services/socket';

const UserListScreen = ({ navigation }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [conversations, setConversations] = useState({});
  const { user: currentUser } = useAuth();

  useEffect(() => {
    loadUsers();
    setupSocketListeners();

    return () => {
      socket.off('user:online');
      socket.off('user:offline');
    };
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const [usersResponse, conversationsResponse] = await Promise.all([
        userAPI.getAll(),
        messageAPI.getConversations(),
      ]);

      setUsers(usersResponse.data);

      // Create a map of conversations with the other user's ID as key
      const conversationsMap = {};
      conversationsResponse.data.forEach(conv => {
        const otherParticipant = conv.participants.find(
          p => p._id !== currentUser.id
        );
        if (otherParticipant) {
          conversationsMap[otherParticipant._id] = {
            lastMessage: conv.lastMessage,
            conversationId: conv._id,
          };
        }
      });

      setConversations(conversationsMap);
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const setupSocketListeners = () => {
    socket.on('user:online', (data) => {
      setUsers(prevUsers =>
        prevUsers.map(user =>
          user._id === data.userId ? { ...user, isOnline: true } : user
        )
      );
    });

    socket.on('user:offline', (data) => {
      setUsers(prevUsers =>
        prevUsers.map(user =>
          user._id === data.userId
            ? { ...user, isOnline: false, lastSeen: new Date() }
            : user
        )
      );
    });
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadUsers();
  };

  const handleUserPress = (user) => {
    navigation.navigate('Chat', {
      recipientId: user._id,
      userName: user.username,
    });
  };

  const renderUserItem = ({ item }) => {
    const conversation = conversations[item._id] || {};
    
    return (
      <UserListItem
        user={item}
        onPress={handleUserPress}
        lastMessage={conversation.lastMessage}
      />
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#0084ff" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={users}
        renderItem={renderUserItem}
        keyExtractor={item => item._id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#0084ff']}
          />
        }
        ListEmptyComponent={
          <View style={styles.centerContainer}>
            <Text>No users found</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
});

export default UserListScreen;