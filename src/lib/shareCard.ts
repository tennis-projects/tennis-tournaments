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
  kid: 'boy' | 'girl'; // кого рисовать рядом с тренером
  slogan: string; // BORN TO COMPETE. / PLAY WITH HEART.
  sloganSub: string; // перевод слогана
}

import { BOY_SVG, COACH_SVG, GIRL_SVG, LOGO_SVG, TROPHY_SVG } from './artSvg';

const C = {
  ink: '#17321b',
  court700: '#2f6a14',
  court500: '#4f9a22',
  court200: '#b9e19c',
  grass: '#8fcf6c',
  muted: '#55705a',
  ball: '#d6ec74',
  paper: '#eaf5e4',
  clay: '#d06a3c',
  gold: '#f4c542',
  silver: '#d3dbd5',
  bronze: '#e0a477',
};

function loadSvg(svg: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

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

  // шрифт приложения (если не загрузился — будет системный)
  try {
    await Promise.all([document.fonts.load('900 96px Nunito'), document.fonts.load('700 40px Nunito')]);
  } catch {
    /* системный шрифт тоже подойдёт */
  }
  const font = (s: number, w = 900) => `${w} ${s}px Nunito, system-ui, sans-serif`;
  const [logo, kidImg, coach, trophy] = await Promise.all([
    loadSvg(LOGO_SVG),
    loadSvg(d.kid === 'girl' ? GIRL_SVG : BOY_SVG),
    loadSvg(COACH_SVG),
    d.place === 1 ? loadSvg(TROPHY_SVG) : Promise.resolve(null),
  ]);

  // фон: светлый, внизу — корт с травой
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H);
  const groundY = 1760;
  ctx.fillStyle = C.court200;
  ctx.fillRect(0, 1440, W, groundY - 1440);
  ctx.fillStyle = C.grass;
  ctx.fillRect(0, groundY, W, H - groundY);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(60, groundY + 66, W - 120, 6);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // логотип-переключатель
  if (logo) ctx.drawImage(logo, W / 2 - 99, 110, 198, 108);
  // надпись MyTennisTour: My и Tour — зелёные
  ctx.textAlign = 'left';
  const parts: [string, string, number][] = [
    ['My', C.court500, 700],
    ['Tennis', C.court700, 900],
    ['Tour', C.court500, 900],
  ];
  const widths = parts.map(([txt, , w]) => {
    ctx.font = font(34, w);
    return ctx.measureText(txt).width;
  });
  let bx = W / 2 - widths.reduce((a, b) => a + b, 0) / 2;
  parts.forEach(([txt, color, w], i) => {
    ctx.font = font(34, w);
    ctx.fillStyle = color;
    ctx.fillText(txt, bx, 262);
    bx += widths[i];
  });
  ctx.textAlign = 'center';

  // турнир и дата
  ctx.fillStyle = C.ink;
  ctx.font = font(60);
  const tLines = wrap(ctx, d.tournament, W - 200);
  tLines.forEach((l, i) => ctx.fillText(l, W / 2, 350 + i * 72));
  const afterTitle = 350 + (tLines.length - 1) * 72;
  ctx.fillStyle = C.muted;
  ctx.font = font(36, 700);
  ctx.fillText(d.date, W / 2, afterTitle + 60);

  // медаль с местом на белой «подушке»
  const cy = 690;
  const medal = d.place === 1 ? C.gold : d.place === 2 ? C.silver : d.place === 3 ? C.bronze : C.ball;
  ctx.save();
  ctx.shadowColor = 'rgba(40,100,40,0.18)';
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(W / 2, cy, 215, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (trophy) {
    // 1 место — кубок с ракеткой и мячом
    ctx.drawImage(trophy, W / 2 - 185, cy - 205, 370, 401);
  } else {
    ctx.fillStyle = medal;
    ctx.beginPath();
    ctx.arc(W / 2, cy, 180, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(23,50,27,0.12)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(W / 2, cy, 148, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = C.ink;
    if (d.place != null) {
      ctx.font = font(d.place >= 10 ? 160 : 200);
      ctx.textBaseline = 'middle';
      ctx.fillText(String(d.place), W / 2, cy + 14);
      ctx.textBaseline = 'alphabetic';
    }
  }

  // место словами и имя
  ctx.fillStyle = C.court700;
  ctx.font = font(60);
  ctx.fillText(d.placeText.toUpperCase(), W / 2, cy + 300);
  ctx.fillStyle = C.ink;
  const nameSize = fitText(ctx, d.player, W - 180, 96, (s) => font(s));
  ctx.font = font(nameSize);
  ctx.fillText(d.player, W / 2, cy + 405);

  // слоган
  ctx.fillStyle = C.court500;
  ctx.font = font(36);
  ctx.fillText(d.slogan, W / 2, cy + 470);
  if (d.sloganSub) {
    ctx.fillStyle = C.muted;
    ctx.font = font(30, 700);
    ctx.fillText(d.sloganSub, W / 2, cy + 512);
  }

  // статистика — белые карточки
  const boxY = 1236;
  const boxW = 270;
  const gap = 30;
  const n = d.stats.length;
  const startX = (W - (n * boxW + (n - 1) * gap)) / 2;
  d.stats.forEach((s, i) => {
    const x = startX + i * (boxW + gap);
    ctx.save();
    ctx.shadowColor = 'rgba(40,100,40,0.12)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, x, boxY, boxW, 160, 40);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = C.ink;
    ctx.font = font(58);
    ctx.fillText(s.value, x + boxW / 2, boxY + 84);
    ctx.fillStyle = C.muted;
    ctx.font = font(30, 700);
    ctx.fillText(s.label, x + boxW / 2, boxY + 130);
  });

  // ребёнок и тренер на корте
  if (kidImg) ctx.drawImage(kidImg, 20, groundY + 86 - 470 * 0.95, 260 * 0.95, 470 * 0.95);
  if (coach) ctx.drawImage(coach, W - 20 - 250 * 0.85, groundY + 86 - 560 * 0.85, 250 * 0.85, 560 * 0.85);

  // очки рейтинга — между персонажами
  if (d.points) {
    ctx.font = font(40, 800);
    const pw = ctx.measureText(d.points).width + 80;
    ctx.fillStyle = C.clay;
    roundRect(ctx, (W - pw) / 2, 1580, pw, 80, 40);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(d.points, W / 2, 1634);
  }

  // адрес сайта
  ctx.fillStyle = '#ffffff';
  ctx.font = font(34, 800);
  ctx.fillText(d.site, W / 2, H - 50);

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
