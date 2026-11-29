import React from 'react';
import { ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import ScreenHeader from '@/components/ScreenHeader';
import { Card } from '@/components/ui';
import { Colors, Radius, Type } from '@/constants/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

// Parça ekle ekranındaki ipucunun (B4) ayrıntılı hâli. Metin değişirse yalnızca bu liste güncellenir.
const GUIDELINES: { icon: IconName; text: string }[] = [
  { icon: 'shirt-outline', text: 'Her fotoğrafta yalnızca bir parça olsun.' },
  { icon: 'sunny-outline', text: 'Gün ışığında çek; flaş kullanma.' },
  { icon: 'square-outline', text: 'Parçayı düz ve sade bir zemine ser; desenli zeminden kaçın.' },
  { icon: 'arrow-down-outline', text: 'Telefonu parçanın tam üstünde tut; parçanın tamamı kareye girsin.' },
  { icon: 'resize-outline', text: 'Parça katlanmamış ve düzgün serilmiş olsun.' },
  { icon: 'eye-off-outline', text: 'Fotoğrafta yüz, isim ya da başka kişisel bilgi olmasın.' },
];

/** Fotoğraf yönergesi (B10): parça fotoğrafının nasıl çekileceği. */
export default function FotografYonergesiScreen() {
  const theme = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScreenHeader title="Fotoğraf yönergesi" />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.intro, { color: theme.textSecondary }]}>
          Fotoğraf ne kadar net olursa parçanın türünü ve rengini o kadar doğru tahmin ederiz.
        </Text>
        <Card style={styles.card}>
          {GUIDELINES.map((item) => (
            <View key={item.text} style={styles.row}>
              <View style={[styles.icon, { backgroundColor: theme.backgroundSelected }]}>
                <Ionicons name={item.icon} size={20} color={theme.tint} />
              </View>
              <Text style={[styles.text, { color: theme.text }]}>{item.text}</Text>
            </View>
          ))}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { padding: 18, paddingBottom: 48, gap: 14 },
  intro: { fontFamily: Type.regular, fontSize: 14 },
  card: { gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 36, height: 36, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, fontFamily: Type.regular, fontSize: 15, lineHeight: 21 },
});
