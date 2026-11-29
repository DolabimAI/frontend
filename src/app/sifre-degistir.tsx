import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ScreenHeader from '@/components/ScreenHeader';
import TextField from '@/components/TextField';
import { Button, ErrorBox } from '@/components/ui';
import { Colors, Type } from '@/constants/theme';
import { changePassword } from '@/services/me';

/**
 * Şifre değiştir (B10, C9: POST /api/me/password → 204).
 * Mevcut şifre yanlışsa 401 invalid_credentials gelir; api.js bunu oturum sonu saymaz, mesaj burada gösterilir.
 * Zayıf şifre (400 weak_password) ve aynı şifre (400 same_password) mesajları C#'tan gelir.
 * "Yeni şifre (tekrar)" yalnızca uygulamada karşılaştırılır; C#'a gitmez.
 */
export default function SifreDegistirScreen() {
  const theme = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordAgain, setNewPasswordAgain] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const mismatch = newPasswordAgain.length > 0 && newPassword !== newPasswordAgain;
  const canSave = !!currentPassword && !!newPassword && newPassword === newPasswordAgain && !saving;

  const clearMessages = () => {
    setErrorMessage(null);
    setSaved(false);
  };

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    clearMessages();
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setNewPasswordAgain('');
      setSaved(true);
    } catch (error) {
      setErrorMessage((error as { message?: string } | null)?.message ?? 'Bir hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScreenHeader title="Şifre değiştir" />
      <KeyboardAvoidingView style={styles.safeArea} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <TextField
            label="Mevcut şifre"
            value={currentPassword}
            onChangeText={(text) => {
              setCurrentPassword(text);
              clearMessages();
            }}
            secureTextEntry
            autoCapitalize="none"
            textContentType="password"
          />
          <TextField
            label="Yeni şifre"
            value={newPassword}
            onChangeText={(text) => {
              setNewPassword(text);
              clearMessages();
            }}
            secureTextEntry
            autoCapitalize="none"
            textContentType="newPassword"
          />
          <TextField
            label="Yeni şifre (tekrar)"
            value={newPasswordAgain}
            onChangeText={(text) => {
              setNewPasswordAgain(text);
              clearMessages();
            }}
            secureTextEntry
            autoCapitalize="none"
            textContentType="newPassword"
            error={mismatch ? 'Yeni şifreler aynı değil.' : undefined}
          />

          {errorMessage ? <ErrorBox message={errorMessage} /> : null}
          {saved ? <Text style={[styles.success, { color: theme.tint }]}>Şifren değiştirildi.</Text> : null}

          <Button title="Şifreyi değiştir" onPress={save} disabled={!canSave} loading={saving} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { padding: 18, paddingBottom: 48, gap: 14 },
  success: { fontFamily: Type.bold, fontSize: 14, textAlign: 'center' },
});
