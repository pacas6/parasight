import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as Feather from 'react-native-feather';

const CHAT_MESSAGES = {
  telheiras: [
    { id: '1', author: 'Caçador 1', text: 'Monstro avistado perto do centro comercial.', isOwn: false },
    { id: '2', author: 'Você', text: 'Atenção, mantenham-se em grupo.', isOwn: true },
    { id: '3', author: 'Caçador 2', text: 'Confirmação, vi o mesmo perto da estação.', isOwn: false },
  ],
  campo_grande: [
    { id: '1', author: 'Você', text: 'Atividade estranha no jardim do Campo Grande.', isOwn: true },
  ],
  amadora: [
    { id: '1', author: 'Caçador local', text: 'Alerta de monstro na zona da Reboleira.', isOwn: false },
  ],
  odivelas: [
    { id: '1', author: 'Você', text: 'Avistamento perto da estação de Odivelas.', isOwn: true },
  ],
};

const ChatDetailScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { chatId, title } = route.params || {};

  const initialMessages = useMemo(() => CHAT_MESSAGES[chatId] || [], [chatId]);
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState('');

  const handleGoBack = () => {
    navigation.goBack();
  };

  const handleSend = () => {
    if (!input.trim()) return;
    const newMessage = {
      id: `${Date.now()}`,
      author: 'Você',
      text: input.trim(),
      isOwn: true,
    };
    setMessages((prev) => [...prev, newMessage]);
    setInput('');
  };

  const renderMessage = ({ item }) => {
    const isOwn = item.isOwn;
    return (
      <View style={[styles.messageRow, isOwn ? styles.messageRowOwn : styles.messageRowOther]}>
        <View style={[styles.messageBubble, isOwn ? styles.messageBubbleOwn : styles.messageBubbleOther]}>
          {!isOwn && <Text style={styles.messageAuthor}>{item.author}</Text>}
          <Text style={styles.messageText}>{item.text}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
          <Feather.ChevronLeft width={24} height={24} color="#111" />
        </TouchableOpacity>
        <View style={styles.headerTextContainer}>
          <Text style={styles.title}>{title || 'Chat'}</Text>
          <Text style={styles.subtitle}>Comunidade · alertas em tempo real</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.body}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
      >
        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesContainer}
          renderItem={renderMessage}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Ainda não há alertas nesta zona. Seja o primeiro a avisar!</Text>
            </View>
          }
        />

        <View style={styles.inputContainer}>
          <TouchableOpacity style={styles.attachButton}>
            <Feather.AlertTriangle width={20} height={20} color="#888" />
          </TouchableOpacity>
          <TextInput
            style={styles.input}
            placeholder="Escrever alerta de monstro..."
            placeholderTextColor="#777"
            value={input}
            onChangeText={setInput}
            multiline
          />
          <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
            <Feather.Send width={20} height={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e0e0e5',
  },
  backButton: {
    paddingRight: 8,
    paddingVertical: 4,
  },
  headerTextContainer: {
    marginLeft: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111',
  },
  subtitle: {
    fontSize: 12,
    color: '#777',
    marginTop: 2,
  },
  body: {
    flex: 1,
    backgroundColor: '#f5f5fa',
  },
  messagesContainer: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 8,
  },
  messageRow: {
    marginBottom: 8,
    flexDirection: 'row',
  },
  messageRowOwn: {
    justifyContent: 'flex-end',
  },
  messageRowOther: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    maxWidth: '80%',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  messageBubbleOwn: {
    backgroundColor: '#3d7cff',
    borderBottomRightRadius: 4,
  },
  messageBubbleOther: {
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#e0e0e5',
  },
  messageAuthor: {
    color: '#888',
    fontSize: 11,
    marginBottom: 2,
  },
  messageText: {
    color: '#111',
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    color: '#777',
    textAlign: 'center',
    fontSize: 14,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e0e0e5',
    backgroundColor: '#ffffff',
  },
  attachButton: {
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  input: {
    flex: 1,
    maxHeight: 90,
    borderRadius: 18,
    backgroundColor: '#f0f0f5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: '#fff',
    marginHorizontal: 6,
    fontSize: 14,
  },
  sendButton: {
    backgroundColor: '#3d7cff',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
});

export default ChatDetailScreen;
