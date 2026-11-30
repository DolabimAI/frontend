import React, { useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import TagFields, { type TagValues } from '@/components/TagFields';
import { Button, ConfirmModal, ErrorBox, Loading } from '@/components/ui';
import { Colors, Radius, Type } from '@/constants/theme';
import { apiCall } from '@/services/api';
import type { ApiError, ClothingDetail, UpdateClothingRequest } from '@/types/api';

type Theme = (typeof Colors)['light'];

/** Geri gidilecek ekran yoksa (ör. uygulama bu sayfada yeniden açıldıysa) Dolabım açılır. */
const goBack = () => (router.canGoBack() ? router.back() : router.replace('/dolabim'));

const toValues = (c: ClothingDetail): TagValues => ({
  subtypeId: c.subtypeId,
  mainColorId: c.mainColorId,
  toneId: c.toneId,
  isPatterned: c.isPatterned,
  styleIds: c.styleIds,
  seasonIds: c.seasonIds,
  thicknessId: c.thicknessId,
});

const sameIds = (a: number[], b: number[]) => {
  const x = [...a].sort((p, q) => p - q);
  const y = [...b].sort((p, q) => p - q);
  return x.length === y.length && x.every((v, i) => v === y[i]);
};

/** PATCH gövdesi: yalnızca değişen alanlar (C3 kuralı). Boş bırakılamayan alanlar null olarak gönderilmez. */
function changedFields(before: TagValues, after: TagValues): UpdateClothingRequest {
  const body: UpdateClothingRequest = {};
  if (after.subtypeId !== null && after.subtypeId !== before.subtypeId) body.subtypeId = after.subtypeId;
  if (after.mainColorId !== null && after.mainColorId !== before.mainColorId) body.mainColorId = after.mainColorId;
  if (after.toneId !== null && after.toneId !== before.toneId) body.toneId = after.toneId;
  if (after.isPatterned !== before.isPatterned) body.isPatterned = after.isPatterned;
  if (!sameIds(after.styleIds, before.styleIds)) body.styleIds = after.styleIds;
  if (!sameIds(after.seasonIds, before.seasonIds)) body.seasonIds = after.seasonIds;
  if (after.thicknessId !== null && after.thicknessId !== before.thicknessId) body.thicknessId = after.thicknessId;
  return body;
}

/**
 * Parça detayı (B6, plan B-3): büyük görsel, etiket düzenleme (PATCH /api/clothes/{id}) ve silme (DELETE /api/clothes/{id}).
 * Değişiklik yoksa Kaydet pasif; kaydedilmemiş değişiklikle çıkarken uyarı çıkar. Sıcaklık aralığı gösterilmez.
 */
export default function ParcaDetayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];

  const [clothing, setClothing] = useState<ClothingDetail | null>(null);
  const [loadError, setLoadError] = useState<ApiError | null>(null);
  // "Tekrar dene"ye her basışta artar; effect isteği yeniden gönderir
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false; // ekrandan çıkıldıysa geç gelen cevap yok sayılır
    apiCall(`/api/clothes/${id}`)
      .then((data: ClothingDetail) => {
        if (!ignore) setClothing(data);
      })
      .catch((e: ApiError) => {
        if (!ignore) setLoadError(e);
      });
    return () => {
      ignore = true;
    };
  }, [id, attempt]);

  const retry = () => {
    setLoadError(null);
    setAttempt((n) => n + 1);
  };

  if (loadError) {
    // 404: parça silinmiş ya da başkasının (C3)
    const notFound = loadError.code === 'not_found';
    return (
      <SafeAreaView style={[styles.safeArea, styles.centered, { backgroundColor: theme.background }]}>
        <ErrorBox message={notFound ? 'Bu parça bulunamadı; silinmiş olabilir.' : loadError.message} />
        {notFound ? (
          <Button title="Dolabım'a dön" onPress={goBack} />
        ) : (
          <>
            <Button title="Tekrar dene" onPress={retry} />
            <View style={styles.gap} />
            <Button title="Geri dön" variant="outline" onPress={goBack} />
          </>
        )}
      </SafeAreaView>
    );
  }

  if (!clothing) {
    return (
      <SafeAreaView style={[styles.safeArea, styles.centered, { backgroundColor: theme.background }]}>
        <Loading text="Parça yükleniyor…" />
      </SafeAreaView>
    );
  }

  return <DetailForm clothing={clothing} theme={theme} />;
}

