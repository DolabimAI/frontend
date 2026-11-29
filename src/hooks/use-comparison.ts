import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';

import type { MockVariant } from '@/mocks/comparison';
import { createSession, rejectBoth, selectSide } from '@/services/comparisons';
import type { ApiError, Comparison, SelectResponse, SessionRequest, Weather } from '@/types/api';

export type EmptyReason = 'wardrobe_not_ready' | 'no_candidates' | 'no_more';

export type ComparisonView =
  | { status: 'loading' }
  // actionError: Bunu seç ya da İkisi de olmaz başarısız oldu (ör. 502 recommendation_failed); kartlar ekranda kalır,
  // hiçbir şey kaydedilmediği için kullanıcı aynı düğmeye tekrar basabilir.
  | { status: 'ready'; weather: Weather; comparison: Comparison; actionError?: string }
  // 409 wardrobe_not_ready, 422 no_candidates ya da İkisi de olmaz sonrası aday kalmadı (noMoreCandidates)
  | { status: 'empty'; reason: EmptyReason; message: string }
  | { status: 'error'; message: string };

const NO_MORE = 'Bu koşullar için gösterebileceğimiz başka kombin kalmadı.';
const FALLBACK = 'Bir hata oluştu.';

const asApiError = (error: unknown): Partial<ApiError> => (error ?? {}) as Partial<ApiError>;

/** Tek kartta seçim yok: kart doğrudan Seçilen kombin'e gider (select çağrılmaz, complete doğrudan çağrılır). */
const singleCardResult = (comparison: Comparison): SelectResponse => ({
  comparisonId: comparison.id,
  outfit: comparison.left,
  accessories: comparison.accessories,
});

/**
 * Karşılaştırma oturumu (B8, gerçek C5/C6 uçları):
 *  - Açılışta POST /api/comparisons/sessions (formun değerleriyle).
 *  - "Bunu seç" → select; "İkisi de olmaz" → reject-both (yeni kart ya da { noMoreCandidates: true }).
 *  - Tek kart (isSingleCard) ilk istekte de reject-both sonrasında da doğrudan Seçilen kombin'i açar.
 *  - İstek sürerken düğmeler kapalı; aynı anda ikinci istek de gönderilmez (çift tıklama, T-23).
 *  - 409 already_answered: kart zaten cevaplanmış (ilk istek kaydedildi), oturum yeniden açılır.
 *  - Diğer hatalarda (502 recommendation_failed, bağlantı) kartlar kalır, mesaj gösterilir, tekrar denenebilir.
 * Ekranda C#'ın error.message'ı gösterilir; karar error.code'a göre verilir.
 * onSelected: seçilen kombin (ya da tek kart); ekran Seçilen kombin'e geçer.
 */
export function useComparison(
  request: SessionRequest | null,
  variant: MockVariant,
  onSelected: (result: SelectResponse) => void,
) {
  // "Tekrar dene" ya da 409 sonrası oturumu baştan açmak için
  const [attempt, setAttempt] = useState(0);
  // İstek metne çevrilir: ekran her çizimde yeni nesne verse de içerik aynıysa oturum yeniden açılmaz
  const requestJson = request ? JSON.stringify(request) : null;
  const sessionKey = requestJson ? `${requestJson}|${variant}|${attempt}` : null;

  // Effect içinden çağrılır ama bağımlılık değildir (useEffectEvent)
  const notifySelected = useEffectEvent((selected: SelectResponse) => onSelected(selected));

  // Sonuç, hangi oturum isteğine ait olduğuyla birlikte tutulur; formdan yeni değerler gelince eski sonuç gösterilmez.
  const [result, setResult] = useState<{ key: string; view: ComparisonView } | null>(null);
  const [busy, setBusy] = useState(false);
  // busy state'i bir sonraki çizimde güncellenir; çok hızlı ikinci dokunuşu bu bayrak durdurur
  const inFlight = useRef(false);

  useEffect(() => {
    if (!requestJson || !sessionKey) return;
    let ignore = false;
    createSession(JSON.parse(requestJson) as SessionRequest, variant)
      .then((response) => {
        if (ignore) return;
        setResult({ key: sessionKey, view: { status: 'ready', weather: response.weather, comparison: response.comparison } });
        if (response.comparison.isSingleCard) notifySelected(singleCardResult(response.comparison));
      })
      .catch((error: unknown) => {
        if (ignore) return;
        const { code, message = FALLBACK } = asApiError(error);
        setResult({
          key: sessionKey,
          view:
            code === 'wardrobe_not_ready' || code === 'no_candidates'
              ? { status: 'empty', reason: code, message }
              : { status: 'error', message },
        });
      });
    return () => {
      ignore = true;
    };
  }, [requestJson, sessionKey, variant]);

  const view: ComparisonView = result && result.key === sessionKey ? result.view : { status: 'loading' };

  const restart = useCallback(() => {
    setBusy(false);
    setAttempt((n) => n + 1);
  }, []);

  /** Kartlar ekranda kalır; mesaj değişir (undefined: mesaj temizlenir). */
  const setActionError = (actionError: string | undefined) => {
    if (!sessionKey) return;
    setResult((current) =>
      current && current.key === sessionKey && current.view.status === 'ready'
        ? { key: sessionKey, view: { ...current.view, actionError } }
        : current,
    );
  };

  const handleActionError = (error: unknown) => {
    const e = asApiError(error);
    if (e.code === 'already_answered') {
      restart();
      return;
    }
    setActionError(e.message ?? FALLBACK);
  };

  /** Aynı anda tek istek: düğmeler kapanır, istek bitince açılır. */
  const runAction = async (action: (comparison: Comparison, weather: Weather) => Promise<void>) => {
    if (view.status !== 'ready' || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setActionError(undefined);
    try {
      await action(view.comparison, view.weather);
    } catch (error) {
      handleActionError(error);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  const choose = (side: 'left' | 'right') =>
    runAction(async (comparison) => {
      const selected = await selectSide(comparison.id, side);
      onSelected(selected);
    });

  const rejectAll = () =>
    runAction(async (comparison, weather) => {
      if (!sessionKey) return;
      const response = await rejectBoth(comparison.id);
      if ('noMoreCandidates' in response) {
        setResult({ key: sessionKey, view: { status: 'empty', reason: 'no_more', message: NO_MORE } });
        return;
      }
      setResult({ key: sessionKey, view: { status: 'ready', weather, comparison: response } });
      // Yeni kart tek kart olabilir: seçim yok, doğrudan Seçilen kombin
      if (response.isSingleCard) onSelected(singleCardResult(response));
    });

  return { view, busy, choose, rejectAll, restart };
}
