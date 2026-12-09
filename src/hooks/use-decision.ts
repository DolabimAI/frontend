import { useRef, useState } from 'react';

import { completeComparison, swapItem } from '@/services/comparisons';
import type { AccessoryItem, ApiError, CompleteRequest, OutfitItem, SwapRequest } from '@/types/api';

export type Decision = CompleteRequest['decision'];

export type DecisionState =
  | { status: 'idle' }
  | { status: 'saving'; decision: Decision }
  // Karar kaydedildi: "Kaydedildi" görünümü (Yeni öneri, Ana sayfa)
  | { status: 'saved' }
  // Bu karta artık karar verilemez ya da değişiklik yapılamaz (409 already_answered, 409 not_selected, 404 not_found):
  // C#'ın mesajı gösterilir
  | { status: 'closed'; message: string }
  // Geçici hata (bağlantı, 5xx): kararı kaydedilmedi, aynı düğmeye tekrar basılabilir
  | { status: 'error'; message: string };

/** Hangi satırda istek sürüyor: ana parça kategoriye, aksesuar id'sine göre */
export type SwapTarget = { kind: 'part'; categoryId: number } | { kind: 'accessory'; accessoryId: number; action: 'change' | 'remove' };

const DECISION_FALLBACK = 'Kararın kaydedilemedi. Biraz sonra tekrar dener misin?';
const SWAP_FALLBACK = 'Değişiklik şu an yapılamadı. Biraz sonra tekrar dener misin?';
const CLOSED_CODES = ['already_answered', 'not_selected', 'not_found'];

const toRequest = (target: SwapTarget): SwapRequest =>
  target.kind === 'part'
    ? { categoryId: target.categoryId }
    : { accessoryId: target.accessoryId, action: target.action };

/**
 * Seçilen kombin'in durumu (B9): değiştirme (C8 swap) ve son karar (C7 complete).
 *  - Parça "Değiştir" → { categoryId }; aksesuar "Değiştir" → { accessoryId, action: "change" }, "Kaldır" → "remove".
 *  - Yeni parça gelirse o satırın görseli yerinde değişir; noAlternative gelirse o satırın Değiştir'i kapanır.
 *    Kaldırılan aksesuar listeden çıkar. Değişen aksesuarın yeni id'si sonraki isteklerde kullanılır (kombinin o anki hâli).
 *  - Beğendim → { decision: "liked" }, Yine de olmadı → { decision: "not_liked" }.
 *  - Aynı anda tek istek: değiştirme sürerken karar düğmeleri de, karar kaydedilirken değiştirme de kapalı.
 *  - 409 already_answered / not_selected ve 404: karta artık dokunulamaz, C#'ın mesajı ve Yeni öneri / Ana sayfa.
 *    502 recommendation_failed, 400 invalid_id ve bağlantı hatası: mesaj; aynı düğmeye tekrar basılabilir.
 *  - Tek kartta da aynı (select çağrılmadan). Cevapta yöntem ya da sonuç bilgisi yok; ekran da göstermez.
 */
export function useDecision(comparisonId: number | null, initialOutfit: OutfitItem[], initialAccessories: AccessoryItem[]) {
  const [state, setState] = useState<DecisionState>({ status: 'idle' });
  const [outfit, setOutfit] = useState(initialOutfit);
  const [accessories, setAccessories] = useState(initialAccessories);
  // Uygun seçeneği kalmayan satırlar (noAlternative): Değiştir kapalı, altında kısa mesaj
  const [exhausted, setExhausted] = useState<{ categories: number[]; accessories: number[] }>({
    categories: [],
    accessories: [],
  });
  const [swapping, setSwapping] = useState<SwapTarget | null>(null);
  const [swapError, setSwapError] = useState<string | null>(null);
  // state bir sonraki çizimde güncellenir; aynı anda ikinci isteği (değiştirme ya da karar) bu bayrak durdurur
  const inFlight = useRef(false);

  const finished = state.status === 'saved' || state.status === 'closed';

  const close = (error: unknown, fallback: string): boolean => {
    const { code, message } = (error ?? {}) as Partial<ApiError>;
    if (code && CLOSED_CODES.includes(code)) {
      setState({ status: 'closed', message: message ?? fallback });
      return true;
    }
    return false;
  };

  const swap = async (target: SwapTarget) => {
    if (comparisonId === null || finished || inFlight.current) return;
    inFlight.current = true;
    setSwapping(target);
    setSwapError(null);
    if (state.status === 'error') setState({ status: 'idle' });
    try {
      const response = await swapItem(comparisonId, toRequest(target));
      if (target.kind === 'part') {
        const { categoryId } = target;
        if (response.newItem) {
          const { id, imageUrl } = response.newItem;
          setOutfit((items) => items.map((item) => (item.categoryId === categoryId ? { id, categoryId, imageUrl } : item)));
        } else if ('noAlternative' in response) {
          setExhausted((e) => ({ ...e, categories: [...e.categories, categoryId] }));
        }
      } else {
        const { accessoryId, action } = target;
        if (action === 'remove') {
          setAccessories((items) => items.filter((a) => a.id !== accessoryId));
        } else if (response.newItem) {
          const { id, imageUrl } = response.newItem;
          setAccessories((items) => items.map((a) => (a.id === accessoryId ? { id, imageUrl } : a)));
        } else if ('noAlternative' in response) {
          setExhausted((e) => ({ ...e, accessories: [...e.accessories, accessoryId] }));
        }
      }
    } catch (error) {
      if (!close(error, SWAP_FALLBACK)) {
        setSwapError((error as Partial<ApiError> | null)?.message ?? SWAP_FALLBACK);
      }
    } finally {
      inFlight.current = false;
      setSwapping(null);
    }
  };

  const decide = async (decision: Decision) => {
    if (comparisonId === null || finished || inFlight.current) return;
    inFlight.current = true;
    setSwapError(null);
    setState({ status: 'saving', decision });
    try {
      await completeComparison(comparisonId, decision);
      setState({ status: 'saved' });
    } catch (error) {
      if (!close(error, DECISION_FALLBACK)) {
        setState({ status: 'error', message: (error as Partial<ApiError> | null)?.message ?? DECISION_FALLBACK });
      }
    } finally {
      inFlight.current = false;
    }
  };

  return { state, decide, outfit, accessories, exhausted, swap, swapping, swapError };
}
