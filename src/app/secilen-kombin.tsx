import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import OutfitTile from '@/components/OutfitTile';
import { Button, Card, ErrorBox } from '@/components/ui';
import { Colors, Type } from '@/constants/theme';
import { useLookups } from '@/context/LookupsContext';
import { useDecision } from '@/hooks/use-decision';
import type { AccessoryItem, OutfitItem } from '@/types/api';

const parse = <T,>(value: string | undefined): T[] => {
  try {
    return value ? (JSON.parse(value) as T[]) : [];
  } catch {
    return [];
  }
};

const parseId = (value: string | undefined): number | null => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

/**
 * Seçilen kombin (B9, karar kısmı). Karşılaştırma'dan seçimden sonra ya da tek kartta doğrudan açılır.
 *  - Beğendim / Yine de olmadı → POST /api/comparisons/{id}/complete (C7); sonra "Kaydedildi" ile Yeni öneri ve Ana sayfa.
 *  - Sol üstte İptal: karar verilmeden çıkılır; bunun için uç yok (sonuç _SECILDI kalır). Diğer karta dönüş yok.
 *  - Parça başına Değiştir, aksesuar Değiştir ve Kaldır 4. haftada (C8): her parça satırında onlara yer bırakıldı.
 * Ekranda yöntem bilgisi yok; kararın sonucu da gösterilmez.
 */
export default function SecilenKombinScreen() {
  const router = useRouter();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const theme = Colors[scheme];
  const lookups = useLookups();
  const params = useLocalSearchParams<{ comparisonId?: string; outfit?: string; accessories?: string }>();

  const comparisonId = parseId(params.comparisonId);
  const outfit = parse<OutfitItem>(params.outfit);
  const accessories = parse<AccessoryItem>(params.accessories);
  const categoryIndex = (id: number) => lookups.categories.findIndex((c) => c.id === id);
  const sorted = [...outfit].sort((a, b) => categoryIndex(a.categoryId) - categoryIndex(b.categoryId));

  const { state, decide } = useDecision(comparisonId);
  const saving = state.status === 'saving';
  const finished = state.status === 'saved' || state.status === 'closed';

  const goHome = () => router.dismissTo('/');
  // Seçilen kombin Karşılaştırma'nın yerine açıldığı için geri gidince Kombin formu gelir
  const goToForm = () => (router.canGoBack() ? router.back() : router.replace('/kombin-form'));

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        {!finished ? (
          <Pressable onPress={goHome} disabled={saving} hitSlop={8} accessibilityRole="button">
            <Text style={[styles.cancel, { color: saving ? theme.textSecondary : theme.tint }]}>İptal</Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.gapSmall}>
          <Text style={[styles.title, { color: theme.text }]}>Bugünkü kombinin</Text>
          {!finished ? (
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>Nasıl buldun?</Text>
          ) : null}
        </View>

        <Card style={styles.card}>
          {sorted.map((item) => {
            const category = lookups.categories.find((c) => c.id === item.categoryId);
            return (
              <View key={item.id} style={styles.partRow}>
                <View style={styles.partTile}>
                  <OutfitTile
                    imageUrl={item.imageUrl}
                    categoryCode={category?.value ?? ''}
                    categoryLabel={category?.displayName ?? ''}
                  />
                </View>
                {/* 4. hafta (C8): bu parçanın "Değiştir" düğmesi buraya gelecek */}
              </View>
            );
          })}
          {accessories.length > 0 ? (
            <View style={styles.accessoryRow}>
              {accessories.map((a) => (
                <View key={a.id} style={styles.accessoryTile}>
                  <OutfitTile imageUrl={a.imageUrl} categoryCode="aksesuar" categoryLabel="Aksesuar" size="small" />
                  {/* 4. hafta (C8): aksesuarın "Değiştir" ve "Kaldır" düğmeleri buraya gelecek */}
                </View>
              ))}
            </View>
          ) : null}
        </Card>

        {comparisonId === null ? (
          <View style={styles.gap}>
            <ErrorBox message="Kombin bilgisi bulunamadı. Yeni bir öneri isteyebilirsin." />
            <Button title="Ana sayfa" variant="outline" onPress={goHome} />
          </View>
        ) : finished ? (
          <Card style={styles.doneCard}>
            {state.status === 'saved' ? (
              <>
                <Ionicons name="checkmark-circle" size={44} color={theme.tint} />
                <Text style={[styles.doneTitle, { color: theme.text }]}>Kaydedildi</Text>
                <Text style={[styles.doneText, { color: theme.textSecondary }]}>Kararın için teşekkürler.</Text>
              </>
            ) : state.status === 'closed' ? (
              <Text style={[styles.doneText, { color: theme.text }]}>{state.message}</Text>
            ) : null}
            <View style={styles.doneButtons}>
              <Button title="Yeni öneri" onPress={goToForm} />
              <Button title="Ana sayfa" variant="outline" onPress={goHome} />
            </View>
          </Card>
        ) : (
          <View style={styles.gap}>
            {/* Geçici hata: hiçbir şey kaydedilmedi, aynı düğmeye tekrar basılabilir */}
            {state.status === 'error' ? <ErrorBox message={state.message} /> : null}
            <Button
              title="Beğendim"
              onPress={() => decide('liked')}
              disabled={saving}
              loading={state.status === 'saving' && state.decision === 'liked'}
            />
            <Button
              title="Yine de olmadı"
              variant="outline"
              onPress={() => decide('not_liked')}
              disabled={saving}
              loading={state.status === 'saving' && state.decision === 'not_liked'}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: { minHeight: 32, paddingHorizontal: 18, paddingTop: 4, justifyContent: 'center' },
  cancel: { fontFamily: Type.bold, fontSize: 16 },
  container: { padding: 18, paddingTop: 4, paddingBottom: 48, gap: 16 },
  gap: { gap: 12 },
  gapSmall: { gap: 4 },
  title: { fontFamily: Type.bold, fontSize: 24 },
  subtitle: { fontFamily: Type.regular, fontSize: 15 },
  card: { gap: 8 },
  partRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  partTile: { flex: 1 },
  accessoryRow: { flexDirection: 'row', gap: 8 },
  accessoryTile: { width: 64 },
  doneCard: { alignItems: 'center', gap: 8 },
  doneTitle: { fontFamily: Type.bold, fontSize: 20 },
  doneText: { fontFamily: Type.regular, fontSize: 15, textAlign: 'center' },
  doneButtons: { alignSelf: 'stretch', gap: 10, marginTop: 8 },
});
