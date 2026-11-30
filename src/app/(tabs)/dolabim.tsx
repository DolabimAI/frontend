import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { Button, Card, Dropdown, ErrorBox, Loading, type DropdownOption } from '@/components/ui';
import { Colors, Radius, Type } from '@/constants/theme';
import { apiCall } from '@/services/api';
import type { ApiError, ClothesListResponse, ClothingGroup } from '@/types/api';

const ALL = 'all'; // filtrede "Tümü" seçeneğinin değeri

/**
 * Dolabım (B6, plan B-3): onaylı parçalar alt türe göre gruplu (Türkçe alfabetik sırayı C# veriyor), her grupta sayı.
 * Üstte tür filtresi: seçenekler filtresiz listeden (yalnızca parçası olan türler) ve Tümü; seçilince GET /api/clothes?subtypeId=.
 * Ekran her odaklandığında yenilenir: Parça detayında düzenleme ya da silmeden dönünce liste güncel olur.
 * Filtrelenen türün son parçası silindiyse filtre Tümü'ne döner.
 */
export default function DolabimScreen() {
  const theme = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];

  const [filter, setFilter] = useState<number | null>(null); // seçili alt tür; null = Tümü
  const [typeOptions, setTypeOptions] = useState<ClothingGroup[]>([]); // filtresiz listedeki türler
  const [groups, setGroups] = useState<ClothingGroup[]>([]); // ekranda gösterilen gruplar
  const [totalCount, setTotalCount] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  /** Listeyi ister. isActive() false dönerse (ekrandan çıkıldıysa) geç gelen cevap yok sayılır. */
  const load = useCallback(async (subtypeId: number | null, isActive: () => boolean) => {
    try {
      const all: ClothesListResponse = await apiCall('/api/clothes');
      if (!isActive()) return;

      const filterStillValid = subtypeId !== null && all.groups.some((g) => g.subtypeId === subtypeId);
      let shown = all.groups;
      if (filterStillValid) {
        const filtered: ClothesListResponse = await apiCall(`/api/clothes?subtypeId=${subtypeId}`);
        if (!isActive()) return;
        shown = filtered.groups;
      }

      setTypeOptions(all.groups);
      setTotalCount(all.totalCount);
      setGroups(shown);
      if (subtypeId !== null && !filterStillValid) setFilter(null);
      setStatus('ready');
    } catch (e) {
      if (!isActive()) return;
      setErrorMessage((e as ApiError).message);
      setStatus('error');
    }
  }, []);

  // Ekran odaklandığında ve filtre değiştiğinde yenile
  useFocusEffect(
    useCallback(() => {
      let active = true;
      load(filter, () => active);
      return () => {
        active = false;
      };
    }, [load, filter]),
  );

  const retry = () => {
    setErrorMessage(null);
    setStatus('loading');
    load(filter, () => true);
  };

  const filterOptions: DropdownOption[] = [
    { id: ALL, value: ALL, displayName: 'Tümü' },
    ...typeOptions.map((g) => ({ id: g.subtypeId, value: String(g.subtypeId), displayName: `${g.name} (${g.count})` })),
  ];

  const openAdd = () => router.push('/ekle');
  const openDetail = (id: number) => router.push({ pathname: '/parca/[id]', params: { id: String(id) } });

  let content: React.ReactNode;
  if (status === 'loading') {
    content = <Loading text="Dolabın yükleniyor…" />;
  } else if (status === 'error') {
    content = (
      <View>
        <ErrorBox message={errorMessage ?? 'Bir hata oluştu.'} />
        <Button title="Tekrar dene" onPress={retry} />
      </View>
    );
  } else if (totalCount === 0) {
    content = (
      <Card style={styles.emptyCard}>
        <Ionicons name="shirt-outline" size={40} color={theme.tint} />
        <Text style={[styles.emptyTitle, { color: theme.text }]}>Dolabın şimdilik boş</Text>
        <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
          İlk parçanı ekleyerek başla; fotoğrafını çekmen yeterli.
        </Text>
        <Button title="Parça ekle" onPress={openAdd} />
      </Card>
    );
  } else {
    content = (
      <>
        <Dropdown
          label="Tür"
          options={filterOptions}
          selectedValue={filter === null ? ALL : String(filter)}
          onSelect={(option) => setFilter(option.value === ALL ? null : Number(option.value))}
        />
        {groups.map((group) => (
          <View key={group.subtypeId} style={styles.group}>
            <Text style={[styles.groupTitle, { color: theme.text }]}>
              {group.name} <Text style={{ color: theme.textSecondary }}>({group.count})</Text>
            </Text>
            <View style={styles.grid}>
              {group.items.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => openDetail(item.id)}
                  style={[styles.tile, { backgroundColor: theme.card, borderColor: theme.border }]}
                  accessibilityRole="button"
                  accessibilityLabel={`${group.name}, ayrıntıyı aç`}
                >
                  {item.imageUrl ? (
                    <Image source={{ uri: item.imageUrl }} style={styles.tileImage} contentFit="contain" />
                  ) : (
                    <Ionicons name="image-outline" size={28} color={theme.textSecondary} />
                  )}
                </Pressable>
              ))}
            </View>
          </View>
        ))}
      </>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: theme.text }]}>Dolabım</Text>
          {status === 'ready' && (
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{totalCount} parça</Text>
          )}
        </View>
        {/* Ekleme düğmesi hep görünür (plan B-3) */}
        <Pressable
          onPress={openAdd}
          style={[styles.addButton, { backgroundColor: theme.primary }]}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Parça ekle"
        >
          <Ionicons name="add" size={24} color={theme.onPrimary} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {content}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  title: { fontFamily: Type.bold, fontSize: 26 },
  subtitle: { fontFamily: Type.regular, fontSize: 14, marginTop: 2 },
  addButton: { width: 44, height: 44, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  container: { padding: 20, paddingBottom: 40 },
  emptyCard: { alignItems: 'center', gap: 10 },
  emptyTitle: { fontFamily: Type.bold, fontSize: 18 },
  emptyText: { fontFamily: Type.regular, fontSize: 14, lineHeight: 20, textAlign: 'center', marginBottom: 6 },
  group: { marginTop: 20 },
  groupTitle: { fontFamily: Type.bold, fontSize: 16, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    width: '31%',
    aspectRatio: 1,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  tileImage: { width: '100%', height: '100%' },
});
