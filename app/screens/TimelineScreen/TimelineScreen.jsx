import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Feather from 'react-native-feather';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { COLORS } from '../../theme/colors';

import { useLocation } from '../../contexts/LocationContext';
import { apiGetReports } from '../../api/map';
import { reverseGeocodeToText } from '../../utils/reverseGeocode';

const REPORTS_RADIUS_METERS = 7000;

function prettyType(type) {
  if (!type) return 'Report';
  const text = String(type).replace(/_/g, ' ').toLowerCase();
  return text.replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}

function typeTheme(typeKey) {
  const key = String(typeKey || '').toUpperCase();

  switch (key) {
    case 'SAFE_HOUSE':
      return {
        bg: 'rgba(191, 232, 185, 0.16)',
        border: 'rgba(191, 232, 185, 0.28)',
        text: COLORS.text,
      };
    case 'SUPPLIES':
      return {
        bg: 'rgba(246, 193, 119, 0.16)',
        border: 'rgba(246, 193, 119, 0.30)',
        text: COLORS.text,
      };
    case 'DANGER':
    case 'INFESTED':
      return {
        bg: 'rgba(255, 107, 107, 0.14)',
        border: 'rgba(255, 107, 107, 0.28)',
        text: COLORS.text,
      };
    default:
      return {
        bg: COLORS.accentSoft,
        border: COLORS.borderStrong,
        text: COLORS.text,
      };
  }
}

function normalizeReport(raw, idx) {
  const latitude =
    typeof raw?.latitude === 'number'
      ? raw.latitude
      : typeof raw?.lat === 'number'
        ? raw.lat
        : typeof raw?.coords?.latitude === 'number'
          ? raw.coords.latitude
          : null;

  const longitude =
    typeof raw?.longitude === 'number'
      ? raw.longitude
      : typeof raw?.lon === 'number'
        ? raw.lon
        : typeof raw?.coords?.longitude === 'number'
          ? raw.coords.longitude
          : null;

  const id = String(raw?.id || raw?._id || raw?.reportId || `report_${idx}`);

  const uri = raw?.s3Url || raw?.uri || raw?.imageUrl || raw?.photoUrl || raw?.image || '';
  const author = raw?.user?.username || raw?.author || raw?.username || 'Anónimo';
  const rawType = raw?.type || raw?.monsterType || raw?.category || 'REPORT';
  const type = prettyType(rawType);
  const comments = raw?.description || raw?.comments || raw?.text || '';
  const likes = typeof raw?.likes === 'number' ? raw.likes : 0;
  const chat = raw?.chat || raw?.channel || 'Alerta';

  const date = raw?.createdAt || raw?.date || raw?.timestamp || '';

  return {
    id,
    uri,
    author,
    type,
    rawType,
    comments,
    likes,
    chat,
    date,
    latitude,
    longitude,
  };
}

function formatDateTime(raw) {
  if (!raw) return '—';

  // Handles backend format like: 2026-01-21T14:36:26.696238
  const m = String(raw).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2}))?/);
  if (m) {
    const [, y, mo, d, hh, mm] = m;
    if (hh && mm) return `${d}/${mo}/${y} · ${hh}:${mm}`;
    return `${d}/${mo}/${y}`;
  }

  const dt = new Date(raw);
  if (!Number.isNaN(dt.getTime())) {
    const dd = String(dt.getDate()).padStart(2, '0');
    const mo = String(dt.getMonth() + 1).padStart(2, '0');
    const yy = String(dt.getFullYear());
    const hh = String(dt.getHours()).padStart(2, '0');
    const mm = String(dt.getMinutes()).padStart(2, '0');
    return `${dd}/${mo}/${yy} · ${hh}:${mm}`;
  }

  return String(raw);
}

