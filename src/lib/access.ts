export const OWNER_EMAIL = import.meta.env.VITE_OWNER_EMAIL as string | undefined;
export const OWNER_UID = import.meta.env.VITE_OWNER_UID as string | undefined;

export function isOwner(user: { id: string; email?: string | null } | null | undefined) {
  if (!user) return false;
  if (OWNER_UID && user.id === OWNER_UID) return true;
  if (OWNER_EMAIL && user.email && user.email.toLowerCase() === OWNER_EMAIL.toLowerCase()) return true;
  return false;
}
