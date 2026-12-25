/** Логотип-переключатель с мячом и персонажи в стиле «Мягкий корт». */

export function Logo({ className = 'w-12 h-auto', title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 132 72" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <linearGradient id="lg-pill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#245410" />
          <stop offset="1" stopColor="#4f9a22" />
        </linearGradient>
        <radialGradient id="lg-ball" cx="0.38" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#eef7a0" />
          <stop offset="0.7" stopColor="#c9e06a" />
          <stop offset="1" stopColor="#a9c948" />
        </radialGradient>
      </defs>
      <rect x="3" y="3" width="126" height="66" rx="33" fill="url(#lg-pill)" stroke="#7ad35f" strokeWidth="5" />
      <g className="logo-ball">
        <circle cx="97" cy="36" r="27" fill="url(#lg-ball)" />
        <path d="M73 22 C 82 28, 86 54, 99 53 C 110 52, 114 34, 119 22" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Девочка подаёт мяч. */
export function Girl({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 470" className={className} aria-hidden="true">
      <ellipse cx="120" cy="456" rx="70" ry="10" fill="#5d9e42" opacity="0.35" />
      <circle cx="176" cy="40" r="14" fill="#e3f27a" stroke="#c4d85a" strokeWidth="2" />
      <path d="M150 150 C 165 110, 172 80, 176 58" stroke="#f0b48a" strokeWidth="16" strokeLinecap="round" fill="none" />
      <path d="M96 76 C 70 70, 56 96, 64 120 C 70 140, 54 160, 40 170 C 64 168, 86 150, 92 130" fill="#7a4a2a" />
      <circle cx="112" cy="104" r="30" fill="#f0b48a" />
      <path d="M86 94 C 92 72, 132 66, 142 92 L 150 96 L 86 98 Z" fill="#fff" />
      <path d="M84 96 C 76 96, 70 102, 74 106 L 150 100 Z" fill="#fff" />
      <circle cx="101" cy="112" r="3.6" fill="#2b1d14" />
      <circle cx="123" cy="112" r="3.6" fill="#2b1d14" />
      <circle cx="102.2" cy="110.8" r="1.1" fill="#fff" />
      <circle cx="124.2" cy="110.8" r="1.1" fill="#fff" />
      <path d="M104 121 C 108 126.5, 116 126.5, 120 121" fill="none" stroke="#9a4a2e" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="94" cy="119" r="5" fill="#f08a7a" opacity="0.45" />
      <circle cx="130" cy="119" r="5" fill="#f08a7a" opacity="0.45" />
      <path d="M92 142 L 140 142 L 156 250 L 78 250 Z" fill="#fff" />
      <path d="M74 236 L 160 236 L 172 286 L 62 286 Z" fill="#fff" />
      <path d="M62 280 L 172 280" stroke="#2f6a14" strokeWidth="5" />
      <path d="M96 150 C 78 180, 66 206, 52 226" stroke="#f0b48a" strokeWidth="15" strokeLinecap="round" fill="none" />
      <path d="M100 286 L 94 400" stroke="#f0b48a" strokeWidth="18" strokeLinecap="round" />
      <path d="M134 286 L 150 400" stroke="#f0b48a" strokeWidth="18" strokeLinecap="round" />
      <path d="M86 398 L 104 398 L 108 432 L 70 434 C 64 430, 70 418, 86 418 Z" fill="#fff" stroke="#d8e6d0" strokeWidth="2" />
      <path d="M142 398 L 160 398 L 168 432 L 132 434 C 126 430, 132 418, 146 418 Z" fill="#fff" stroke="#d8e6d0" strokeWidth="2" />
      <path d="M52 226 L 30 262" stroke="#3a3a3a" strokeWidth="7" strokeLinecap="round" />
      <ellipse cx="20" cy="296" rx="20" ry="32" fill="#dff1d0" fillOpacity="0.7" stroke="#2f6a14" strokeWidth="5" transform="rotate(24 20 296)" />
    </svg>
  );
}

/** Тренер с ракеткой. */
export function Coach({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 250 560" className={className} aria-hidden="true">
      <ellipse cx="128" cy="546" rx="78" ry="11" fill="#5d9e42" opacity="0.35" />
      <circle cx="128" cy="78" r="36" fill="#d79a72" />
      <path d="M92 70 C 94 40, 162 36, 164 70 C 150 56, 108 56, 92 70 Z" fill="#3b2a20" />
      <path d="M84 72 L 172 72 C 172 62, 160 50, 128 50 C 96 50, 84 62, 84 72 Z" fill="#2f6a14" />
      <path d="M160 72 L 196 78 L 160 82 Z" fill="#2f6a14" />
      <circle cx="116" cy="89" r="3.8" fill="#2b1d14" />
      <circle cx="140" cy="89" r="3.8" fill="#2b1d14" />
      <circle cx="117.2" cy="87.8" r="1.1" fill="#fff" />
      <circle cx="141.2" cy="87.8" r="1.1" fill="#fff" />
      <path d="M112 82 L 121 81 M 135 81 L 144 82" stroke="#3b2a20" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M118 100 C 123 106, 133 106, 138 100" fill="none" stroke="#7a3a22" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="108" cy="97" r="5" fill="#e0725f" opacity="0.35" />
      <circle cx="148" cy="97" r="5" fill="#e0725f" opacity="0.35" />
      <path d="M78 130 C 90 116, 166 116, 178 130 L 186 300 L 70 300 Z" fill="#fff" />
      <path d="M110 120 L 128 146 L 146 120" fill="none" stroke="#2f6a14" strokeWidth="5" strokeLinecap="round" />
      <path d="M72 300 L 184 300 L 190 362 L 66 362 Z" fill="#1f4c10" />
      <path d="M82 140 C 58 200, 54 250, 64 300" stroke="#d79a72" strokeWidth="20" strokeLinecap="round" fill="none" />
      <path d="M174 140 C 204 180, 212 210, 214 244" stroke="#d79a72" strokeWidth="20" strokeLinecap="round" fill="none" />
      <path d="M100 360 L 98 506" stroke="#d79a72" strokeWidth="24" strokeLinecap="round" />
      <path d="M156 360 L 162 506" stroke="#d79a72" strokeWidth="24" strokeLinecap="round" />
      <path d="M82 500 L 112 500 L 116 536 L 64 538 C 58 532, 64 518, 82 518 Z" fill="#fff" stroke="#d8e6d0" strokeWidth="2" />
      <path d="M150 500 L 178 500 L 186 536 L 136 538 C 130 532, 136 518, 152 518 Z" fill="#fff" stroke="#d8e6d0" strokeWidth="2" />
      <path d="M214 244 L 216 296" stroke="#3a3a3a" strokeWidth="8" strokeLinecap="round" />
      <ellipse cx="218" cy="338" rx="26" ry="40" fill="#dff1d0" fillOpacity="0.7" stroke="#2f6a14" strokeWidth="5" />
      <circle cx="40" cy="300" r="12" fill="#e3f27a" stroke="#c4d85a" strokeWidth="2" />
    </svg>
  );
}

/** Мальчик с ударом справа. */
export function Boy({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 470" className={className} aria-hidden="true">
      <ellipse cx="128" cy="456" rx="70" ry="10" fill="#5d9e42" opacity="0.35" />
      <path d="M154 150 C 178 180, 194 200, 208 214" stroke="#e8b48e" strokeWidth="15" strokeLinecap="round" fill="none" />
      <path d="M208 214 L 222 234" stroke="#3a3a3a" strokeWidth="7" strokeLinecap="round" />
      <ellipse cx="234" cy="264" rx="18" ry="30" fill="#dff1d0" fillOpacity="0.7" stroke="#2f6a14" strokeWidth="5" transform="rotate(-28 234 264)" />
      <circle cx="126" cy="102" r="30" fill="#e8b48e" />
      <path d="M96 98 C 92 66, 160 62, 157 96 C 148 84, 136 80, 126 86 C 116 80, 104 86, 96 98 Z" fill="#5a3a22" />
      <circle cx="115" cy="109" r="3.6" fill="#2b1d14" />
      <circle cx="137" cy="109" r="3.6" fill="#2b1d14" />
      <circle cx="116.2" cy="107.8" r="1.1" fill="#fff" />
      <circle cx="138.2" cy="107.8" r="1.1" fill="#fff" />
      <path d="M117 119 C 121 125, 131 125, 135 119" fill="none" stroke="#8a4228" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="108" cy="117" r="5" fill="#f08a7a" opacity="0.4" />
      <circle cx="144" cy="117" r="5" fill="#f08a7a" opacity="0.4" />
      <path d="M94 140 C 104 130, 148 130, 158 140 L 166 246 L 86 246 Z" fill="#6cc04a" />
      <path d="M112 134 L 126 150 L 140 134" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <path d="M88 240 L 164 240 L 170 292 L 82 292 Z" fill="#fff" />
      <path d="M98 150 C 76 178, 72 200, 84 218" stroke="#e8b48e" strokeWidth="15" strokeLinecap="round" fill="none" />
      <path d="M106 292 L 98 400" stroke="#e8b48e" strokeWidth="18" strokeLinecap="round" />
      <path d="M146 292 L 160 400" stroke="#e8b48e" strokeWidth="18" strokeLinecap="round" />
      <path d="M90 398 L 108 398 L 112 432 L 74 434 C 68 430, 74 418, 90 418 Z" fill="#fff" stroke="#d8e6d0" strokeWidth="2" />
      <path d="M152 398 L 170 398 L 178 432 L 142 434 C 136 430, 142 418, 156 418 Z" fill="#fff" stroke="#d8e6d0" strokeWidth="2" />
      <circle cx="42" cy="160" r="12" fill="#e3f27a" stroke="#c4d85a" strokeWidth="2" />
    </svg>
  );
}

/** Кубок с ракеткой и мячом — для 1 места. */
export function Trophy({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 260" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tr-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe38a" />
          <stop offset="0.55" stopColor="#f4c542" />
          <stop offset="1" stopColor="#d99a1e" />
        </linearGradient>
      </defs>
      <g transform="rotate(-24 70 140)">
        <path d="M70 176 L 70 236" stroke="#3a3a3a" strokeWidth="10" strokeLinecap="round" />
        <ellipse cx="70" cy="128" rx="34" ry="50" fill="#dff1d0" stroke="#2f6a14" strokeWidth="8" />
        <path d="M48 104 L 92 104 M 42 128 L 98 128 M 48 152 L 92 152 M 58 84 L 58 172 M 70 80 L 70 176 M 82 84 L 82 172" stroke="#2f6a14" strokeWidth="2" opacity="0.5" />
      </g>
      <path d="M78 54 C 50 54, 44 96, 82 110" fill="none" stroke="#e0a72e" strokeWidth="11" strokeLinecap="round" />
      <path d="M162 54 C 190 54, 196 96, 158 110" fill="none" stroke="#e0a72e" strokeWidth="11" strokeLinecap="round" />
      <path d="M72 36 L 168 36 C 168 98, 150 132, 120 138 C 90 132, 72 98, 72 36 Z" fill="url(#tr-gold)" />
      <path d="M92 50 C 92 84, 100 108, 112 120" fill="none" stroke="#fff6c8" strokeWidth="6" strokeLinecap="round" opacity="0.8" />
      <path d="M110 138 L 130 138 L 134 176 L 106 176 Z" fill="#e0a72e" />
      <path d="M86 176 L 154 176 L 160 206 L 80 206 Z" fill="url(#tr-gold)" />
      <rect x="72" y="204" width="96" height="22" rx="8" fill="#2f6a14" />
      <circle cx="120" cy="80" r="22" fill="#e3f27a" stroke="#c4d85a" strokeWidth="3" />
      <path d="M103 68 C 112 74, 112 88, 104 94 M 137 68 C 128 74, 128 88, 136 94" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="194" cy="214" r="20" fill="#e3f27a" stroke="#c4d85a" strokeWidth="3" />
      <path d="M180 202 C 188 208, 188 222, 181 228 M 208 202 C 200 208, 200 222, 207 228" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Сцена «девочка, мальчик и тренер на корте» для заставок. */
export function CourtScene({ className = '' }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-[1.75rem] bg-court-200 ${className}`} aria-hidden="true">
      <div className="absolute inset-x-0 bottom-0 h-[42%] bg-[#8fcf6c]" />
      <div className="absolute left-[8%] right-[8%] bottom-[14%] h-[3px] rounded bg-white/80" />
      <Girl className="absolute left-[4%] bottom-[6%] h-[76%] w-auto" />
      <Boy className="absolute left-[33%] bottom-[6%] h-[78%] w-auto" />
      <Coach className="absolute right-[5%] bottom-[6%] h-[92%] w-auto" />
    </div>
  );
}
