/** Error raised by a model provider, with a stable code the interface can act on. */
export class ProviderError extends Error {
  constructor(public code: string, message: string, public status?: number) { super(message) }
}
