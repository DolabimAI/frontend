import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View, useColorScheme } from 'react-native';

import { Dropdown, type DropdownOption } from '@/components/ui';
import { Colors, Radius, Type } from '@/constants/theme';
import { useLookups, type LookupItem } from '@/context/LookupsContext';

/** Bir parçanın düzenlenebilir etiketleri (Etiket onayı ve Parça detayı ile aynı alanlar). */
export type TagValues = {
  subtypeId: number | null;
  mainColorId: number | null;
  toneId: number | null;
  isPatterned: boolean;
  styleIds: number[];
  seasonIds: number[];
  thicknessId: number | null;
};

type Theme = (typeof Colors)['light'];

/** Liste öğesini Dropdown'ın beklediği biçime çevirir (değer olarak id'nin metni). */
const toOptions = (items: LookupItem[]): DropdownOption[] =>
  items.map((item) => ({ id: item.id, value: String(item.id), displayName: item.displayName }));

const toggle = (list: number[], id: number) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

/**
 * Etiket alanları (B6, Parça detayı): tür, kategori (türden, değiştirilemez), ana renk, ton, desen, tarz, mevsim, kalınlık.
 * Tür değişince tarz, mevsim ve kalınlık yeni türün varsayılanlarıyla dolar (Etiket onayı ile aynı kural).
 * Sıcaklık aralığı gösterilmez (plan kuralı).
 */
export default function TagFields({
  values,
  onChange,
  disabled = false,
}: {
  values: TagValues;
  onChange: (next: TagValues) => void;
  disabled?: boolean;
}) {
  const theme = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const lookups = useLookups();

  const subtype = lookups.subtypes.find((s) => s.id === values.subtypeId);
  const categoryName = lookups.categories.find((c) => c.id === subtype?.categoryId)?.displayName ?? '—';

  const set = (patch: Partial<TagValues>) => onChange({ ...values, ...patch });

  const selectSubtype = (option: DropdownOption) => {
    const selected = lookups.subtypes.find((s) => s.id === Number(option.id));
    if (!selected || selected.id === values.subtypeId) return;
    set({
      subtypeId: selected.id,
      styleIds: selected.defaultStyleIds,
      seasonIds: selected.defaultSeasonIds,
      thicknessId: selected.defaultThicknessId,
    });
  };

  return (
    <View>
      <Dropdown
        label="Tür"
        options={toOptions(lookups.subtypes)}
        selectedValue={values.subtypeId === null ? null : String(values.subtypeId)}
        onSelect={selectSubtype}
        searchable
        disabled={disabled}
      />

      <Text style={[styles.label, { color: theme.textSecondary }]}>Kategori</Text>
      <Text style={[styles.value, { color: theme.text }]}>{categoryName}</Text>

      <Dropdown
        label="Ana renk"
        options={toOptions(lookups.colors)}
        selectedValue={values.mainColorId === null ? null : String(values.mainColorId)}
        onSelect={(option) => set({ mainColorId: Number(option.id) })}
        searchable
        disabled={disabled}
      />

      <Text style={[styles.label, { color: theme.textSecondary }]}>Ton</Text>
      <ChipRow
        items={lookups.tones}
        isSelected={(id) => id === values.toneId}
        onPress={(id) => set({ toneId: id })}
        theme={theme}
        disabled={disabled}
      />

      <View style={[styles.switchRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.switchLabel, { color: theme.text }]}>Desenli</Text>
        <Switch
          value={values.isPatterned}
          onValueChange={(isPatterned) => set({ isPatterned })}
          disabled={disabled}
          trackColor={{ true: theme.tint, false: theme.border }}
        />
      </View>

      <Text style={[styles.label, { color: theme.textSecondary }]}>Tarz</Text>
      <ChipRow
        items={lookups.styles}
        isSelected={(id) => values.styleIds.includes(id)}
        onPress={(id) => set({ styleIds: toggle(values.styleIds, id) })}
        theme={theme}
        disabled={disabled}
      />

      <Text style={[styles.label, { color: theme.textSecondary }]}>Mevsim</Text>
      <ChipRow
        items={lookups.seasons}
        isSelected={(id) => values.seasonIds.includes(id)}
        onPress={(id) => set({ seasonIds: toggle(values.seasonIds, id) })}
        theme={theme}
        disabled={disabled}
      />

      <Text style={[styles.label, { color: theme.textSecondary }]}>Kalınlık</Text>
      <ChipRow
        items={lookups.thicknesses}
        isSelected={(id) => id === values.thicknessId}
        onPress={(id) => set({ thicknessId: id })}
        theme={theme}
        disabled={disabled}
      />
    </View>
  );
}

/** Çip satırı: tek seçim (ton, kalınlık) ya da çoklu seçim (tarz, mevsim). Seçili çip mor. */
function ChipRow({
  items,
  isSelected,
  onPress,
  theme,
  disabled,
}: {
  items: LookupItem[];
  isSelected: (id: number) => boolean;
  onPress: (id: number) => void;
  theme: Theme;
  disabled: boolean;
}) {
  return (
    <View style={styles.chipRow}>
      {items.map((item) => {
        const active = isSelected(item.id);
        return (
          <Pressable
            key={item.id}
            onPress={() => onPress(item.id)}
            disabled={disabled}
            style={[
              styles.chip,
              { backgroundColor: active ? theme.tint : theme.card, borderColor: active ? theme.tint : theme.border },
            ]}
          >
            <Text style={[styles.chipText, { color: active ? theme.onPrimary : theme.text }]}>{item.displayName}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: Type.bold, fontSize: 13, marginTop: 12, marginBottom: 6 },
  value: { fontFamily: Type.regular, fontSize: 15 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: Radius.pill, borderWidth: 1 },
  chipText: { fontFamily: Type.bold, fontSize: 13 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
    marginTop: 16,
  },
  switchLabel: { fontFamily: Type.bold, fontSize: 15 },
});
