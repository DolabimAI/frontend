import { mockComplete, mockCreateSession, mockRejectBoth, mockSelect, mockSwap, type MockVariant } from '@/mocks/comparison';
import { apiCall } from '@/services/api';
import type {
  CompleteRequest,
  CompleteResponse,
  RejectBothResponse,
  SelectResponse,
  SessionRequest,
  SessionResponse,
  SwapRequest,
  SwapResponse,
} from '@/types/api';

/**
 * Karşılaştırma uçları. Mock uç başına açılıp kapanır (plan S-1, adım 3):
 *  - sessions (C5), select ve reject-both (C6), complete (C7) main'de: gerçek uca gider.
 *  - swap (C8, 5 Aralık'ta main'e girdi) de gerçek uca gider.
 * Bir uçta sorun çıkarsa yalnızca o bayrak true yapılır; ekran kodu değişmez.
 */
const MOCK: Record<'sessions' | 'select' | 'rejectBoth' | 'complete' | 'swap', boolean> = {
  sessions: false,
  select: false,
  rejectBoth: false,
  complete: false,
  swap: false,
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

/**
 * POST /api/comparisons/{id}/complete (200): son karar (Beğendim / Yine de olmadı).
 * İki kartta select'ten sonra, tek kartta select olmadan doğrudan çağrılır. Cevapta sonuç değeri yok.
 */
export function completeComparison(comparisonId: number, decision: CompleteRequest['decision']): Promise<CompleteResponse> {
  if (MOCK.complete) return mockComplete(comparisonId);
  const body: CompleteRequest = { decision };
  return call(`/api/comparisons/${comparisonId}/complete`, 'POST', body) as Promise<CompleteResponse>;
}

/**
 * POST /api/comparisons/{id}/swap (200; C8): Seçilen kombin'de parça değiştirme, aksesuar değiştirme ya da kaldırma.
 * Gövde: { categoryId } ya da { accessoryId, action: "change" | "remove" }.
 * Cevap: { newItem: { id, imageUrl } } · { newItem: null, noAlternative: true } · kaldırmada { newItem: null }.
 * İki kartta select'ten sonra, tek kartta doğrudan çağrılır.
 */
export function swapItem(comparisonId: number, request: SwapRequest): Promise<SwapResponse> {
  if (MOCK.swap) return mockSwap(comparisonId, request);
  return call(`/api/comparisons/${comparisonId}/swap`, 'POST', request) as Promise<SwapResponse>;
}
