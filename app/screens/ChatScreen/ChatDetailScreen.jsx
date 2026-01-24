import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import * as Feather from 'react-native-feather';
import { COLORS } from '../../theme/colors';
import { useAuth } from '../../contexts/AuthContext';
import { apiGetZoneMessages, apiSendZoneMessage, apiSubscribeToZone } from '../../api/zones';

const ChatDetailScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { user, grantXp } = useAuth();

  const { zoneId, chatId, title, zone } = route.params || {};
  const resolvedZoneId = zoneId || chatId;
  const isGlobal = resolvedZoneId === 'global';

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [input, setInput] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);

  const subscribers = useMemo(
    () => (Array.isArray(zone?.subscribers) ? zone.subscribers : []),
    [zone?.subscribers]
  );

  const subscribedInitially = useMemo(() => {
    const subs = zone?.subscribers || [];
    if (!user?.id || !Array.isArray(subs)) return false;
    return subs.some((u) => String(u?.id) === String(user.id));
  }, [user?.id, zone?.subscribers]);
  const [subscribed, setSubscribed] = useState(subscribedInitially);

  useEffect(() => {
    setSubscribed(subscribedInitially);
  }, [subscribedInitially]);

  const normalizeMessages = useCallback((data) => {
    const rawList = Array.isArray(data) ? data : (data?.messages || data?.data || []);
    const list = Array.isArray(rawList) ? rawList : [];
    return list
      .map((m, idx) => {
        const rawId = m?.id ?? m?._id ?? m?.messageId ?? m?.uuid;
        const createdAt = m?.createdAt ?? m?.timestamp ?? m?.created_at;
        const authorId =
          m?.sender?.id ??
          m?.userId ??
          m?.user?.id ??
          m?.authorId ??
          m?.author?.id;
        const authorName =
          m?.sender?.username ??
          m?.user?.username ??
          m?.author?.username ??
          m?.username ??
          m?.author ??
          '—';
        const text = m?.content ?? m?.message ?? m?.text ?? '';

        return {
          id: String(rawId ?? `${createdAt ?? ''}-${idx}`),
          author: String(authorName || '—'),
          text: String(text || ''),
          createdAt: createdAt ? String(createdAt) : '',
          isOwn: user?.id ? String(authorId) === String(user.id) : false,
        };
      })
      .filter((m) => m.text.trim().length > 0);
  }, [user?.id]);

  const loadMessages = useCallback(async () => {
    if (!resolvedZoneId || isGlobal) return;
    setError('');
    setLoading(true);
    try {
      const data = await apiGetZoneMessages({ zoneId: resolvedZoneId, userId: user?.id });
      setMessages(normalizeMessages(data));
    } catch (e) {
      setError(e?.message || 'Não foi possível carregar as mensagens.');
    } finally {
      setLoading(false);
    }
  }, [normalizeMessages, resolvedZoneId, user?.id, isGlobal]);

  useEffect(() => {
    setMessages([]);
    loadMessages();
  }, [loadMessages]);

  useFocusEffect(
    useCallback(() => {
      loadMessages();
    }, [loadMessages])
  );

  const handleGoBack = () => {
    navigation.goBack();
  };

  const handleSubscribe = useCallback(async () => {
    if (!user?.id) {
      setError('Inicia sessão para subscrever.');
      return;
    }
    if (!resolvedZoneId || isGlobal) return;
    setError('');
    setSubscribing(true);
    try {
      await apiSubscribeToZone({ zoneId: resolvedZoneId, userId: user.id });
      setSubscribed(true);
    } catch (e) {
      setError(e?.message || 'Não foi possível subscrever.');
    } finally {
      setSubscribing(false);
    }
  }, [resolvedZoneId, user?.id]);

  const handleSend = async () => {
    if (!input.trim()) return;
    if (!resolvedZoneId || isGlobal) {
      setError('Chat global ainda não está disponível.');
      return;
    }
    if (!user?.id || String(user.id).trim().length === 0) {
      setError('Inicia sessão novamente (userId em falta).');
      return;
    }

    setError('');
    const text = input.trim();
    const optimistic = {
      id: `local-${Date.now()}`,
      author: 'Você',
      text,
      createdAt: new Date().toISOString(),
      isOwn: true,
    };
    setMessages((prev) => [...prev, optimistic]);
    setInput('');

    try {
      const created = await apiSendZoneMessage({ zoneId: resolvedZoneId, userId: user.id, message: text });
      const normalized = normalizeMessages(created);
      if (normalized.length > 0) {
        setMessages((prev) => [...prev.filter((m) => m.id !== optimistic.id), ...normalized]);
      } else {
        loadMessages();
      }

      // Pequena recompensa de XP ao participar no chat em modo demo
      if (typeof grantXp === 'function') {
        grantXp(5);
      }
    } catch (e) {
      setError(e?.message || 'Não foi possível enviar a mensagem.');
    }
  };

  const handleCreateReport = () => {
    navigation.navigate('ReportCreate', {
      origin: 'chat',
      zoneId: resolvedZoneId,
      zoneName: title || zone?.name || '',
      zone,
    });
  };

  const renderMessage = ({ item }) => {
    const isOwn = item.isOwn;
    return (
      <View style={[styles.messageRow, isOwn ? styles.messageRowOwn : styles.messageRowOther]}>
        <View style={[styles.messageBubble, isOwn ? styles.messageBubbleOwn : styles.messageBubbleOther]}>
          {!isOwn && <Text style={styles.messageAuthor}>{item.author}</Text>}
          <Text style={[styles.messageText, isOwn ? styles.messageTextOwn : null]}>{item.text}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
          <Feather.ChevronLeft width={24} height={24} color={COLORS.text} />
        </TouchableOpacity>
        <View style={styles.headerTextContainer}>
          <Text style={styles.title}>{title || zone?.name || 'Chat'}</Text>
          <Text style={styles.subtitle}>
            {isGlobal
              ? 'Em breve'
              : `${subscribers.length} membro${subscribers.length === 1 ? '' : 's'} · alertas em tempo real`}
          </Text>
        </View>

        {!isGlobal ? (
          <TouchableOpacity style={styles.headerIconButton} onPress={() => setMembersOpen(true)}>
            <Feather.Users width={18} height={18} color={COLORS.text} />
          </TouchableOpacity>
        ) : null}

        {!isGlobal && !subscribed ? (
          <TouchableOpacity
            style={[styles.headerAction, (!user?.id || subscribing) && styles.headerActionDisabled]}
            onPress={handleSubscribe}
            disabled={!user?.id || subscribing}
          >
            <Text style={styles.headerActionText}>{subscribing ? '…' : 'Subscrever'}</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <Modal
        transparent
        visible={membersOpen}
        animationType="fade"
        onRequestClose={() => setMembersOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Membros</Text>
              <TouchableOpacity onPress={() => setMembersOpen(false)} style={styles.modalClose}>
                <Feather.X width={18} height={18} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            {subscribers.length === 0 ? (
              <Text style={styles.modalEmpty}>Ainda não há subscritores nesta zona.</Text>
            ) : (
              <FlatList
                data={subscribers}
                keyExtractor={(item, idx) => String(item?.id ?? idx)}
                renderItem={({ item }) => (
                  <View style={styles.memberRow}>
                    <View style={styles.memberAvatar}>
                      <Text style={styles.memberAvatarText}>{String(item?.username || '?').charAt(0).toUpperCase()}</Text>
                    </View>
                    <View style={styles.memberText}>
                      <Text style={styles.memberName}>{item?.username || '—'}</Text>
                      {item?.email ? <Text style={styles.memberMeta}>{item.email}</Text> : null}
                    </View>
                  </View>
                )}
                ItemSeparatorComponent={() => <View style={styles.memberSeparator} />}
              />
            )}
          </View>
        </View>
      </Modal>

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
          ListHeaderComponent={
            <>
              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}
              {loading ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator color={COLORS.accent} />
                  <Text style={styles.loadingText}>A carregar mensagens…</Text>
                </View>
              ) : null}
              {isGlobal ? (
                <View style={styles.infoBox}>
                  <Text style={styles.infoText}>O chat global vai chegar numa próxima versão.</Text>
                </View>
              ) : null}
            </>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Ainda não há alertas nesta zona. Seja o primeiro a avisar!</Text>
            </View>
          }
        />

        <View style={styles.inputContainer}>
          <TouchableOpacity style={styles.attachButton} onPress={handleCreateReport} disabled={isGlobal}>
            <Feather.AlertTriangle width={20} height={20} color={COLORS.mutedText} />
          </TouchableOpacity>
          <TextInput
            style={styles.input}
            placeholder="Escrever alerta de monstro..."
            placeholderTextColor={COLORS.placeholder}
            value={input}
            onChangeText={setInput}
            multiline
            editable={!isGlobal}
          />
          <TouchableOpacity style={styles.sendButton} onPress={handleSend} disabled={isGlobal}>
            <Feather.Send width={20} height={20} color={COLORS.ink} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: COLORS.bg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    paddingRight: 8,
    paddingVertical: 4,
  },
  headerTextContainer: {
    marginLeft: 4,
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.mutedText,
    marginTop: 2,
  },
  body: {
    flex: 1,
    backgroundColor: COLORS.bg,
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
    backgroundColor: COLORS.accent,
    borderBottomRightRadius: 4,
  },
  messageBubbleOther: {
    backgroundColor: COLORS.surface,
    borderBottomLeftRadius: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  messageAuthor: {
    color: COLORS.mutedText,
    fontSize: 11,
    marginBottom: 2,
  },
  messageText: {
    color: COLORS.text,
    fontSize: 14,
  },
  messageTextOwn: {
    color: COLORS.ink,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    color: COLORS.mutedText,
    textAlign: 'center',
    fontSize: 14,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  headerAction: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  headerActionDisabled: {
    opacity: 0.6,
  },
  headerActionText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },
  headerIconButton: {
    padding: 10,
    marginRight: 8,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  errorBox: {
    padding: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 70, 70, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 70, 70, 0.20)',
    marginBottom: 10,
  },
  errorText: {
    color: COLORS.mutedText,
    fontSize: 13,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 6,
    paddingVertical: 10,
  },
  loadingText: {
    color: COLORS.mutedText,
    fontSize: 13,
  },
  infoBox: {
    padding: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(243, 255, 241, 0.06)',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  infoText: {
    color: COLORS.mutedText,
    fontSize: 13,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    width: '100%',
    maxHeight: '75%',
    borderRadius: 18,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  modalClose: {
    padding: 8,
  },
  modalEmpty: {
    color: COLORS.mutedText,
    padding: 16,
    textAlign: 'center',
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  memberAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  memberAvatarText: {
    color: COLORS.text,
    fontWeight: '900',
  },
  memberText: {
    flex: 1,
  },
  memberName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  memberMeta: {
    color: COLORS.mutedText,
    fontSize: 12,
    marginTop: 2,
  },
  memberSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.border,
    marginLeft: 62,
  },
  attachButton: {
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  input: {
    flex: 1,
    maxHeight: 90,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: COLORS.text,
    marginHorizontal: 6,
    fontSize: 14,
  },
  sendButton: {
    backgroundColor: COLORS.accent,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
});

export default ChatDetailScreen;
