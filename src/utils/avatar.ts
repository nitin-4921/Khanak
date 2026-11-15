// Dynamic Avatar resolver utility

// Clean, professional SVG cartoon illustrations
export const NEUTRAL_AVATAR = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" rx="60" fill="%23E2E8F0"/><circle cx="60" cy="48" r="24" fill="%2364748B"/><path d="M24 104 C 24 76, 40 70, 60 70 C 80 70, 96 76, 96 104 Z" fill="%2364748B"/><circle cx="60" cy="48" r="21" fill="%2394A3B8"/><path d="M30 104 C 30 80, 44 76, 60 76 C 76 76, 90 80, 90 104 Z" fill="%23475569"/><circle cx="53" cy="46" r="2.5" fill="%231E293B"/><circle cx="67" cy="46" r="2.5" fill="%231E293B"/><path d="M56 56 Q 60 59 64 56" stroke="%231E293B" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;

export const MALE_AVATAR = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" rx="60" fill="%23DBEAFE"/><path d="M22 108 C 22 80, 40 74, 60 74 C 80 74, 98 80, 98 108 Z" fill="%231E3A8A"/><path d="M34 108 C 34 84, 46 80, 60 80 C 74 80, 86 84, 86 108 Z" fill="%233B82F6"/><path d="M54 74 L60 84 L66 74 Z" fill="%23FFFFFF"/><circle cx="60" cy="48" r="22" fill="%23FCD34D"/><path d="M38 42 C 38 24, 82 20, 82 40 C 76 34, 64 32, 54 36 C 44 40, 40 42, 38 42 Z" fill="%23451A03"/><circle cx="52" cy="48" r="2.5" fill="%231F2937"/><circle cx="68" cy="48" r="2.5" fill="%231F2937"/><path d="M56 57 Q 60 61 64 57" stroke="%2392400E" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M48 42 Q 53 40 56 42" stroke="%23451A03" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M64 42 Q 67 40 72 42" stroke="%23451A03" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;

export const FEMALE_AVATAR = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" rx="60" fill="%23FCE7F3"/><path d="M22 108 C 22 82, 40 76, 60 76 C 80 76, 98 82, 98 108 Z" fill="%23831843"/><path d="M34 108 C 34 86, 46 82, 60 82 C 74 82, 86 86, 86 108 Z" fill="%23EC4899"/><path d="M34 46 C 30 68, 38 82, 44 86 L 46 76 C 42 70, 38 60, 40 48 Z" fill="%23312E81"/><path d="M86 46 C 90 68, 82 82, 76 86 L 74 76 C 78 70, 82 60, 80 48 Z" fill="%23312E81"/><circle cx="60" cy="50" r="22" fill="%23FCD34D"/><path d="M36 46 C 36 22, 84 22, 84 46 C 76 36, 66 34, 60 36 C 54 34, 44 36, 36 46 Z" fill="%23312E81"/><circle cx="53" cy="50" r="2.5" fill="%231F2937"/><circle cx="67" cy="50" r="2.5" fill="%231F2937"/><circle cx="37" cy="56" r="3" fill="%23F59E0B"/><circle cx="83" cy="56" r="3" fill="%23F59E0B"/><path d="M55 58 Q 60 63 65 58" stroke="%23BE185D" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M48 45 Q 52 43 56 45" stroke="%23312E81" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M64 45 Q 68 43 72 45" stroke="%23312E81" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`;

export const MALE_CARTOON_AVATAR = MALE_AVATAR;
export const FEMALE_CARTOON_AVATAR = FEMALE_AVATAR;

export interface AvatarOptions {
  photoURL?: string | null;
  gender?: string | null;
  name?: string | null;
}

/**
 * Resolves the appropriate avatar URL based on the user's authenticated profile:
 * 1. If user has a real Google/custom photoURL (excluding legacy stock photo), return that URL.
 * 2. If no photoURL is available, return gender-based cartoon avatar ONLY if gender is explicitly known.
 * 3. If gender is unknown or unavailable, return a clean neutral avatar.
 */
export function getEffectiveAvatarUrl(options?: AvatarOptions): string {
  const photo = options?.photoURL?.trim();

  // Guard against legacy hardcoded stock photo
  const isLegacyFemaleStock =
    photo && photo.includes('photo-1534528741775-53994a69daeb');

  if (photo && !isLegacyFemaleStock && photo.startsWith('http')) {
    return photo;
  }

  const rawGender = options?.gender?.toLowerCase()?.trim();
  if (rawGender === 'male' || rawGender === 'm') {
    return MALE_AVATAR;
  }
  if (rawGender === 'female' || rawGender === 'f') {
    return FEMALE_AVATAR;
  }

  // Fallback: neutral cartoon avatar (never assume gender)
  return NEUTRAL_AVATAR;
}
