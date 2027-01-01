import { stableId } from '../core/random.ts'
import type { Place, Sheet } from './world.ts'

function svg(body:string, box='-32 -30 64 56') {
  return '<svg aria-hidden="true" viewBox="'+box+'" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round">'+body+'</svg>'
}
function repeat(n:number, pattern:(i:number)=>string) {
  return Array.from({length:n},(_,i)=>pattern(i)).join('')
}

export const star=svg(`
  <circle r="74"/><circle r="71"/><circle r="59"/><circle r="45"/>
  ${repeat(72,i=>`<path transform="rotate(${i*5})" d="M0 71V${i%3?66:60}"/>`)}
  ${repeat(16,i=>`<g transform="rotate(${22.5*i})"><path fill="currentColor" d="M-7 0L0 -${i%2?44:i%4?65:93}V0Z"/><path fill="#eddfb7" d="M7 0L0 -${i%2?44:i%4?65:93}V0Z"/></g>`)}
  <circle r="13" fill="#953f26"/><circle r="9" stroke="#eaca86"/>
  <path fill="#eaca86" d="M0 -8L3 0L0 8L-3 0Z"/>
`, '-96 -96 192 192')

export const ship=svg(`
  <path d="M5 85Q35 93 61 86T117 84M17 92Q44 96 74 90T127 90M29 97Q51 99 96 95"/>
  <path d="M19 70Q85 85 114 56L125 48M26 73L3 61M40 75V25M71 80V5M96 69V25"/>
  <path d="M22 68Q65 80 98 62L109 60Q101 74 84 82L40 83Q28 77 22 68Z" fill="currentColor"/>
  ${repeat(13,i=>`<path d="M${43+i*4} ${77-i*i*.05}l-7 11" stroke-width="1"/>`)}
  ${repeat(3,i=>`<g transform="translate(${[26,55,86][i]} ${[37,20,33][i]}) scale(${[.75,1,.57][i]})">
    <path fill="#ebdfb8" d="M0 0L34 4Q27 25 36 46Q14 39 -4 46Q-12 27 0 0Z"/>
    ${repeat(6,j=>`<path d="M${3+j*5} 4Q${-9+j*6} 27 ${j*6} 42" stroke-width=".8"/>`)}
    <path d="M16 -12 Q2 -17 -18 -8 Q-8 -9 16 -6Z" fill="#9e3d25"/>
    </g>`)}
  <path d="M99 41L113 53L102 61Z M26 44L8 59L19 62Z" fill="currentColor"/>
`,'0 0 130 103')

const stair=svg('<path fill="currentColor" d="M-22 15H22V-18H12V-11H5V-4H-4V3H-13V9H-22Z"/><path d="M-22 13V-7A22 22 0 0 1 22 -7V15M-18 6V-7A18 18 0 0 1 14 -18"/>')
const well=svg('<ellipse cy="-7" rx="22" ry="8"/><ellipse cy="-7" rx="18" ry="5" fill="currentColor"/><path d="M-22 -7V9Q0 23 22 9V-7M-22 1Q0 14 22 1M0 2V7M10 7V15M-10 7V15"/>')
export function link(sheet:Sheet, route:string) {
  if(/stair|sarkomand|koth|threshold/.test(route)) return stair
  if(/well|leng|dive/.test(route)) return well
  if (sheet==='underworld'||sheet==='seabed') return well
  return sheet==='threshold'||sheet==='sunset' ? stair : ship
}

const mountain='<path fill="var(--leaf)" d="M-30 13L-15 -10L-9 -6L1 -25L15 -7L19 -11L30 13Z"/><path fill="currentColor" d="M-25 11L-14 -8L-19 6L-12 0L-13 9L1 -21L-4 4L3 -4L0 9L10 2L8 11L20 -9L18 6L21 4L24 11Z"/>'
const woods=repeat(5,i=>`<path transform="translate(${i*10-20} ${i%2?-4:3})" d="M0 15V7H-8L-4 0H-7L-3 -7H-5L0 -21L5 -7H3L7 0H4L8 7H0Z" fill="currentColor" stroke="var(--leaf)"/>`)
const temple='<path fill="var(--leaf)" d="M-17 9V-6H17V9ZM-22 -6L0 -18L22 -6Z"/><path fill="currentColor" d="M-22 13H22V9H-22ZM-15 -5V9H-11V-5ZM-5 9V-5H-2V9ZM5 9V-5H8V9ZM14 9V-5H17V9Z"/>'
const sentinel=mountain+'<path fill="currentColor" d="M-14 0V-17L-11 -20V-12L-8 -17L-10 -6L-6 0L-2 -22L3 -26L6 -20L13 -17L9 -16L8 -7L16 6Z"/>'
export function emblem(l:Place) {
  const seed=stableId(l.id)
  const palace=repeat(5,i=> {
    const h=(seed>>i*3&7)+[0,7,10,5,0][i]
    return `<g transform="translate(${i*9-18} ${4-h})">
      <path fill="var(--leaf)" d="M-5 ${h+7}V-4H5V${h+7}Z"/>
      <path fill="currentColor" d="${seed&1<<i?'M-6 -4L0 -14L6 -4Z':'M-6 -4Q-6 -10 0 -11Q6 -10 6 -4ZM0 -11V-15'}M-1 3V-1H1V3Z"/>
    </g>`
  })+'<path d="M-28 12H28M-17 16H15M-3 11V6Q0 0 3 6V11Z" fill="currentColor"/>'
  const id=l.id
  if(id==='sarkomand-stair'||id==='deeper-slumber') return stair
  if(id.includes('cave')||id==='giant-quarry')return well
  if(/river|lake|sea/i.test(l.en)) return ship
  if(id==='celephais') return svg(palace+'<path fill="#fbda79" d="M-16 9V-14L-13 -23L-10 -14V9M11 9V-16L14 -25L17 -16V9"/><path fill="#ecdba3" d="M-10 -2H10V11H-10Z"/><path fill="#178694" d="M-10 -2Q-10 -13 0 -15Q10 -13 10 -2Z"/><path d="M0 -15V-22M-5 0V10M0 0V10M5 0V10"/>')
  if(id==='sentinels') return svg(sentinel)
  if(/mount|peaks|crag|rock|desert|hills|ngranek|kadath|leng|valley|vale|pillars|pass|cliffs|hatheg-kla/i.test(l.en)) return svg(mountain)
  if(/forest|wood|fung|jungle/i.test(l.en)) return svg(woods)
  if(/monastery|temple|ruins|vault|kiran/i.test(l.en)) return svg(temple)
  return svg(palace)
}

export const dreamer=svg(`
  <circle r="19" fill="#f7e9bb" stroke="#953623" stroke-width="2"/>
  <path d="M0 -29L10 -5L14 13L0 6L-14 13L-10 -5Z" fill="#a9301a" stroke="#fff5ce" stroke-width="2"/>
  <path d="M0 -20V1L9 6Z" fill="#ffce6b" stroke="none"/>
`,'-30 -30 60 60')

export const mount=svg(`
  <path d="M-26 17Q-21 6 -15 -3L-8 -16L3 -20L6 -27L8 -17L17 -9L25 0L22 7L16 7L7 2L2 2Q-2 7 4 17Z" fill="var(--leaf)"/>
  <path d="M-27 14L-20 -6L-9 -18L3 -21L-8 -11L-12 1ZM-15 16L-6 2L-4 16ZM3 -9L8 -11L8 -8Z" fill="currentColor"/>
  <path d="M-5 -14L2 2L16 -6M14 5L21 -2M-21 18H14M-17 22H11"/>
`)
