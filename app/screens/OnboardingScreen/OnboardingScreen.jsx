import React, { useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import * as Feather from 'react-native-feather';
import { useAuth } from '../../contexts/AuthContext';

const STORAGE_KEY_HAS_ONBOARDED = 'parasight.hasOnboarded';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function OnboardingScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();

  const slides = useMemo(
    () => [
      {
        key: 'intro',
        title: 'Parasight',
        description:
          'Alertas comunitários em tempo real num mundo infestado. Marca zonas perigosas, confirma no chat e ajuda outras pessoas a sobreviver.',
        icon: 'Shield',
      },
      {
        key: 'map',
        title: 'Mapa de zonas infestadas',
        description:
          'Vê no mapa áreas perigosas e padrões de atividade. Evita rotas arriscadas e planeia deslocações com mais segurança.',
        icon: 'MapPin',
      },
      {
        key: 'reports',
        title: 'Faz reports rápidos',
        description:
          'Reporta avistamentos e sinais recentes. Um alerta cedo pode evitar que outras pessoas entrem numa zona infetada.',
        icon: 'AlertTriangle',
      },
      {
        key: 'chats',
        title: 'Subscreve a chats',
        description:
          'Entra em chats por zona/comunidade para combinar rotas, pedir ajuda e confirmar reports com outras pessoas.',
        icon: 'MessageCircle',
      },
      {
        key: 'infected',
        title: 'Tipos de infetados (estilo The Last of Us)',
        description:
          '• Corredor (Runner): rápido e imprevisível\n• Espreitador (Stalker): caça nas sombras\n• Estalador (Clicker): reage ao som\n• Baiacu (Bloater): resistente e letal\n• Tremedor (Shambler): esporos agressivos a curta distância',
        icon: 'Skull',
      },
      {
        key: 'ready',
        title: 'Pronto para começar?',
        description:
          'Confirma informações no chat, evita zonas assinaladas e reporta apenas quando tiveres certeza. A comunidade depende disso.',
        icon: 'Compass',
      },
    ],
    []
  );

  const listRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const goToNext = () => {
    const nextIndex = Math.min(activeIndex + 1, slides.length - 1);
    if (nextIndex === activeIndex) return;
    listRef.current?.scrollToIndex({ index: nextIndex, animated: true });
  };

  const finish = async () => {
    await AsyncStorage.setItem(STORAGE_KEY_HAS_ONBOARDED, 'true');

    navigation.reset({
      index: 0,
      routes: [{ name: user ? 'BottomNavigation' : 'LoginScreen' }],
    });
  };

  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    if (!viewableItems?.length) return;
    const index = viewableItems[0]?.index ?? 0;
    setActiveIndex(index);
  }).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 60,
  }).current;

  const renderIcon = (name) => {
    const Icon = Feather?.[name];
    if (!Icon) return null;
    return <Icon color="#D7F2D2" width={54} height={54} />;
  };

  const renderItem = ({ item }) => {
    return (
      <View style={[styles.slide, { width: SCREEN_WIDTH }]}
      >
        <View style={styles.iconWrap}>{renderIcon(item.icon)}</View>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.description}>{item.description}</Text>
      </View>
    );
  };

  const isLast = activeIndex === slides.length - 1;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View pointerEvents="none" style={styles.bgDecor}>
        <View style={styles.glowA} />
        <View style={styles.glowB} />
      </View>

      <View style={styles.topBar}>
        <View style={styles.topSpacer} />
        <TouchableOpacity onPress={finish} accessibilityRole="button">
          <Text style={styles.skip}>Pular</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={listRef}
        data={slides}
        renderItem={renderItem}
        keyExtractor={(item) => item.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        bounces={false}
      />

      <View style={styles.footer}>
        <View style={styles.dots}>
          {slides.map((_, idx) => (
            <View
              key={idx}
              style={[styles.dot, idx === activeIndex ? styles.dotActive : null]}
            />
          ))}
        </View>

        <TouchableOpacity
          onPress={isLast ? finish : goToNext}
          style={[styles.cta, isLast ? styles.ctaPrimary : styles.ctaSecondary]}
          accessibilityRole="button"
        >
          <Text style={styles.ctaText}>{isLast ? 'Começar' : 'Próximo'}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1F14',
  },
  topBar: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    color: '#BFE8B9',
    fontSize: 14,
    letterSpacing: 0.5,
    opacity: 0.9,
  },
  skip: {
    color: '#D7F2D2',
    fontSize: 14,
    opacity: 0.95,
  },
  slide: {
    paddingHorizontal: 22,
    paddingVertical: 26,
    justifyContent: 'center',
  },
  iconWrap: {
    width: 86,
    height: 86,
    borderRadius: 20,
    backgroundColor: 'rgba(215, 242, 210, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
    borderWidth: 1,
    borderColor: 'rgba(215, 242, 210, 0.14)',
  },
  title: {
    color: '#F3FFF1',
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 12,
  },
  description: {
    color: 'rgba(243, 255, 241, 0.82)',
    fontSize: 16,
    lineHeight: 24,
  },
  footer: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 18,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(215, 242, 210, 0.22)',
    marginHorizontal: 6,
  },
  dotActive: {
    width: 18,
    backgroundColor: '#BFE8B9',
  },
  cta: {
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaPrimary: {
    backgroundColor: '#BFE8B9',
  },
  ctaSecondary: {
    backgroundColor: 'rgba(215, 242, 210, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(215, 242, 210, 0.18)',
  },
  ctaText: {
    color: '#082012',
    fontSize: 16,
    fontWeight: '700',
  },
  bgDecor: {
    ...StyleSheet.absoluteFillObject,
  },
  glowA: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 320,
    backgroundColor: 'rgba(191, 232, 185, 0.08)',
    top: -140,
    left: -110,
  },
  glowB: {
    position: 'absolute',
    width: 420,
    height: 420,
    borderRadius: 420,
    backgroundColor: 'rgba(215, 242, 210, 0.06)',
    bottom: -220,
    right: -180,
  },
  topSpacer: {
    width: 64,
  },
});
