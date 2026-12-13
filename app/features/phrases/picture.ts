// Original diagrams. Inputs are fixed lesson positions, never user text.
export function picture(trip: boolean, index: number) {
  const move = index,
    fam = index
  let house = (x: number, y: number, c: string, door: string) =>
    `<g transform="translate(${x} ${y})"><path d="M0 0H100V98H0Z" fill="${c}"/><path d="M10 -18h11v-20H10" fill="#aa583e"/><path d="M-7 0l24-31h66l24 31Z" fill="#455972"/><path d="M0 1h100" stroke="#fff8e3" stroke-width="5"/>${[12, 61].map(n => [15, 56].map(m => '<g transform="translate(' + n + ' ' + m + ')"><rect width="25" height="29" fill="#577790" stroke="#fff6db" stroke-width="4"/><path d="M12 0v28M0 13h25" stroke="#fff6db" stroke-width="2"/></g>').join('')).join('')}<rect x="37" y="50" width="26" height="48" fill="${door}" stroke="#fff6db" stroke-width="3"/><circle cx="57" cy="77" r="2" fill="#ffd485"/></g>`
  let town = trip
    ? house(38, 84, '#f2b27c', '#29658a') +
      `<g transform="translate(455 56)"><path fill="#d58260" d="M0 126V38h40L82 0l43 38h39v88"/><path fill="none" stroke="#394e62" stroke-width="9" d="M-6 39h46L82 0l43 39h46"/><circle cx="82" cy="34" r="17" fill="#fff9de" stroke="#405368" stroke-width="3"/><path d="M82 22V34l-9 6" stroke="#405368" stroke-width="3" fill="none"/><rect x="32" y="56" width="100" height="24" rx="4" fill="#274964"/><text x="82" y="73" fill="white" font-size="16" font-weight="700" text-anchor="middle">STATION</text>${[10, 66, 122].map(x => '<path d="M' + x + ' 126v-22a16 16 0 0 1 32 0v22" fill="#38556b" stroke="#ffe6b9" stroke-width="5"/>').join('')}</g>`
    : fam === 0
      ? house(115, 84, '#ffdaa1', '#2479bf') +
        house(418, 84, '#ffdaa1', '#c94833') +
        '<path d="M257 136h111l-16 -16m16 16-16 16" fill="none" stroke="#376b86" stroke-width="6" stroke-linecap="round"/>'
      : ['#ec936d', '#f1c96c', '#87bda8', '#edabbb', '#9fbddb']
          .map((c, i) => house(70 + i * 100, 84, c, ['#326886', '#bf5142', '#f3c15b', '#1a826c', '#bb6243'][i]))
          .join('')
  let route = trip
    ? `<path d="M90 203H539l-13-10m13 10-13 10" stroke="${move === 0 ? '#2163bc' : '#91a8b6'}" fill="none" stroke-width="5" stroke-linecap="round"/><circle cx="90" cy="203" r="6" fill="#254f81"/>${move === 2 ? '<circle cx="537" cy="203" r="15" fill="#338364" stroke="white" stroke-width="4"/>' : ''}${move === 1 ? [0, 1, 2, 3, 4, 5].map(i => '<ellipse cx="' + (155 + i * 22) + '" cy="' + (190 + (i % 2) * 18) + '" rx="9" ry="4" fill="#22775e"/>').join('') : ''}<g transform="translate(${[222, 317, 488][move]} 190)" stroke-linecap="round"><ellipse rx="30" ry="5" fill="#173747" opacity=".18"/><path d="M0 -34L-15 -2M0 -34L19 -3" fill="none" stroke="#253c60" stroke-width="10"/><path d="M-12 -29l4-38h17l7 38Z" fill="#e9703e"/><circle cy="-76" r="12" fill="#da9461"/><path d="M-11 -71q-8-23 16-19l9 8h-15l-5 13" fill="#303f54"/><path d="M0 -58l17 13 10-4" fill="none" stroke="#fcaf58" stroke-width="9"/><rect x="-20" y="-62" width="16" height="29" rx="6" fill="#29776e"/></g>`
    : fam === 2
      ? '<g transform="translate(510 140) rotate(-24)"><rect x="0" y="-102" width="13" height="106" rx="6" fill="#ce8335"/><path d="M0 0h13v16H0" fill="#a1acb5"/><path d="M0 16Q-3 30 6 43Q18 28 13 16" fill="#38546a"/></g>'
      : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" class="art" role="img" aria-label="${trip ? ['从家到车站的箭头', '路上的脚印', '到达车站，时钟指向八点'][move] : ['蓝门重新涂成红门', '五座不同颜色的房子', '画笔与水彩房屋'][fam]}" viewBox="0 0 640 230"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#c5e2ef"/><stop offset="1" stop-color="#fff8e7"/></linearGradient><filter id="wash"><feTurbulence baseFrequency=".035" numOctaves="3" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="8"/></filter></defs><rect width="640" height="230" fill="url(#sky)"/><circle cx="377" cy="48" r="27" fill="#fff4c9"/><path d="M144 47q12-22 33-9 23-35 48 1 16-3 25 8" fill="white" opacity=".88"/><path d="M0 142Q120 79 257 139T640 102V189H0" fill="#accbbc"/><path fill="#eae1d2" d="M0 177h640v53H0z"/>${[18, 161, 423, 630].map(x => '<g transform="translate(' + x + ' 175)"><ellipse cy="-50" rx="19" ry="37" fill="#559482"/><path d="M0 2v-53" stroke="#685549" stroke-width="4"/></g>').join('')}<g ${!trip && fam === 2 ? 'filter="url(#wash)" opacity=".76"' : ''}>${town}</g>${route}</svg>`
}
