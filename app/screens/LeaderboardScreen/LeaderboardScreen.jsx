import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Feather from 'react-native-feather';

import { apiGetLeaderboard } from '../../api/leaderboard';
import { useAuth } from '../../contexts/AuthContext';
import { apiUrl } from '../../config/api';
import { COLORS } from '../../theme/colors';

function safeNumber(n) {
  const v = typeof n === 'number' ? n : Number(n);
  return Number.isFinite(v) ? v : 0;
}

function normalizeEntry(raw) {
  if (!raw) return null;
  const id = String(raw.id || raw._id || raw.uid || '');
  if (!id) return null;

  const username = String(raw.username || raw.name || raw.displayName || 'Sobrevivente');
  const points = safeNumber(raw.points);
  const rankTitle = String(raw.rankTitle || raw.rank || '').trim();

  const rawUrl = raw.profileImageUrl || raw.photoUrl || raw.avatarUrl || '';
  const profileImageUrl = rawUrl ? apiUrl(rawUrl) : '';

  return { id, username, points, rankTitle, profileImageUrl };
}

function medalTheme(index) {
  // index: 0..2
  switch (index) {
    case 0:
      return { label: '1º', bg: 'rgba(255, 215, 0, 0.14)', border: 'rgba(255, 215, 0, 0.32)' }; // gold
    case 1:
      return { label: '2º', bg: 'rgba(192, 192, 192, 0.14)', border: 'rgba(192, 192, 192, 0.30)' }; // silver
    case 2:
      return { label: '3º', bg: 'rgba(205, 127, 50, 0.14)', border: 'rgba(205, 127, 50, 0.32)' }; // bronze
    default:
      return { label: '', bg: COLORS.surface, border: COLORS.border };
  }
}

function Avatar({ uri, fallback }) {
  const [failed, setFailed] = useState(false);
  const initial = (fallback || '?').trim().charAt(0).toUpperCase();

  if (uri && !failed) {
    return (
      <Image
        source={{ uri }}
        style={styles.avatar}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <View style={[styles.avatar, styles.avatarFallback]}>
      <Text style={styles.avatarFallbackText}>{initial || 'U'}</Text>
    </View>
  );
}

export default function LeaderboardScreen() {
  const { user } = useAuth();
  const currentUserId = String(user?.id || '');

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (mode) => {
    if (mode === 'refresh') setRefreshing(true);
    else setLoading(true);

    setError('');
    try {
      const data = await apiGetLeaderboard();
      const list = Array.isArray(data) ? data : (data?.data || data?.users || []);
      const normalized = list.map(normalizeEntry).filter(Boolean);
      setRows(normalized);
    } catch (e) {
      setError(e?.message || 'Não foi possível carregar o ranking.');
      setRows([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    load('initial');
  }, [load]);

  const top3 = useMemo(() => rows.slice(0, 3), [rows]);
  const rest = useMemo(() => rows.slice(3), [rows]);

  const Header = useMemo(() => {
    if (!rows.length) return null;

    return (
      <View style={styles.topWrap}>
        <View style={styles.topHeaderRow}>
          <Text style={styles.topTitle}>Leaderboard</Text>
          <View style={styles.topHintPill}>
            <Feather.Award width={14} height={14} color={COLORS.accent} />
            <Text style={styles.topHintText}>XP</Text>
          </View>
        </View>

        <View style={styles.podiumRow}>
          {top3.map((p, idx) => {
            const theme = medalTheme(idx);
            const isMe = currentUserId && p.id === currentUserId;
            return (
              <View
                key={p.id}
                style={[
                  styles.podiumCard,
                  { backgroundColor: theme.bg, borderColor: theme.border },
                  isMe && styles.podiumCardMe,
                ]}
              >
                <Text style={styles.podiumPlace}>{theme.label}</Text>
                <Avatar uri={p.profileImageUrl} fallback={p.username} />
                <Text style={styles.podiumName} numberOfLines={1}>
                  {p.username}
                </Text>
                <Text style={styles.podiumRank} numberOfLines={1}>
                  {p.rankTitle || '—'}
                </Text>
                <Text style={styles.podiumPoints}>{p.points} XP</Text>
              </View>
            );
          })}
        </View>

        <Text style={styles.listTitle}>Todos</Text>
      </View>
    );
  }, [rows.length, top3, currentUserId]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.accent} />
          <Text style={styles.helperText}>A carregar ranking…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={rest}
        keyExtractor={(item, index) => `${item.id}_${index}`}
        ListHeaderComponent={Header}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load('refresh')} tintColor={COLORS.accent} />}
        renderItem={({ item, index }) => {
          const absoluteRank = index + 4;
          const isMe = currentUserId && item.id === currentUserId;

          return (
            <View style={[styles.row, isMe && styles.rowMe]}>
              <Text style={styles.rowRank}>#{absoluteRank}</Text>
              <Avatar uri={item.profileImageUrl} fallback={item.username} />
              <View style={styles.rowText}>
                <Text style={styles.rowName} numberOfLines={1}>{item.username}</Text>
                <Text style={styles.rowMeta} numberOfLines={1}>{item.rankTitle || '—'}</Text>
              </View>
              <Text style={styles.rowPoints}>{item.points} XP</Text>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.centerEmpty}>
            <Text style={styles.helperText}>Sem dados no ranking.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  centerEmpty: {
    paddingVertical: 30,
    alignItems: 'center',
  },
  helperText: {
    color: COLORS.mutedText,
    fontSize: 13,
  },
  errorBanner: {
    margin: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: 'rgba(255, 107, 107, 0.14)',
    borderColor: 'rgba(255, 107, 107, 0.32)',
    borderWidth: 1,
    borderRadius: 14,
  },
  errorText: {
    color: COLORS.text,
    fontSize: 12,
    lineHeight: 16,
  },
  listContent: {
    paddingBottom: 20,
  },

  topWrap: {
    paddingTop: 10,
    paddingHorizontal: 16,
  },
  topHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  topTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '900',
  },
  topHintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  topHintText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },

  podiumRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  podiumCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1,
  },
  podiumCardMe: {
    borderColor: COLORS.accent,
  },
  podiumPlace: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
    marginBottom: 8,
  },
  podiumName: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 8,
  },
  podiumRank: {
    color: COLORS.mutedText,
    fontSize: 12,
    marginTop: 2,
  },
  podiumPoints: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
    marginTop: 8,
  },

  listTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 10,
  },

  row: {
    marginHorizontal: 16,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowMe: {
    borderColor: 'rgba(191, 232, 185, 0.55)',
    backgroundColor: 'rgba(191, 232, 185, 0.10)',
  },
  rowRank: {
    width: 44,
    color: COLORS.mutedText,
    fontSize: 12,
    fontWeight: '800',
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  rowName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
  },
  rowMeta: {
    color: COLORS.mutedText,
    fontSize: 12,
    marginTop: 2,
  },
  rowPoints: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },

  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
  },
  avatarFallback: {
    backgroundColor: COLORS.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  avatarFallbackText: {
    color: COLORS.text,
    fontWeight: '900',
    fontSize: 14,
  },
});
