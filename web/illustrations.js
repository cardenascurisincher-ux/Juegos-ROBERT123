import {wheelSectors,wheelSpinMs} from '../duelos.js';

// Todas las figuras son SVG locales. También usamos estas piezas sobre el tablero.
const shapes = {
  p:'<path d="M17 34Q19 31 19 25Q13 22 14 16A10 10 0 1 1 34 16Q35 22 29 25Q29 31 31 34Z"/>',
  k:'<path d="M21 13V9H17V5H21V1H27V5H31V9H27V13Q37 7 41 17Q43 23 33 32V35H15V32Q5 23 7 17Q11 7 21 13Z"/><path d="M24 14V28M14 31Q24 27 34 31" fill="none"/>',
  q:'<path d="M14 35L6 13L17 22L15 9L24 20L33 9L31 22L42 13L34 35Z"/><path d="M13 30Q24 26 35 30" fill="none"/><circle cx="6" cy="12" r="3"/><circle cx="15" cy="8" r="3"/><circle cx="33" cy="8" r="3"/><circle cx="42" cy="12" r="3"/>',
  b:'<path d="M24 6C17 12 5 24 19 30L15 35H33L29 30C42 22 31 13 24 6Z"/><path d="M31 14L24 22M18 29H30" fill="none"/><circle cx="24" cy="5" r="3"/>',
  n:'<path d="M14 35Q14 29 25 20L15 23L10 27L5 22L15 10L15 3L22 7Q39 6 39 35Z"/><circle cx="18" cy="14" r="1.5" fill="currentColor"/><path d="M30 15Q35 21 34 29" fill="none"/>',
  r:'<path d="M9 6H16V12H21V6H27V12H32V6H39V17L33 21V30L36 35H12L15 30V21L9 17Z"/><path d="M15 21H33M15 30H33" fill="none"/>'
};
export function pieceArt(p) {
  const light=p===p.toUpperCase();
  return `<svg viewBox="0 0 48 48" class="piece" aria-hidden="true" fill="${light?'#fff5dd':'#251a42'}" color="${light?'#57254a':'#d6bcff'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${shapes[p.toLowerCase()]}<path d="M12 34H36L41 41Q42 44 39 44H9Q6 44 7 41Z"/><path d="M12 39H36"/></svg>`;
}

export const duelGlyphs = {
 chess:'<path d="M4 21h16l-1-3H5ZM7 18q0-4 5-7l-5 2-3-2 5-6V2l4 2q6 0 6 14ZM10 8h.1"/>',
 tictac:'<path d="M8 3v18M16 3v18M3 8h18M3 16h18M3 3l2 2m-2 0 2-2"/><circle cx="12" cy="12" r="2"/>',
 connect:'<rect x="2" y="3" width="20" height="17" rx="3"/><path stroke-width="3" d="M6 16h.1M10 13h.1M14 10h.1M18 7h.1M14 16h.1M18 13h.1"/>',
 memory:'<rect x="2" y="4" width="9" height="16" rx="2"/><rect x="13" y="4" width="9" height="16" rx="2"/><path d="M5 11l1.5 2L8 11m8 0 1.5 2 1.5-2"/>',
 wheel:'<circle cx="12" cy="13" r="9"/><circle cx="12" cy="13" r="2"/><path d="M9 2h6l-3 5ZM6 7l4 4m4 4 4 4m0-12-4 4m-4 4-4 4m-3-6h7m4 0h7m-9 2v7"/>',
 questions:'<path d="M5 18a8 8 0 0 1-3-7C2 0 22 0 22 11a9 9 0 0 1-11 8l-6 3Z"/><path d="M9 9a3 3 0 1 1 5 2l-2 1v1m0 3h.1"/>',
 naval:'<path d="M3 13l9-3 9 3-3 5-6 2-6-2ZM6 12V6h12v6m-8-6V3h4v3m-2 4v9M2 21h20"/>',
 hangman:'<path d="M3 22h12M6 22V2h12v4M6 8l6-6"/><circle cx="18" cy="9" r="3"/><path d="M18 12v6l-3 3m3-3 3 3m-6-6h6"/>',
 rps:'<circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8 16 20 3m-4 13L4 3"/>',
 quiz:'<path d="M12 5C9 1 5 4 5 7Q0 9 3 14Q2 19 7 19Q9 23 12 20Q15 23 17 19Q22 19 21 14Q24 9 19 7C19 4 15 1 12 5v15M5 7q0 3 3 3m11-3q0 3-3 3M3 14q4-2 5 1m13-1q-4-2-5 1"/>'
};

