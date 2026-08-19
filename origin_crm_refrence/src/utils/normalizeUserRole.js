/**
 * Normalizes user_role from API (which may be number, string, or label)
 * to the expected string format: "1" (admin), "2" (manager), "3" (sales/agent).
 */
export const normalizeUserRole = (userRole) => {
  if (userRole == null || userRole === '') return null;
  const v = typeof userRole === 'number' ? String(userRole) : String(userRole).trim().toLowerCase();
  if (v === '1' || v === 'admin') return '1';
  if (v === '2' || v === 'manager') return '2';
  if (v === '3' || v === 'sales' || v === 'agent' || v === 'retention') return '3';
  return v; // fallback: return as-is if already "1"/"2"/"3"
};
