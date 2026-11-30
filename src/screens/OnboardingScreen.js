import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, ErrorBox } from '../components/ui';
import { Colors, Radius, Type } from '../constants/theme';
import { apiCall } from '../services/api';

// Bilgilendirme (B3a, plan C.3). Rota dosyası src/app/bilgilendirme.tsx; yönlendirme onOnboardingComplete'te (AuthGate).
// Görünüm (B-2): renkler temadan, kart ve düğme Sude'nin ortak bileşenlerinden; ekranın mantığı değişmedi.
export default function OnboardingScreen({ onOnboardingComplete }) {
  const theme = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleAccept = async () => {
    setErrorMessage('');
    setLoading(true);
    try {
      // POST /api/me/onboarding: gövde yok, başarıda 204 (boş cevap). Başarı isteğin hatasız bitmesidir.
      await apiCall('/api/me/onboarding', 'POST');
      onOnboardingComplete();
    } catch (error) {
      // Onay kaydedilmeden çıkılırsa sonraki açılışta Bilgilendirme yeniden açılır (AuthGate).
      setErrorMessage(error?.message || 'Onay kaydedilemedi, tekrar dene.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.container}>
        <Text style={[styles.title, { color: theme.text }]}>{"DolabımAI'ya Hoş Geldin!"}</Text>

        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
          <Card>
            <Text style={[styles.cardTitle, { color: theme.tint }]}>Başlamadan önce</Text>
            <Text style={[styles.paragraph, { color: theme.text }]}>
              Önerilerin düzgün çalışması için dolabına şunları ekle: 6 üst ve 5 alt ya da 5 tek parça; 3 ayakkabı; 2 dış giyim. Kıyafeti gün ışığında, düz bir zemine serip üstten çek.
            </Text>
            <Text style={[styles.paragraph, { color: theme.text }]}>
              Aksesuarı beğenmezsen kombini reddetmeden önce değiştir ya da kaldır.
            </Text>
          </Card>
        </ScrollView>

        {/* "Okudum ve anladım" işaretlenmeden Devam et pasif */}
        <TouchableOpacity
          style={styles.consentRow}
          onPress={() => setAccepted(!accepted)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: accepted }}
        >
          <View
            style={[
              styles.checkbox,
              { borderColor: theme.tint, backgroundColor: accepted ? theme.tint : 'transparent' },
            ]}
          >
            {accepted ? <Ionicons name="checkmark" size={16} color={theme.onPrimary} /> : null}
          </View>
          <Text style={[styles.consentText, { color: theme.text }]}>Okudum ve anladım</Text>
        </TouchableOpacity>

        {errorMessage ? <ErrorBox message={errorMessage} /> : null}

        <Button
          title={errorMessage ? 'Tekrar dene' : 'Devam et'}
          onPress={handleAccept}
          loading={loading}
          disabled={!accepted || loading}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1, padding: 24, paddingBottom: 32 },
  title: { fontFamily: Type.black, fontSize: 28, textAlign: 'center', marginTop: 16, marginBottom: 20 },
  scroll: { flex: 1, marginBottom: 16 },
  cardTitle: { fontFamily: Type.bold, fontSize: 18, marginBottom: 12 },
  paragraph: { fontFamily: Type.regular, fontSize: 15, lineHeight: 22, marginBottom: 12 },
  consentRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 1.5,
    borderRadius: Radius.sm / 2,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  consentText: { fontFamily: Type.regular, fontSize: 15 },
});
