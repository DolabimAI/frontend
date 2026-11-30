import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import TextField from '../components/TextField';
import { Button, ErrorBox } from '../components/ui';
import { Colors, Type } from '../constants/theme';
import { apiCall } from '../services/api';

// Giriş (B2, plan C.2). Rota dosyası src/app/giris.tsx; anahtarı saklama ve yönlendirme onLoginSuccess'te (AuthGate).
// Görünüm (B-2): renkler temadan, düğme ve kutular Sude'nin ortak bileşenlerinden; ekranın mantığı değişmedi.
export default function LoginScreen({ navigation, onLoginSuccess }) {
  const theme = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = async () => {
    setErrorMessage('');
    if (!email || !password) {
      setErrorMessage('E-posta ve şifreni gir.');
      return;
    }

    setLoading(true);
    try {
      // 200: { accessToken, expiresAt, firstName, isOnboardingAccepted }
      const response = await apiCall('/api/account/signin', 'POST', { email, password });
      await onLoginSuccess(response);
    } catch (error) {
      // C#'ın mesajı gösterilir (yanlış şifre, olmayan ve silinmiş hesap için tek mesaj); alanlar temizlenmez.
      setErrorMessage(error?.message || 'E-posta ya da şifre hatalı.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView style={styles.safeArea} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={[styles.title, { color: theme.text }]}>DolabımAI</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>Hesabına giriş yap</Text>

          <View style={styles.fields}>
            <TextField
              label="E-posta"
              placeholder="ornek@eposta.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
            <TextField label="Şifre" placeholder="Şifren" secureTextEntry value={password} onChangeText={setPassword} />
          </View>

          {errorMessage ? <ErrorBox message={errorMessage} /> : null}

          <Button title="Giriş yap" onPress={handleLogin} loading={loading} disabled={loading} />

          <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.linkWrap}>
            <Text style={[styles.linkText, { color: theme.textSecondary }]}>
              Hesabın yok mu? <Text style={[styles.linkStrong, { color: theme.tint }]}>Kayıt ol</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  title: { fontFamily: Type.black, fontSize: 32, textAlign: 'center' },
  subtitle: { fontFamily: Type.regular, fontSize: 16, textAlign: 'center', marginTop: 6, marginBottom: 28 },
  fields: { gap: 16, marginBottom: 16 },
  linkWrap: { marginTop: 20 },
  linkText: { fontFamily: Type.regular, fontSize: 14, textAlign: 'center' },
  linkStrong: { fontFamily: Type.bold },
});
