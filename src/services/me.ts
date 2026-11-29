import { apiCall } from '@/services/api';
import type { Me } from '@/hooks/use-home-data';
import type { ChangePasswordRequest } from '@/types/api';

// api.js JavaScript olduğu için TypeScript gövde parametresini (body = null) "yalnızca null" sanıyor.
type ApiCall = (endpoint: string, method?: string, body?: unknown) => Promise<unknown>;
const call = apiCall as unknown as ApiCall;

/**
 * PATCH /api/me gövdesi. Yalnızca gönderilen alanlar güncellenir.
 * Şehrim: defaultCityId ya da defaultDistrictId yazılırsa Şehrim güncellenir; ikisi de null = Şehrim'i temizle.
 */
export type UpdateMeRequest = {
  firstName?: string;
  lastName?: string;
  defaultCityId?: number | null;
  defaultDistrictId?: number | null;
};

/** GET /api/me (200) */
export function getMe(): Promise<Me> {
  return call('/api/me') as Promise<Me>;
}

/** PATCH /api/me (200): cevap GET /api/me ile aynı biçim. 400 required_fields, city_required, district_not_in_city, invalid_id. */
export function updateMe(request: UpdateMeRequest): Promise<Me> {
  return call('/api/me', 'PATCH', request) as Promise<Me>;
}

/**
 * POST /api/me/password (204, gövdesiz; C9). 401 invalid_credentials (mevcut şifre yanlış; oturum sonu değil),
 * 400 weak_password, 400 same_password, 400 required_fields.
 */
export async function changePassword(request: ChangePasswordRequest): Promise<void> {
  await call('/api/me/password', 'POST', request);
}

/** DELETE /api/me (204; C9). Yarıda kalırsa 502 account_deletion_failed; tekrar çağrı kalan adımları tamamlar. */
export async function deleteMe(): Promise<void> {
  await call('/api/me', 'DELETE');
}
