/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_LUMINA_REQUIRE_SIGN_IN?: string
  readonly VITE_LUMINA_ALLOW_GUESTS?: string
  readonly VITE_VERCEL_GIT_COMMIT_SHA?: string
  readonly VITE_BUILD_TIME?: string
  readonly VITE_SOFTWARE_SHA?: string
}
