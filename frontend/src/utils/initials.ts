export function getInitials(name?: string | null, fallback = "U"): string {
  if (!name?.trim()) return fallback;

  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}
