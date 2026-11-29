import React from 'react';
import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { Colors, Type } from '@/constants/theme';

interface ScreenHeaderProps {
  title: string;
}

/**
 * Alt sayfaların üst satırı (B10, Profil'in alt sayfaları): solda geri oku, ortada başlık.
 * Geri gidilecek ekran yoksa (ör. uygulama bu sayfada yeniden açıldıysa) Profil açılır.
 */
export default function ScreenHeader({ title }: ScreenHeaderProps) {
  const router = useRouter();
  const theme = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/profil'));

  return (
    <View style={styles.row}>
      <Pressable onPress={goBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Geri">
        <Ionicons name="chevron-back" size={26} color={theme.text} />
      </Pressable>
      <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
        {title}
      </Text>
      {/* Başlık ortada kalsın diye sağda geri okuyla aynı genişlikte boşluk */}
      <View style={styles.side} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  title: { flex: 1, textAlign: 'center', fontFamily: Type.bold, fontSize: 18 },
  side: { width: 26 },
});
