import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Camera, CameraView } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { COLORS } from '../../theme/colors';

const HomeScreen = () => {
  const navigation = useNavigation();
  const [hasPermission, setHasPermission] = useState(null);
  const [facing, setFacing] = useState('back');
  const [isReady, setIsReady] = useState(false);
  const cameraRef = useRef(null);

  // ✅ pede permissão automaticamente
  useEffect(() => {
    (async () => {
      const { status: camStatus } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(camStatus === 'granted');
    })();
  }, []);

  function toggleCameraFacing() {
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  }

  async function handleTakePhoto() {
    if (!cameraRef.current || !isReady) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.85, skipProcessing: true });
      if (!photo?.uri) return;

      navigation.navigate('ReportCreate', {
        origin: 'camera',
        autoOpenCamera: false,
        initialAsset: {
          uri: photo.uri,
          fileName: `report_${Date.now()}.jpg`,
          mimeType: 'image/jpeg',
          type: 'image/jpeg',
        },
      });
    } catch (e) {
      console.log('Erro ao tirar foto:', e);
    }
  }

  if (hasPermission === null) {
    return <View style={styles.container} />;
  }

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>Precisamos da tua permissão para usar a câmara.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing={facing}
        onCameraReady={() => setIsReady(true)}
      />

      {/* Flip button no canto superior direito */}
      <View style={styles.topRight}>
        <TouchableOpacity onPress={toggleCameraFacing} style={styles.flipButton}>
          <Ionicons name="camera-reverse-outline" size={30} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      {/* Botão redondo para tirar foto */}
      <View style={styles.bottomCenter}>
        <TouchableOpacity
          onPress={handleTakePhoto}
          style={styles.captureButton}
        />
      </View>
    </View>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  camera: {
    flex: 1,
  },
  message: {
    textAlign: 'center',
    color: COLORS.text,
    marginTop: 20,
    paddingHorizontal: 18,
  },
  topRight: {
    position: 'absolute',
    top: 50,
    right: 20,
  },
  flipButton: {
    backgroundColor: COLORS.surface,
    padding: 10,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  bottomCenter: {
    position: 'absolute',
    bottom: 60,
    alignSelf: 'center',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.accent,
    borderWidth: 4,
    borderColor: 'rgba(243, 255, 241, 0.85)',
  },
});

