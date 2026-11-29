import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import type { Me } from '@/hooks/use-home-data';
import { getMe } from '@/services/me';

/**
 * GET /api/me (B10: Profil, Bilgilerim, Şehrim). Ekran her odaklandığında yenilenir;
 * böylece alt sayfada yapılan değişiklik Profil'e dönünce görünür.
 * setMe: PATCH /api/me cevabı (GET ile aynı biçim) gelince ekranı yeniden istek atmadan günceller.
 */
export function useMe() {
  const [me, setMe] = useState<Me | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // isActive: ekran odaktan çıktıysa geç gelen cevap yazılmaz
  const load = useCallback(async (isActive: () => boolean) => {
    try {
      const response = await getMe();
      if (!isActive()) return;
      setMe(response);
      setErrorMessage(null);
    } catch (error) {
      if (isActive()) setErrorMessage((error as { message?: string } | null)?.message ?? 'Bir hata oluştu.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      load(() => active);
      return () => {
        active = false;
      };
    }, [load]),
  );

  const retry = useCallback(() => {
    setErrorMessage(null);
    load(() => true);
  }, [load]);

  return { me, setMe, errorMessage, retry };
}
