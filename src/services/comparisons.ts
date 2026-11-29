import { mockCreateSession, mockRejectBoth, mockSelect, type MockVariant } from '@/mocks/comparison';
import { apiCall } from '@/services/api';
import type { RejectBothResponse, SelectResponse, SessionRequest, SessionResponse } from '@/types/api';

/**
 * Karşılaştırma uçları. Mock uç başına açılıp kapanır (plan S-1, adım 3):
 *  - sessions (C5) ve select, reject-both (C6) main'de: gerçek uca gider.
 *  - complete (C7) gelene kadar B9'da mock'ta kalır.
 * Bir uçta sorun çıkarsa yalnızca o bayrak true yapılır; ekran kodu değişmez.
 */
const MOCK: Record<'sessions' | 'select' | 'rejectBoth', boolean> = {
  sessions: false,
  select: false,
  rejectBoth: false,
};

/** Geliştirmede Karşılaştırma ekranındaki mock varyant seçicisi yalnızca oturum mock'tayken görünür. */
export const USE_MOCK = MOCK.sessions;

// api.js JavaScript olduğu için TypeScript gövde parametresini (body = null) "yalnızca null" sanıyor.
// Gövdeli istekler için apiCall'ı doğru imzayla kullanıyoruz.
type ApiCall = (endpoint: string, method?: string, body?: unknown) => Promise<unknown>;
const call = apiCall as unknown as ApiCall;

/** POST /api/comparisons/sessions (201): hava ve ilk kart. */
export function createSession(request: SessionRequest, variant: MockVariant = 'iki_kart'): Promise<SessionResponse> {
  if (MOCK.sessions) return mockCreateSession(request, variant);
  return call('/api/comparisons/sessions', 'POST', request) as Promise<SessionResponse>;
}

/** POST /api/comparisons/{id}/select (200): seçilen kombin. Tek kartta çağrılmaz (400 döner). */
export function selectSide(comparisonId: number, side: 'left' | 'right'): Promise<SelectResponse> {
  if (MOCK.select) return mockSelect(comparisonId, side);
  return call(`/api/comparisons/${comparisonId}/select`, 'POST', { side }) as Promise<SelectResponse>;
}

/** POST /api/comparisons/{id}/reject-both (200, gövdesiz): yeni kart ya da { noMoreCandidates: true }. */
export function rejectBoth(comparisonId: number): Promise<RejectBothResponse> {
  if (MOCK.rejectBoth) return mockRejectBoth(comparisonId);
  return call(`/api/comparisons/${comparisonId}/reject-both`, 'POST') as Promise<RejectBothResponse>;
}
