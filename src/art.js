// Inline icons and original landscape. All artwork stays offline.
const paths = {
  home: 'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  history: 'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3.5 2',
  chart: 'M4 20v-7h3v7zm7 0V4h3v16zm7 0V9h3v11z',
  user: 'M20 21a8 7 0 0 0-16 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  cloud: 'M7 18a5 5 0 0 1-.5-10 6.2 6.2 0 0 1 12 2A4 4 0 0 1 18 18zM9 13l2 2 4-4',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  left: 'M20 12H4m7-7-7 7 7 7',
  right: 'm9 5 7 7-7 7',
  up: 'm6 15 6-6 6 6',
  plus: 'M5 12h14M12 5v14',
  x: 'M6 6l12 12M6 18 18 6',
  check: 'm4 12 5 5L20 6',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
  calendar:
    'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 10h18M8 3v4M16 3v4',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  target: 'M20 10a8 8 0 1 1-6-6M16 12a4 4 0 1 1-4-4m0 4 8-8m-3 3V4l4-2-1 3 2 1-3 2Z',
  bulb: 'M9 18h6m-5 3h4M9 15c0-3-4-3-4-7a7 6 0 0 1 14 0c0 4-4 4-4 7Z',
  spark: 'M10 3C11 10 12 11 19 12 12 13 11 14 10 21 9 14 8 13 1 12 8 11 9 10 10 3ZM19 2v5m-2.5-2.5h5',
  list: 'M9 5h12M9 12h12M9 19h12M3 5h1m-1 7h1m-1 7h1',
  refresh: 'M20 11a8 8 0 1 0-2 7M20 5v6h-6',
  down: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  trash: 'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  settings:
    'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  shield: 'm12 2 8 4v6q0 6-8 10-8-4-8-10V6zM8 12l3 3 5-6',
  edit: 'M4 16 16 4l4 4L8 20l-5 1zm10-10 4 4',
  pause: 'M8 5v14M16 5v14',
  play: 'M6 4v16l14-8z',
  layers: 'm2 8 10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.3',
}
const icon = (k, n = 18) =>
  `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const logo = `<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><rect x="1" y="1" width="38" height="38" rx="12" fill="#145746"/><path d="m7 28 10-15 5 7 5-7 7 15H23l-6-8-5 8Z" fill="#edf8d8"/><circle cx="25" cy="10" r="3" fill="#ffbf52"/><path d="m17 24 4 5h-7Z" fill="#a5d596"/></svg>`
function panorama() {
  let seed = 73
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const fir = (x, y, h, col) =>
    `<use href="#pine" transform="translate(${x} ${y}) scale(${((h * (0.8 + rnd() * 0.4)) / 100).toFixed(2)} ${(h / 100).toFixed(2)})" fill="${col}"/>`
  function woods(x0, x1, count, y, high, color) {
    return Array.from({ length: count }, (_, i) => {
      const x = x0 + ((x1 - x0) * (i + rnd())) / count
      return fir(
        x.toFixed(1),
        Math.round(y(x) + 5 * rnd()),
        Math.round(high * (0.24 + rnd() * 0.76)),
        color,
      )
    }).join('')
  }
  return `<svg class="panorama" viewBox="0 0 1200 274" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
 <defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#a8d8d7"/><stop offset=".56" stop-color="#f9efcf"/><stop offset="1" stop-color="#fbdfae"/></linearGradient>
 <linearGradient id="shade"><stop stop-color="#e2f0e4"/><stop offset=".27" stop-color="#e2f0e4" stop-opacity=".98"/><stop offset=".51" stop-color="#edf2d7" stop-opacity=".35"/><stop offset=".72" stop-color="#fff7d5" stop-opacity="0"/></linearGradient>
 <linearGradient id="water" x2="0" y2="1"><stop stop-color="#f9e5ba"/><stop offset=".36" stop-color="#a4d4c0"/><stop offset="1" stop-color="#629e93"/></linearGradient>
 <radialGradient id="light"><stop stop-color="#ffdaa0"/><stop offset="1" stop-color="#ffe6b0" stop-opacity="0"/></radialGradient>
 <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".57" numOctaves="3" stitchTiles="stitch"/></filter>
 <path id="pine" d="M0-100-5-80-3-81-10-69-5-70-14-54-9-55-18-38-12-40-22-22-15-25-25-9-2-14-2 0H2V-14L24-10 15-25 21-22 10-42 17-39 8-57 13-54 5-71 10-69 3-84 5-80Z"/>
 </defs>
 <path fill="url(#sky)" d="M0 0h1200v274H0z"/>
 <circle cx="795" cy="90" r="149" fill="url(#light)"/><circle cx="795" cy="90" r="43" fill="#fffbdb"/>
 <g fill="#ffffeb" opacity=".67"><path d="M446 58q42-5 57-3 20-14 49-9 29-25 62-5 28-1 36 9l59 6Z"/><path d="M876 43q28-5 60-6 21-17 52-7 22-2 36 8l44 3Z"/><path d="M702 86q29-5 47-4 27-6 58 2Z"/></g>
 <path fill="#b4cdc1" d="M304 181 494 119 543 126 597 95 633 105 682 79 725 104 740 99 792 119 831 105 856 107 936 67 962 75 1004 60 1099 115 1200 92V200H304Z"/>
 <path fill="#fcf0ce" opacity=".88" d="m617 115 65-36 43 25-29-9-9 2-10-6-14 12-2-4ZM881 94l55-27 26 8-22-1-18 13 1-6-16 8-5-2ZM975 71l29-11 54 31-38-12-6-6-12-3-8 5Z"/>
 <path fill="#92b7aa" d="M309 165 464 97 510 104 547 86 588 108 612 111 677 136 735 119 752 122 805 138 901 101 947 107 1088 61 1200 88V193H300Z"/>
 <path fill="#75a494" d="M350 154 446 114 521 103 586 131 633 133 747 166 859 158 969 117 1069 109 1200 49V199H300Z"/>
 <path fill="#568e81" d="M763 178q65-29 132-29t169-52l136-46v130Z"/>
 ${woods(868, 1200, 150, (x) => 153 - (x - 868) ** 2 * 0.00086, 20, '#568e81')}
 <path fill="#4e8b78" d="M226 175Q438 91 553 143T760 178H230Z"/>${woods(480, 692, 94, (x) => 134 + (x - 480) * 0.22, 16, '#4e8b78')}
 <path fill="url(#water)" d="M420 178h780v96H420z"/>
 <g stroke="#fff2c5" stroke-linecap="round">${Array.from({ length: 46 }, (_, i) => {
   let x = 795 + (rnd() - 0.5) * (65 + i * 3)
   return (
     '<path d="M' +
     x.toFixed(1) +
     ' ' +
     (179 + i * 1.35).toFixed(1) +
     'h' +
     (3 + rnd() * 21).toFixed(1) +
     '"/>'
   )
 }).join('')}</g>
 <path fill="#326f60" d="M836 188q144-9 191-42t173-49v102Z"/>${woods(954, 1200, 100, (x) => 175 - (x - 954) * 0.32, 31, '#326f60')}
 <path fill="#36806b" d="M350 174Q450 135 566 169T721 194L385 210Z"/>
 ${woods(452, 650, 70, (x) => 160 + (x - 452) * 0.16, 36, '#36806b')}
 <path fill="#609868" d="M320 220q199-57 345-5t254 33l116 26H320Z"/>
 <path fill="#286751" d="M1200 148q-138 11-211 51-52 15-121 30l-116 45h448Z"/>
 ${woods(1060, 1215, 42, (x) => 197 - (x - 1060) * 0.26, 90, '#245e50')}
 <path fill="#a9bd70" d="M478 274Q601 225 700 242T899 228q95-41 184 13l117 33Z"/>
 <path fill="#f9d693" d="M713 274q93-29 167-35 94-9 86-24 30 14-63 29-74 12-99 30Z"/>
 <path fill="#467d54" d="M893 274q103-65 192-55t115 6v49Z"/>
 <path fill="#164c40" d="M1200 211q-76-22-142 17l-73 46h215Z"/>
 ${woods(1072, 1206, 18, (x) => 241 - (x - 1072) * 0.14, 126, '#1c5544')}${fir(1120, 252, 179, '#184939')}${fir(1174, 259, 257, '#133e34')}${fir(1070, 260, 111, '#1a5640')}
 <path d="M310 274Q433 201 563 225T700 274" fill="#306f53"/>
 ${woods(484, 649, 20, (x) => 233 + (x - 484) * 0.2, 110, '#316950')}${fir(617, 277, 117, '#245b45')}${fir(678, 285, 59, '#225848')}
 <g transform="translate(949 154)"><ellipse cx="4" cy="65" rx="20" ry="3" fill="#7f8e4b"/>
 <path d="M-6 34l-2 13-9 13 4 3L0 49 3 37l4 13 2 13h6l-1-17-4-16Z" fill="#183d36"/><path d="m-17 60-3 5h11l-4-4m21 1v4h12l-6-5" fill="#472e20"/>
 <path d="M-2 8q-7 4-8 17l1 11 17 1 3-11 6 4 7-7-2-3-5 3-4-11-7-4Z" fill="#ec7136"/><path d="m23 18 4 47" stroke="#3b392c" stroke-width="1.7"/><path d="M20 22q3-5 6-2l-2 4-3 1" fill="#ecae72"/>
 <circle cx="4" cy="5" r="6" fill="#9d532c"/><path fill="#233c35" d="M-2 3q-1 6 3 8l5-2-1-7"/><path d="M-4 2q2-10 10-6l3 4h5l1 2-18 2Z" fill="#d96125"/>
 <rect x="-13" y="10" width="16" height="24" rx="5" fill="#703f2d"/><path d="M-12 15h14v7h-14z" fill="#b4592e"/><rect x="-16" y="9" width="22" height="6" rx="3" fill="#f5ad47"/><path d="M-9 9v6m9-6v6" stroke="#713821" stroke-width="1.8"/></g>
 <g fill="none" stroke="#416764" stroke-width="1.8" stroke-linecap="round"><path d="M676 52q6-2 11 4 4-7 11-8M711 34q4 0 7 3 3-5 8-5M723 65q4-1 7 3 2-5 7-6"/></g>
 <g fill="#ffd677">${Array.from({ length: 40 }, () => '<circle cx="' + (999 + Math.floor(rnd() * 180)) + '" cy="' + (234 + Math.floor(rnd() * 40)) + '" r="' + (rnd() * 1.7 + 0.4).toFixed(1) + '"/>').join('')}</g>
 <path fill="url(#shade)" d="M0 0h1200v274H0z"/>
 <path filter="url(#grain)" opacity=".105" style="mix-blend-mode:multiply" d="M0 0h1200v274H0z"/>
 </svg>`
}
function drawing(type) {
  const designs = [
    `<g transform="rotate(-10 78 63)"><rect x="30" y="18" width="90" height="90" rx="13" fill="#64af96"/><rect x="30" y="13" width="90" height="90" rx="12" fill="#fffef6"/>
 <path d="M60 14v88m30-88v88M31 43h88m-88 30h88" stroke="#8dc5af" stroke-width="1.7"/>
 <path fill="#268967" d="M61 44h28v28H61Z"/>
 <g fill="#174f42" font-family="Georgia,serif" font-weight="bold" font-size="22" text-anchor="middle"><text x="46" y="36">3</text><text x="104" y="36">9</text><text x="75" y="66" fill="white">7</text><text x="45" y="96">1</text><text x="105" y="96">5</text></g></g>
 <g transform="translate(133 46) rotate(31)"><rect width="12" height="57" rx="2" fill="#f2a842"/><path fill="#ffd16e" d="M1 7h5v50H1Z"/><path fill="#226650" d="M0 8V2q0-4 4-4h4q4 0 4 4v6z"/><path d="m0 57 6 14 6-14" fill="#ffebc0"/><path d="m4 66 2 5 2-5" fill="#23453c"/></g>`,
    `<g transform="rotate(14 90 50)"><rect x="45" y="23" width="87" height="80" rx="10" fill="#ea9d3f"/><rect x="48" y="19" width="84" height="77" rx="9" fill="#ffc960"/><path d="M123 34v45" stroke="#ec9b3e" stroke-width="3"/></g>
 <g transform="rotate(-11 74 63)"><rect x="24" y="24" width="85" height="79" rx="9" fill="#e3ad57"/><rect x="24" y="20" width="85" height="78" rx="9" fill="#fffdf4"/><text x="66" y="68" text-anchor="middle" font-family="Georgia,serif" font-size="40" font-weight="bold" fill="#a95329">Aa</text><path d="M45 80h40" stroke="#f7b94f" stroke-width="4" stroke-linecap="round"/></g><path d="M107 13q-1-6 4-6h20q6 0 6 6v14q0 6-5 6h-12l-8 6v-6q-5 0-5-5Z" fill="#ec8243"/><path d="M115 20h1m6 0h1m6 0h1" stroke="#fff8dd" stroke-width="3" stroke-linecap="round"/>`,
    `<g transform="rotate(-8 76 60)"><rect x="34" y="17" width="80" height="92" rx="9" fill="#7560ad"/><rect x="35" y="12" width="79" height="92" rx="8" fill="#fffdf7"/><path d="M50 12v92" stroke="#c8b7e9" stroke-width="2"/><path d="M30 27h10m-10 15h10m-10 15h10m-10 15h10M30 87h10" stroke="#665598" stroke-width="4.5" stroke-linecap="round"/><path d="M60 34h40M60 48h34M60 62h21M60 76h15" stroke="#bcabe1" stroke-width="3.5" stroke-linecap="round"/></g><g transform="translate(128 25) rotate(37)"><rect width="15" height="63" rx="5" fill="#6445a1"/><path d="M3 9h5v50H3Z" fill="#967ad5"/><path d="M0 12V4q0-4 5-4h5q5 0 5 4v8ZM0 56h15v5H0Z" fill="#f6b858"/><path d="M0 61h15L8 81Z" fill="#47386c"/><path d="m8 81V66" stroke="#fff" stroke-width="1.2"/></g>`,
    `<rect x="26" y="24" width="98" height="75" rx="14" fill="#fff"/><path d="M46 46h56M46 62h40M46 78h51" stroke="#459384" stroke-width="6" stroke-linecap="round"/>`,
  ]
  return `<svg viewBox="0 0 160 124" aria-hidden="true" class="drawing"><ellipse cx="79" cy="108" rx="54" ry="6" fill="currentColor" opacity=".14"/><path d="M14 26q1 10 9 10-8 1-9 10-1-9-9-10 8 0 9-10m126 47q1 8 8 8-7 1-8 9-1-8-8-9 7 0 8-8" fill="currentColor" opacity=".7"/>${designs[type] || designs[3]}</svg>`
}
