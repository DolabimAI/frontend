import React from 'react';
import { StyleSheet, Text, TextInput, View, useColorScheme, type TextInputProps } from 'react-native';

import { Colors, Radius, Type } from '@/constants/theme';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  /** Alanın altında kırmızı yazılan hata (boşsa görünmez) */
  error?: string;
}

/** Etiketli metin kutusu (B10: Bilgilerim, Şifre değiştir). editable={false} ile yalnızca görünür alan olur. */
export default function TextField({ label, error, editable = true, ...inputProps }: TextFieldProps) {
  const theme = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>
      <TextInput
        {...inputProps}
        editable={editable}
        placeholderTextColor={theme.textSecondary}
        style={[
          styles.input,
          {
            color: editable ? theme.text : theme.textSecondary,
            backgroundColor: editable ? theme.backgroundElement : theme.backgroundSelected,
            borderColor: error ? theme.error : theme.border,
          },
        ]}
      />
      {error ? <Text style={[styles.error, { color: theme.error }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: { fontFamily: Type.bold, fontSize: 13 },
  input: { fontFamily: Type.regular, fontSize: 16, borderWidth: 1, borderRadius: Radius.md, paddingHorizontal: 14, paddingVertical: 12 },
  error: { fontFamily: Type.regular, fontSize: 13 },
});
