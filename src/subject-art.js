// Small original spot illustrations. Used directly in HTML and rendered at
// build time for the Flutter asset bundle, no runtime font or network needed.
function subjectArt(id) {
  const body = {
    logic: `<g transform="rotate(-12 60 60)">
 <rect x="22" y="14" width="78" height="91" rx="10" fill="#277866"/>
 <rect x="17" y="9" width="78" height="91" rx="9" fill="#fffdf0" stroke="#417c6b" stroke-width="2.8"/>
 <path d="M17 29h77" stroke="#417c6b" stroke-width="2.5"/>
 <circle cx="28" cy="19" r="3" fill="#ec8851"/><circle cx="37" cy="19" r="3" fill="#ffbd46"/><circle cx="46" cy="19" r="3" fill="#42a58c"/>
 <circle cx="44" cy="60" r="20" fill="#69be9f"/><circle cx="67" cy="60" r="20" fill="#ffc751"/>
 <path d="M55.5 43.64a20 20 0 0 0 0 32.72 20 20 0 0 0 0-32.72" fill="#1f6b56"/>
 <path d="M42 89h28" stroke="#8eb9a0" stroke-width="4" stroke-linecap="round"/>
 </g><path d="M101 7v15m-8-8h16M13 76v9m-5-5h10" stroke="#2e846c" stroke-width="3.4" stroke-linecap="round"/>`,
    philosophy: `<circle cx="75" cy="42" r="33" fill="#f6b158"/>
 <path d="M32 38h48v53H32Z" fill="#d17a46"/><path d="M32 38h40v53H32Z" fill="#fff9e1"/>
 <path d="M40 44v39m11-39v39m11-39v39" stroke="#e4aa6b" stroke-width="5" stroke-linecap="round"/>
 <path d="M25 36h63l7-11H19Z" fill="#c77945"/><rect x="19" y="18" width="76" height="11" rx="4" fill="#fff7d6" stroke="#925935" stroke-width="2.5"/>
 <g stroke="#925935" stroke-width="2.6" fill="#f9d295"><rect x="26" y="32" width="60" height="9" rx="3"/><rect x="25" y="87" width="62" height="9" rx="3"/><rect x="17" y="96" width="78" height="10" rx="3"/></g>
 <path d="M94 105q-2-21 16-46M94 97q-20-9-16-22 15 3 16 22M97 86q6-18 19-13-4 11-19 13M101 75q-13-13-5-21 8 6 5 21M18 76q-11-8-8-24 11 8 8 24" fill="#779665" stroke="#557745" stroke-width="2"/>`,
    junior: `<g transform="rotate(-13 59 56)"><rect x="23" y="18" width="71" height="90" rx="9" fill="#42629a"/><path d="M32 85h59v16H32Q17 93 32 85" fill="#fcfadf" stroke="#416293" stroke-width="2"/>
 <path d="M31 12h60q5 0 5 6v66H31q-8 1-8 8V20q0-8 8-8" fill="#6295ce" stroke="#32578a" stroke-width="2.4"/><path d="M35 12v72" stroke="#386ca4" stroke-width="4"/>
 <rect x="44" y="25" width="39" height="28" rx="4" fill="#fcf5dc"/><path d="M51 35h25m-25 8h19" stroke="#648dbe" stroke-width="3.6" stroke-linecap="round"/>
 <path d="M53 91h13v22l-6-6-7 6Z" fill="#e6744b"/></g>
 <g transform="rotate(22 93 74)"><path d="M87 38h13v51l-6 15-7-15Z" fill="#fff3ce" stroke="#936536" stroke-width="2"/><rect x="87" y="38" height="50" width="13" fill="#f9b441"/><path d="M87 46h13m-8 51h4" stroke="#925e33" stroke-width="4"/></g>
 <path d="M14 16V6M9 11h10" stroke="#457cb2" stroke-width="3" stroke-linecap="round"/>`,
    senior: `<path d="M17 95h87" stroke="#6b59a1" stroke-width="5" stroke-linecap="round"/>
 <circle cx="57" cy="55" r="45" fill="#a8a1d8"/>
 <g transform="rotate(20 60 56)"><circle cx="55" cy="55" r="35" fill="#fff9e1" stroke="#635893" stroke-width="3"/>
 <ellipse cx="55" cy="55" rx="16" ry="35" fill="none" stroke="#746cac" stroke-width="2.4"/>
 <path d="M20 55h70M25 39q30 9 60 0M25 71q30-9 60 0" fill="none" stroke="#746cac" stroke-width="2.3"/>
 <path d="M59 6a49 49 0 0 1 0 98" stroke="#514b85" stroke-width="5" fill="none" stroke-linecap="round"/>
 <circle cx="58" cy="6" r="5" fill="#f4a044"/></g>
 <path d="M47 89l-6 14H28v7h55v-7H66l-6-14Z" fill="#514b85"/>
 <path d="m91 25 4 10 11 2-9 6 1 11-8-7-10 4 4-10-6-8 11 1Z" fill="#ffbc4c" stroke="#fff7d7" stroke-width="2"/>`,
  }
  return `<svg class="subjectArt" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="109" rx="45" ry="6" fill="#233630" opacity=".09"/>${body[id]}</svg>`
}
