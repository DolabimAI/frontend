import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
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

const NO_PART_LEFT = 'Bu parça için başka uygun seçenek kalmadı.';
const NO_ACCESSORY_LEFT = 'Başka uygun aksesuar kalmadı.';

/** Satır içi küçük düğme (Değiştir, Kaldır) */
function RowAction({
  label,
  onPress,
  disabled,
  loading,
  color,
}: {
  label: string;
  onPress: () => void;
  disabled: boolean;
  loading: boolean;
  color: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
      style={[styles.rowAction, { borderColor: color, opacity: disabled && !loading ? 0.4 : 1 }]}>
      {loading ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        <Text style={[styles.rowActionText, { color }]}>{label}</Text>
      )}
    </Pressable>
  );
}

/**
 * Seçilen kombin (B9). Karşılaştırma'dan seçimden sonra ya da tek kartta doğrudan açılır.
 *  - Her ana parçada "Değiştir", her aksesuarda "Değiştir" ve "Kaldır" → POST /api/comparisons/{id}/swap (C8).
 *    Yeni parça yerinde görünür; uygun parça kalmayınca o satırın Değiştir'i kapanır ve kısa bir mesaj çıkar.
 *  - Beğendim / Yine de olmadı → POST /api/comparisons/{id}/complete (C7); sonra "Kaydedildi" ile Yeni öneri ve Ana sayfa.
 *  - Sol üstte İptal: karar verilmeden çıkılır; bunun için uç yok (sonuç _SECILDI kalır). Diğer karta dönüş yok.
 *  - Bir istek sürerken bütün düğmeler kapalı.
 * Ekranda yöntem bilgisi yok; kararın sonucu da gösterilmez.
 */
export default function SecilenKombinScreen() {
  const router = useRouter();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const theme = Colors[scheme];
  const lookups = useLookups();
  const params = useLocalSearchParams<{ comparisonId?: string; outfit?: string; accessories?: string }>();

  const comparisonId = parseId(params.comparisonId);
  // Parametreler yalnızca ilk çizimde kullanılır; sonra parçalar değiştirmeyle güncellenir
  const { state, decide, outfit, accessories, exhausted, swap, swapping, swapError } = useDecision(
    comparisonId,
    parse<OutfitItem>(params.outfit),
    parse<AccessoryItem>(params.accessories),
  );
  const categoryIndex = (id: number) => lookups.categories.findIndex((c) => c.id === id);
  const sorted = [...outfit].sort((a, b) => categoryIndex(a.categoryId) - categoryIndex(b.categoryId));

  const saving = state.status === 'saving';
  const finished = state.status === 'saved' || state.status === 'closed';
  // Değiştirme ya da karar isteği sürerken bütün düğmeler kapalı
  const busy = saving || swapping !== null;
  const canSwap = comparisonId !== null && !finished;

  const goHome = () => router.dismissTo('/');
  // Seçilen kombin Karşılaştırma'nın yerine açıldığı için geri gidince Kombin formu gelir
  const goToForm = () => (router.canGoBack() ? router.back() : router.replace('/kombin-form'));

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        {!finished ? (
          <Pressable onPress={goHome} disabled={busy} hitSlop={8} accessibilityRole="button">
            <Text style={[styles.cancel, { color: busy ? theme.textSecondary : theme.tint }]}>İptal</Text>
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
            const noneLeft = exhausted.categories.includes(item.categoryId);
            const loading = swapping?.kind === 'part' && swapping.categoryId === item.categoryId;
            return (
              <View key={item.categoryId} style={styles.gapSmall}>
                <View style={styles.partRow}>
                  <View style={styles.partTile}>
                    <OutfitTile
                      imageUrl={item.imageUrl}
                      categoryCode={category?.value ?? ''}
                      categoryLabel={category?.displayName ?? ''}
                    />
                  </View>
                  {canSwap ? (
                    <RowAction
                      label="Değiştir"
                      onPress={() => swap({ kind: 'part', categoryId: item.categoryId })}
                      disabled={busy || noneLeft}
                      loading={loading}
                      color={theme.tint}
                    />
                  ) : null}
                </View>
                {canSwap && noneLeft ? (
                  <Text style={[styles.note, { color: theme.textSecondary }]}>{NO_PART_LEFT}</Text>
                ) : null}
              </View>
            );
          })}
          {accessories.length > 0 ? (
            <View style={styles.accessoryRow}>
              {accessories.map((a) => {
                const noneLeft = exhausted.accessories.includes(a.id);
                const loadingAction = swapping?.kind === 'accessory' && swapping.accessoryId === a.id ? swapping.action : null;
                return (
                  <View key={a.id} style={styles.accessoryTile}>
                    <OutfitTile imageUrl={a.imageUrl} categoryCode="aksesuar" categoryLabel="Aksesuar" size="small" />
                    {canSwap ? (
                      <>
                        <RowAction
                          label="Değiştir"
                          onPress={() => swap({ kind: 'accessory', accessoryId: a.id, action: 'change' })}
                          disabled={busy || noneLeft}
                          loading={loadingAction === 'change'}
                          color={theme.tint}
                        />
                        <RowAction
                          label="Kaldır"
                          onPress={() => swap({ kind: 'accessory', accessoryId: a.id, action: 'remove' })}
                          disabled={busy}
                          loading={loadingAction === 'remove'}
                          color={theme.textSecondary}
                        />
                        {noneLeft ? (
                          <Text style={[styles.note, { color: theme.textSecondary }]}>{NO_ACCESSORY_LEFT}</Text>
                        ) : null}
                      </>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ) : null}
        </Card>

        {/* Değiştirme başarısız (502, 400 invalid_id, bağlantı): hiçbir şey kaydedilmedi, aynı düğmeye tekrar basılabilir */}
        {swapError && !finished ? <ErrorBox message={swapError} /> : null}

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
              disabled={busy}
              loading={state.status === 'saving' && state.decision === 'liked'}
            />
            <Button
              title="Yine de olmadı"
              variant="outline"
              onPress={() => decide('not_liked')}
              disabled={busy}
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
  accessoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  accessoryTile: { width: 88, gap: 6 },
  rowAction: {
    minWidth: 76,
    minHeight: 32,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowActionText: { fontFamily: Type.bold, fontSize: 13 },
  note: { fontFamily: Type.regular, fontSize: 12 },
  doneCard: { alignItems: 'center', gap: 8 },
  doneTitle: { fontFamily: Type.bold, fontSize: 20 },
  doneText: { fontFamily: Type.regular, fontSize: 15, textAlign: 'center' },
  doneButtons: { alignSelf: 'stretch', gap: 10, marginTop: 8 },
});
