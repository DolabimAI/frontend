import React from 'react';
import { ScrollView, StyleSheet, Text, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ScreenHeader from '@/components/ScreenHeader';
import { Card } from '@/components/ui';
import { ONAM_METNI } from '@/constants/onam';
import { Colors, Type } from '@/constants/theme';

/**
 * Onam metni (B10, Profil'den). Kayıt'taki Onam metni sayfasıyla (src/app/onam.tsx) aynı metin;
 * o sayfa yalnızca oturum yokken açılabildiği için Profil'de ayrı sayfa var.
 */
export default function OnamMetniScreen() {
  const theme = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScreenHeader title="Onam metni" />
      <ScrollView contentContainerStyle={styles.container}>
        <Card>
          <Text style={[styles.text, { color: theme.text }]}>{ONAM_METNI}</Text>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { padding: 18, paddingBottom: 48 },
  text: { fontFamily: Type.regular, fontSize: 15, lineHeight: 22 },
});
