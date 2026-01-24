import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Image, ActivityIndicator, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as Feather from 'react-native-feather';
import * as ImagePicker from 'expo-image-picker';
import { COLORS } from '../../theme/colors';
import { useAuth } from '../../contexts/AuthContext';
import { useLocation } from '../../contexts/LocationContext';
import { apiCreateReport } from '../../api/reports';
import { resolveZoneCoords } from '../../utils/zoneCoords';

const REPORT_TYPES = [
  { key: 'INFESTED', label: 'Infestação' },
  { key: 'DANGER', label: 'Perigo' },
  { key: 'SAFE_HOUSE', label: 'Abrigo' },
  { key: 'SUPPLIES', label: 'Suprimentos' },
];

export default function ReportCreateScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { zoneName, origin = 'camera', zone, initialAsset, autoOpenCamera = false } = route.params || {};

  const { user, grantXp } = useAuth();
  const { coords, refresh } = useLocation();

  const [type, setType] = useState('INFESTED');
  const [description, setDescription] = useState('');
  const [asset, setAsset] = useState(initialAsset || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [resolvedZoneCoords, setResolvedZoneCoords] = useState(null);
  const [zoneCoordsLoading, setZoneCoordsLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    if (origin !== 'chat') return () => {};

    (async () => {
      setZoneCoordsLoading(true);
      const resolved = await resolveZoneCoords(zone);
      if (!mounted) return;
      setResolvedZoneCoords(resolved);
      setZoneCoordsLoading(false);
    })();

    return () => {
      mounted = false;
    };
  }, [origin, zone]);

  useEffect(() => {
    let mounted = true;
    if (!autoOpenCamera) return () => {};
    if (asset?.uri) return () => {};

    (async () => {
      try {
        // Auto-open camera once when arriving from a "Camera" flow.
        await takePhoto();
      } finally {
        // no-op
      }
    })();

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpenCamera]);

  const zoneCoords = useMemo(() => resolvedZoneCoords, [resolvedZoneCoords]);

  const effectiveCoords = useMemo(() => {
    if (origin === 'chat') return zoneCoords;
    return coords;
  }, [coords, origin, zoneCoords]);

  const subtitle = useMemo(() => {
    const parts = [];
    if (zoneName) parts.push(String(zoneName));
    if (effectiveCoords?.latitude && effectiveCoords?.longitude) {
      parts.push(`${effectiveCoords.latitude.toFixed(5)}, ${effectiveCoords.longitude.toFixed(5)}`);
    }
    return parts.join(' · ');
  }, [effectiveCoords?.latitude, effectiveCoords?.longitude, zoneName]);

  const takePhoto = async () => {
    setError('');

    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      setError('Permissão de câmara necessária para tirar foto.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
      aspect: [4, 3],
    });

    if (result.canceled) return;
    const next = result.assets?.[0];
    if (!next?.uri) {
      setError('Não foi possível obter a imagem.');
      return;
    }
    setAsset(next);
  };

  const publish = async () => {
    setError('');

    if (!user?.id) {
      setError('Inicia sessão para criar reports.');
      return;
    }

    let loc = null;
    if (origin === 'chat') {
      loc = zoneCoords;
      if (!loc?.latitude || !loc?.longitude) {
        setZoneCoordsLoading(true);
        const resolved = await resolveZoneCoords(zone);
        setZoneCoordsLoading(false);
        setResolvedZoneCoords(resolved);
        loc = resolved;
      }
      if (!loc?.latitude || !loc?.longitude) {
        setError('Não consegui obter as coordenadas desta zona (geocode falhou). Tenta novamente daqui a pouco.');
        return;
      }
    } else {
      loc = coords || (await refresh());
      if (!loc?.latitude || !loc?.longitude) {
        setError('Não foi possível obter a tua localização.');
        return;
      }
    }

    if (!asset?.uri) {
      setError('Adiciona uma foto para o report.');
      return;
    }

    if (!type) {
      setError('Escolhe um tipo de report.');
      return;
    }

    setLoading(true);
    try {
      const created = await apiCreateReport({
        userId: user.id,
        description: description.trim(),
        type,
        lat: loc.latitude,
        lon: loc.longitude,
        file: asset,
      });

      const report = created?.report || created?.data || created;
      const uri = report?.s3Url || report?.photoUrl || report?.imageUrl || report?.url || asset.uri;
      const date = report?.createdAt || new Date().toISOString();

      const locationLabel = zoneName || `${loc.latitude.toFixed(5)}, ${loc.longitude.toFixed(5)}`;

      // Gamificação em modo mock: atribui XP localmente ao utilizador
      if (typeof grantXp === 'function') {
        // Valor simbólico para demo; pode ser ajustado conforme o backend real.
        grantXp(50);
      }

      if (origin === 'chat') {
        Alert.alert('Report enviado!', 'Ganhaste XP!', [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]);
        return;
      }

      // Camera path: show feedback then avoid returning to this form by replacing the screen.
      Alert.alert('Report enviado!', 'Ganhaste XP!', [
        {
          text: 'Ver report',
          onPress: () => {
            navigation.replace('PhotoDetailScreen', {
              photo: {
                uri,
                location: locationLabel,
                date,
              },
            });
          },
        },
      ]);
    } catch (e) {
      setError(e?.message || 'Não foi possível criar o report.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather.ChevronLeft width={24} height={24} color={COLORS.text} />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.title}>Novo report</Text>
          <Text style={styles.subtitle} numberOfLines={1}>{subtitle || 'Com foto e localização automática'}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <TouchableOpacity style={styles.photoCard} onPress={takePhoto} disabled={loading}>
          {asset?.uri ? (
            <Image source={{ uri: asset.uri }} style={styles.photo} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Feather.Camera width={28} height={28} color={COLORS.mutedText} />
              <Text style={styles.photoPlaceholderText}>Tocar para tirar foto</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={[styles.takePhotoButton, loading && styles.primaryButtonDisabled]} onPress={takePhoto} disabled={loading}>
          <Feather.Camera width={18} height={18} color={COLORS.text} />
          <Text style={styles.takePhotoButtonText}>Tirar foto</Text>
        </TouchableOpacity>

        <View style={styles.section}>
          <Text style={styles.label}>Tipo</Text>
          <View style={styles.typeRow}>
            {REPORT_TYPES.map((t) => {
              const active = t.key === type;
              return (
                <TouchableOpacity
                  key={t.key}
                  onPress={() => setType(t.key)}
                  style={[styles.typePill, active && styles.typePillActive]}
                  disabled={loading}
                >
                  <Text style={[styles.typeText, active && styles.typeTextActive]}>{t.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Descrição</Text>
          <TextInput
            style={styles.textArea}
            placeholder="O que aconteceu? (opcional)"
            placeholderTextColor={COLORS.placeholder}
            value={description}
            onChangeText={setDescription}
            multiline
            editable={!loading}
          />
        </View>

        <View style={styles.sectionRow}>
          <TouchableOpacity
            style={[styles.secondaryButton, origin === 'chat' && styles.secondaryButtonDisabled]}
            onPress={origin === 'chat' ? undefined : refresh}
            disabled={loading || origin === 'chat'}
          >
            <Feather.Crosshair width={18} height={18} color={COLORS.text} />
            <Text style={styles.secondaryButtonText}>
              {origin === 'chat' ? (zoneCoordsLoading ? 'A obter coords…' : 'Coords da zona') : 'Atualizar localização'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.primaryButton, loading && styles.primaryButtonDisabled]} onPress={publish} disabled={loading}>
            {loading ? (
              <ActivityIndicator color={COLORS.ink} />
            ) : (
              <>
                <Feather.Send width={18} height={18} color={COLORS.ink} />
                <Text style={styles.primaryButtonText}>Publicar</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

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
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    paddingRight: 8,
    paddingVertical: 4,
  },
  headerText: {
    flex: 1,
    marginLeft: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.mutedText,
    marginTop: 2,
  },
  content: {
    padding: 16,
    paddingBottom: 24,
    gap: 14,
  },
  errorBox: {
    padding: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 70, 70, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 70, 70, 0.20)',
  },
  errorText: {
    color: COLORS.mutedText,
    fontSize: 13,
  },
  photoCard: {
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  photo: {
    width: '100%',
    height: 260,
  },
  photoPlaceholder: {
    height: 260,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  photoPlaceholderText: {
    color: COLORS.mutedText,
    fontSize: 14,
    fontWeight: '600',
  },
  takePhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  takePhotoButtonText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },
  section: {
    gap: 8,
  },
  label: {
    color: COLORS.mutedText,
    fontSize: 13,
    fontWeight: '700',
  },
  typeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typePill: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  typePillActive: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.borderStrong,
  },
  typeText: {
    color: COLORS.mutedText,
    fontSize: 13,
    fontWeight: '700',
  },
  typeTextActive: {
    color: COLORS.text,
  },
  textArea: {
    minHeight: 110,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    padding: 12,
    textAlignVertical: 'top',
    fontSize: 15,
    color: COLORS.text,
  },
  sectionRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  secondaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  secondaryButtonDisabled: {
    opacity: 0.75,
  },
  secondaryButtonText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },
  primaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
  },
  primaryButtonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    color: COLORS.ink,
    fontSize: 13,
    fontWeight: '900',
  },
});
