// C# API cevaplarının biçimleri (plan C.9; C# API Uçları belgesinin 17 Kasım hâli).
// Mock'lar da bu tiplerle yazılır: gerçek uca geçince yalnızca mock kapanır, ekran kodu değişmez.
// Bir alan Swagger'la farklıysa Swagger doğrudur ve Zehra'ya bildirilir.

import type { WardrobeStatus } from '@/hooks/use-home-data';

export type ApiError = { status: number; code: string; message: string };

// ---- Hesap (C2) ----

/** POST /api/account/signin (200) ve /api/account/register (201) cevabı. */
export type AuthResponse = {
  accessToken: string;
  expiresAt: string;
  firstName: string;
  isOnboardingAccepted: boolean;
};

export type Weather = {
  feelsLikeTemp: number;
  condition: { value: string; displayName: string };
  isDaytime: boolean;
};

// ---- Parça ekleme (C3) ----

/**
 * POST /api/clothes/analyze cevabı (201); onay cevabındaki clothing da bu biçimde.
 * Güven 0,40'ın altındaysa subtypeId, categoryId ve thicknessId boş (null), styleIds ve seasonIds boş liste gelir.
 */
export type ClothingDraft = {
  clothingId: number;
  imageUrl: string | null; // süreli bağlantı (1 saat)
  subtypeId: number | null;
  categoryId: number | null;
  mainColorId: number | null;
  toneId: number | null;
  isPatterned: boolean;
  styleIds: number[];
  seasonIds: number[];
  thicknessId: number | null;
};

/** POST /api/clothes/{clothingId}/approve gövdesi: etiket onayı ekranındaki son değerler. */
export type ApproveClothingRequest = {
  subtypeId: number;
  mainColorId: number;
  toneId: number;
  isPatterned: boolean;
  styleIds: number[];
  seasonIds: number[];
  thicknessId: number | null;
};

/** POST /api/clothes/{clothingId}/approve cevabı (200). wardrobeStatus, GET /api/wardrobe/status ile aynı biçim. */
export type ApproveClothingResponse = { clothing: ClothingDraft; wardrobeStatus: WardrobeStatus };

// ---- Dolabım ve Parça detayı (C3 2/2, B6) ----

/** GET /api/clothes: onaylı parçalar, alt türe göre gruplu ve Türkçe alfabetik. ?subtypeId= ile tek türe daralır. */
export type ClothingListItem = { id: number; imageUrl: string | null }; // imageUrl 1 saat geçerli
export type ClothingGroup = { subtypeId: number; name: string; count: number; items: ClothingListItem[] };
/** totalCount filtreden bağımsız: dolaptaki bütün onaylı parçalar (Ana sayfadaki sayıyla aynı). */
export type ClothesListResponse = { totalCount: number; groups: ClothingGroup[] };

/** GET ve PATCH /api/clothes/{id} cevabı: analyze cevabındaki parçayla aynı alanlar (sıcaklık aralığı yok). */
export type ClothingDetail = ClothingDraft;

/** PATCH /api/clothes/{id} gövdesi: yalnızca değişen alanlar gönderilir; styleIds ve seasonIds gönderilirse boş olamaz. */
export type UpdateClothingRequest = Partial<{
  subtypeId: number;
  mainColorId: number;
  toneId: number;
  isPatterned: boolean;
  styleIds: number[];
  seasonIds: number[];
  thicknessId: number;
}>;

/** DELETE /api/clothes/{id} cevabı (200): silmeden sonraki dolap durumu. */
export type DeleteClothingResponse = { wardrobeStatus: WardrobeStatus };

// ---- Karşılaştırma (C5, C6) ----

// imageUrl süreli bağlantıdır (1 saat). Görseli olmayan parçada null gelir (C3'teki gibi);
// gerçek kullanımda her parçanın görseli var, null yalnızca test verisinde çıkar.
export type OutfitItem = { id: number; categoryId: number; imageUrl: string | null };

export type AccessoryItem = { id: number; imageUrl: string | null };

export type Comparison = {
  id: number;
  sequenceNo: number;
  isSingleCard: boolean; // true ise kombin left'te gelir, right boştur
  left: OutfitItem[];
  right: OutfitItem[];
  accessories: AccessoryItem[];
};

export type SessionRequest = {
  cityId: number;
  districtId: number | null;
  date: string; // YYYY-MM-DD, yerel takvim
  timeOfDayId: number;
  eventStyleId: number;
  wantsAccessories: boolean;
};

export type SessionResponse = { sessionId: number; weather: Weather; comparison: Comparison };

export type RejectBothResponse = Comparison | { noMoreCandidates: true };

export type SelectResponse = { comparisonId: number; outfit: OutfitItem[]; accessories: AccessoryItem[] };

// ---- A9 · 23 Kasım'da sabitlendi (C7, C9, C8) ----

/** POST /api/comparisons/{id}/complete gövdesi (C7). Tek kartta select olmadan doğrudan çağrılır. */
export type CompleteRequest = { decision: 'liked' | 'not_liked' };

/** POST /api/comparisons/{id}/complete cevabı (200). */
export type CompleteResponse = { completed: true };

// POST /api/me/password ve DELETE /api/me: 204, gövde yok (api.js null döner)

/** POST /api/me/password gövdesi (C9). */
export type ChangePasswordRequest = { currentPassword: string; newPassword: string };

/** POST /api/comparisons/{id}/swap gövdesi (C8, 4. hafta). */
export type SwapRequest =
  | { categoryId: number }
  | { accessoryId: number; action: 'change' | 'remove' };

/** POST /api/comparisons/{id}/swap cevabı (200). Görseli olmayan parçada imageUrl null (OutfitItem gibi). */
export type SwapResponse =
  | { newItem: { id: number; imageUrl: string | null } }
  | { newItem: null; noAlternative: true }
  | { newItem: null }; // aksesuar kaldırıldı
