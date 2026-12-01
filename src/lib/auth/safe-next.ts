export function sanitizeNextPath(
  candidate: string | null | undefined,
  fallback = '/dashboard'
): string {
  if (!candidate) return fallback;
  const trimmed = candidate.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    trimmed.includes('://')
  ) {
    return fallback;
  }
  return trimmed;
}