function toMillis(raw) {
  if (!raw) return 0;

  // Handles backend format like: 2026-01-21T14:36:26.696238
  const m = String(raw).match(/^\d{4}-\d{2}-\d{2}(?:[T\s]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?/);
  if (m) {
    const dt = new Date(String(raw));
    if (!Number.isNaN(dt.getTime())) return dt.getTime();
  }

  const dt = new Date(raw);
  return Number.isNaN(dt.getTime()) ? 0 : dt.getTime();
}

export default function TimelineScreen() {
  const navigation = useNavigation();
  const { coords, permissionGranted } = useLocation();
  const [refreshing, setRefreshing] = useState(false);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addressById, setAddressById] = useState({});

  const data = useMemo(() => reports, [reports]);

  const loadReports = useCallback(async () => {
    if (!coords || !permissionGranted) {
      setLoading(false);
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await apiGetReports({
        lat: coords.latitude,
        lon: coords.longitude,
        radius: REPORTS_RADIUS_METERS,
      });

      const list = Array.isArray(res) ? res : Array.isArray(res?.reports) ? res.reports : [];
      const normalized = list.map((r, idx) => normalizeReport(r, idx));
      normalized.sort((a, b) => toMillis(b.date) - toMillis(a.date));
      setReports(normalized);
    } catch (e) {
      setReports([]);
      setError(e?.message || 'Falha ao carregar reports.');
    } finally {
      setLoading(false);
    }
  }, [coords, permissionGranted]);

  useEffect(() => {
    loadReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coords?.latitude, coords?.longitude, permissionGranted]);

  useFocusEffect(
    useCallback(() => {
      loadReports();
    }, [loadReports])
  );

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const missing = reports.filter(
        (r) =>
          typeof r.latitude === 'number' &&
          typeof r.longitude === 'number' &&
          !addressById[r.id]
      );

      if (missing.length === 0) return;

      // Resolve a few at a time to avoid spamming the geocoder.
      for (const r of missing.slice(0, 12)) {
        const text = await reverseGeocodeToText({ latitude: r.latitude, longitude: r.longitude });
        if (cancelled) return;
        if (text) {
          setAddressById((prev) => ({ ...prev, [r.id]: text }));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [reports, addressById]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadReports();
    setRefreshing(false);
  };

  const openDetail = (report) => {
    navigation.navigate('PhotoDetailScreen', {
      photo: {
        id: report.id,
        uri: report.uri,
        location: addressById[report.id] || '—',
        date: report.date,
        comments: report.comments,
      },
    });
  };

  const openCreateReport = () => {
    navigation.navigate('ReportCreate', {
      origin: 'camera',
      zoneName: '',
    });
  };

  const renderItem = ({ item }) => {
    const locationText = addressById[item.id] || (typeof item.latitude === 'number' ? 'A localizar…' : '—');
    const badgeTheme = typeTheme(item.rawType);
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{item.author?.charAt(0)?.toUpperCase() || 'R'}</Text>
          </View>
          <View style={styles.headerText}>
            <Text style={styles.author} numberOfLines={1}>
              {item.author}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {formatDateTime(item.date)}
            </Text>
          </View>

          <View style={[styles.badge, { backgroundColor: badgeTheme.bg, borderColor: badgeTheme.border }]}>
            <Text style={[styles.badgeText, { color: badgeTheme.text }]}>{item.type}</Text>
          </View>
        </View>

        {item.uri ? (
          <Pressable onPress={() => openDetail(item)} style={styles.media}>
            <Image source={{ uri: item.uri }} style={styles.image} resizeMode="cover" />
          </Pressable>
        ) : (
          <View style={styles.mediaPlaceholder}>
            <Text style={styles.mediaPlaceholderText}>Sem imagem</Text>
          </View>
        )}

        <View style={styles.actions}>
          <View style={styles.actionsLeft}>
            <View style={styles.iconPill}>
              <Feather.Heart width={18} height={18} color={COLORS.accent} />
              <Text style={styles.actionText}>{item.likes}</Text>
            </View>
            <View style={styles.iconPill}>
              <Feather.MessageCircle width={18} height={18} color={COLORS.mutedText} />
              <Text style={styles.actionTextMuted}>Chat</Text>
            </View>
          </View>
          <View style={styles.actionsRight}>
            <View style={styles.locationPill}>
              <Feather.MapPin width={16} height={16} color={COLORS.mutedText} />
              <Text style={styles.locationText} numberOfLines={1}>
                {locationText}
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.caption} numberOfLines={3}>
          <Text style={styles.captionStrong}>#{item.chat} </Text>
          {item.comments}
        </Text>

        <Pressable onPress={() => openDetail(item)}>
          <Text style={styles.openMore}>Ver detalhes</Text>
        </Pressable>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Feed</Text>
          <Text style={styles.subtitle}>Reports recentes da comunidade</Text>
        </View>
        <View style={styles.headerRight}>
          <Pressable style={styles.headerChip} onPress={openCreateReport}>
            <Feather.AlertTriangle width={16} height={16} color={COLORS.accent} />
            <Text style={styles.headerChipText}>Reportar</Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.accent}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>
              {loading ? 'A carregar reports…' : permissionGranted === false ? 'Sem permissão de localização' : 'Sem reports'}
            </Text>
            <Text style={styles.emptyBody}>
              {error
                ? error
                : permissionGranted === false
                  ? 'Ativa a localização para veres reports perto de ti.'
                  : 'Não há reports dentro do raio atual.'}
            </Text>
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
  header: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '900',
  },
  subtitle: {
    color: COLORS.mutedText,
    fontSize: 13,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  headerChipText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginBottom: 14,
  },
  cardHeader: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
  },
  headerText: {
    flex: 1,
  },
  author: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  meta: {
    color: COLORS.mutedText,
    fontSize: 12,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 10,
    height: 28,
    borderRadius: 999,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },
  media: {
    height: 320,
    backgroundColor: 'rgba(243, 255, 241, 0.08)',
  },
  mediaPlaceholder: {
    height: 320,
    backgroundColor: 'rgba(243, 255, 241, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaPlaceholderText: {
    color: COLORS.mutedText,
    fontSize: 13,
    fontWeight: '700',
  },
  image: {
    width: '100%',
    height: 320,
  },
  actions: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  actionsRight: {
    opacity: 0.9,
  },
  locationPill: {
    maxWidth: 200,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    height: 32,
    borderRadius: 999,
    backgroundColor: 'rgba(11, 31, 20, 0.55)',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  locationText: {
    color: COLORS.mutedText,
    fontSize: 12,
    fontWeight: '700',
    flexShrink: 1,
  },
  iconPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    height: 32,
    borderRadius: 999,
    backgroundColor: 'rgba(243, 255, 241, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(215, 242, 210, 0.10)',
  },
  actionText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },
  actionTextMuted: {
    color: COLORS.mutedText,
    fontSize: 13,
    fontWeight: '800',
  },
  caption: {
    paddingHorizontal: 12,
    paddingBottom: 8,
    color: COLORS.mutedText,
    fontSize: 13,
    lineHeight: 18,
  },
  captionStrong: {
    color: COLORS.text,
    fontWeight: '900',
  },
  openMore: {
    paddingHorizontal: 12,
    paddingBottom: 12,
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '800',
  },
  emptyWrap: {
    marginTop: 26,
    padding: 16,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
  },
  emptyBody: {
    marginTop: 8,
    color: COLORS.mutedText,
    fontSize: 13,
    lineHeight: 18,
  },
});