function DetailForm({ clothing, theme }: { clothing: ClothingDetail; theme: Theme }) {
  const [original, setOriginal] = useState<TagValues>(() => toValues(clothing));
  const [values, setValues] = useState<TagValues>(() => toValues(clothing));
  const [imageUrl, setImageUrl] = useState(clothing.imageUrl);

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState(false);
  const [modal, setModal] = useState<'exit' | 'delete' | null>(null);

  const changes = changedFields(original, values);
  const isDirty = Object.keys(changes).length > 0;
  const listsFilled = values.styleIds.length > 0 && values.seasonIds.length > 0; // C3: boş tarz ya da mevsim gönderilemez
  const canSave = isDirty && listsFilled && !saving && !deleting;
  const busy = saving || deleting;

  const onChange = (next: TagValues) => {
    setValues(next);
    setSavedNote(false);
  };

  const requestBack = () => (isDirty ? setModal('exit') : goBack());

  // Android geri tuşu: kaydedilmemiş değişiklik varsa uyarı çıkar
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!isDirty) return false;
      setModal('exit');
      return true;
    });
    return () => subscription.remove();
  }, [isDirty]);

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    setErrorMessage(null);
    try {
      const updated: ClothingDetail = await apiCall(`/api/clothes/${clothing.clothingId}`, 'PATCH', changes);
      const next = toValues(updated);
      setOriginal(next);
      setValues(next);
      setImageUrl(updated.imageUrl);
      setSavedNote(true);
    } catch (e) {
      setErrorMessage((e as ApiError).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setModal(null);
    setDeleting(true);
    setErrorMessage(null);
    try {
      // Cevaptaki wardrobeStatus'u ayrıca taşımaya gerek yok: Ana sayfa her açılışta dolap durumunu
      // yeniden alıyor, şart bozulduysa eksik kartı oradan geri geliyor. Dolabım da dönünce yenileniyor.
      await apiCall(`/api/clothes/${clothing.clothingId}`, 'DELETE');
      goBack();
    } catch (e) {
      setErrorMessage((e as ApiError).message);
      setDeleting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Pressable onPress={requestBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Geri">
          <Ionicons name="chevron-back" size={26} color={theme.text} />
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]}>Parça detayı</Text>
        <View style={styles.headerSide} />
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={[styles.photo, { backgroundColor: theme.card }]} contentFit="contain" />
        ) : (
          <View style={[styles.photo, styles.noPhoto, { backgroundColor: theme.card }]}>
            <Ionicons name="image-outline" size={40} color={theme.textSecondary} />
          </View>
        )}

        <TagFields values={values} onChange={onChange} disabled={busy} />

        {!listsFilled && (
          <Text style={[styles.note, { color: theme.textSecondary }]}>Tarz ve mevsimden en az birer tane seç.</Text>
        )}
        {errorMessage && <ErrorBox message={errorMessage} />}
        {savedNote && <Text style={[styles.note, { color: theme.tint }]}>Değişiklikler kaydedildi.</Text>}

        <View style={styles.actions}>
          <Button title="Kaydet" onPress={save} disabled={!canSave} loading={saving} />
          <View style={styles.gap} />
          <Button title="Parçayı sil" variant="danger" onPress={() => setModal('delete')} disabled={busy} loading={deleting} />
        </View>
      </ScrollView>

      <ConfirmModal
        visible={modal === 'exit'}
        title="Kaydetmeden çıkılsın mı?"
        message="Yaptığın değişiklikler kaybolacak."
        confirmText="Çık"
        cancelText="Kal"
        onConfirm={() => {
          setModal(null);
          goBack();
        }}
        onCancel={() => setModal(null)}
      />
      <ConfirmModal
        visible={modal === 'delete'}
        title="Bu parça silinsin mi?"
        message="Parça dolabından ve kombin önerilerinden çıkar."
        confirmText="Sil"
        cancelText="Vazgeç"
        onConfirm={remove}
        onCancel={() => setModal(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  centered: { justifyContent: 'center', padding: 20 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  title: { flex: 1, textAlign: 'center', fontFamily: Type.bold, fontSize: 18 },
  headerSide: { width: 26 },
  container: { padding: 20, paddingBottom: 40 },
  photo: { width: '100%', aspectRatio: 1, borderRadius: Radius.xl, marginBottom: 12 },
  noPhoto: { alignItems: 'center', justifyContent: 'center' },
  note: { fontFamily: Type.regular, fontSize: 14, lineHeight: 20, marginTop: 10 },
  actions: { marginTop: 20 },
  gap: { height: 12 },
});
