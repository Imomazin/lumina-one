/**
 * When VITE_LUMINA_REQUIRE_SIGN_IN is "true", /app needs a signed-in account. If the deployment then lacks Supabase
 * configuration the app refuses entry; it never falls back to guest access. When unset, guests may use /app with
 * records kept only in their own browser, which is the behaviour before this switch existed.
 */
export const signInRequired = import.meta.env.VITE_LUMINA_REQUIRE_SIGN_IN === 'true'
