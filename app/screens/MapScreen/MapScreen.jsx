import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
} from 'react-native';
import MapView, { Callout, Circle, Marker } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { COLORS } from '../../theme/colors';
import { useLocation } from '../../contexts/LocationContext';

import { apiGetHorde, apiGetMonsters } from '../../api/game';
import { apiGetReports } from '../../api/map';
import { reverseGeocodeToText } from '../../utils/reverseGeocode';

const RUNNERS_PNG_ASSET = require('../../../assets/runners-marker.png');

const MONSTERS_RADIUS_METERS = 5000;
const REPORTS_RADIUS_METERS = 7000;
const CLUSTER_THRESHOLD_METERS = 280;
const EARTH_RADIUS_METERS = 6371000;
const MAP_AUTO_REFRESH_MS = 15000;
const HORDE_POLL_MS = 500;
const HORDE_ROTATE_TICK_MS = 140;

// Auto-fit should ignore far outliers (e.g. distant reports/zones).
const AUTO_FIT_NEARBY_MAX_METERS = 12000;
const AUTO_FIT_MAX_ZONES = 8;
const AUTO_FIT_MAX_REPORTS = 6;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function haversineMeters(a, b) {
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function formatMeters(m) {
  if (typeof m !== 'number' || Number.isNaN(m)) return '';
  if (m < 1000) return `${Math.round(m)}m`;
  return `${(m / 1000).toFixed(1)}km`;
}

function formatDateTime(raw) {
  if (!raw) return '—';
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
  const dt = new Date(String(raw));
  return Number.isNaN(dt.getTime()) ? 0 : dt.getTime();
}

function prettyType(type) {
  if (!type) return 'Report';
  const text = String(type).replace(/_/g, ' ').toLowerCase();
  return text.replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}

function reportTypeTheme(typeKey) {
  const key = String(typeKey || '').toUpperCase();

  switch (key) {
    case 'SAFE_HOUSE':
      return {
        dot: COLORS.accent,
        outerBg: 'rgba(191, 232, 185, 0.18)',
        outerBorder: 'rgba(191, 232, 185, 0.35)',
      };
    case 'SUPPLIES':
      return {
        dot: 'rgba(246, 193, 119, 1)',
        outerBg: 'rgba(246, 193, 119, 0.18)',
        outerBorder: 'rgba(246, 193, 119, 0.35)',
      };
    case 'DANGER':
    case 'INFESTED':
      return {
        dot: COLORS.danger,
        outerBg: 'rgba(255, 107, 107, 0.18)',
        outerBorder: 'rgba(255, 107, 107, 0.35)',
      };
    default:
      return {
        dot: COLORS.accent,
        outerBg: 'rgba(191, 232, 185, 0.18)',
        outerBorder: 'rgba(191, 232, 185, 0.35)',
      };
  }
}

function normalizeMonsterPoint(raw) {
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

  if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;
  return { latitude, longitude };
}

function normalizeReportPoint(raw) {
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

  if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;

  const typeKey = raw?.type || raw?.category || 'REPORT';
  const uri = raw?.s3Url || raw?.uri || raw?.imageUrl || raw?.photoUrl || raw?.image || '';

  return {
    id: String(raw?.id || raw?._id || raw?.reportId || `${latitude}:${longitude}`),
    latitude,
    longitude,
    typeKey,
    title: prettyType(typeKey),
    description: raw?.description || raw?.comments || raw?.text || '',
    createdAt: raw?.createdAt || raw?.date || raw?.timestamp || '',
    uri,
  };
}

function normalizeHordePoint(raw) {
  if (!raw || typeof raw !== 'object') return null;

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

  if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;
  return { latitude, longitude };
}

function clusterByProximity(points, thresholdMeters) {
  const clusters = [];

  for (const point of points) {
    let chosen = null;
    let bestDist = Infinity;

    for (const cluster of clusters) {
      const dist = haversineMeters(point, cluster.center);
      if (dist <= thresholdMeters && dist < bestDist) {
        bestDist = dist;
        chosen = cluster;
      }
    }

    if (!chosen) {
      clusters.push({
        id: `c_${clusters.length}`,
        center: { ...point },
        count: 1,
        points: [point],
      });
      continue;
    }

    chosen.points.push(point);
    chosen.count += 1;

    // Update center as running average.
    const n = chosen.count;
    chosen.center = {
      latitude: (chosen.center.latitude * (n - 1) + point.latitude) / n,
      longitude: (chosen.center.longitude * (n - 1) + point.longitude) / n,
    };
  }

  return clusters.map((c) => {
    let maxDist = 0;
    for (const p of c.points) {
      maxDist = Math.max(maxDist, haversineMeters(p, c.center));
    }

    // Radius represents concentration area (spread + a minimum padding).
    const radius = clamp(maxDist + 120, 160, 1600);
    return { id: c.id, center: c.center, count: c.count, radiusMeters: radius };
  });
}

const MapScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const mapRef = useRef(null);
  const { coords, loading, permissionGranted, error: locationError, refresh } = useLocation();
  const [hasFittedInitial, setHasFittedInitial] = useState(false);
  const [autoFitEnabled, setAutoFitEnabled] = useState(true);
  const [autoFitMode, setAutoFitMode] = useState('fit'); // 'fit' | 'zoom'
  const [refreshingLocation, setRefreshingLocation] = useState(false);
  const [monsters, setMonsters] = useState([]);
  const [monstersLoading, setMonstersLoading] = useState(false);
  const [monstersError, setMonstersError] = useState('');
  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState('');
  const [reportAddressById, setReportAddressById] = useState({});
  const [hordeCoord, setHordeCoord] = useState(null);
  const [hordeRotation, setHordeRotation] = useState(0);
  const [hordeError, setHordeError] = useState('');
  const [trackedHordeId, setTrackedHordeId] = useState('');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedZoneId, setSelectedZoneId] = useState('');

  const region = useMemo(() => {
    if (!coords) return null;
    // Zoom razoável (bairro/cidade). Ajuste fino depois conforme preferirem.
    return {
      latitude: coords.latitude,
      longitude: coords.longitude,
      latitudeDelta: 0.02,
      longitudeDelta: 0.02,
    };
  }, [coords]);

  const monstersInFlightRef = useRef(false);
  const reportsInFlightRef = useRef(false);
  const hordeInFlightRef = useRef(false);
  const hordeActiveRef = useRef(false);
  const lastManualFitAtRef = useRef(0);

  const zoomToUser = useCallback(
    ({ animated = true, referenceOverride } = {}) => {
      const reference = referenceOverride
        ? { latitude: referenceOverride.latitude, longitude: referenceOverride.longitude }
        : coords
          ? { latitude: coords.latitude, longitude: coords.longitude }
          : region
            ? { latitude: region.latitude, longitude: region.longitude }
            : null;

      if (!reference) return;

      mapRef.current?.animateToRegion(
        {
          latitude: reference.latitude,
          longitude: reference.longitude,
          latitudeDelta: 0.008,
          longitudeDelta: 0.008,
        },
        animated ? 520 : 0
      );
    },
    [coords, region]
  );

  const loadMonsters = useCallback(
    async ({ silent = false } = {}) => {
      if (!coords || !permissionGranted) return;
      if (monstersInFlightRef.current) return;
      monstersInFlightRef.current = true;

      setMonstersError('');
      if (!silent) setMonstersLoading(true);
      try {
        const data = await apiGetMonsters({
          lat: coords.latitude,
          lon: coords.longitude,
          radius: MONSTERS_RADIUS_METERS,
        });

        const list = Array.isArray(data) ? data : Array.isArray(data?.monsters) ? data.monsters : [];
        const normalized = list.map(normalizeMonsterPoint).filter(Boolean);
        setMonsters(normalized);
      } catch (e) {
        setMonsters([]);
        setMonstersError(e?.message || 'Falha ao buscar monstros.');
      } finally {
        monstersInFlightRef.current = false;
        if (!silent) setMonstersLoading(false);
      }
    },
    [coords, permissionGranted]
  );

  const loadHorde = useCallback(async () => {
    if (hordeInFlightRef.current) return;
    hordeInFlightRef.current = true;
    setHordeError('');

    try {
      const data = await apiGetHorde();

      // Backend returns an array of clickers. Track a single clicker by id so movement is visible.
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.horde)
          ? data.horde
          : Array.isArray(data?.items)
            ? data.items
            : [];

      const items = (list.length ? list : [data])
        .map((x) => {
          const point = normalizeHordePoint(x);
          if (!point) return null;
          return {
            id: String(x?.id || x?._id || ''),
            point,
          };
        })
        .filter(Boolean);

      if (items.length === 0) {
        if (hordeActiveRef.current) setHordeError('Horde sem coordenadas.');
        return;
      }

      let chosen = null;
      if (trackedHordeId) {
        chosen = items.find((it) => it.id && it.id === trackedHordeId) || null;
      }
      if (!chosen) {
        chosen = items.find((it) => it.id) || items[0];
        if (hordeActiveRef.current) setTrackedHordeId(chosen?.id || '');
      }

      if (hordeActiveRef.current) setHordeCoord(chosen.point);
    } catch (e) {
      if (hordeActiveRef.current) setHordeError(e?.message || 'Falha ao buscar horde.');
    } finally {
      hordeInFlightRef.current = false;
    }
  }, [trackedHordeId]);

  const fitToUserAndZones = (
    { animated, referenceOverride } = { animated: true, referenceOverride: null }
  ) => {
    const points = [];

    const reference = referenceOverride
      ? { latitude: referenceOverride.latitude, longitude: referenceOverride.longitude }
      : coords
        ? { latitude: coords.latitude, longitude: coords.longitude }
        : region
          ? { latitude: region.latitude, longitude: region.longitude }
          : null;

    if (reference) points.push(reference);

    const zonePoints = infestationZones
      .map((z) => ({ latitude: z.center.latitude, longitude: z.center.longitude }))
      .map((p) => ({
        point: p,
        dist: reference ? haversineMeters(reference, p) : 0,
      }))
      .filter((x) => !reference || x.dist <= AUTO_FIT_NEARBY_MAX_METERS)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, AUTO_FIT_MAX_ZONES)
      .map((x) => x.point);

    for (const p of zonePoints) points.push(p);

    // Reports can include outliers; only include a few *nearby* ones.
    if (reference) {
      const reportPoints = reportsSorted
        .map((r) => ({ latitude: r.latitude, longitude: r.longitude }))
        .map((p) => ({
          point: p,
          dist: haversineMeters(reference, p),
        }))
        .filter((x) => x.dist <= AUTO_FIT_NEARBY_MAX_METERS)
        .sort((a, b) => a.dist - b.dist)
        .slice(0, AUTO_FIT_MAX_REPORTS)
        .map((x) => x.point);

      for (const p of reportPoints) points.push(p);
    }

    if (points.length === 0) return;

    // Sem pontos relevantes: volta ao region base
    if (points.length <= 1 && region) {
      mapRef.current?.animateToRegion(region, animated ? 550 : 0);
      return;
    }

    mapRef.current?.fitToCoordinates(points, {
      animated,
      edgePadding: {
        top: insets.top + 120,
        right: 44,
        bottom: insets.bottom + 180,
        left: 44,
      },
    });
  };

  useEffect(() => {
    if (!region) return;
    if (hasFittedInitial) return;

    requestAnimationFrame(() => {
      fitToUserAndZones({ animated: true });
      setHasFittedInitial(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [region, hasFittedInitial]);

  useEffect(() => {
    if (!region) return;
    if (!autoFitEnabled) return;
    if (Date.now() - lastManualFitAtRef.current < 900) return;

    requestAnimationFrame(() => {
      if (autoFitMode === 'zoom') {
        zoomToUser({ animated: true });
      } else {
        fitToUserAndZones({ animated: true });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFitEnabled, autoFitMode, infestationZones, coords, insets.top, insets.bottom, zoomToUser]);

  useEffect(() => {
    loadMonsters({ silent: false });
  }, [loadMonsters]);

  const loadReports = useCallback(async ({ silent = false } = {}) => {
    if (!coords || !permissionGranted) return;
    if (reportsInFlightRef.current) return;
    reportsInFlightRef.current = true;

    setReportsError('');
    if (!silent) setReportsLoading(true);
    try {
      const data = await apiGetReports({
        lat: coords.latitude,
        lon: coords.longitude,
        radius: REPORTS_RADIUS_METERS,
      });

      const list = Array.isArray(data) ? data : Array.isArray(data?.reports) ? data.reports : [];
      const normalized = list.map(normalizeReportPoint).filter(Boolean);
      setReports(normalized);
    } catch (e) {
      setReports([]);
      setReportsError(e?.message || 'Falha ao buscar reports.');
    } finally {
      reportsInFlightRef.current = false;
      if (!silent) setReportsLoading(false);
    }
  }, [coords, permissionGranted]);

  useEffect(() => {
    loadReports({ silent: false });
  }, [loadReports]);

  useFocusEffect(
    useCallback(() => {
      loadReports({ silent: false });

      // Auto-refresh while the map is open.
      const id = setInterval(() => {
        loadMonsters({ silent: true });
        loadReports({ silent: true });
      }, MAP_AUTO_REFRESH_MS);

      return () => clearInterval(id);
    }, [loadReports, loadMonsters])
  );

  useFocusEffect(
    useCallback(() => {
      hordeActiveRef.current = true;

      // Start horde polling immediately when map is visible.
      loadHorde();
      const pollId = setInterval(() => {
        loadHorde();
      }, HORDE_POLL_MS);

      // Rotate continuously so marker never looks static.
      let angle = 0;
      const rotateId = setInterval(() => {
        angle = (angle + 12) % 360;
        setHordeRotation(angle);
      }, HORDE_ROTATE_TICK_MS);

      return () => {
        hordeActiveRef.current = false;
        clearInterval(pollId);
        clearInterval(rotateId);
      };
    }, [loadHorde])
  );

  useEffect(() => {
    let cancelled = false;
    const missing = reports.filter(
      (r) => typeof r.latitude === 'number' && typeof r.longitude === 'number' && !reportAddressById[r.id]
    );
    if (missing.length === 0) return () => {};

    (async () => {
      for (const r of missing.slice(0, 8)) {
        const text = await reverseGeocodeToText({ latitude: r.latitude, longitude: r.longitude });
        if (cancelled) return;
        if (text) setReportAddressById((prev) => ({ ...prev, [r.id]: text }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [reports, reportAddressById]);

  const infestationZones = useMemo(() => {
    if (!monsters?.length) return [];
    return clusterByProximity(monsters, CLUSTER_THRESHOLD_METERS);
  }, [monsters]);

  const selectedZone = useMemo(() => {
    if (!selectedZoneId) return null;
    return infestationZones.find((z) => z.id === selectedZoneId) || null;
  }, [infestationZones, selectedZoneId]);

  const zonesSorted = useMemo(() => {
    return [...infestationZones].sort((a, b) => b.count - a.count);
  }, [infestationZones]);

  const reportsSorted = useMemo(() => {
    const sorted = [...reports];
    sorted.sort((a, b) => {
      const tB = toMillis(b.createdAt);
      const tA = toMillis(a.createdAt);
      if (tB !== tA) return tB - tA;

      if (!coords) return 0;
      return (
        haversineMeters(coords, { latitude: a.latitude, longitude: a.longitude }) -
        haversineMeters(coords, { latitude: b.latitude, longitude: b.longitude })
      );
    });
    return sorted;
  }, [reports, coords]);

  const openDetails = (zoneId) => {
    if (zoneId) setSelectedZoneId(zoneId);
    setDetailsOpen(true);
  };

  const focusZone = (zone) => {
    if (!zone) return;
    setSelectedZoneId(zone.id);
    setAutoFitEnabled(false);
    mapRef.current?.animateToRegion(
      {
        latitude: zone.center.latitude,
        longitude: zone.center.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      },
      550
    );
  };

  // ⏳ Enquanto ainda carrega a permissão ou a localização
  if (loading || permissionGranted === null || (permissionGranted && !region)) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.accent} />
        <Text style={styles.helperText}>A carregar mapa…</Text>
      </View>
    );
  }

  // ❌ Caso o utilizador negue a permissão
  if (!permissionGranted) {
    return (
      <View style={styles.center}>
        <Text style={styles.titleText}>Localização desativada</Text>
        <Text style={styles.helperText}>
          {locationError || 'Precisamos da tua permissão para mostrar o mapa.'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        showsUserLocation
        initialRegion={region}
        onPanDrag={() => setAutoFitEnabled(false)}
      >
        {!!hordeCoord && (
          <Marker
            key={`horde_${hordeCoord.latitude.toFixed(6)}_${hordeCoord.longitude.toFixed(6)}`}
            coordinate={hordeCoord}
            title="Horde"
            description="Clickers em movimento"
            anchor={{ x: 0.5, y: 0.5 }}
            image={RUNNERS_PNG_ASSET}
            rotation={hordeRotation}
            flat
            tracksViewChanges={false}
          >
            <View />
          </Marker>
        )}

        {infestationZones.map((zone) => {
          const alpha = clamp(0.12 + Math.log2(zone.count + 1) * 0.06, 0.12, 0.46);
          const fill = `rgba(255, 107, 107, ${alpha})`;
          const stroke = `rgba(255, 107, 107, ${clamp(alpha + 0.16, 0.22, 0.7)})`;

          return (
            <Circle
              key={zone.id}
              center={zone.center}
              radius={zone.radiusMeters}
              strokeColor={stroke}
              fillColor={fill}
              tappable
              onPress={() => {
                focusZone(zone);
                openDetails(zone.id);
              }}
            />
          );
        })}

        {reports.slice(0, 80).map((r) => (
          (() => {
            const theme = reportTypeTheme(r.typeKey);
            const addr = reportAddressById[r.id] || '';
            const subtitle = addr
              ? addr
              : coords
                ? formatMeters(haversineMeters(coords, { latitude: r.latitude, longitude: r.longitude }))
                : '';

            return (
          <Marker
            key={`report_${r.id}`}
            coordinate={{ latitude: r.latitude, longitude: r.longitude }}
            tracksViewChanges={false}
            onPress={() => {
              setAutoFitEnabled(false);
              mapRef.current?.animateToRegion(
                {
                  latitude: r.latitude,
                  longitude: r.longitude,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                },
                520
              );
            }}
          >
            <View style={styles.reportMarker}>
              <View style={[styles.reportMarkerOuter, { backgroundColor: theme.outerBg, borderColor: theme.outerBorder }]} />
              <View style={[styles.reportMarkerInner, { backgroundColor: theme.dot }]} />
            </View>

            <Callout
              style={styles.callout}
              onPress={() => {
                navigation.navigate('PhotoDetailScreen', {
                  photo: {
                    id: r.id,
                    uri: r.uri,
                    location: addr || subtitle || '—',
                    date: r.createdAt,
                    comments: r.description,
                  },
                });
              }}
            >
              <View style={styles.calloutCard}>
                <Text style={styles.calloutTitle} numberOfLines={1}>{r.title || 'Report'}</Text>
                <Text style={styles.calloutMeta} numberOfLines={1}>
                  {subtitle || '—'}
                </Text>
                <Text style={styles.calloutMeta} numberOfLines={1}>
                  {formatDateTime(r.createdAt)}
                </Text>
                <Text style={styles.calloutHint}>Toca para abrir</Text>
              </View>
            </Callout>
          </Marker>
            );
          })()
        ))}
      </MapView>

      <Pressable
        accessibilityRole="button"
        onPress={() => openDetails(selectedZoneId)}
        style={[styles.hud, { top: insets.top + 10 }]}
      >
        <View style={styles.hudTopRow}>
          <Text style={styles.hudTitle}>Infestação próxima</Text>
          <View style={styles.hudPill}>
            <Text style={styles.hudPillText}>{formatMeters(MONSTERS_RADIUS_METERS)}</Text>
          </View>
        </View>

        <Text style={styles.hudSubtitle} numberOfLines={2}>
          {monstersLoading
            ? 'A analisar concentrações…'
            : monstersError
              ? 'Falha ao carregar as zonas. Toca para ver detalhes.'
              : selectedZone
                ? `Zona selecionada: ${selectedZone.count} monstro(s) • raio ${formatMeters(selectedZone.radiusMeters)}`
                : `${infestationZones.length} zona(s) • ${monsters.length} monstro(s) • ${reports.length} report(s)`}
        </Text>

        <Text style={styles.hudHint}>Toca para detalhes</Text>
      </Pressable>

      {!!monstersError && !monstersLoading && (
        <View style={[styles.errorBanner, { bottom: insets.bottom + 12 }]}>
          <Text style={styles.errorText}>{monstersError}</Text>
        </View>
      )}

      {!!hordeError && (
        <View style={[styles.errorBanner, { bottom: insets.bottom + 78 }]}>
          <Text style={styles.errorText}>{hordeError}</Text>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        onPress={async () => {
          try {
            setRefreshingLocation(true);
            setAutoFitEnabled(true);
            lastManualFitAtRef.current = Date.now();
            const fresh = await refresh();
            const refPoint =
              fresh?.latitude && fresh?.longitude
                ? { latitude: fresh.latitude, longitude: fresh.longitude }
                : coords?.latitude && coords?.longitude
                  ? { latitude: coords.latitude, longitude: coords.longitude }
                  : null;

            // Repeated taps toggle between a "wide" fit (user + nearby zones)
            // and a tighter zoom on the user.
            const nextMode = autoFitEnabled && autoFitMode === 'fit' ? 'zoom' : 'fit';
            setAutoFitMode(nextMode);

            requestAnimationFrame(() => {
              if (nextMode === 'zoom') {
                zoomToUser({ animated: true, referenceOverride: refPoint });
              } else {
                fitToUserAndZones({ animated: true, referenceOverride: refPoint });
              }
            });
          } finally {
            setRefreshingLocation(false);
          }
        }}
        style={[styles.fab, { bottom: insets.bottom + 16 }]}
      >
        <Text style={styles.fabText}>{refreshingLocation ? 'A localizar…' : 'Localizar'}</Text>
        <Text style={styles.fabSubText}>
          {autoFitEnabled ? (autoFitMode === 'zoom' ? 'Zoom no user' : 'User + zonas') : 'Reativar auto-fit'}
        </Text>
      </Pressable>

      <Modal
        visible={detailsOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailsOpen(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setDetailsOpen(false)} />

        <View style={[styles.sheet, { paddingBottom: insets.bottom + 14 }]}>
          <View style={styles.sheetHeader}>
            <View style={styles.sheetHeaderLeft}>
              <Text style={styles.sheetTitle}>Zonas infestadas</Text>
              <Text style={styles.sheetSubtitle}>
                {monstersLoading
                  ? 'A carregar…'
                  : `${zonesSorted.length} zona(s) • ${monsters.length} monstro(s) • ${reports.length} report(s)`}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => setDetailsOpen(false)}
              style={styles.closeBtn}
            >
              <Text style={styles.closeBtnText}>Fechar</Text>
            </Pressable>
          </View>

          {!!selectedZone && (
            <View style={styles.selectedCard}>
              <Text style={styles.selectedTitle}>Zona selecionada</Text>
              <Text style={styles.selectedBody}>
                {selectedZone.count} monstro(s) • raio {formatMeters(selectedZone.radiusMeters)}
              </Text>
              {coords && (
                <Text style={styles.selectedFoot}>
                  Distância aprox.: {formatMeters(haversineMeters(coords, selectedZone.center))}
                </Text>
              )}
            </View>
          )}

          <ScrollView
            contentContainerStyle={styles.sheetList}
            showsVerticalScrollIndicator={false}
          >
            {zonesSorted.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>Sem zonas por aqui</Text>
                <Text style={styles.emptyBody}>
                  Move-te ou tenta novamente — a infestação é dinâmica.
                </Text>
              </View>
            ) : (
              zonesSorted.map((zone, idx) => {
                const isActive = zone.id === selectedZoneId;
                return (
                  <Pressable
                    key={zone.id}
                    accessibilityRole="button"
                    onPress={() => {
                      focusZone(zone);
                      setSelectedZoneId(zone.id);
                      // Mantém o modal aberto para comparar zonas.
                    }}
                    style={[styles.zoneRow, isActive && styles.zoneRowActive]}
                  >
                    <View style={styles.zoneLeft}>
                      <View style={[styles.zoneDot, isActive && styles.zoneDotActive]} />
                      <View>
                        <Text style={styles.zoneTitle}>Zona #{idx + 1}</Text>
                        <Text style={styles.zoneMeta}>
                          {zone.count} monstro(s) • raio {formatMeters(zone.radiusMeters)}
                          {coords ? ` • ${formatMeters(haversineMeters(coords, zone.center))}` : ''}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.zoneBadge}>
                      <Text style={styles.zoneBadgeText}>{zone.count}</Text>
                    </View>
                  </Pressable>
                );
              })
            )}

            <View style={styles.sectionDivider} />

            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Reports próximos</Text>
              <Text style={styles.sectionMeta}>
                {reportsLoading ? 'A carregar…' : reportsError ? 'Erro' : `${reports.length}`}
              </Text>
            </View>

            {reportsError ? (
              <Text style={styles.sectionErrorText}>{reportsError}</Text>
            ) : reportsSorted.length === 0 ? (
              <Text style={styles.sectionEmptyText}>Sem reports dentro do raio.</Text>
            ) : (
              reportsSorted.slice(0, 10).map((r) => {
                const addr = reportAddressById[r.id] || '';
                const theme = reportTypeTheme(r.typeKey);
                return (
                  <Pressable
                    key={`rep_row_${r.id}`}
                    accessibilityRole="button"
                    onPress={() => {
                      setAutoFitEnabled(false);
                      mapRef.current?.animateToRegion(
                        {
                          latitude: r.latitude,
                          longitude: r.longitude,
                          latitudeDelta: 0.01,
                          longitudeDelta: 0.01,
                        },
                        520
                      );
                    }}
                    style={styles.reportRow}
                  >
                    <View style={styles.reportRowLeft}>
                      <View style={[styles.reportRowDot, { backgroundColor: theme.dot }]} />
                      <View style={styles.reportRowText}>
                        <Text style={styles.reportRowTitle} numberOfLines={1}>{r.title || 'Report'}</Text>
                        <Text style={styles.reportRowMeta} numberOfLines={1}>
                          {addr || `${formatMeters(haversineMeters(coords, { latitude: r.latitude, longitude: r.longitude }))}`}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.reportRowChevron}>›</Text>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

export default MapScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  map: {
    flex: 1,
  },
  hud: {
    position: 'absolute',
    left: 16,
    right: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: 'rgba(11, 31, 20, 0.82)',
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 14,
  },
  hudTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hudTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  hudPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  hudPillText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  hudSubtitle: {
    marginTop: 3,
    color: COLORS.mutedText,
    fontSize: 12,
  },
  hudHint: {
    marginTop: 6,
    color: 'rgba(243, 255, 241, 0.55)',
    fontSize: 11,
    fontWeight: '600',
  },
  errorBanner: {
    position: 'absolute',
    left: 16,
    right: 16,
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
  hordeIconWrap: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 21,
    backgroundColor: 'rgba(11, 31, 20, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.45)',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(11, 31, 20, 0.98)',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    paddingTop: 14,
    paddingHorizontal: 16,
    maxHeight: '78%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sheetHeaderLeft: {
    flex: 1,
  },
  sheetTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
  },
  sheetSubtitle: {
    marginTop: 2,
    color: COLORS.mutedText,
    fontSize: 12,
  },
  closeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  closeBtnText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },
  selectedCard: {
    marginTop: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 107, 107, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.24)',
  },
  selectedTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },
  selectedBody: {
    marginTop: 4,
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  selectedFoot: {
    marginTop: 2,
    color: COLORS.mutedText,
    fontSize: 12,
  },
  sheetList: {
    paddingTop: 12,
    paddingBottom: 6,
  },
  zoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  zoneRowActive: {
    backgroundColor: 'rgba(191, 232, 185, 0.10)',
    borderColor: 'rgba(191, 232, 185, 0.28)',
  },
  zoneLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 10,
  },
  zoneDot: {
    width: 10,
    height: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 107, 107, 0.65)',
  },
  zoneDotActive: {
    backgroundColor: COLORS.accent,
  },
  zoneTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },
  zoneMeta: {
    marginTop: 2,
    color: COLORS.mutedText,
    fontSize: 12,
  },
  zoneBadge: {
    minWidth: 34,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 107, 107, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.28)',
    alignItems: 'center',
  },
  zoneBadgeText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },
  emptyState: {
    paddingVertical: 20,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },
  emptyBody: {
    marginTop: 6,
    color: COLORS.mutedText,
    fontSize: 12,
    lineHeight: 16,
  },
  fab: {
    position: 'absolute',
    right: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: 'rgba(11, 31, 20, 0.92)',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  fabText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },
  fabSubText: {
    marginTop: 2,
    color: 'rgba(243, 255, 241, 0.70)',
    fontSize: 11,
    fontWeight: '700',
  },
  reportMarker: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportMarkerOuter: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 18,
    backgroundColor: 'rgba(191, 232, 185, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(191, 232, 185, 0.35)',
  },
  reportMarkerInner: {
    width: 7,
    height: 7,
    borderRadius: 7,
    backgroundColor: COLORS.accent,
  },
  callout: {
    width: 260,
  },
  calloutCard: {
    width: '100%',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(11, 31, 20, 0.98)',
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  calloutTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },
  calloutMeta: {
    marginTop: 4,
    color: COLORS.mutedText,
    fontSize: 12,
  },
  calloutHint: {
    marginTop: 8,
    color: COLORS.accent,
    fontSize: 12,
    fontWeight: '800',
  },
  sectionDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginTop: 8,
    marginBottom: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },
  sectionMeta: {
    color: COLORS.mutedText,
    fontSize: 12,
    fontWeight: '800',
  },
  sectionErrorText: {
    color: COLORS.mutedText,
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 10,
  },
  sectionEmptyText: {
    color: COLORS.mutedText,
    fontSize: 12,
    marginBottom: 10,
  },
  reportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  reportRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 10,
  },
  reportRowDot: {
    width: 10,
    height: 10,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
  },
  reportRowText: {
    flex: 1,
  },
  reportRowTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },
  reportRowMeta: {
    marginTop: 2,
    color: COLORS.mutedText,
    fontSize: 12,
  },
  reportRowChevron: {
    color: COLORS.mutedText,
    fontSize: 18,
    fontWeight: '900',
    opacity: 0.7,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg,
    paddingHorizontal: 22,
  },
  titleText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
  },
  helperText: {
    color: COLORS.mutedText,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 10,
    textAlign: 'center',
  },
});
