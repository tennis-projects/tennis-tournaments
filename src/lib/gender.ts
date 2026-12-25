import type { Player } from '../types';

export type Kid = 'boy' | 'girl';

// мужские имена, которые оканчиваются на -а / -я
const MALE_A = new Set(
  [
    'никита', 'илья', 'лука', 'фома', 'савва', 'кузьма', 'данила', 'гавриила',
    'саша', 'миша', 'гоша', 'дима', 'паша', 'лёша', 'леша', 'алёша', 'алеша', 'серёжа', 'сережа', 'юра', 'вова', 'коля', 'петя',
    'ваня', 'даня', 'женя', 'витя', 'тёма', 'тема', 'гриша', 'костя', 'стёпа', 'степа', 'федя', 'лёва', 'лева', 'ярослава_',
    'luka', 'nikola', 'kosta', 'andrija', 'ilija', 'sava', 'jovica', 'mirza', 'nikita', 'ilya', 'misha', 'sasha',
  ],
);

/** Угадываем по имени: -а/-я обычно девочка (кроме списка выше). Админ может поправить вручную. */
export function guessKid(firstName: string): Kid {
  const n = firstName.trim().toLowerCase().split(/\s+/)[0] ?? '';
  if (!n) return 'boy';
  if (MALE_A.has(n)) return 'boy';
  return /[аяa]$/.test(n) || n.endsWith('ja') ? 'girl' : 'boy';
}

export function kidOf(p?: Pick<Player, 'firstName' | 'gender'> | null): Kid {
  if (!p) return 'boy';
  return p.gender === 'f' ? 'girl' : p.gender === 'm' ? 'boy' : guessKid(p.firstName);
}
