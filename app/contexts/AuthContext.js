import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiLogin, apiRegister } from '../api/auth';
import { apiUrl } from '../config/api';

const AuthContext = createContext(null);

const STORAGE_KEY_AUTH_USER = 'parasight.auth.user';

function normalizeUser(payload) {
  if (!payload) return null;

  // Be permissive with backend response shapes
  const candidate = payload.user ?? payload.data ?? payload;

  const rawProfileImageUrl =
    candidate.profileImageUrl ||
    payload.profileImageUrl ||
    '';

  const rawPhotoUrl =
    candidate.photoUrl ||
    candidate.photoURL ||
    candidate.profilePhotoUrl ||
    candidate.profilePictureUrl ||
    candidate.profileImageUrl ||
    candidate.profileImage ||
    candidate.avatarUrl ||
    candidate.avatar ||
    candidate.imageUrl ||
    candidate.fileUrl ||
    candidate.fileURL ||
    candidate?.photo?.url ||
    candidate?.photo?.uri ||
    candidate?.avatar?.url ||
    candidate?.avatar?.uri ||
    payload.photoUrl ||
    payload.photoURL ||
    payload.profilePhotoUrl ||
    payload.profilePictureUrl ||
    payload.profileImageUrl ||
    payload.avatarUrl ||
    payload.imageUrl ||
    payload.fileUrl ||
    payload.fileURL ||
    payload?.photo?.url ||
    payload?.avatar?.url ||
    '';

  const resolvedProfileImageUrl = rawProfileImageUrl ? apiUrl(rawProfileImageUrl) : '';
  const resolvedPhotoUrl = rawPhotoUrl ? apiUrl(rawPhotoUrl) : '';

  const photoUrl = resolvedProfileImageUrl || resolvedPhotoUrl;

  const resolvedId =
    candidate.id ??
    candidate._id ??
    candidate.uid ??
    candidate.userId ??
    payload.userId ??
    '';

  const resolvedUsername = candidate.username || candidate.name || candidate.displayName || '';

  return {
    // keep any extra fields
    ...candidate,

    // Normalize AFTER spreading so we never overwrite with undefined/null.
    id: String(resolvedId || ''),
    username: String(resolvedUsername || ''),
    email: String(candidate.email || ''),
    photoUrl,
    profileImageUrl: resolvedProfileImageUrl || candidate.profileImageUrl || payload.profileImageUrl || '',
  };
}

export const AuthProvider = ({ children }) => {

  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY_AUTH_USER);
        if (!mounted) return;
        setUser(stored ? JSON.parse(stored) : null);
      } catch {
        if (!mounted) return;
        setUser(null);
      } finally {
        if (!mounted) return;
        setInitializing(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const login = async (email, password) => {
    const data = await apiLogin({
      email,
      passwordHash: password,
    });

    const userData = normalizeUser(data) || { email };
    setUser(userData);
    await AsyncStorage.setItem(STORAGE_KEY_AUTH_USER, JSON.stringify(userData));
    return userData;
  };

  const register = async ({ username, email, password, file }) => {
    const data = await apiRegister({
      username,
      email,
      passwordHash: password,
      isLocationShared: true,
      file,
    });

    const userData = normalizeUser(data) || { username, email };
    setUser(userData);
    await AsyncStorage.setItem(STORAGE_KEY_AUTH_USER, JSON.stringify(userData));
    return userData;
  };

  const grantXp = async (delta) => {
    if (!delta) return;
    let nextUser = null;
    setUser((prev) => {
      if (!prev) return prev;
      const current = Number.isFinite(Number(prev.points)) ? Number(prev.points) : 0;
      const updatedPoints = current + Number(delta);
      nextUser = { ...prev, points: updatedPoints };
      return nextUser;
    });

    if (nextUser) {
      try {
        await AsyncStorage.setItem(STORAGE_KEY_AUTH_USER, JSON.stringify(nextUser));
      } catch {
        // best-effort only
      }
    }
  };

  const logout = async () => {
    setUser(null);
    await AsyncStorage.removeItem(STORAGE_KEY_AUTH_USER);
    return Promise.resolve();
  };

  const value = useMemo(
    () => ({ user, initializing, login, register, logout, grantXp }),
    [user, initializing]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return ctx;
};