export const faces = [
 '<path d="M24 41C-13 19 14-1 24 13C34-1 61 19 24 41Z"/>',
 '<path d="M24 3L30 17L45 18L34 28L37 43L24 35L11 43L14 28L3 18L18 17Z"/>',
 '<path d="M6 16L14 6H34L42 16L24 42Z"/><path fill="none" d="M6 16H42M24 42L17 16L24 6L31 16L24 42" stroke="#361951" stroke-width="2"/>',
 '<path d="M24 15C21-4 4 4 14 19C-6 15 1 36 18 29C6 46 31 50 26 31C39 48 55 27 34 25C53 15 31 0 24 15Z"/><circle fill="#41204f" cx="24" cy="24" r="6"/>',
 '<path d="M17 10L39 5V34a8 7 0 1 1-5-6V15L22 18V38a8 7 0 1 1-5-6Z"/>',
 '<path d="M3 12L14 20L24 6L34 20L45 12L39 33H9ZM9 36H39V41H9Z"/>',
 '<path d="M29 3L7 27H21L18 45L42 18H27Z"/>',
 '<path d="M29 4A21 21 0 1 0 44 31A18 18 0 0 1 29 4Z"/>'
];
export const faceNames=['corazón','estrella','diamante','flor','nota','corona','rayo','luna'];
export function faceArt(i) {
  return `<svg class="face" viewBox="0 0 48 48" aria-hidden="true" fill="${['#ff8ba8','#ffd17b','#68d9ff','#ff9ee6','#6bf4ce','#ffb74c','#ffe499','#c4b4ff'][i]}">${faces[i]}</svg>`;
}

const sectorColors={'SÍ':'#c42d64',NO:'#5941b3',AMBOS:'#00796e',REPITE:'#b65010'};
const sectorMarks={
  AMBOS:'<circle cx="8" cy="8" r="3.5"/><path d="M1 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M15 5a3.5 3.5 0 0 1 0 7m2 1a6 6 0 0 1 5 6v1"/>',
  REPITE:'<path d="M20 11a8 8 0 1 0-1.5 6M20 4v7h-7"/>'
};

