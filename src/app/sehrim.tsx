import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ScreenHeader from '@/components/ScreenHeader';
import { Button, Card, Dropdown, ErrorBox, Loading, type DropdownOption } from '@/components/ui';
import { Colors, Type } from '@/constants/theme';
import type { NamedItem } from '@/hooks/use-home-data';
import { useMe } from '@/hooks/use-me';
import { apiCall } from '@/services/api';
import { updateMe } from '@/services/me';

const toOption = (item: NamedItem): DropdownOption => ({ id: item.id, value: String(item.id), displayName: item.name });

// İlçe isteğe bağlı: listenin başında "ilçe seçme" seçeneği
const NO_DISTRICT = '__ilce_yok__';
const NO_DISTRICT_OPTION: DropdownOption = { value: NO_DISTRICT, displayName: 'İlçe seçmeyeceğim' };

type Place = { cityId: string | null; districtId: string | null };

/**
 * Şehrim (B10): konum izni olmayan kullanıcıda Ana sayfa havası ve Kombin formu bu yerle dolar.
 * İl zorunlu, ilçe isteğe bağlı; "Şehrimi temizle" ikisini de boşaltır (PATCH /api/me, iki alan null).
 * Listeler: GET /api/cities, GET /api/cities/{id}/districts. 400 district_not_in_city mesajı C#'tan gelir.
 */
export default function SehrimScreen() {
  const theme = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const { me, setMe, errorMessage, retry } = useMe();

  // ---- İl listesi ----
  const [cities, setCities] = useState<DropdownOption[] | null>(null);
  const [citiesError, setCitiesError] = useState<string | null>(null);
  const [citiesAttempt, setCitiesAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    apiCall('/api/cities')
      .then((list: NamedItem[]) => {
        if (!ignore) setCities(list.map(toOption));
      })
      .catch((error: { message?: string } | null) => {
        if (!ignore) setCitiesError(error?.message ?? 'Bir hata oluştu.');
      });
    return () => {
      ignore = true;
    };
  }, [citiesAttempt]);

  // ---- Seçim: kullanıcı değiştirene kadar kayıtlı Şehrim görünür ----
  const [draft, setDraft] = useState<Place | null>(null);
  const saved: Place = {
    cityId: me?.defaultCity ? String(me.defaultCity.id) : null,
    districtId: me?.defaultDistrict ? String(me.defaultDistrict.id) : null,
  };
  const place = draft ?? saved;

  // ---- İlçe listesi (seçili ile göre; hangi ile ait olduğu da tutulur) ----
  const [districtData, setDistrictData] = useState<{ cityId: string; options: DropdownOption[] } | null>(null);

  useEffect(() => {
    const cityId = place.cityId;
    if (!cityId) return;
    let ignore = false;
    apiCall(`/api/cities/${cityId}/districts`)
      .then((list: NamedItem[]) => {
        if (!ignore) setDistrictData({ cityId, options: list.map(toOption) });
      })
      .catch(() => {
        if (!ignore) setDistrictData({ cityId, options: [] });
      });
    return () => {
      ignore = true;
    };
  }, [place.cityId]);

  const districtsLoading = !!place.cityId && districtData?.cityId !== place.cityId;
  const districtOptions = !districtsLoading && districtData ? [NO_DISTRICT_OPTION, ...districtData.options] : [];

  // ---- Kaydetme ----
  const [saving, setSaving] = useState<'save' | 'clear' | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedText, setSavedText] = useState<string | null>(null);

  const changed = place.cityId !== saved.cityId || place.districtId !== saved.districtId;

  const pick = (next: Place) => {
    setDraft(next);
    setSaveError(null);
    setSavedText(null);
  };

  const submit = async (kind: 'save' | 'clear') => {
    const request =
      kind === 'clear'
        ? { defaultCityId: null, defaultDistrictId: null }
        : {
            defaultCityId: place.cityId ? Number(place.cityId) : null,
            defaultDistrictId: place.districtId ? Number(place.districtId) : null,
          };
    setSaving(kind);
    setSaveError(null);
    setSavedText(null);
    try {
      const updated = await updateMe(request);
      setMe(updated);
      setDraft(null);
      setSavedText(kind === 'clear' ? 'Şehrim temizlendi.' : 'Şehrim kaydedildi.');
    } catch (error) {
      setSaveError((error as { message?: string } | null)?.message ?? 'Bir hata oluştu.');
    } finally {
      setSaving(null);
    }
  };

  if (!me) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <ScreenHeader title="Şehrim" />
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

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScreenHeader title="Şehrim" />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.intro, { color: theme.textSecondary }]}>
          Konum iznin kapalıyken Ana sayfadaki hava ve Kombin formundaki yer buradan gelir.
        </Text>

        {citiesError ? (
          <>
            <ErrorBox message={citiesError} />
            <Button
              title="Tekrar dene"
              variant="outline"
              onPress={() => {
                setCitiesError(null);
                setCitiesAttempt((n) => n + 1);
              }}
            />
          </>
        ) : (
          <Card style={styles.card}>
            <Dropdown
              label="İl"
              placeholder={cities ? 'İl seç' : 'Yükleniyor…'}
              options={cities ?? []}
              selectedValue={place.cityId}
              onSelect={(option) => pick({ cityId: option.value, districtId: null })}
              disabled={!cities || saving !== null}
              searchable
            />
            <Dropdown
              label="İlçe (isteğe bağlı)"
              placeholder={districtsLoading ? 'Yükleniyor…' : 'İlçe seç'}
              options={districtOptions}
              selectedValue={place.districtId}
              onSelect={(option) =>
                pick({ cityId: place.cityId, districtId: option.value === NO_DISTRICT ? null : option.value })
              }
              disabled={!place.cityId || districtsLoading || saving !== null}
              searchable
            />
          </Card>
        )}

        {saveError ? <ErrorBox message={saveError} /> : null}
        {savedText ? <Text style={[styles.success, { color: theme.tint }]}>{savedText}</Text> : null}

        <Button
          title="Kaydet"
          onPress={() => submit('save')}
          disabled={!place.cityId || !changed || saving !== null}
          loading={saving === 'save'}
        />
        {saved.cityId ? (
          <Button
            title="Şehrimi temizle"
            variant="outline"
            onPress={() => submit('clear')}
            disabled={saving !== null}
            loading={saving === 'clear'}
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { padding: 18, paddingBottom: 48, gap: 14 },
  intro: { fontFamily: Type.regular, fontSize: 14 },
  card: { gap: 12 },
  success: { fontFamily: Type.bold, fontSize: 14, textAlign: 'center' },
});
