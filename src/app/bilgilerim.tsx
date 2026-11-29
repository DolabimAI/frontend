import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ScreenHeader from '@/components/ScreenHeader';
import TextField from '@/components/TextField';
import { Button, ErrorBox, Loading } from '@/components/ui';
import { Colors, Type } from '@/constants/theme';
import { useMe } from '@/hooks/use-me';
import { updateMe } from '@/services/me';

/** "2001-04-23" → "23.04.2001" */
const formatBirthDate = (value: string | null) => {
  if (!value) return '—';
  const [year, month, day] = value.split('-');
  return day && month && year ? `${day}.${month}.${year}` : value;
};

/**
 * Bilgilerim (B10): ad ve soyad düzenlenir (PATCH /api/me), e-posta ve doğum tarihi yalnızca görünür.
 */
export default function BilgilerimScreen() {
  const theme = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const { me, setMe, errorMessage, retry } = useMe();

  // Kullanıcı yazmaya başlayınca taslak tutulur; o zamana kadar kutularda kayıtlı değerler görünür
  const [draft, setDraft] = useState<{ firstName: string; lastName: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [showFieldErrors, setShowFieldErrors] = useState(false);

  if (!me) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <ScreenHeader title="Bilgilerim" />
        {errorMessage ? (
          <ScrollView contentContainerStyle={styles.container}>
            <ErrorBox message={errorMessage} />
            <Button title="Tekrar dene" variant="outline" onPress={retry} />
          </ScrollView>
        ) : (
          <Loading />
        )}
      </SafeAreaView>
    );
  }

  const values = draft ?? { firstName: me.firstName, lastName: me.lastName };
  const firstName = values.firstName.trim();
  const lastName = values.lastName.trim();
  const changed = firstName !== me.firstName || lastName !== me.lastName;

  const edit = (field: 'firstName' | 'lastName', text: string) => {
    setDraft({ ...values, [field]: text });
    setSaved(false);
    setSaveError(null);
  };

  const save = async () => {
    if (!firstName || !lastName) {
      setShowFieldErrors(true);
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await updateMe({ firstName, lastName });
      setMe(updated);
      setDraft(null);
      setSaved(true);
      setShowFieldErrors(false);
    } catch (error) {
      setSaveError((error as { message?: string } | null)?.message ?? 'Bir hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScreenHeader title="Bilgilerim" />
      <KeyboardAvoidingView style={styles.safeArea} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <TextField
            label="Ad"
            value={values.firstName}
            onChangeText={(text) => edit('firstName', text)}
            autoCapitalize="words"
            textContentType="givenName"
            error={showFieldErrors && !firstName ? 'Adını yaz.' : undefined}
          />
          <TextField
            label="Soyad"
            value={values.lastName}
            onChangeText={(text) => edit('lastName', text)}
            autoCapitalize="words"
            textContentType="familyName"
            error={showFieldErrors && !lastName ? 'Soyadını yaz.' : undefined}
          />
          <TextField label="E-posta" value={me.email} editable={false} />
          <TextField label="Doğum tarihi" value={formatBirthDate(me.birthDate)} editable={false} />
          <Text style={[styles.note, { color: theme.textSecondary }]}>
            E-posta ve doğum tarihi değiştirilemez.
          </Text>

          {saveError ? <ErrorBox message={saveError} /> : null}
          {saved ? <Text style={[styles.success, { color: theme.tint }]}>Bilgilerin kaydedildi.</Text> : null}

          <Button title="Kaydet" onPress={save} disabled={!changed || saving} loading={saving} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { padding: 18, paddingBottom: 48, gap: 14 },
  note: { fontFamily: Type.regular, fontSize: 13 },
  success: { fontFamily: Type.bold, fontSize: 14, textAlign: 'center' },
});
