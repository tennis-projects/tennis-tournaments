/**
 * Имя и фамилия.
 * Новые игроки хранят их отдельно (firstName / lastName), старые — одной строкой name.
 * Для старых считаем, что первое слово — имя, остальное — фамилия.
 */
export function splitName(full: string): { firstName: string; lastName: string } {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: '', lastName: '' };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

export function joinName(firstName: string, lastName: string): string {
  return [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
}

/** «Варвара Батракова» → «Варвара Б.» */
export function shortName(firstName: string, lastName: string): string {
  const last = lastName.trim();
  return last ? `${firstName.trim()} ${last[0].toUpperCase()}.` : firstName.trim();
}

export function shortFromFull(full: string): string {
  const { firstName, lastName } = splitName(full);
  return shortName(firstName, lastName);
}
