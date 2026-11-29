import React from 'react';
import { Linking, ScrollView, StyleSheet, Text, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ScreenHeader from '@/components/ScreenHeader';
import { Button, Card } from '@/components/ui';
import { Colors, Type } from '@/constants/theme';

// Araştırma ekibinin iletişim adresi (onam metnindeki "iletişim" maddesiyle aynı olmalı).
const ILETISIM_EPOSTA = 'ekip-eposta@ornek.com';

/** Bize ulaşın (B10): soru, sorun ya da verilerinle ilgili istekler için ekibin adresi. */
export default function BizeUlasinScreen() {
  const theme = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];

  const openMail = () => {
    Linking.openURL(`mailto:${ILETISIM_EPOSTA}?subject=${encodeURIComponent('DolabımAI')}`).catch(() => {
      // Telefonda e-posta uygulaması yoksa adres ekranda zaten yazılı
    });
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScreenHeader title="Bize ulaşın" />
      <ScrollView contentContainerStyle={styles.container}>
        <Card style={styles.card}>
          <Text style={[styles.text, { color: theme.text }]}>
            Uygulamada takıldığın bir yer, bir sorunun ya da verilerinle ilgili bir isteğin olursa araştırma ekibine yazabilirsin.
          </Text>
          <Text selectable style={[styles.mail, { color: theme.tint }]}>
            {ILETISIM_EPOSTA}
          </Text>
        </Card>
        <Button title="E-posta gönder" onPress={openMail} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { padding: 18, paddingBottom: 48, gap: 14 },
  card: { gap: 10 },
  text: { fontFamily: Type.regular, fontSize: 15, lineHeight: 22 },
  mail: { fontFamily: Type.bold, fontSize: 16 },
});
