/**
 * Dependency-free id generator. Deliberately avoids `crypto.randomUUID()` —
 * while widely available, it's still a platform API, and this module needs
 * to run identically in a browser, in Node (tests), and later in a React
 * Native JS engine with no guarantees about what's on `globalThis`.
 *
 * Not cryptographically secure — fine for client-generated entity ids that
 * a future backend can re-key/validate on write.
 */
export function generateId(prefix = 'id'): string {
  const random = Math.random().toString(36).slice(2, 10);
  const timestamp = Date.now().toString(36);
  return `${prefix}_${timestamp}${random}`;
}
