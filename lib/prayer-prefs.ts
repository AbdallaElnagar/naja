import { createAuthClient } from './supabase-auth';

/**
 * Prayer settings on the account.
 *
 * They live in `public.prayer_preferences` (the schema's dedicated table) and are
 * read and written with the cookie-bound publishable-key client, so RLS decides:
 * policy `prayer_preferences_own` allows `auth.uid() = user_id` only.
 */
export type PrayerPreferences = {
  methodKey: string | null;
  madhab: 'shafi' | 'hanafi';
  timezone: string | null;
  latitude: number | null;
  longitude: number | null;
  placeLabel: string | null;
  useDeviceLocation: boolean;
};

export type PrayerPreferencesPatch = Partial<PrayerPreferences>;

export async function getPrayerPreferences(): Promise<PrayerPreferences | null> {
  // Account prefs are an enhancement: if auth/Supabase is unavailable the
  // prayer page must still render with device settings, never error out.
  try {
    return await readPrayerPreferences();
  } catch {
    return null;
  }
}

async function readPrayerPreferences(): Promise<PrayerPreferences | null> {
  const supabase = await createAuthClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return null;

  const { data, error } = await supabase
    .from('prayer_preferences')
    .select('asr_madhab, timezone, latitude, longitude, manual_city, use_device_location, prayer_calculation_methods(key)')
    .maybeSingle();
  if (error) return null;

  if (!data) {
    return { methodKey: null, madhab: 'shafi', timezone: null, latitude: null, longitude: null, placeLabel: null, useDeviceLocation: true };
  }

  const row = data as unknown as {
    asr_madhab: 'shafi' | 'hanafi';
    timezone: string | null;
    latitude: number | string | null;
    longitude: number | string | null;
    manual_city: string | null;
    use_device_location: boolean;
    prayer_calculation_methods: { key: string } | { key: string }[] | null;
  };
  const method = Array.isArray(row.prayer_calculation_methods) ? row.prayer_calculation_methods[0] : row.prayer_calculation_methods;

  return {
    methodKey: method?.key ?? null,
    madhab: row.asr_madhab === 'hanafi' ? 'hanafi' : 'shafi',
    timezone: row.timezone,
    latitude: row.latitude === null ? null : Number(row.latitude),
    longitude: row.longitude === null ? null : Number(row.longitude),
    placeLabel: row.manual_city,
    useDeviceLocation: row.use_device_location,
  };
}

/** Only keys that exist in `prayer_calculation_methods` are accepted. */
async function methodIdForKey(key: string): Promise<string | null> {
  const supabase = await createAuthClient();
  const { data } = await supabase.from('prayer_calculation_methods').select('id').eq('key', key).maybeSingle();
  return (data as { id: string } | null)?.id ?? null;
}

export async function savePrayerPreferences(patch: PrayerPreferencesPatch): Promise<boolean> {
  const supabase = await createAuthClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return false;

  // An upsert writes the whole row, so a partial save must start from what is
  // already stored — otherwise saving the madhab would wipe the method.
  const existing = await getPrayerPreferences();
  const update: Record<string, unknown> = {
    user_id: userId,
    updated_at: new Date().toISOString(),
    asr_madhab: existing?.madhab ?? 'shafi',
    timezone: existing?.timezone ?? null,
    latitude: existing?.latitude ?? null,
    longitude: existing?.longitude ?? null,
    manual_city: existing?.placeLabel ?? null,
    use_device_location: existing?.useDeviceLocation ?? true,
  };
  if (existing?.methodKey) {
    const existingId = await methodIdForKey(existing.methodKey);
    if (existingId) update.method_id = existingId;
  }

  if (patch.madhab) update.asr_madhab = patch.madhab;
  if (patch.timezone !== undefined) update.timezone = patch.timezone;
  if (patch.latitude !== undefined) update.latitude = patch.latitude;
  if (patch.longitude !== undefined) update.longitude = patch.longitude;
  if (patch.placeLabel !== undefined) update.manual_city = patch.placeLabel;
  if (patch.useDeviceLocation !== undefined) update.use_device_location = patch.useDeviceLocation;
  if (patch.methodKey) {
    const id = await methodIdForKey(patch.methodKey);
    if (!id) return false;
    update.method_id = id;
  }

  const { error } = await supabase.from('prayer_preferences').upsert(update, { onConflict: 'user_id' });
  return !error;
}
