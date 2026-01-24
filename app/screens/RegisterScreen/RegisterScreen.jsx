import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  SafeAreaView,
  Pressable,
} from 'react-native';
import * as Feather from 'react-native-feather';
import { useAuth } from '../../contexts/AuthContext';
import * as ImagePicker from 'expo-image-picker';

const RegisterScreen = ({ navigation }) => {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [photo, setPhoto] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const pickPhoto = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permission.status !== 'granted') {
        setError('Permissão negada para aceder às fotos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (result.canceled) return;
      const asset = result.assets?.[0];
      if (!asset?.uri) return;

      setPhoto({
        uri: asset.uri,
        name: 'profile.jpg',
        type: asset.mimeType || 'image/jpeg',
      });
    } catch (e) {
      console.log('Erro ao escolher foto', e);
      setError('Não foi possível escolher a foto.');
    }
  };

  const handleRegister = async () => {
    if (!name || !email || !password || !confirmPassword) {
      setError('Preencha todos os campos.');
      return;
    }
    if (password !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }
    if (!photo) {
      setError('Escolha uma foto de perfil.');
      return;
    }
    try {
      setLoading(true);
      setError('');
      await register({
        username: name.trim(),
        email: email.trim(),
        password,
        file: photo,
      });
      // Opcional: aqui poderia atualizar o displayName com o nome via updateProfile
      navigation.reset({
        index: 0,
        routes: [{ name: 'BottomNavigation' }],
      });
    } catch (e) {
      console.log('Erro ao registrar', e);
      setError('Não foi possível cadastrar. Verifique os dados.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topRow}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backButton}
              accessibilityRole="button"
            >
              <Feather.ChevronLeft color={COLORS.text} width={18} height={18} />
              <Text style={styles.backText}>Voltar</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.header}>
            <View style={styles.logoWrap}>
              <Image
                source={require('../../../assets/parasight-logo.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.title}>Criar conta</Text>
            <Text style={styles.subtitle}>Junta-te à tua comunidade e recebe alertas em tempo real.</Text>
          </View>

          <View style={styles.card}>
            {error ? (
              <View style={styles.errorBox}>
                <Feather.AlertCircle color={COLORS.danger} width={18} height={18} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>Foto de perfil</Text>
            <View style={styles.photoRow}>
              <Pressable style={styles.photoButton} onPress={pickPhoto} accessibilityRole="button">
                <View style={styles.photoCircle}>
                  {photo?.uri ? (
                    <Image source={{ uri: photo.uri }} style={styles.photoPreview} />
                  ) : (
                    <Feather.User color={COLORS.text} width={18} height={18} />
                  )}
                </View>
                <View style={styles.photoTextCol}>
                  <Text style={styles.photoTitle}>{photo?.uri ? 'Alterar foto' : 'Escolher foto'}</Text>
                  <Text style={styles.photoHint} numberOfLines={1}>
                    {photo?.uri ? 'Selecionada' : 'Quadrada (1:1) fica melhor'}
                  </Text>
                </View>
              </Pressable>
            </View>

            <Text style={styles.label}>Nome</Text>
            <TextInput
              style={styles.input}
              placeholder="Como queres ser identificado"
              placeholderTextColor={COLORS.placeholder}
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              selectionColor={COLORS.accent}
            />

            <Text style={styles.label}>E-mail</Text>
            <TextInput
              style={styles.input}
              placeholder="ex: voce@comunidade.com"
              placeholderTextColor={COLORS.placeholder}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="emailAddress"
              selectionColor={COLORS.accent}
            />

            <Text style={styles.label}>Senha</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={[styles.input, styles.passwordInput]}
                placeholder="Cria uma senha"
                placeholderTextColor={COLORS.placeholder}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                autoCapitalize="none"
                textContentType="newPassword"
                selectionColor={COLORS.accent}
              />
              <Pressable
                style={styles.eyeButton}
                onPress={() => setShowPassword(!showPassword)}
                accessibilityRole="button"
              >
                {showPassword ? (
                  <Feather.EyeOff color={COLORS.mutedText} width={18} height={18} />
                ) : (
                  <Feather.Eye color={COLORS.mutedText} width={18} height={18} />
                )}
              </Pressable>
            </View>

            <Text style={styles.label}>Confirmar senha</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={[styles.input, styles.passwordInput]}
                placeholder="Repete a senha"
                placeholderTextColor={COLORS.placeholder}
                secureTextEntry={!showConfirmPassword}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                autoCapitalize="none"
                textContentType="password"
                selectionColor={COLORS.accent}
              />
              <Pressable
                style={styles.eyeButton}
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                accessibilityRole="button"
              >
                {showConfirmPassword ? (
                  <Feather.EyeOff color={COLORS.mutedText} width={18} height={18} />
                ) : (
                  <Feather.Eye color={COLORS.mutedText} width={18} height={18} />
                )}
              </Pressable>
            </View>

            <TouchableOpacity
              style={[styles.primaryButton, loading ? styles.primaryButtonDisabled : null]}
              onPress={handleRegister}
              disabled={loading}
              accessibilityRole="button"
            >
              {loading ? (
                <ActivityIndicator color={COLORS.ink} />
              ) : (
                <Text style={styles.primaryButtonText}>Cadastrar</Text>
              )}
            </TouchableOpacity>

            <View style={styles.loginRow}>
              <Text style={styles.loginText}>Já tens uma conta?</Text>
              <TouchableOpacity onPress={() => navigation.navigate('LoginScreen')} accessibilityRole="button">
                <Text style={styles.loginLink}>Entrar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const COLORS = {
  bg: '#0B1F14',
  card: 'rgba(243, 255, 241, 0.06)',
  border: 'rgba(215, 242, 210, 0.14)',
  accent: '#BFE8B9',
  text: '#F3FFF1',
  mutedText: 'rgba(243, 255, 241, 0.78)',
  placeholder: 'rgba(243, 255, 241, 0.45)',
  ink: '#082012',
  danger: '#FF6B6B',
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 24,
  },
  topRow: {
    height: 44,
    justifyContent: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(243, 255, 241, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(215, 242, 210, 0.12)',
  },
  backText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
    opacity: 0.9,
  },
  header: {
    alignItems: 'center',
    paddingTop: 8,
    marginBottom: 18,
  },
  logoWrap: {
    width: 86,
    height: 86,
    borderRadius: 20,
    backgroundColor: 'rgba(215, 242, 210, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(215, 242, 210, 0.12)',
    marginBottom: 14,
  },
  logo: {
    width: 56,
    height: 56,
  },
  title: {
    color: COLORS.text,
    fontSize: 26,
    fontWeight: '800',
    marginBottom: 6,
    letterSpacing: 0.2,
  },
  subtitle: {
    color: COLORS.mutedText,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 320,
  },
  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 16,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255, 107, 107, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.25)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  errorText: {
    color: 'rgba(255, 230, 230, 0.95)',
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  label: {
    color: COLORS.mutedText,
    fontSize: 13,
    marginBottom: 8,
    marginTop: 6,
  },
  input: {
    height: 50,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 16,
    color: COLORS.text,
    backgroundColor: 'rgba(243, 255, 241, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(215, 242, 210, 0.16)',
  },
  passwordRow: {
    position: 'relative',
    justifyContent: 'center',
    marginBottom: 6,
  },
  photoRow: {
    marginBottom: 10,
  },
  photoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 56,
    borderRadius: 16,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(243, 255, 241, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(215, 242, 210, 0.16)',
  },
  photoCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(191, 232, 185, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(215, 242, 210, 0.20)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoPreview: {
    width: 40,
    height: 40,
  },
  photoTextCol: {
    flex: 1,
  },
  photoTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  photoHint: {
    color: COLORS.mutedText,
    fontSize: 12,
    marginTop: 2,
  },
  passwordInput: {
    paddingRight: 44,
  },
  eyeButton: {
    position: 'absolute',
    right: 14,
    height: 44,
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: {
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  primaryButtonDisabled: {
    opacity: 0.75,
  },
  primaryButtonText: {
    color: COLORS.ink,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
  },
  loginText: {
    color: COLORS.mutedText,
    fontSize: 13,
  },
  loginLink: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '800',
  },
});

export default RegisterScreen;
