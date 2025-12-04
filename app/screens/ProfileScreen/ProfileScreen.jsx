import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';

const ProfileScreen = () => {

  const { user, logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (e) {
      console.log('Erro ao terminar sessão', e);
    }
  };

  const isLogged = !!user;
  const displayName = user?.displayName || 'Caçador anónimo';
  const email = user?.email || '—';
  const uid = user?.uid || '—';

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

        <View style={styles.card}>
          <Text style={styles.label}>Nome</Text>
          <Text style={styles.value}>{displayName}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>E-mail</Text>
          <Text style={styles.value}>{email}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>ID de utilizador (UID)</Text>
          <Text style={styles.value}>{uid}</Text>
        </View>

        {/* Outras definições podem ser adicionadas aqui (tema, notificações, etc.) */}

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} disabled={!isLogged}>
          <Text style={styles.logoutText}>{isLogged ? 'Terminar sessão' : 'Terminar sessão (indisponível)'}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default ProfileScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  infoBanner: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#fff3cd',
    borderWidth: 1,
    borderColor: '#ffeeba',
    marginBottom: 16,
  },
  infoBannerTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8a6d3b',
    marginBottom: 4,
  },
  infoBannerText: {
    fontSize: 13,
    color: '#8a6d3b',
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
    backgroundColor: '#ff3b30',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  logoutText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
