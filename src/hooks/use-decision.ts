import { useRef, useState } from 'react';

import { completeComparison } from '@/services/comparisons';
import type { ApiError, CompleteRequest } from '@/types/api';

export type Decision = CompleteRequest['decision'];

export type DecisionState =
  | { status: 'idle' }
  | { status: 'saving'; decision: Decision }
  // Karar kaydedildi: "Kaydedildi" görünümü (Yeni öneri, Ana sayfa)
  | { status: 'saved' }
  // Bu karta artık karar verilemez (409 already_answered, 409 not_selected, 404 not_found): C#'ın mesajı gösterilir
  | { status: 'closed'; message: string }
  // Geçici hata (bağlantı, 5xx): kararı kaydedilmedi, aynı düğmeye tekrar basılabilir
  | { status: 'error'; message: string };

const FALLBACK = 'Kararın kaydedilemedi. Biraz sonra tekrar dener misin?';
const CLOSED_CODES = ['already_answered', 'not_selected', 'not_found'];

/**
 * Seçilen kombin'in son kararı (B9, C7 complete).
 *  - Beğendim → { decision: "liked" }, Yine de olmadı → { decision: "not_liked" }.
 *  - İki kartta select'ten sonra, tek kartta select olmadan doğrudan çağrılır; ekran ikisinde de aynı.
 *  - İstek sürerken düğmeler kapalı; çok hızlı ikinci dokunuş da gönderilmez (çift tıklama).
 *  - Cevapta sonuç değeri yok (yöntem gizliliği); ekran yalnızca "Kaydedildi" der.
 */
export function useDecision(comparisonId: number | null) {
  const [state, setState] = useState<DecisionState>({ status: 'idle' });
  // state bir sonraki çizimde güncellenir; aynı anda ikinci isteği bu bayrak durdurur
  const inFlight = useRef(false);

  const decide = async (decision: Decision) => {
    if (comparisonId === null || inFlight.current) return;
    inFlight.current = true;
    setState({ status: 'saving', decision });
    try {
      await completeComparison(comparisonId, decision);
      setState({ status: 'saved' });
    } catch (error) {
      const { code, message } = (error ?? {}) as Partial<ApiError>;
      setState(
        code && CLOSED_CODES.includes(code)
          ? { status: 'closed', message: message ?? FALLBACK }
          : { status: 'error', message: message ?? FALLBACK },
      );
    } finally {
      inFlight.current = false;
    }
  };

  return { state, decide };
}
