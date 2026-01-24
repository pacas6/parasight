import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useAuth } from '../../contexts/AuthContext';
import { COLORS } from '../../theme/colors';
import { apiUrl } from '../../config/api';

const ProfileScreen = () => {

  const navigation = useNavigation();
  const { user, logout } = useAuth();
  const didAutoOpenGalleryRef = useRef(false);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (e) {
      console.log('Erro ao terminar sessão', e);
    } finally {
      navigation.reset({
        index: 0,
        routes: [{ name: 'LoginScreen' }],
      });
    }
  };

  const isLogged = !!user;
  const usernameRaw = user?.username || user?.displayName || user?.name || user?.email?.split?.('@')?.[0] || '';
  const username = usernameRaw || 'Caçador anónimo';
  const email = user?.email || '—';
  const uid = user?.uid || '—';

  const points = Number.isFinite(Number(user?.points)) ? Number(user?.points) : null;
  const rankTitle = user?.rankTitle ? String(user?.rankTitle) : '';
  const rawPhotoUrl =
    user?.profileImageUrl ||
    user?.photoUrl ||
    user?.photoURL ||
    user?.profilePhotoUrl ||
    user?.profilePictureUrl ||
    user?.avatarUrl ||
    user?.imageUrl ||
    user?.fileUrl ||
    '';
  const photoUrl = rawPhotoUrl ? apiUrl(rawPhotoUrl) : '';

  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    // Se a URL mudou (ex: depois do login), tenta carregar novamente.
    setAvatarError(false);
  }, [photoUrl]);

  useEffect(() => {
    if (!__DEV__) return;
    console.log('[Profile] user.profileImageUrl:', user?.profileImageUrl);
    console.log('[Profile] resolved avatar url:', photoUrl);
  }, [user, photoUrl]);

  const handle = useMemo(() => String(username)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_\.]/g, ''), [username]);

  const openGallery = useCallback(() => {
    navigation.navigate('LibraryScreen', { title: 'Minha Galeria' });
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      if (!isLogged) return;
      if (didAutoOpenGalleryRef.current) return;
      didAutoOpenGalleryRef.current = true;
      openGallery();
    }, [isLogged, openGallery])
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Perfil</Text>
      </View>

      <View style={styles.content}>
        {!isLogged && (
          <View style={styles.infoBanner}>
            <Text style={styles.infoBannerTitle}>Nenhum utilizador autenticado</Text>
            <Text style={styles.infoBannerText}>
              Estás a ver esta tela em modo de teste. Faz login para veres os teus dados reais.
            </Text>
          </View>
        )}

        <View style={styles.profileHeaderRow}>
          <View style={styles.avatarCircle}>
            {photoUrl && !avatarError ? (
              <Image
                source={{ uri: photoUrl }}
                style={styles.avatarImage}
                key={photoUrl}
                onError={() => setAvatarError(true)}
              />
            ) : (
              <Text style={styles.avatarInitial}>
                {username?.charAt(0)?.toUpperCase() || 'U'}
              </Text>
            )}
          </View>
          <View style={styles.profileTextContainer}>
            <Text style={styles.profileName}>{username}</Text>
            {isLogged && (rankTitle || points !== null) ? (
              <View style={styles.rankRow}>
                {rankTitle ? (
                  <View style={styles.rankPill}>
                    <Text style={styles.rankPillText}>{rankTitle}</Text>
                  </View>
                ) : null}
                {points !== null ? <Text style={styles.pointsText}>{points} XP</Text> : null}
              </View>
            ) : null}
            <Text style={styles.profileEmail}>{email}</Text>
            {isLogged && handle ? <Text style={styles.profileHandle}>@{handle}</Text> : null}
          </View>
        </View>

        <View style={styles.menuContainer}>
          <TouchableOpacity style={styles.menuItem} activeOpacity={0.7}>
            <Text style={styles.menuItemText}>Definições</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={openGallery}
          >
            <Text style={styles.menuItemText}>Minha Galeria</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} activeOpacity={0.7}>
            <Text style={styles.menuItemText}>Ajuda e suporte</Text>
          </TouchableOpacity>
        </View>

        {/* Outras definições podem ser adicionadas aqui (tema, notificações, etc.) */}

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Sair</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default ProfileScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  infoBanner: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  infoBannerTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  infoBannerText: {
    fontSize: 13,
    color: COLORS.mutedText,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f5f5f5',
    marginBottom: 24,
  },
  label: {
    fontSize: 13,
    color: '#777',
    marginBottom: 4,
  },
  value: {
    fontSize: 16,
    color: '#111',
    fontWeight: '500',
  },
  logoutButton: {
    marginTop: 'auto',
    backgroundColor: COLORS.danger,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  logoutText: {
    color: '#1A0C0C',
    fontSize: 16,
    fontWeight: 'bold',
  },
  profileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    overflow: 'hidden',
  },
  avatarImage: {
    width: 64,
    height: 64,
  },
  avatarInitial: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  profileTextContainer: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 2,
  },
  profileEmail: {
    fontSize: 14,
    color: COLORS.mutedText,
  },
  profileHandle: {
    fontSize: 12,
    color: COLORS.placeholder,
    marginTop: 3,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
    marginBottom: 4,
  },
  rankPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(191, 232, 185, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(191, 232, 185, 0.28)',
  },
  rankPillText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },
  pointsText: {
    color: COLORS.mutedText,
    fontSize: 12,
    fontWeight: '800',
  },
  menuContainer: {
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 4,
    marginBottom: 24,
  },
  menuItem: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  menuItemText: {
    fontSize: 16,
    color: COLORS.text,
  },
});
