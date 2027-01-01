// Lumina AI Assistant. Source: src/assistant/server.ts, bundled by scripts/build-api.mjs.
// Server environment only: ANTHROPIC_API_KEY, optional LUMINA_AI_MODEL, LUMINA_AI_EFFORT,
// LUMINA_AI_WORKSPACE_DATA=enabled, LUMINA_AI_TOKEN_BUDGET, LUMINA_AI_REQUESTS_PER_HOUR.
import { createHandler } from './_lib/assistant.mjs'

export default createHandler({ env: process.env })
