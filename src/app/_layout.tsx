import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';
import {
  useFonts,
  Lato_300Light,
  Lato_400Regular,
  Lato_700Bold,
  Lato_900Black,
} from '@expo-google-fonts/lato';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { Colors } from '@/constants/theme';
import AuthGate, { useAuth } from '@/components/AuthGate';

SplashScreen.preventAutoHideAsync();

// Açılışta oturum yoksa Giriş açılsın (UAT-001). Expo Router açılacak ekranı Stack.Screen sırasına göre değil
// kendi sıralamasına göre seçiyor; kısa ad önce geldiği için Onam açılıyordu. Oturum varken Giriş kapalı olduğundan
// bu ayar yok sayılır ve sıradaki açık ekran (Bilgilendirme ya da Ana sayfa) açılır.
export const unstable_settings = {
  anchor: 'giris',
};

/**
 * Kök düzen: en dışta ekran yığını (Stack). Alt barlı ekranlar (tabs) grubunda;
 * Karşılaştırma ve Seçilen kombin gibi akış ekranları alt barın üstüne açılır.
 * B2'deki Giriş/Kayıt ve B5'teki İşleniyor/Etiket onayı da bu yığına eklenir.
 */
export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded, fontError] = useFonts({
    Lato_300Light,
    Lato_400Regular,
    Lato_700Bold,
    Lato_900Black,
  });

  // Fontlar gelene kadar açılış ekranı açık kalır (AnimatedSplashOverlay onu sonra kapatır).
  // Font yüklenemezse sistem fontuyla devam edilir; uygulama takılı kalmaz.
  if (!fontsLoaded && !fontError) return null;

  const isDark = colorScheme === 'dark';
  const base = isDark ? DarkTheme : DefaultTheme;
  const palette = Colors[isDark ? 'dark' : 'light'];
  // Alt barın oyuğundan ekran zemini görünsün diye gezgin zemini temayla aynı.
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: palette.background, card: palette.background, primary: palette.tint },
  };

  return (
    <ThemeProvider value={navTheme}>
      <AnimatedSplashOverlay />
      {/* Oturum kontrolü (B2, AuthGate). Listeler (lookups) AuthGate içinde, oturum açıkken alınır. */}
      <AuthGate>
        <RootStack background={palette.background} />
      </AuthGate>
    </ThemeProvider>
  );
}

/**
 * Ekran yığını. Hangi ekranların açılabileceğini oturum durumu belirler (B2, AuthGate):
 * oturum yoksa Giriş, Kayıt ve Onam metni, Bilgilendirme onaylanmadıysa yalnızca Bilgilendirme, açıksa uygulamanın geri kalanı.
 */
function RootStack({ background }: { background: string }) {
  const { session } = useAuth();

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: background } }}>
      <Stack.Protected guard={session === 'guest'}>
        <Stack.Screen name="giris" />
        <Stack.Screen name="kayit" />
        <Stack.Screen name="onam" />
      </Stack.Protected>
      <Stack.Protected guard={session === 'onboarding'}>
        <Stack.Screen name="bilgilendirme" />
      </Stack.Protected>
      <Stack.Protected guard={session === 'ready'}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="karsilastirma" />
        <Stack.Screen name="secilen-kombin" />
        {/* Parça ekleme akışı (B5): kaydırarak geri dönülmez; İşleniyor'da istek sürerken, Etiket onayı'nda taslak silinmeden çıkılmasın */}
        <Stack.Screen name="isleniyor" options={{ gestureEnabled: false }} />
        <Stack.Screen name="etiket-onayi" options={{ gestureEnabled: false }} />
        {/* Parça detayı (B6): kaydedilmemiş değişiklik varsa uyarı çıksın diye kaydırarak geri dönülmez */}
        <Stack.Screen name="parca/[id]" options={{ gestureEnabled: false }} />
        {/* Profil'in alt sayfaları (B10) */}
        <Stack.Screen name="bilgilerim" />
        <Stack.Screen name="sifre-degistir" />
        <Stack.Screen name="sehrim" />
        <Stack.Screen name="fotograf-yonergesi" />
        <Stack.Screen name="onam-metni" />
        <Stack.Screen name="bize-ulasin" />
      </Stack.Protected>
    </Stack>
  );
}
