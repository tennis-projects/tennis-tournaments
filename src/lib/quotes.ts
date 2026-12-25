/** Цитаты чемпионов для страницы игрока. Оригинал на английском + перевод. */
export interface Quote {
  text: string;
  author: string;
  ru: string;
  me: string;
}

export const QUOTES: Quote[] = [
  {
    text: "You can't measure success if you have never failed.",
    author: 'Steffi Graf',
    ru: 'Невозможно оценить успех, если ты никогда не терпел поражений.',
    me: 'Ne možeš izmjeriti uspjeh ako nikada nisi doživio poraz.',
  },
  {
    text: 'In my case, I can sincerely say nothing is impossible.',
    author: 'Novak Djokovic',
    ru: 'В моём случае я могу искренне сказать: нет ничего невозможного.',
    me: 'U mom slučaju iskreno mogu reći: ništa nije nemoguće.',
  },
  {
    text: "Most of the time, it's not about having a gift. It's about having grit.",
    author: 'Roger Federer',
    ru: 'Чаще всего дело не в таланте, а в стойкости и характере.',
    me: 'Najčešće nije stvar u talentu, već u upornosti i karakteru.',
  },
  {
    text: 'I just never give up; I fight to the end.',
    author: 'Serena Williams',
    ru: 'Я никогда не сдаюсь. Я борюсь до конца.',
    me: 'Jednostavno nikad ne odustajem. Borim se do kraja.',
  },
];

/** После поражения — цитата Штеффи Граф, иначе одна из остальных (своя у каждого игрока). */
export function pickQuote(playerId: string, lostRecently: boolean): Quote {
  if (lostRecently) return QUOTES[0];
  let h = 0;
  for (const c of playerId) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return QUOTES[1 + (h % (QUOTES.length - 1))];
}
