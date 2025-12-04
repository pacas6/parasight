import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Camera, CameraView } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';

const HomeScreen = () => {
  const [hasPermission, setHasPermission] = useState(null);
  const [facing, setFacing] = useState('back');
  const [isRecording, setIsRecording] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const cameraRef = useRef(null);

  // ✅ pede permissão automaticamente
  useEffect(() => {
    (async () => {
      const { status: camStatus } = await Camera.requestCameraPermissionsAsync();
      const { status: micStatus } = await Camera.requestMicrophonePermissionsAsync();
      setHasPermission(camStatus === 'granted' && micStatus === 'granted');
    })();
  }, []);

  function toggleCameraFacing() {
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  }

  async function handleRecord() {
    if (!cameraRef.current || !isReady) {
      return;
    }

    if (isRecording) {
      await cameraRef.current.stopRecording();
      setIsRecording(false);
    } else {
      try {
        setIsRecording(true);
        const video = await cameraRef.current.recordAsync();
        console.log('🎬 Vídeo gravado em:', video.uri);
        setIsRecording(false);
      } catch (error) {
        console.log('Erro ao gravar:', error);
        setIsRecording(false);
      }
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
          <Ionicons name="camera-reverse-outline" size={30} color="white" />
        </TouchableOpacity>
      </View>

      {/* Botão redondo para filmar */}
      <View style={styles.bottomCenter}>
        <TouchableOpacity
          onPress={handleRecord}
          style={[styles.recordButton, isRecording && styles.recording]}
        />
      </View>
    </View>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  camera: {
    flex: 1,
  },
  message: {
    textAlign: 'center',
    color: 'white',
    marginTop: 20,
  },
  topRight: {
    position: 'absolute',
    top: 50,
    right: 20,
  },
  flipButton: {
    backgroundColor: 'rgba(0,0,0,0.3)',
    padding: 10,
    borderRadius: 30,
  },
  bottomCenter: {
    position: 'absolute',
    bottom: 60,
    alignSelf: 'center',
  },
  recordButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'red',
    borderWidth: 4,
    borderColor: 'white',
  },
  recording: {
    backgroundColor: '#b30000',
    borderColor: 'white',
    transform: [{ scale: 0.9 }],
  },
});

