/**
 * /app requires a signed-in account. A deployment may opt out with VITE_LUMINA_ALLOW_GUESTS=true (for local
 * development or audits), in which case guests use /app with records kept only in their own browser.
 * VITE_LUMINA_REQUIRE_SIGN_IN=true forces the requirement even if guests are allowed.
 * When sign-in is required and Supabase is not configured, the app refuses entry; it never falls back to guest access.
 */
export const signInRequired = import.meta.env.VITE_LUMINA_REQUIRE_SIGN_IN === 'true' || import.meta.env.VITE_LUMINA_ALLOW_GUESTS !== 'true'
