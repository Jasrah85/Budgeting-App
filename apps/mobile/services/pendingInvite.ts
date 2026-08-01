/**
 * Module-level store for a pending invite token.
 *
 * Lifecycle:
 *  1. AuthProvider detects an unauthenticated user hitting /invite/[token].
 *  2. It calls setPendingInviteToken() before redirecting them to sign-in.
 *  3. After the user authenticates, AuthProvider calls getPendingInviteToken()
 *     and routes them to /invite/[token] instead of /(tabs).
 *  4. The invite screen calls clearPendingInviteToken() once consumed.
 *
 * A simple module variable is sufficient — it only needs to survive the
 * in-process navigation round-trip.  No persistence (AsyncStorage) needed.
 */

let _pendingToken: string | null = null;

export function setPendingInviteToken(token: string): void {
  _pendingToken = token;
}

export function getPendingInviteToken(): string | null {
  return _pendingToken;
}

export function clearPendingInviteToken(): void {
  _pendingToken = null;
}
