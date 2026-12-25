/**
 * Карточка результата игрока для сторис и мессенджеров: 1080×1920 PNG.
 * Рисуется на canvas прямо в браузере — без сервера.
 */
export interface CardData {
  tournament: string;
  date: string; // уже отформатированная
  player: string;
  place: number | null;
  placeText: string; // «1 место» / «1. mjesto» / «1st place»
  stats: { label: string; value: string }[];
  points: string | null; // «+100 очков рейтинга»
  site: string; // адрес сайта
}

const C = {
  court900: '#0d2e18',
  court700: '#17502a',
  court500: '#2f7a45',
  court100: '#dcecdf',
  ball: '#d7ef3c',
  paper: '#f7f5ef',
  clay: '#d2693a',
  gold: '#f4c542',
  silver: '#cfd6d2',
  bronze: '#d99a6c',
};

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, startSize: number, font: (s: number) => string) {
  let size = startSize;
  ctx.font = font(size);
  while (ctx.measureText(text).width > maxWidth && size > 24) {
    size -= 2;
    ctx.font = font(size);
  }
  return size;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

export async function drawShareCard(d: CardData): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // шрифты приложения (если не загрузились — будут системные)
  try {
    await Promise.all([
      document.fonts.load('700 96px Unbounded'),
      document.fonts.load('500 40px Unbounded'),
      document.fonts.load('800 60px Manrope'),
      document.fonts.load('600 40px Manrope'),
    ]);
  } catch {
    /* системные шрифты тоже подойдут */
  }
  const display = (s: number, w = 700) => `${w} ${s}px Unbounded, Manrope, system-ui, sans-serif`;
  const body = (s: number, w = 700) => `${w} ${s}px Manrope, system-ui, sans-serif`;

  // фон: зелёный корт с разметкой
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, C.court700);
  g.addColorStop(1, C.court900);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 6;
  ctx.strokeRect(90, 160, W - 180, H - 320);
  // линии подачи — только в верхней части, чтобы не мешать имени и цифрам
  ctx.beginPath();
  ctx.moveTo(90, 540);
  ctx.lineTo(W - 90, 540);
  ctx.moveTo(W / 2, 540);
  ctx.lineTo(W / 2, 620);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // логотип-мяч
  ctx.fillStyle = C.ball;
  ctx.beginPath();
  ctx.arc(W / 2, 250, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.court900;
  ctx.beginPath();
  ctx.arc(W / 2, 250, 22, 0, Math.PI * 2);
  ctx.fill();

  // турнир и дата
  ctx.fillStyle = '#ffffff';
  ctx.font = display(58);
  const tLines = wrap(ctx, d.tournament, W - 220);
  tLines.forEach((l, i) => ctx.fillText(l, W / 2, 400 + i * 72));
  const afterTitle = 400 + (tLines.length - 1) * 72;
  ctx.fillStyle = C.court100;
  ctx.font = body(36, 600);
  ctx.fillText(d.date, W / 2, afterTitle + 64);

  // медаль с местом
  const cy = 880;
  const medal = d.place === 1 ? C.gold : d.place === 2 ? C.silver : d.place === 3 ? C.bronze : C.ball;
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.arc(W / 2, cy, 250, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = medal;
  ctx.beginPath();
  ctx.arc(W / 2, cy, 205, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(13,46,24,0.18)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(W / 2, cy, 170, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = C.court900;
  if (d.place != null) {
    ctx.font = display(d.place >= 10 ? 170 : 210);
    ctx.textBaseline = 'middle';
    ctx.fillText(String(d.place), W / 2, cy + 12);
    ctx.textBaseline = 'alphabetic';
  }

  // место словами
  ctx.fillStyle = C.ball;
  ctx.font = display(64);
  ctx.fillText(d.placeText.toUpperCase(), W / 2, cy + 360);

  // имя игрока
  ctx.fillStyle = '#ffffff';
  const nameSize = fitText(ctx, d.player, W - 200, 92, (s) => display(s));
  ctx.font = display(nameSize);
  ctx.fillText(d.player, W / 2, cy + 490);

  // статистика
  const boxY = 1470;
  const boxW = 270;
  const gap = 30;
  const n = d.stats.length;
  const startX = (W - (n * boxW + (n - 1) * gap)) / 2;
  d.stats.forEach((s, i) => {
    const x = startX + i * (boxW + gap);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    roundRect(ctx, x, boxY, boxW, 170, 32);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = display(56);
    ctx.fillText(s.value, x + boxW / 2, boxY + 88);
    ctx.fillStyle = C.court100;
    ctx.font = body(30, 600);
    ctx.fillText(s.label, x + boxW / 2, boxY + 138);
  });

  // очки рейтинга
  if (d.points) {
    ctx.font = body(40, 800);
    const pw = ctx.measureText(d.points).width + 80;
    ctx.fillStyle = C.clay;
    roundRect(ctx, (W - pw) / 2, boxY + 215, pw, 76, 38);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(d.points, W / 2, boxY + 266);
  }

  // адрес сайта
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = body(32, 600);
  ctx.fillText(d.site, W / 2, H - 90);

  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('toBlob'))), 'image/png'));
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Отправить картинку через меню «Поделиться» телефона, а если браузер не умеет — скачать файл. */
export async function shareImage(blob: Blob, fileName: string, title: string, url: string) {
  const file = new File([blob], fileName, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title, text: `${title}\n${url}` });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return; // пользователь закрыл меню
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
