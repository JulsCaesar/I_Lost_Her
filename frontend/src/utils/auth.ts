import type { User } from '../types';

export function isStaffUser(user: User | null): boolean {
  return Boolean(user && (user.is_staff || user.is_superuser));
}

export function isEligibleStudent(user: User | null): boolean {
  return Boolean(
    user &&
      user.student_id &&
      user.is_active &&
      user.verification_status === 'active',
  );
}

export function getDefaultHomeRoute(user: User | null): string {
  if (isStaffUser(user)) {
    return '/staff';
  }
  if (isEligibleStudent(user)) {
    return '/student/dashboard';
  }
  return '/';
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
