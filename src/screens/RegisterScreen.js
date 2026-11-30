import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import TextField from '../components/TextField';
import { Button, ErrorBox } from '../components/ui';
import { Colors, Radius, Type } from '../constants/theme';
import { apiCall } from '../services/api';

// Kayıt ve onam (B2, plan C.2). Rota dosyası src/app/kayit.tsx; anahtarı saklama ve yönlendirme onRegisterSuccess'te (AuthGate).
// Görünüm (B-2): renkler temadan, kutular ve düğme Sude'nin ortak bileşenlerinden; kontroller ve istek değişmedi.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// "YYYY-MM-DD" gerçek bir tarihse yerel takvimde Date döner, değilse null (ör. 2006-02-30 geçersiz).
const parseBirthDate = (text) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const [year, month, day] = text.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const isRealDate = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  return isRealDate ? date : null;
};

// C# ile aynı kural: doğum tarihi bugünden 18 yıl öncesi ya da daha eski olmalı (RegisterValidator.cs).
const isAtLeast18 = (birthDate) => {
  const today = new Date();
  const limit = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
  return birthDate <= limit;
};

export default function RegisterScreen({ navigation, onRegisterSuccess, onOpenConsent }) {
  const theme = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [birthDate, setBirthDate] = useState(''); // YYYY-MM-DD
  const [password, setPassword] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({ email: '', birthDate: '', password: '' });
  const [errorMessage, setErrorMessage] = useState('');
  const [emailTaken, setEmailTaken] = useState(false);
  const [loading, setLoading] = useState(false);

  const setFieldError = (field, message) => setFieldErrors((prev) => ({ ...prev, [field]: message }));

  // E-posta biçimi yazarken kontrol edilir.
  const handleEmailChange = (text) => {
    setEmail(text);
    setEmailTaken(false);
    setFieldError('email', text && !EMAIL_PATTERN.test(text) ? 'Geçerli bir e-posta adresi gir.' : '');
  };

  // Tarih biçimi, geçerliliği ve 18 yaş kuralı tam tarihle kontrol edilir.
  const handleBirthDateChange = (text) => {
    setBirthDate(text);
    if (text.length < 10) {
      setFieldError('birthDate', '');
      return;
    }
    const date = parseBirthDate(text);
    if (!date) {
      setFieldError('birthDate', 'Doğum tarihini YYYY-AA-GG biçiminde gir (ör. 2001-04-23).');
    } else if (!isAtLeast18(date)) {
      setFieldError('birthDate', '18 yaşından küçükler kayıt olamaz.');
    } else {
      setFieldError('birthDate', '');
    }
  };

  const hasFieldError = !!(fieldErrors.email || fieldErrors.birthDate);

  const handleRegister = async () => {
    setErrorMessage('');
    setEmailTaken(false);
    if (!firstName || !lastName || !email || !birthDate || !password) {
      setErrorMessage('Lütfen bütün alanları doldur.');
      return;
    }

    setLoading(true);
    try {
      // 201: { accessToken, expiresAt, firstName, isOnboardingAccepted: false }
      const response = await apiCall('/api/account/register', 'POST', {
        firstName,
        lastName,
        email,
        birthDate,
        password,
        consentAccepted,
      });
      await onRegisterSuccess(response);
    } catch (error) {
      // Karar C#'ın koduna göre verilir; ekranda C#'ın mesajı gösterilir (plan C.9).
      const message = error?.message || 'Kayıt sırasında bir hata oluştu.';
      if (error?.code === 'under_18') setFieldError('birthDate', message);
      else if (error?.code === 'invalid_email') setFieldError('email', message);
      else if (error?.code === 'weak_password') setFieldError('password', message);
      else if (error?.code === 'email_taken') {
        setEmailTaken(true);
        setErrorMessage(message);
      } else setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  };

  const isDisabled = !consentAccepted || hasFieldError || loading;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView style={styles.safeArea} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={[styles.title, { color: theme.text }]}>Yeni hesap oluştur</Text>

          <View style={styles.fields}>
            <TextField label="Ad" placeholder="Adın" value={firstName} onChangeText={setFirstName} />
            <TextField label="Soyad" placeholder="Soyadın" value={lastName} onChangeText={setLastName} />
            <TextField
              label="E-posta"
              placeholder="ornek@eposta.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={handleEmailChange}
              error={fieldErrors.email}
            />
            <TextField
              label="Doğum tarihi"
              placeholder="YYYY-AA-GG (ör. 2001-04-23)"
              value={birthDate}
              onChangeText={handleBirthDateChange}
              error={fieldErrors.birthDate}
            />
            <TextField
              label="Şifre"
              placeholder="Şifren"
              secureTextEntry
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                setFieldError('password', '');
              }}
              error={fieldErrors.password}
            />
          </View>

          {/* Onam Alanı: kutu işaretlenmeden Kayıt ol pasif; "onam metni" bağlantısı metni açar */}
          <View style={styles.consentRow}>
            <TouchableOpacity
              onPress={() => setConsentAccepted(!consentAccepted)}
              hitSlop={8}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: consentAccepted }}
            >
              <View
                style={[
                  styles.checkbox,
                  { borderColor: theme.tint, backgroundColor: consentAccepted ? theme.tint : 'transparent' },
                ]}
              >
                {consentAccepted ? <Ionicons name="checkmark" size={16} color={theme.onPrimary} /> : null}
              </View>
            </TouchableOpacity>
            <Text style={[styles.consentText, { color: theme.text }]}>
              <Text style={[styles.consentLink, { color: theme.tint }]} onPress={onOpenConsent}>
                Onam metnini
              </Text>
              {' okudum, kabul ediyorum.'}
            </Text>
          </View>

          {errorMessage ? <ErrorBox message={errorMessage} /> : null}
          {emailTaken ? (
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.linkWrap}>
              <Text style={[styles.linkStrong, { color: theme.tint }]}>{"Giriş'e geç"}</Text>
            </TouchableOpacity>
          ) : null}

          <Button title="Kayıt ol" onPress={handleRegister} loading={loading} disabled={isDisabled} />

          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.linkWrap}>
            <Text style={[styles.linkText, { color: theme.textSecondary }]}>
              Zaten hesabın var mı? <Text style={[styles.linkStrong, { color: theme.tint }]}>Giriş yap</Text>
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
  title: { fontFamily: Type.black, fontSize: 28, textAlign: 'center', marginBottom: 24 },
  fields: { gap: 14 },
  consentRow: { flexDirection: 'row', alignItems: 'center', marginTop: 18, marginBottom: 16 },
  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 1.5,
    borderRadius: Radius.sm / 2,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  consentText: { fontFamily: Type.regular, fontSize: 14, flex: 1 },
  consentLink: { fontFamily: Type.bold, textDecorationLine: 'underline' },
  linkWrap: { marginTop: 16, marginBottom: 4 },
  linkText: { fontFamily: Type.regular, fontSize: 14, textAlign: 'center' },
  linkStrong: { fontFamily: Type.bold, fontSize: 14, textAlign: 'center' },
});