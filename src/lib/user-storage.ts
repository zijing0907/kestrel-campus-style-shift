// Browser-saved portal data is kept per signed-in account under kestrel:<userId>:<name>, so
// switching accounts on one browser never shows another person's data.
export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const userKey = (userId: string, name: string): string => `kestrel:${userId}:${name}`;
/** The key the same data used before accounts existed. */
export const legacyKey = (name: string): string => `kestrel-${name}`;

/**
 * Reads one saved value for a user. Data saved before accounts existed is moved, once, into the
 * legacy owner's account and removed from the shared key; other accounts never read it and
 * start from fresh sample data.
 */
export function readUserItem(storage: StorageLike, userId: string, name: string, legacyOwner: boolean): string | null {
  const own = storage.getItem(userKey(userId, name));
  if (own !== null) return own;
  if (!legacyOwner) return null;
  const legacy = storage.getItem(legacyKey(name));
  if (legacy === null) return null;
  storage.setItem(userKey(userId, name), legacy);
  storage.removeItem(legacyKey(name));
  return legacy;
}

export function writeUserItem(storage: StorageLike, userId: string, name: string, value: string): void {
  storage.setItem(userKey(userId, name), value);
}
