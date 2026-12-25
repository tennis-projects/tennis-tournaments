/**
 * Короткие читаемые адреса: «Детский Будва» 24.10.2026 → detskiy-budva-2026-10-24,
 * «Варвара Батракова» → varvara-batrakova.
 * Старые адреса с кодом из базы (/t/DK0kkajFct9…) тоже продолжают открываться.
 */
const MAP: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch',
  ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  // черногорская / сербская латиница и кириллица
  č: 'c', ć: 'c', š: 's', ž: 'z', đ: 'dj', ђ: 'dj', ј: 'j', љ: 'lj', њ: 'nj', ћ: 'c', џ: 'dz',
};

export function slugify(text: string): string {
  const latin = [...text.toLowerCase()].map((ch) => MAP[ch] ?? ch).join('');
  return latin
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
}

export function tournamentBaseSlug(name: string, date: string): string {
  return [slugify(name) || 'turnir', date].filter(Boolean).join('-');
}

export function playerBaseSlug(name: string): string {
  return slugify(name) || 'igrok';
}

interface Item {
  id: string;
  /** сохранённый адрес, если есть — он не меняется при переименовании */
  slug?: string;
  base: string;
  createdAt?: number;
}

/**
 * Каждому — свой адрес. Сохранённые адреса занимают места первыми,
 * остальные получают адрес по названию; при совпадении — «-2», «-3» по порядку создания.
 */
export function assignSlugs(items: Item[]): Record<string, string> {
  const out: Record<string, string> = {};
  const used = new Set<string>();
  for (const it of items) {
    if (it.slug && !used.has(it.slug)) {
      out[it.id] = it.slug;
      used.add(it.slug);
    }
  }
  const rest = items.filter((it) => !out[it.id]).sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0) || a.id.localeCompare(b.id));
  for (const it of rest) {
    let s = it.base;
    for (let n = 2; used.has(s); n++) s = `${it.base}-${n}`;
    out[it.id] = s;
    used.add(s);
  }
  return out;
}

/** Свободный адрес для нового элемента. */
export function freeSlug(base: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  let s = base;
  for (let n = 2; used.has(s); n++) s = `${base}-${n}`;
  return s;
}
