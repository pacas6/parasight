import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, TextInput, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import { COLORS } from '../../theme/colors';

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

const PhotoDetailScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { photo } = route.params || {};

  const [comment, setComment] = useState(photo?.comments || '');

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>{'<'} Voltar</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Detalhe da foto</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {photo?.uri ? (
          <Image source={{ uri: photo.uri }} style={styles.image} />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <Text style={styles.placeholderText}>Sem imagem</Text>
          </View>
        )}

        <View style={styles.infoSection}>
          <Text style={styles.label}>Localização</Text>
          <Text style={styles.value}>{photo?.location || 'Desconhecida'}</Text>

          <Text style={[styles.label, styles.labelSpacing]}>Data</Text>
          <Text style={styles.value}>{formatDateTime(photo?.date)}</Text>
        </View>

        <View style={styles.commentsSection}>
          <Text style={styles.label}>Comentários</Text>
          <TextInput
            style={styles.textArea}
            multiline
            placeholder="Escreve os teus comentários sobre esta captura..."
            placeholderTextColor={COLORS.placeholder}
            value={comment}
            onChangeText={setComment}
            selectionColor={COLORS.accent}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default PhotoDetailScreen;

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
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.text,
    marginLeft: 8,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  image: {
    width: '100%',
    height: 320,
    backgroundColor: 'rgba(243, 255, 241, 0.08)',
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    color: COLORS.mutedText,
  },
  infoSection: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.mutedText,
  },
  labelSpacing: {
    marginTop: 12,
  },
  value: {
    fontSize: 16,
    color: COLORS.text,
    marginTop: 2,
  },
  commentsSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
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
  textArea: {
    marginTop: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    padding: 12,
    minHeight: 120,
    textAlignVertical: 'top',
    fontSize: 15,
    color: COLORS.text,
  },
});
