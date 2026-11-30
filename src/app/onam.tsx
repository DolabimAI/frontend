import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card } from '@/components/ui';
import { ONAM_METNI } from '@/constants/onam';
import { Colors, Type } from '@/constants/theme';

/**
 * Onam metni (B2, plan C.2 adım 6). Kayıt ekranındaki "Onam metnini" bağlantısı bu sayfayı açar.
 * Metin src/constants/onam.ts'te; Profil'deki Onam metni sayfası da (B10) aynı metni gösterir.
 * Görünüm (B-2): renkler temadan, kart ve düğme Sude'nin ortak bileşenlerinden.
 */
export default function OnamRoute() {
  const theme = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  // Yığında Kayıt varsa ona döner (yazılanlar kaybolmaz); yoksa (ör. uygulama bu sayfada yeniden açıldıysa) Kayıt açılır.
  const goBackToRegister = () => router.dismissTo('/kayit');

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.container}>
        <Text style={[styles.title, { color: theme.text }]}>Onam metni</Text>
        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
          <Card>
            <Text style={[styles.paragraph, { color: theme.text }]}>{ONAM_METNI}</Text>
          </Card>
        </ScrollView>
        <Button title="Kayda dön" onPress={goBackToRegister} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1, padding: 24, paddingBottom: 32 },
  title: { fontFamily: Type.bold, fontSize: 22, textAlign: 'center', marginTop: 8, marginBottom: 16 },
  scroll: { flex: 1, marginBottom: 16 },
  paragraph: { fontFamily: Type.regular, fontSize: 15, lineHeight: 22 },
});
