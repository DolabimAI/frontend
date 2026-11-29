import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/components/AuthGate';
import { Button, Card, ConfirmModal, ErrorBox, Loading } from '@/components/ui';
import { Colors, Radius, TabBarHeight, Type } from '@/constants/theme';
import { useMe } from '@/hooks/use-me';
import { deleteMe } from '@/services/me';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
type Row = { icon: IconName; title: string; subtitle?: string; href: Href };

// Hesap silme onay penceresi: neyin silindiği, neyin kimliksiz kaldığı (S10; C9 DeleteMe sırası)
const DELETE_MESSAGE =
  'Silinecekler: giriş hesabın (e-posta ve şifre), adın, soyadın, doğum tarihin, Şehrim ve dolabındaki parçaların fotoğrafları.\n\n' +
  'Kimliksiz kalacaklar: parçaların tür ve renk bilgileri ile verdiğin kombin kararları; araştırma verisi olarak adın olmadan saklanır.\n\n' +
  'Bu işlem geri alınamaz.';

type DeleteState = { status: 'idle' } | { status: 'deleting' } | { status: 'error'; message: string };

/**
 * Profil (B10). Bilgilerim, Şifre değiştir, Şehrim, Fotoğraf yönergesi, Onam metni, Bize ulaşın alt sayfalara gider.
 * Çıkış: anahtar silinir, Giriş açılır. Hesabı sil: onay penceresi → DELETE /api/me (C9);
 * yarıda kalırsa (502 account_deletion_failed) "Tekrar dene", tekrar çağrı kalan adımları tamamlar.
 */
export default function ProfilScreen() {
  const router = useRouter();
  const theme = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const { signOut } = useAuth();
  const { me, errorMessage, retry } = useMe();

  const [confirm, setConfirm] = useState<'logout' | 'delete' | null>(null);
  const [deleteState, setDeleteState] = useState<DeleteState>({ status: 'idle' });

  const cityText = me?.defaultCity
    ? [me.defaultCity.name, me.defaultDistrict?.name].filter(Boolean).join(', ')
    : 'Seçilmedi';

  const accountRows: Row[] = [
    { icon: 'person-outline', title: 'Bilgilerim', subtitle: 'Ad, soyad, e-posta', href: '/bilgilerim' },
    { icon: 'lock-closed-outline', title: 'Şifre değiştir', href: '/sifre-degistir' },
    { icon: 'location-outline', title: 'Şehrim', subtitle: cityText, href: '/sehrim' },
  ];
  const infoRows: Row[] = [
    { icon: 'camera-outline', title: 'Fotoğraf yönergesi', href: '/fotograf-yonergesi' },
    { icon: 'document-text-outline', title: 'Onam metni', href: '/onam-metni' },
    { icon: 'mail-outline', title: 'Bize ulaşın', href: '/bize-ulasin' },
  ];

  const deleteAccount = async () => {
    setConfirm(null);
    setDeleteState({ status: 'deleting' });
    try {
      await deleteMe();
      await signOut();
    } catch (error) {
      setDeleteState({
        status: 'error',
        message: (error as { message?: string } | null)?.message ?? 'Hesabın şu an silinemedi. Biraz sonra tekrar dener misin?',
      });
    }
  };

  if (deleteState.status === 'deleting') {
    return (
      <SafeAreaView style={[styles.safeArea, styles.center, { backgroundColor: theme.background }]}>
        <Loading text="Hesabın siliniyor…" />
      </SafeAreaView>
    );
  }

  const renderRows = (rows: Row[]) => (
    <Card style={styles.group}>
      {rows.map((row, index) => (
        <Pressable
          key={row.title}
          onPress={() => router.push(row.href)}
          style={[styles.row, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border }]}
          accessibilityRole="button">
          <View style={[styles.rowIcon, { backgroundColor: theme.backgroundSelected }]}>
            <Ionicons name={row.icon} size={20} color={theme.tint} />
          </View>
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>{row.title}</Text>
            {row.subtitle ? (
              <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]} numberOfLines={1}>
                {row.subtitle}
              </Text>
            ) : null}
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
        </Pressable>
      ))}
    </Card>
  );

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.title, { color: theme.text }]}>Profil</Text>

        {errorMessage ? (
          <View style={styles.gap}>
            <ErrorBox message={errorMessage} />
            <Button title="Tekrar dene" variant="outline" onPress={retry} />
          </View>
        ) : (
          <Card style={styles.userCard}>
            <View style={[styles.avatar, { backgroundColor: theme.tint }]}>
              <Text style={[styles.avatarText, { color: theme.onPrimary }]}>
                {(me?.firstName?.[0] ?? '').toLocaleUpperCase('tr-TR')}
              </Text>
            </View>
            <View style={styles.rowText}>
              <Text style={[styles.userName, { color: theme.text }]} numberOfLines={1}>
                {me ? `${me.firstName} ${me.lastName}` : ' '}
              </Text>
              <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]} numberOfLines={1}>
                {me?.email ?? ' '}
              </Text>
            </View>
          </Card>
        )}

        <Text style={[styles.section, { color: theme.textSecondary }]}>Hesabım</Text>
        {renderRows(accountRows)}

        <Text style={[styles.section, { color: theme.textSecondary }]}>Bilgi</Text>
        {renderRows(infoRows)}

        {deleteState.status === 'error' ? <ErrorBox message={deleteState.message} /> : null}

        <View style={styles.gap}>
          <Button title="Çıkış yap" variant="outline" onPress={() => setConfirm('logout')} />
          <Button
            title={deleteState.status === 'error' ? 'Hesabı silmeyi tekrar dene' : 'Hesabımı sil'}
            variant="danger"
            onPress={deleteState.status === 'error' ? deleteAccount : () => setConfirm('delete')}
          />
        </View>
      </ScrollView>

      <ConfirmModal
        visible={confirm === 'logout'}
        title="Çıkış yap"
        message="Hesabından çıkış yapmak istiyor musun? Dolabın ve kararların hesabında kalır."
        confirmText="Çıkış yap"
        onConfirm={() => {
          setConfirm(null);
          signOut();
        }}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmModal
        visible={confirm === 'delete'}
        title="Hesabın silinsin mi?"
        message={DELETE_MESSAGE}
        confirmText="Hesabımı sil"
        onConfirm={deleteAccount}
        onCancel={() => setConfirm(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  center: { justifyContent: 'center' },
  container: { padding: 18, paddingBottom: TabBarHeight + 32, gap: 12 },
  gap: { gap: 10 },
  title: { fontFamily: Type.bold, fontSize: 26, marginBottom: 4 },
  userCard: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 52, height: 52, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: Type.bold, fontSize: 22 },
  userName: { fontFamily: Type.bold, fontSize: 18 },
  section: { fontFamily: Type.bold, fontSize: 13, marginTop: 8, marginLeft: 4 },
  group: { paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rowIcon: { width: 36, height: 36, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: Type.regular, fontSize: 16 },
  rowSubtitle: { fontFamily: Type.regular, fontSize: 13 },
});