export function chanceWheel(sector=null,previous=null,remaining=0,sectors=wheelSectors) {
  const turn=360/sectors.length;
  const angle=-turn*(sector??0);
  const from=-turn*(previous??0)-6*360;
  const offset=Math.max(0,wheelSpinMs-remaining);
  const rolling=remaining>0;
  // El color, el rótulo y la parada bajo la flecha usan la misma geometría.
  const slices=sectors.map((label,i)=>{
    const end=(i+1)*turn;
    return `${sectorColors[label]} ${i*turn}deg ${end-1}deg,#ffe9bc ${end-1}deg ${end}deg`;
  }).join(',');
  const style=`--angle:${angle}deg;--from:${from}deg;--time:${wheelSpinMs}ms;--delay:-${offset}ms;--half:${turn/2}deg;--slices:${slices}`;
  const labels=sectors.map((label,i)=>{
    const mark=sectorMarks[label];
    const svg=mark?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${mark}</svg>`:'';
    return `<b${mark?' class="special"':''} style="transform:rotate(${i*turn}deg)">${label}${svg}</b>`;
  }).join('');
  return `<div class="spinner chance${rolling?' rolling':''}" aria-hidden="true" style="${style}"><div class="wheel">${labels}</div><i>✦</i></div>`;
}

// Las partidas de la versión anterior conservan sus símbolos originales.
export function wheelArt(sector,spin) {
  const angle=sector===null?0:-45*sector;
  return `<div class="spinner" aria-hidden="true"><div class="wheel ${spin?'whirl':''}" style="--angle:${angle}deg">${['♪','✋','☀','☺','✦','✎','♥','♫'].map((symbol,i)=>`<b style="transform:rotate(${i*45}deg)">${symbol}</b>`).join('')}<i>✦</i></div></div>`;
}

const heroMark=(name,fill,x,y,size,tilt=0)=>`<g transform="translate(${x} ${y}) rotate(${tilt} 12 12) scale(${size/24})" fill="none" stroke="${fill}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${duelGlyphs[name]}</g>`;
function heroCenter(game) {
  switch(game) {
    case 'chess':
      return '<g transform="translate(141 37) rotate(12 57 55) scale(2.75)">'+pieceArt('n').replace('viewBox','width="48" height="48" viewBox')+'</g><g transform="translate(60 9) rotate(-9 75 75) scale(3.5)">'+pieceArt('K').replace('viewBox','width="48" height="48" viewBox')+'</g>';
    case 'tictac':
      return '<g transform="rotate(-10 160 94)"><path stroke="#a285de" stroke-width="7" d="M135 22V166M185 22V166M88 69H232M88 119H232"/><path stroke="#ff759e" stroke-width="10" d="M95 30l28 28m-28 0 28-28m23 50 28 28m-28 0 28-28m23 50 28 28m-28 0 28-28"/><g stroke="#ffdd88" fill="none" stroke-width="9"><circle cx="207" cy="44" r="16"/><circle cx="109" cy="94" r="16"/><circle cx="160" cy="144" r="16"/></g></g>';
    case 'connect':
      return '<g transform="rotate(-8 160 95)"><rect x="60" y="29" width="200" height="143" rx="18" fill="#5224a4"/><rect x="60" y="22" width="200" height="143" rx="18" fill="url(#violet)" stroke="#d7bcff" stroke-width="2"/>'+Array.from('...r.y..ryr.yryryyrryyrrryrryr',(v,i)=>`<circle cx="${82+i%6*31}" cy="${43+Math.floor(i/6)*25}" r="10.5" fill="${v==='.'?'#321c5b':v==='r'?'url(#rose)':'url(#gold)'}" stroke="#452577" stroke-width="1.8"/>`).join('')+'</g>';
    case 'memory':
      return [0,1].map(i=>`<g transform="translate(${i?163:59} ${i?12:21}) rotate(${i?13:-14} 52 72)"><rect y="7" width="103" height="139" rx="17" fill="#421651"/><rect width="103" height="139" rx="17" stroke="#ffe2ef" stroke-width="3" fill="url(#${i?'violet':'rose'})"/><path d="M14 21h11m-6-6v12m60 91h11m-5-6v12" stroke="#ffedde" stroke-width="4"/><g fill="#ffeabe" transform="translate(18 35) scale(1.4)">${faces[0]}</g></g>`).join('');
    case 'questions':
      return '<g transform="rotate(-9 130 92)"><path fill="url(#rose)" stroke="#ffaccb" stroke-width="3" d="M98 24h89a38 38 0 0 1 38 38v34a38 38 0 0 1-38 38h-48l-46 28 5-28a38 38 0 0 1-38-38V62a38 38 0 0 1 38-38"/><text x="112" y="108" font-size="89" fill="white" font-weight="900">?</text></g><g transform="rotate(10 210 123)"><rect x="164" y="78" width="105" height="80" rx="27" fill="url(#violet)" stroke="#dbbeff" stroke-width="3"/><path d="M217 153l27 22-2-25" fill="#8551dd"/><g fill="#ffe5a9" transform="translate(188 90) scale(1.17)">'+faces[0]+'</g></g>';
    case 'naval':
      return '<path fill="url(#gold)" d="M153 72V8l-65 65ZM161 70V20l78 52Z"/><path stroke="#ffd6ec" stroke-width="6" d="M157 8v83"/><path fill="url(#rose)" stroke="#ffbbd0" stroke-width="3" d="M55 83h210l-45 61H94Z"/><path fill="#ffe6bb" d="M63 92h194l-9 12H72Z"/>'+[133,155].map((y,i)=>`<path d="M45 ${y}q19 -16 38 0t38 0t38 0t38 0t38 0t38 0" stroke="${i?'#958bff':'#69eadd'}" stroke-width="13" fill="none"/>`).join('');
    case 'hangman':
      return '<path d="M72 133V21H192V42M73 56l34-35M54 133h38" stroke="#ffcb80" stroke-width="10"/><g stroke="#ff8ab6" stroke-width="8" fill="none"><circle cx="192" cy="58" r="16"/><path d="M192 74v33l-20 22m20-22 20 22m-42-42h44"/></g>'+[...'A_OR'].map((c,i)=>`<g transform="translate(${99+i*44} 136) rotate(-6)"><rect width="38" height="40" rx="7" fill="url(#violet)"/><text x="19" y="29" text-anchor="middle" font-size="24" fill="white" font-weight="900">${c}</text></g>`).join('');
    case 'rps':
      return '<g transform="rotate(-11 128 94)"><rect x="100" y="24" width="103" height="137" rx="14" fill="url(#gold)" stroke="#fff1d8" stroke-width="4"/><path d="M122 52h60m-60 23h45m-45 23h38" stroke="#b86a38" stroke-width="7"/></g><path d="M41 133l16-37 43-9 33 22 10 38-32 22-54-6Z" fill="url(#violet)" stroke="#ccb1ff" stroke-width="4"/><path d="M53 130l16-24 27-7" fill="none" stroke="#daceff" stroke-width="7"/>'+heroMark('rps','#ff72a4',168,53,116,12);
    case 'quiz':
      return '<path fill="url(#gold)" stroke="#ffdf96" stroke-width="3" d="M103 22H217Q221 96 173 115V143H209V162H111V143H147V115Q99 96 103 22Z"/><path fill="none" stroke="#ffbf66" stroke-width="10" d="M100 39H65Q71 94 119 92M220 39H255Q249 94 201 92"/><g fill="#d77938" transform="translate(128 32) scale(1.35)">'+faces[1]+'</g>';
  }
}
export function duelArt(game) {
  if(game==='wheel')return '<div class="wheel-preview">'+chanceWheel()+'</div>';
  const gradients=[['rose','#ffb1bf','#fd3376'],['gold','#fff0af','#fdaa42'],['violet','#d3b6ff','#6f3eda']];
  return `<svg class="duel-art" viewBox="0 0 320 186" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><defs>${gradients.map(([id,a,b])=>`<linearGradient id="${id}" x2=".3" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}</defs><ellipse fill="#1e102760" cx="160" cy="169" rx="99" ry="10"/><path fill="#ffe4aa" d="M46 29l4 12 11 4-11 4-4 12-4-12-11-4 11-4ZM282 107l4 10 9 4-9 4-4 10-4-10-9-4 9-4Z"/><circle cx="272" cy="28" r="4" fill="#ff83bc"/><circle cx="31" cy="110" r="3" fill="#d9abff"/>${heroCenter(game)}</svg>`;
}
