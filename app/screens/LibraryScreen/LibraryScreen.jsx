import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { COLORS } from '../../theme/colors';

import { apiGetUserGrid } from '../../api/users';
import { useAuth } from '../../contexts/AuthContext';
import { apiUrl } from '../../config/api';
import { reverseGeocodeToText } from '../../utils/reverseGeocode';

function normalizeGridItem(raw, idx) {
  const id = String(raw?.id || raw?._id || raw?.reportId || raw?.photoId || `grid_${idx}`);

  const rawUri =
    raw?.s3Url ||
    raw?.photoUrl ||
    raw?.imageUrl ||
    raw?.url ||
    raw?.uri ||
    raw?.image ||
    raw?.fileUrl ||
    '';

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

  return {
    id,
    uri: rawUri ? apiUrl(String(rawUri)) : '',
    date: String(raw?.createdAt || raw?.date || raw?.timestamp || ''),
    comments: String(raw?.description || raw?.comments || raw?.text || ''),
    location: String(raw?.location || raw?.address || raw?.placeName || ''),
    latitude,
    longitude,
  };
}

const LibraryScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { user, initializing } = useAuth();
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [addressById, setAddressById] = useState({});

  const data = useMemo(() => photos, [photos]);

  const loadGrid = useCallback(async () => {
    if (initializing) return;
    if (!user?.id) {
      setPhotos([]);
      setLoading(false);
      setError('Inicia sessão para veres a tua galeria.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await apiGetUserGrid({ userId: user.id });
      const list = Array.isArray(res)
        ? res
        : Array.isArray(res?.grid)
          ? res.grid
          : Array.isArray(res?.reports)
            ? res.reports
            : Array.isArray(res?.data)
              ? res.data
              : [];

      const normalized = list.map((r, idx) => normalizeGridItem(r, idx));
      setPhotos(normalized.filter((p) => p.uri));
    } catch (e) {
      setPhotos([]);
      setError(e?.message || 'Falha ao carregar a galeria.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, initializing]);

  useEffect(() => {
    loadGrid();
  }, [loadGrid]);

  useFocusEffect(
    useCallback(() => {
      loadGrid();
    }, [loadGrid])
  );

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const missing = photos.filter(
        (p) =>
          typeof p.latitude === 'number' &&
          typeof p.longitude === 'number' &&
          !addressById[p.id] &&
          !p.location
      );
      if (missing.length === 0) return;

      for (const p of missing.slice(0, 12)) {
        const text = await reverseGeocodeToText({ latitude: p.latitude, longitude: p.longitude });
        if (cancelled) return;
        if (text) setAddressById((prev) => ({ ...prev, [p.id]: text }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [photos, addressById]);

  const handlePressPhoto = (photo) => {
    const location =
      photo.location ||
      addressById[photo.id] ||
      (typeof photo.latitude === 'number' ? 'A localizar…' : '—');

    navigation.navigate('PhotoDetailScreen', {
      photo: {
        id: photo.id,
        uri: photo.uri,
        location,
        date: photo.date,
        comments: photo.comments,
      },
    });
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadGrid();
    setRefreshing(false);
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.photoWrapper}
      activeOpacity={0.8}
      onPress={() => handlePressPhoto(item)}
    >
      <Image source={{ uri: item.uri }} style={styles.photo} />
    </TouchableOpacity>
  );

  const emptyText = loading
    ? 'A carregar…'
    : error
      ? error
      : 'Ainda não tens reports com foto.';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>{'<'} Voltar</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{route?.params?.title || 'Galeria'}</Text>
      </View>

      <FlatList
        data={data}
        keyExtractor={(item) => String(item.id)}
        numColumns={3}
        contentContainerStyle={styles.grid}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>{emptyText}</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

export default LibraryScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text,
    marginLeft: 8,
  },
  backButton: {
    paddingVertical: 4,
    paddingRight: 8,
    paddingLeft: 0,
  },
  backText: {
    fontSize: 16,
    color: COLORS.accent,
    fontWeight: '700',
  },
  grid: {
    paddingHorizontal: 8,
    paddingBottom: 16,
  },
  photoWrapper: {
    flex: 1 / 3,
    aspectRatio: 1,
    padding: 4,
  },
  photo: {
    flex: 1,
    borderRadius: 8,
    backgroundColor: 'rgba(243, 255, 241, 0.08)',
  },
  emptyWrap: {
    paddingTop: 40,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  emptyText: {
    color: COLORS.mutedText,
    textAlign: 'center',
  },
});
