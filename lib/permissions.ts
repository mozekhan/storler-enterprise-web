export function isOwnerRole(role?: string | null): boolean {
  return role === 'BUSINESS_OWNER' || role === 'SUPER_ADMIN' || role === 'OWNER';
}

export function hasAnyPermission(
  user: { role?: string; effectiveBusinessRole?: string; permissions?: string[] } | null | undefined,
  required?: string[]
): boolean {
  if (!required || required.length === 0) return true;
  if (!user) return false;
  if (isOwnerRole(user.role) || isOwnerRole(user.effectiveBusinessRole)) return true;
  const perms = Array.isArray(user.permissions) ? user.permissions : [];
  if (perms.length === 0) {
    // Graceful fallback when legacy session payload lacks explicit permissions array
    return user.role === 'ADMIN';
  }
  return required.some((p) => perms.includes(p));
}
