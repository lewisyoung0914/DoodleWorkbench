import { getStyle } from '../data/styles.js'

function hashString(value) {
  let hash = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function rng(seed) {
  let state = seed >>> 0
  return () => {
    state += 0x6d2b79f5
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function starPath(cx, cy, outer, inner, points = 5) {
  const coords = []
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner
    const angle = (Math.PI / points) * i - Math.PI / 2
    coords.push(`${(cx + Math.cos(angle) * radius).toFixed(2)},${(cy + Math.sin(angle) * radius).toFixed(2)}`)
  }
  return `M${coords.join('L')}Z`
}

function cloud(cx, cy, scale, color, opacity = 0.9) {
  return `<g transform="translate(${cx} ${cy}) scale(${scale})" opacity="${opacity}">
    <ellipse cx="0" cy="0" rx="76" ry="32" fill="${color}"/>
    <circle cx="-38" cy="-12" r="33" fill="${color}"/>
    <circle cx="2" cy="-28" r="45" fill="${color}"/>
    <circle cx="43" cy="-7" r="30" fill="${color}"/>
  </g>`
}

function tree(x, groundY, scale, p, variant = 0) {
  const color = variant ? p.foliage2 : p.foliage
  const shade = variant ? p.foliage : p.hill1
  return `<g transform="translate(${x} ${groundY}) scale(${scale})">
    <ellipse cx="0" cy="3" rx="56" ry="12" fill="${p.shadow}" opacity=".16"/>
    <path d="M-10 0 C-8 -44 -13 -91 -7 -151 L11 -151 C17 -93 10 -43 14 0 Z" fill="${p.trunk}"/>
    <path d="M2 0 C3 -45 1 -91 5 -151 L12 -151 C16 -94 12 -44 16 0 Z" fill="${p.characterLine}" opacity=".16"/>
    <path d="M-5 -112 C-36 -126 -42 -146 -11 -148" stroke="${p.trunk}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M7 -128 C33 -143 47 -158 24 -164" stroke="${p.trunk}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <g opacity=".98">
      <circle cx="-36" cy="-157" r="36" fill="${shade}"/>
      <circle cx="-6" cy="-174" r="45" fill="${color}"/>
      <circle cx="37" cy="-167" r="42" fill="${shade}"/>
      <circle cx="66" cy="-143" r="31" fill="${color}"/>
      <circle cx="-62" cy="-137" r="27" fill="${color}"/>
      <circle cx="4" cy="-139" r="34" fill="${color}"/>
      <circle cx="30" cy="-184" r="26" fill="${p.foliage2}" opacity=".8"/>
      <circle cx="-24" cy="-187" r="21" fill="${p.foliage2}" opacity=".55"/>
      <circle cx="4" cy="-165" r="12" fill="${p.paper}" opacity=".14"/>
      <circle cx="-48" cy="-168" r="7" fill="${p.paper}" opacity=".12"/>
      <circle cx="49" cy="-155" r="6" fill="${p.paper}" opacity=".12"/>
    </g>
    <g fill="${p.sun}" opacity=".55">
      <circle cx="-15" cy="-151" r="2.2"/><circle cx="25" cy="-150" r="2"/><circle cx="49" cy="-140" r="1.8"/>
    </g>
  </g>`
}

function house(x, y, scale, p, lit = true) {
  const windowFill = lit ? p.sun : p.skyDay[0]
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <ellipse cx="0" cy="5" rx="98" ry="14" fill="${p.shadow}" opacity=".16"/>
    <path d="M-92 0 L-92 -104 L0 -160 L92 -104 L92 0 Z" fill="${p.paper}" stroke="${p.outline}" stroke-width="3.6"/>
    <path d="M42 0 L42 -75 L92 -104 L92 0 Z" fill="${p.characterLine}" opacity=".055"/>
    <path d="M-108 -100 L0 -176 L108 -100 L102 -88 L0 -160 L-102 -88 Z" fill="${p.accent}" stroke="${p.outline}" stroke-width="3.6" stroke-linejoin="round"/>
    <g stroke="${p.characterLine}" stroke-width="1.4" opacity=".22">
      <path d="M-88 -101 L-14 -151 M-64 -101 L-2 -144 M-40 -101 L10 -136 M-16 -101 L22 -128 M8 -101 L34 -120"/>
      <path d="M88 -101 L14 -151 M64 -101 L2 -144 M40 -101 L-10 -136 M16 -101 L-22 -128 M-8 -101 L-34 -120"/>
    </g>
    <path d="M-92 -104 L92 -104" stroke="${p.outline}" stroke-width="3" opacity=".7"/>
    <path d="M-22 -66 L-22 0 L22 0 L22 -66 Q0 -76 -22 -66Z" fill="${p.trunk}" stroke="${p.outline}" stroke-width="2.6"/>
    <path d="M-13 -58 L-13 -12 M13 -58 L13 -12" stroke="${p.characterLine}" stroke-width="2" opacity=".28"/>
    <circle cx="10" cy="-34" r="3" fill="${p.sun}" stroke="${p.outline}" stroke-width="1.4"/>
    <rect x="-67" y="-78" width="32" height="31" rx="4" fill="${windowFill}" stroke="${p.outline}" stroke-width="2.4"/>
    <rect x="35" y="-78" width="32" height="31" rx="4" fill="${windowFill}" stroke="${p.outline}" stroke-width="2.4"/>
    <path d="M-51 -78 L-51 -47 M-67 -62 L-35 -62 M51 -78 L51 -47 M35 -62 L67 -62" stroke="${p.outline}" stroke-width="1.8" opacity=".55"/>
    <path d="M-63 -76 L-39 -76 M-63 -50 L-39 -50 M39 -76 L63 -76 M39 -50 L63 -50" stroke="${p.paper}" stroke-width="1.4" opacity=".45"/>
    <path d="M-72 -44 L-31 -44 L-31 -34 L-72 -34 Z" fill="${p.accent}" opacity=".55"/>
    <path d="M-66 -48 C-62 -58 -58 -48 -54 -56 C-50 -46 -45 -56 -40 -49" stroke="${p.foliage}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M-58 -42 C-54 -51 -49 -43 -44 -50" stroke="${p.foliage2}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M68 -154 L68 -196 L94 -196 L94 -166" fill="${p.accent}" stroke="${p.outline}" stroke-width="3"/>
    <path d="M68 -178 L94 -178" stroke="${p.outline}" stroke-width="2" opacity=".45"/>
    <g fill="none" stroke="${p.paper}" stroke-width="3" opacity=".28" stroke-linecap="round">
      <path d="M82 -198 C64 -216 106 -228 88 -246"/>
      <path d="M82 -198 C100 -218 62 -228 80 -250"/>
    </g>
    <path d="M-104 -1 L104 -1" stroke="${p.outline}" stroke-width="3" opacity=".4"/>
    <path d="M-25 0 L-38 14 L38 14 L25 0 Z" fill="${p.hill3}" opacity=".65"/>
  </g>`
}

function flower(x, y, scale, p, color) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M0 0 C-2 -16 3 -30 0 -48" stroke="${p.foliage}" stroke-width="3" fill="none"/>
    <circle cx="0" cy="-50" r="4.5" fill="${p.sun}"/>
    <circle cx="-8" cy="-58" r="7" fill="${color}" opacity=".9"/>
    <circle cx="7" cy="-59" r="7" fill="${color}" opacity=".9"/>
    <circle cx="0" cy="-68" r="7" fill="${color}" opacity=".9"/>
    <circle cx="-8" cy="-48" r="7" fill="${color}" opacity=".9"/>
    <circle cx="8" cy="-48" r="7" fill="${color}" opacity=".9"/>
  </g>`
}

function grassTufts(baseY, p, rand, width = 800) {
  let out = ''
  for (let i = 0; i < 18; i += 1) {
    const x = 18 + rand() * (width - 36)
    const h = 16 + rand() * 34
    out += `<path d="M${x} ${baseY} C${x - 3} ${baseY - h * 0.6} ${x - 10} ${baseY - h} ${x - 5} ${baseY - h}" stroke="${p.foliage}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".65"/>`
    out += `<path d="M${x + 3} ${baseY} C${x + 8} ${baseY - h * 0.4} ${x + 14} ${baseY - h * 0.8} ${x + 12} ${baseY - h * 0.7}" stroke="${p.foliage2}" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".55"/>`
  }
  return out
}

function heroChild(p) {
  return `<g>
    <ellipse cx="0" cy="4" rx="50" ry="10" fill="${p.shadow}" opacity=".2"/>
    <rect x="-22" y="-56" width="16" height="54" rx="8" fill="${p.characterLine}"/>
    <rect x="6" y="-56" width="16" height="54" rx="8" fill="${p.characterLine}"/>
    <path d="M-24 -4 Q-32 0 -20 4 L-4 3 L-8 -14 Q-23 -14 -24 -4Z" fill="${p.accent}" stroke="${p.characterLine}" stroke-width="1.6"/>
    <path d="M10 -4 Q22 0 8 4 L4 3 L8 -14 Q20 -14 10 -4Z" fill="${p.accent}" stroke="${p.characterLine}" stroke-width="1.6"/>
    <path d="M-15 -4 L-4 -4 M6 -4 L16 -4" stroke="${p.paper}" stroke-width="1.2" opacity=".45"/>
    <path d="M-38 -98 Q-49 -58 -36 -38 L36 -38 Q48 -60 36 -98 Z" fill="${p.hero}"/>
    <path d="M18 -96 Q34 -70 34 -41 L22 -38 Q24 -68 10 -92Z" fill="${p.characterLine}" opacity=".08"/>
    <path d="M-15 -93 Q0 -83 16 -93 L23 -46 L-22 -46 Z" fill="${p.paper}" opacity=".78"/>
    <path d="M-13 -92 Q0 -84 14 -92" stroke="${p.accent}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <circle cx="0" cy="-78" r="1.8" fill="${p.characterLine}" opacity=".55"/>
    <circle cx="0" cy="-66" r="1.8" fill="${p.characterLine}" opacity=".55"/>
    <path d="M-14 -62 Q-4 -59 6 -63" stroke="${p.accent}" stroke-width="1.5" fill="none" opacity=".5"/>
    <path d="M-33 -90 L-54 -49" stroke="${p.hero}" stroke-width="14" stroke-linecap="round"/>
    <path d="M32 -90 L55 -53" stroke="${p.hero}" stroke-width="14" stroke-linecap="round"/>
    <path d="M-53 -55 L-54 -45 M54 -59 L55 -49" stroke="${p.characterLine}" stroke-width="1.6" opacity=".22"/>
    <circle cx="-55" cy="-44" r="7.5" fill="#f4ceb0" stroke="${p.characterLine}" stroke-width="1.8"/>
    <circle cx="56" cy="-48" r="7.5" fill="#f4ceb0" stroke="${p.characterLine}" stroke-width="1.8"/>
    <path d="M-60 -46 Q-64 -42 -59 -40 M59 -50 Q63 -46 58 -44" stroke="${p.characterLine}" stroke-width="1.4" fill="none" opacity=".45"/>
    <path d="M-9 -103 L9 -103 L8 -94 L-8 -94 Z" fill="#f4ceb0"/>
    <circle cx="0" cy="-136" r="35" fill="#f4ceb0" stroke="${p.characterLine}" stroke-width="2.5"/>
    <path d="M-34 -141 Q-31 -176 1 -177 Q33 -176 36 -140 Q18 -156 0 -156 Q-18 -156 -34 -141Z" fill="${p.characterLine}"/>
    <path d="M-33 -146 Q-15 -162 7 -163 Q26 -161 35 -147 Q17 -155 0 -155 Q-17 -155 -33 -146Z" fill="${p.characterLine}" opacity=".35"/>
    <path d="M-47 -148 Q-36 -167 -7 -171" stroke="${p.characterLine}" stroke-width="8" stroke-linecap="round" fill="none"/>
    <path d="M-34 -132 Q-30 -140 -24 -140 M34 -132 Q30 -140 24 -140" stroke="${p.characterLine}" stroke-width="2" fill="none" opacity=".35"/>
    <ellipse cx="-35" cy="-134" rx="6" ry="8" fill="#f4ceb0" stroke="${p.characterLine}" stroke-width="1.6"/>
    <ellipse cx="35" cy="-134" rx="6" ry="8" fill="#f4ceb0" stroke="${p.characterLine}" stroke-width="1.6"/>
    <path d="M-21 -143 Q-13 -147 -6 -143 M8 -143 Q15 -147 22 -143" stroke="${p.characterLine}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <circle cx="-12" cy="-135" r="3.5" fill="${p.characterLine}"/>
    <circle cx="13" cy="-135" r="3.5" fill="${p.characterLine}"/>
    <circle cx="-11" cy="-136.5" r="1.2" fill="${p.paper}" opacity=".9"/>
    <circle cx="14" cy="-136.5" r="1.2" fill="${p.paper}" opacity=".9"/>
    <path d="M-2 -129 Q1 -126 4 -129" stroke="${p.characterLine}" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".55"/>
    <path d="M-8 -121 Q0 -113 9 -122" stroke="${p.characterLine}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
    <path d="M-3 -116 Q0 -114 3 -116" stroke="${p.bloom}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="-25" cy="-125" r="6" fill="${p.bloom}" opacity=".55"/>
    <circle cx="26" cy="-125" r="6" fill="${p.bloom}" opacity=".55"/>
    <path d="M-28 -99 Q0 -85 29 -99 L25 -82 Q0 -70 -24 -82 Z" fill="${p.accent}"/>
    <path d="M23 -83 C38 -79 40 -65 27 -65" stroke="${p.accent}" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M-20 -82 Q0 -75 20 -83" stroke="${p.paper}" stroke-width="1.5" fill="none" opacity=".35"/>
  </g>`
}

function heroDino(p) {
  return `<g>
    <ellipse cx="2" cy="4" rx="60" ry="12" fill="${p.shadow}" opacity=".18"/>
    <path d="M30 -48 C82 -40 98 -5 72 8 C57 17 44 4 36 -13" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="3"/>
    <ellipse cx="0" cy="-56" rx="58" ry="47" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="3"/>
    <ellipse cx="9" cy="-46" rx="35" ry="31" fill="${p.paper}" opacity=".5"/>
    <path d="M-30 -100 L-17 -124 L-4 -101 M-6 -104 L9 -130 L22 -102 M20 -98 L35 -119 L43 -91" fill="${p.accent}" stroke="${p.characterLine}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="0" cy="-127" r="37" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="3"/>
    <path d="M24 -128 Q52 -128 55 -108 Q43 -91 22 -99" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="3"/>
    <circle cx="-12" cy="-135" r="4" fill="${p.characterLine}"/>
    <circle cx="12" cy="-135" r="4" fill="${p.characterLine}"/>
    <path d="M3 -116 Q12 -108 23 -117" stroke="${p.characterLine}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="-15" cy="-119" r="6" fill="${p.bloom}" opacity=".5"/>
    <circle cx="47" cy="-111" r="3" fill="${p.characterLine}" opacity=".55"/>
    <path d="M-34 -77 Q-58 -61 -48 -43" stroke="${p.hero}" stroke-width="14" fill="none" stroke-linecap="round"/>
    <rect x="-35" y="-17" width="22" height="20" rx="8" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.5"/>
    <rect x="17" y="-17" width="22" height="20" rx="8" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.5"/>
  </g>`
}

function heroWhale(p) {
  return `<g>
    <ellipse cx="0" cy="26" rx="90" ry="20" fill="${p.shadow}" opacity=".12"/>
    <path d="M-75 -58 C-75 -113 3 -143 61 -110 C103 -85 91 -29 46 -13 C-2 4 -75 4 -75 -58Z" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="3"/>
    <path d="M-75 -55 C-114 -76 -128 -42 -105 -24 C-90 -13 -77 -22 -68 -31" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="3"/>
    <path d="M-104 -56 C-126 -81 -151 -64 -140 -47 C-133 -37 -118 -41 -105 -53" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="3"/>
    <path d="M28 -23 Q62 -2 83 -22 Q63 -42 39 -51" fill="${p.paper}" opacity=".45"/>
    <path d="M-35 -32 C-3 -13 31 -16 58 -36 C45 -8 1 5 -26 -6Z" fill="${p.paper}" opacity=".4"/>
    <circle cx="35" cy="-81" r="5" fill="${p.characterLine}"/>
    <path d="M49 -68 Q59 -60 67 -70" stroke="${p.characterLine}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="22" cy="-62" r="8" fill="${p.bloom}" opacity=".5"/>
    <path d="M18 -130 C26 -155 44 -153 47 -135 M35 -137 C40 -162 61 -160 63 -143" stroke="${p.water}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>
    <path d="M-8 -72 Q8 -96 32 -86" stroke="${p.paper}" stroke-width="4" fill="none" opacity=".35"/>
  </g>`
}

function heroRabbit(p) {
  return `<g>
    <ellipse cx="0" cy="4" rx="43" ry="9" fill="${p.shadow}" opacity=".16"/>
    <ellipse cx="0" cy="-49" rx="38" ry="45" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.8"/>
    <ellipse cx="2" cy="-41" rx="22" ry="29" fill="${p.paper}" opacity=".55"/>
    <circle cx="0" cy="-112" r="31" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.8"/>
    <ellipse cx="-17" cy="-157" rx="11" ry="34" transform="rotate(-10 -17 -157)" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.8"/>
    <ellipse cx="16" cy="-157" rx="11" ry="34" transform="rotate(10 16 -157)" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.8"/>
    <ellipse cx="-17" cy="-158" rx="4.5" ry="22" transform="rotate(-10 -17 -158)" fill="${p.bloom}" opacity=".55"/>
    <ellipse cx="16" cy="-158" rx="4.5" ry="22" transform="rotate(10 16 -158)" fill="${p.bloom}" opacity=".55"/>
    <circle cx="-10" cy="-114" r="3.2" fill="${p.characterLine}"/>
    <circle cx="11" cy="-114" r="3.2" fill="${p.characterLine}"/>
    <path d="M-1 -102 L-4 -97 L3 -97Z" fill="${p.bloom}"/>
    <path d="M-8 -92 Q0 -87 8 -93" stroke="${p.characterLine}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M-25 -31 Q-47 -24 -40 -7" stroke="${p.hero}" stroke-width="11" fill="none" stroke-linecap="round"/>
    <path d="M27 -31 Q47 -23 40 -8" stroke="${p.hero}" stroke-width="11" fill="none" stroke-linecap="round"/>
    <ellipse cx="-21" cy="-2" rx="17" ry="8" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2"/>
    <ellipse cx="22" cy="-2" rx="17" ry="8" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2"/>
  </g>`
}

function heroFox(p) {
  return `<g>
    <ellipse cx="0" cy="4" rx="48" ry="9" fill="${p.shadow}" opacity=".17"/>
    <path d="M30 -53 C78 -64 97 -18 67 -4 C51 3 38 -6 30 -20" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.6"/>
    <path d="M74 -9 C88 -16 94 -4 81 0" fill="${p.paper}" opacity=".7"/>
    <path d="M-31 -94 Q-49 -44 -32 -13 L31 -13 Q46 -48 30 -94 Z" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.6"/>
    <path d="M-15 -87 Q1 -75 19 -88 L24 -38 L-19 -39 Z" fill="${p.paper}" opacity=".68"/>
    <path d="M-26 -105 L-32 -153 L-3 -126 M25 -106 L35 -152 L8 -126" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M-22 -128 L-25 -142 L-13 -128 M22 -128 L29 -141 L13 -128" fill="${p.accent}" opacity=".55"/>
    <circle cx="0" cy="-115" r="33" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.6"/>
    <path d="M-32 -114 Q0 -80 33 -115 Q16 -92 0 -91 Q-16 -92 -32 -114Z" fill="${p.paper}" opacity=".72"/>
    <circle cx="-11" cy="-120" r="3.2" fill="${p.characterLine}"/>
    <circle cx="12" cy="-120" r="3.2" fill="${p.characterLine}"/>
    <path d="M0 -108 L-5 -101 L1 -101Z" fill="${p.characterLine}"/>
    <path d="M-8 -94 Q0 -88 8 -95" stroke="${p.characterLine}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M-28 -72 L-48 -59" stroke="${p.hero}" stroke-width="12" stroke-linecap="round"/>
    <path d="M29 -72 L49 -61" stroke="${p.hero}" stroke-width="12" stroke-linecap="round"/>
  </g>`
}

function heroCat(p) {
  return `<g>
    <ellipse cx="0" cy="4" rx="43" ry="8" fill="${p.shadow}" opacity=".17"/>
    <path d="M31 -44 C72 -50 78 -10 48 -4 C38 -2 34 -12 33 -20" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.6" fill-opacity=".95"/>
    <path d="M-33 -92 Q-47 -44 -31 -16 L32 -16 Q46 -50 30 -94 Z" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.6"/>
    <path d="M-17 -84 Q0 -70 19 -86 L24 -42 L-22 -42 Z" fill="${p.paper}" opacity=".58"/>
    <path d="M-29 -108 L-33 -148 L-5 -123 M25 -109 L34 -147 L7 -123" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx="0" cy="-116" r="33" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.6"/>
    <path d="M-17 -128 Q-10 -134 -4 -129 M6 -129 Q13 -134 19 -127" stroke="${p.characterLine}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <circle cx="-10" cy="-117" r="3.2" fill="${p.characterLine}"/>
    <circle cx="11" cy="-117" r="3.2" fill="${p.characterLine}"/>
    <path d="M-2 -107 L-5 -103 L1 -103Z" fill="${p.bloom}"/>
    <path d="M-7 -96 Q0 -91 8 -97" stroke="${p.characterLine}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M-31 -106 L-55 -101 M-32 -98 L-55 -91 M31 -106 L54 -101 M32 -98 L54 -91" stroke="${p.characterLine}" stroke-width="1.5" opacity=".5"/>
    <path d="M-27 -69 L-47 -57" stroke="${p.hero}" stroke-width="11" stroke-linecap="round"/>
    <path d="M28 -69 L47 -59" stroke="${p.hero}" stroke-width="11" stroke-linecap="round"/>
  </g>`
}

function heroRobot(p) {
  return `<g>
    <ellipse cx="0" cy="4" rx="47" ry="10" fill="${p.shadow}" opacity=".18"/>
    <path d="M-18 -16 L-18 -55 M18 -16 L18 -55" stroke="${p.characterLine}" stroke-width="8" stroke-linecap="round"/>
    <rect x="-42" y="-108" width="84" height="63" rx="16" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="3"/>
    <rect x="-26" y="-94" width="52" height="28" rx="8" fill="${p.paper}" opacity=".72"/>
    <circle cx="-12" cy="-80" r="4" fill="${p.characterLine}"/>
    <circle cx="12" cy="-80" r="4" fill="${p.characterLine}"/>
    <circle cx="0" cy="-65" r="3" fill="${p.accent}"/>
    <rect x="-33" y="-162" width="66" height="52" rx="14" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="3"/>
    <rect x="-22" y="-148" width="44" height="24" rx="10" fill="${p.characterLine}" opacity=".85"/>
    <circle cx="-10" cy="-136" r="4" fill="${p.moon}"/>
    <circle cx="10" cy="-136" r="4" fill="${p.moon}"/>
    <path d="M-8 -121 Q0 -116 8 -121" stroke="${p.characterLine}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M0 -162 L0 -184" stroke="${p.characterLine}" stroke-width="4"/>
    <circle cx="0" cy="-189" r="6" fill="${p.accent}"/>
    <rect x="-61" y="-99" width="18" height="43" rx="9" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.5"/>
    <rect x="43" y="-99" width="18" height="43" rx="9" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.5"/>
    <rect x="-20" y="-16" width="18" height="18" rx="6" fill="${p.characterLine}"/>
    <rect x="3" y="-16" width="18" height="18" rx="6" fill="${p.characterLine}"/>
  </g>`
}

function heroPenguin(p) {
  return `<g>
    <ellipse cx="0" cy="4" rx="42" ry="9" fill="${p.shadow}" opacity=".16"/>
    <ellipse cx="0" cy="-55" rx="43" ry="57" fill="${p.characterLine}" stroke="${p.characterLine}" stroke-width="2"/>
    <ellipse cx="0" cy="-49" rx="28" ry="42" fill="${p.paper}"/>
    <circle cx="0" cy="-123" r="31" fill="${p.characterLine}"/>
    <path d="M-18 -116 Q0 -92 18 -116 Q0 -104 -18 -116Z" fill="${p.paper}"/>
    <circle cx="-10" cy="-126" r="3" fill="${p.paper}"/>
    <circle cx="11" cy="-126" r="3" fill="${p.paper}"/>
    <path d="M-6 -110 L0 -101 L7 -111Z" fill="${p.sun}"/>
    <path d="M-40 -72 Q-62 -53 -43 -33" stroke="${p.characterLine}" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path d="M40 -72 Q62 -53 43 -33" stroke="${p.characterLine}" stroke-width="12" fill="none" stroke-linecap="round"/>
    <ellipse cx="-20" cy="-3" rx="17" ry="7" fill="${p.sun}"/>
    <ellipse cx="20" cy="-3" rx="17" ry="7" fill="${p.sun}"/>
    <path d="M-28 -148 Q-18 -159 -7 -151" stroke="${p.hero}" stroke-width="8" fill="none" stroke-linecap="round"/>
  </g>`
}

function heroStar(p) {
  return `<g>
    <ellipse cx="0" cy="4" rx="44" ry="9" fill="${p.shadow}" opacity=".12"/>
    <path d="${starPath(0, -80, 81, 37)}" fill="${p.sun}" stroke="${p.characterLine}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="-13" cy="-91" r="4" fill="${p.characterLine}"/>
    <circle cx="14" cy="-91" r="4" fill="${p.characterLine}"/>
    <path d="M-8 -75 Q0 -68 9 -76" stroke="${p.characterLine}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <circle cx="-27" cy="-76" r="6" fill="${p.bloom}" opacity=".55"/>
    <circle cx="28" cy="-76" r="6" fill="${p.bloom}" opacity=".55"/>
    <path d="M-48 -33 Q-69 -24 -58 -9" stroke="${p.sun}" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M49 -34 Q69 -26 59 -10" stroke="${p.sun}" stroke-width="10" fill="none" stroke-linecap="round"/>
  </g>`
}

function heroMoon(p) {
  return `<g>
    <ellipse cx="0" cy="4" rx="50" ry="10" fill="${p.shadow}" opacity=".12"/>
    <path d="M24 -144 C-25 -157 -78 -112 -66 -63 C-55 -17 -4 6 34 -24 C-10 -18 -35 -55 -24 -94 C-16 -121 1 -137 24 -144Z" fill="${p.moon}" stroke="${p.characterLine}" stroke-width="3"/>
    <circle cx="9" cy="-97" r="4" fill="${p.characterLine}"/>
    <path d="M2 -82 Q10 -75 18 -83" stroke="${p.characterLine}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <circle cx="-1" cy="-78" r="6" fill="${p.bloom}" opacity=".4"/>
    <path d="M-8 -132 Q-29 -137 -33 -119" stroke="${p.moon}" stroke-width="8" fill="none" stroke-linecap="round" opacity=".45"/>
  </g>`
}

function heroBear(p) {
  return `<g>
    <ellipse cx="0" cy="4" rx="48" ry="9" fill="${p.shadow}" opacity=".18"/>
    <ellipse cx="0" cy="-52" rx="45" ry="49" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="3"/>
    <ellipse cx="1" cy="-45" rx="25" ry="31" fill="${p.paper}" opacity=".5"/>
    <circle cx="-33" cy="-146" r="15" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.5"/>
    <circle cx="33" cy="-146" r="15" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.5"/>
    <circle cx="0" cy="-118" r="36" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="3"/>
    <circle cx="0" cy="-108" r="16" fill="${p.paper}" opacity=".7"/>
    <circle cx="-11" cy="-125" r="3.5" fill="${p.characterLine}"/>
    <circle cx="12" cy="-125" r="3.5" fill="${p.characterLine}"/>
    <ellipse cx="0" cy="-112" rx="6" ry="4.5" fill="${p.characterLine}"/>
    <path d="M-8 -100 Q0 -94 8 -101" stroke="${p.characterLine}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M-30 -74 L-49 -61" stroke="${p.hero}" stroke-width="12" stroke-linecap="round"/>
    <path d="M30 -74 L49 -63" stroke="${p.hero}" stroke-width="12" stroke-linecap="round"/>
  </g>`
}

function heroElephant(p) {
  return `<g>
    <ellipse cx="0" cy="4" rx="52" ry="10" fill="${p.shadow}" opacity=".18"/>
    <ellipse cx="0" cy="-50" rx="51" ry="47" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="3"/>
    <circle cx="0" cy="-116" r="40" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="3"/>
    <ellipse cx="-43" cy="-112" rx="22" ry="28" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.5"/>
    <path d="M20 -102 C43 -85 38 -55 15 -48 C30 -70 15 -86 8 -89" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="3"/>
    <circle cx="-12" cy="-124" r="3.5" fill="${p.characterLine}"/>
    <circle cx="13" cy="-124" r="3.5" fill="${p.characterLine}"/>
    <path d="M-9 -105 Q0 -99 9 -106" stroke="${p.characterLine}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M-34 -70 L-54 -56" stroke="${p.hero}" stroke-width="13" stroke-linecap="round"/>
    <path d="M33 -70 L53 -58" stroke="${p.hero}" stroke-width="13" stroke-linecap="round"/>
  </g>`
}

function heroUnicorn(p) {
  return `<g>
    <ellipse cx="0" cy="4" rx="48" ry="9" fill="${p.shadow}" opacity=".16"/>
    <path d="M30 -57 C75 -70 84 -28 57 -13" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.5"/>
    <path d="M-32 -91 Q-44 -49 -31 -17 L32 -17 Q45 -53 30 -92Z" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.5"/>
    <circle cx="0" cy="-119" r="34" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.5"/>
    <path d="M-24 -124 L-31 -153 L-7 -133 M24 -124 L32 -153 L7 -133" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.5"/>
    <path d="M-8 -151 L2 -187 L12 -150Z" fill="${p.sun}" stroke="${p.characterLine}" stroke-width="2"/>
    <path d="M-31 -119 Q-10 -158 11 -132 Q26 -147 32 -118" fill="${p.bloom}" opacity=".85"/>
    <circle cx="-11" cy="-120" r="3.2" fill="${p.characterLine}"/>
    <circle cx="12" cy="-120" r="3.2" fill="${p.characterLine}"/>
    <path d="M-8 -99 Q0 -93 8 -100" stroke="${p.characterLine}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </g>`
}

function heroSnail(p) {
  return `<g>
    <ellipse cx="0" cy="4" rx="58" ry="10" fill="${p.shadow}" opacity=".15"/>
    <path d="M-83 0 C-92 -20 -70 -31 -48 -22 C-28 -13 -5 -7 28 -8 C57 -9 74 -3 68 5 L-75 8Z" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.5"/>
    <path d="M20 -8 C33 -38 46 -53 52 -68" stroke="${p.hero}" stroke-width="22" fill="none" stroke-linecap="round"/>
    <circle cx="-20" cy="-103" r="49" fill="${p.accent}" stroke="${p.characterLine}" stroke-width="3"/>
    <path d="M-20 -103 C-20 -126 12 -126 12 -103 C12 -82 -17 -81 -17 -103 C-17 -116 0 -116 0 -103" stroke="${p.paper}" stroke-width="6" fill="none" opacity=".7" stroke-linecap="round"/>
    <circle cx="48" cy="-70" r="22" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.6"/>
    <path d="M40 -88 C36 -106 31 -117 29 -126" stroke="${p.hero}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M57 -88 C61 -108 66 -116 69 -126" stroke="${p.hero}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <circle cx="29" cy="-129" r="5" fill="${p.paper}" stroke="${p.characterLine}" stroke-width="2"/>
    <circle cx="69" cy="-129" r="5" fill="${p.paper}" stroke="${p.characterLine}" stroke-width="2"/>
    <circle cx="29" cy="-129" r="2" fill="${p.characterLine}"/>
    <circle cx="69" cy="-129" r="2" fill="${p.characterLine}"/>
    <circle cx="42" cy="-75" r="3" fill="${p.characterLine}"/>
    <circle cx="58" cy="-75" r="3" fill="${p.characterLine}"/>
    <path d="M45 -62 Q51 -57 58 -64" stroke="${p.characterLine}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <circle cx="35" cy="-65" r="5" fill="${p.bloom}" opacity=".55"/>
    <circle cx="65" cy="-64" r="4" fill="${p.bloom}" opacity=".45"/>
  </g>`
}

function drawHero(kind, p) {
  switch (kind) {
    case 'dino': return heroDino(p)
    case 'whale': return heroWhale(p)
    case 'rabbit': return heroRabbit(p)
    case 'fox': return heroFox(p)
    case 'cat': return heroCat(p)
    case 'robot': return heroRobot(p)
    case 'penguin': return heroPenguin(p)
    case 'star': return heroStar(p)
    case 'moon': return heroMoon(p)
    case 'bear': return heroBear(p)
    case 'elephant': return heroElephant(p)
    case 'unicorn': return heroUnicorn(p)
    case 'snail': return heroSnail(p)
    default: return heroChild(p)
  }
}

function drawCompanion(kind, p) {
  if (kind === 'firefly') {
    return `<g>
      <circle cx="-20" cy="-50" r="12" fill="${p.sun}" opacity=".18"/>
      <circle cx="0" cy="-46" r="24" fill="${p.sun}" opacity=".12"/>
      <ellipse cx="0" cy="-28" rx="7" ry="10" fill="${p.characterLine}"/>
      <circle cx="0" cy="-25" r="4" fill="${p.characterLine}"/>
      <path d="M-4 -34 Q-20 -50 -25 -36 Q-20 -25 -5 -28 M4 -34 Q20 -51 26 -36 Q21 -24 5 -28" fill="${p.paper}" opacity=".62" stroke="${p.characterLine}" stroke-width="1.4"/>
      <circle cx="0" cy="-43" r="8" fill="${p.sun}"/>
      <circle cx="0" cy="-43" r="15" fill="${p.sun}" opacity=".18"/>
    </g>`
  }
  if (kind === 'bird') {
    return `<g>
      <ellipse cx="0" cy="-26" rx="16" ry="14" fill="${p.companion}" stroke="${p.characterLine}" stroke-width="2"/>
      <circle cx="11" cy="-42" r="12" fill="${p.companion}" stroke="${p.characterLine}" stroke-width="2"/>
      <path d="M21 -42 L31 -38 L21 -35Z" fill="${p.sun}"/>
      <circle cx="15" cy="-44" r="2" fill="${p.characterLine}"/>
      <path d="M-5 -32 Q-22 -46 -28 -28 Q-19 -18 -3 -24 M6 -31 Q20 -44 27 -23 Q19 -16 5 -24" fill="${p.paper}" opacity=".55" stroke="${p.characterLine}" stroke-width="1.5"/>
      <path d="M-9 0 L-4 -13 M8 0 L4 -13" stroke="${p.characterLine}" stroke-width="2"/>
    </g>`
  }
  if (kind === 'turtle') {
    return `<g>
      <ellipse cx="0" cy="-17" rx="24" ry="17" fill="${p.companion}" stroke="${p.characterLine}" stroke-width="2"/>
      <path d="M-17 -20 Q0 -37 17 -20 Q0 -10 -17 -20Z" fill="${p.foliage}" opacity=".8"/>
      <circle cx="24" cy="-23" r="8" fill="${p.companion}" stroke="${p.characterLine}" stroke-width="1.8"/>
      <circle cx="27" cy="-25" r="1.8" fill="${p.characterLine}"/>
      <path d="M-26 -5 L-34 0 M24 -5 L32 0" stroke="${p.characterLine}" stroke-width="2"/>
    </g>`
  }
  if (kind === 'star') {
    return `<g transform="scale(.55)">
      <path d="${starPath(0, -55, 44, 20)}" fill="${p.sun}" stroke="${p.characterLine}" stroke-width="2.2"/>
      <circle cx="-7" cy="-58" r="2.5" fill="${p.characterLine}"/>
      <circle cx="8" cy="-58" r="2.5" fill="${p.characterLine}"/>
      <path d="M-5 -46 Q0 -42 5 -47" stroke="${p.characterLine}" stroke-width="1.8" fill="none"/>
    </g>`
  }
  return `<g transform="scale(.52)">${drawHero(kind === 'companion' ? 'cat' : kind, p)}</g>`
}

function propGroup(key, p, rand) {
  switch (key) {
    case 'lantern':
      return `<g transform="translate(0 0)">
        <path d="M-12 -95 L12 -95" stroke="${p.characterLine}" stroke-width="3"/>
        <path d="M-14 -92 L-18 -34 L18 -34 L14 -92Z" fill="${p.sun}" stroke="${p.characterLine}" stroke-width="2.5" opacity=".95"/>
        <path d="M-9 -85 L-11 -40 M9 -85 L11 -40" stroke="${p.paper}" stroke-width="2" opacity=".55"/>
        <rect x="-5" y="-102" width="10" height="9" rx="3" fill="${p.characterLine}"/>
        <circle cx="0" cy="-62" r="30" fill="${p.sun}" opacity=".16"/>
      </g>`
    case 'umbrella':
      return `<g transform="translate(0 0)">
        <path d="M-62 -63 Q0 -126 62 -63 Q30 -73 0 -62 Q-31 -73 -62 -63Z" fill="${p.hero}" stroke="${p.characterLine}" stroke-width="2.5"/>
        <path d="M0 -63 L0 2 Q0 18 16 18 Q26 18 26 8" stroke="${p.characterLine}" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M-62 -63 Q-31 -76 0 -63 Q30 -75 62 -63" fill="none" stroke="${p.paper}" stroke-width="2" opacity=".5"/>
      </g>`
    case 'kite':
      return `<g transform="translate(0 -210) rotate(-8)">
        <path d="M0 -47 L39 0 L0 48 L-39 0Z" fill="${p.accent}" stroke="${p.characterLine}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M0 -47 L0 48 M-39 0 L39 0" stroke="${p.paper}" stroke-width="2" opacity=".6"/>
        <path d="M0 48 C-3 74 12 80 4 105" stroke="${p.characterLine}" stroke-width="2" fill="none"/>
        <path d="M4 74 L16 69 L9 84 M4 94 L16 90 L9 103" fill="${p.sun}" opacity=".9"/>
      </g>`
    case 'boat':
      return `<g transform="translate(0 0)">
        <path d="M-54 0 L54 0 L37 23 L-38 23Z" fill="${p.paper}" stroke="${p.characterLine}" stroke-width="2.5"/>
        <path d="M-18 0 L0 -48 L18 0Z" fill="${p.paper}" stroke="${p.characterLine}" stroke-width="2.5"/>
        <path d="M0 -48 L0 0" stroke="${p.characterLine}" stroke-width="2"/>
      </g>`
    case 'jar':
      return `<g transform="translate(0 0)">
        <rect x="-26" y="-54" width="52" height="54" rx="14" fill="${p.skyDay[0]}" opacity=".72" stroke="${p.characterLine}" stroke-width="2.5"/>
        <rect x="-19" y="-62" width="38" height="11" rx="4" fill="${p.trunk}" stroke="${p.characterLine}" stroke-width="2"/>
        <path d="${starPath(-7, -33, 8, 3.5)}" fill="${p.sun}"/>
        <path d="${starPath(9, -22, 6, 2.8)}" fill="${p.sun}"/>
        <circle cx="0" cy="-48" r="24" fill="${p.sun}" opacity=".12"/>
      </g>`
    case 'cake':
      return `<g transform="translate(0 0)">
        <path d="M-34 -6 L-30 -40 L30 -40 L34 -6Z" fill="${p.paper}" stroke="${p.characterLine}" stroke-width="2.5"/>
        <path d="M-32 -40 Q0 -52 32 -40 Q0 -45 -32 -40Z" fill="${p.accent}"/>
        <circle cx="0" cy="-53" r="5" fill="${p.sun}"/>
        <path d="M-20 -39 L-20 -49 M20 -39 L20 -49" stroke="${p.bloom}" stroke-width="4" stroke-linecap="round"/>
      </g>`
    case 'scarf':
      return `<g transform="translate(0 0)" opacity=".95">
        <path d="M-31 -100 Q0 -88 31 -101 Q40 -87 30 -80 Q0 -72 -31 -80 Q-41 -89 -31 -100Z" fill="${p.accent}"/>
        <path d="M28 -82 L46 -35 L33 -31 L18 -78Z" fill="${p.accent}"/>
        <path d="M42 -47 L33 -31" stroke="${p.paper}" stroke-width="2" opacity=".5"/>
      </g>`
    case 'brush':
      return `<g transform="translate(0 0) rotate(-12)">
        <path d="M0 0 L0 -88" stroke="${p.trunk}" stroke-width="8" stroke-linecap="round"/>
        <path d="M-4 -88 L0 -112 L4 -88Z" fill="${p.characterLine}"/>
        <circle cx="0" cy="-114" r="3" fill="${p.accent}"/>
      </g>`
    case 'balloon':
      return `<g transform="translate(0 -190)">
        <ellipse cx="0" cy="0" rx="28" ry="35" fill="${p.accent}"/>
        <path d="M-4 34 L0 42 L4 34Z" fill="${p.accent}"/>
        <path d="M0 42 C-5 68 8 80 0 112" stroke="${p.characterLine}" stroke-width="2" fill="none"/>
        <ellipse cx="-8" cy="-9" rx="7" ry="13" fill="${p.paper}" opacity=".35" transform="rotate(-25 -8 -9)"/>
      </g>`
    case 'shell':
      return `<g transform="translate(0 0)">
        <path d="M0 0 C-29 -4 -35 -33 -17 -43 C8 -55 30 -31 20 -11 C15 -1 7 1 0 0Z" fill="${p.bloom}" stroke="${p.characterLine}" stroke-width="2.2"/>
        <path d="M0 -2 C-9 -14 -10 -27 0 -34 C10 -24 9 -12 0 -2Z" fill="${p.paper}" opacity=".45"/>
        <path d="M-2 -2 L-13 -26 M3 -2 L12 -23 M5 -2 L20 -12" stroke="${p.characterLine}" stroke-width="1.4" opacity=".45"/>
      </g>`
    case 'map':
      return `<g transform="translate(0 0) rotate(4)">
        <path d="M-43 -19 L-16 -29 L15 -18 L44 -28 L43 21 L15 30 L-15 19 L-44 28Z" fill="${p.paper}" stroke="${p.characterLine}" stroke-width="2"/>
        <path d="M-16 -29 L-15 19 M15 -18 L15 30" stroke="${p.characterLine}" stroke-width="1.3" opacity=".4"/>
        <path d="M-31 -2 Q-11 8 2 -3 T34 2" stroke="${p.accent}" stroke-width="2.2" fill="none" stroke-dasharray="5 4"/>
        <circle cx="30" cy="2" r="4" fill="${p.accent}"/>
      </g>`
    case 'parcel':
      return `<g transform="translate(0 0)">
        <rect x="-39" y="-45" width="78" height="45" rx="5" fill="${p.trunk}" stroke="${p.characterLine}" stroke-width="2.2"/>
        <path d="M-39 -45 L0 -62 L39 -45" fill="${p.accent}" opacity=".85"/>
        <path d="M0 -61 L0 0 M-39 -27 L39 -27" stroke="${p.paper}" stroke-width="4" opacity=".7"/>
      </g>`
    case 'paper':
      return `<g transform="translate(0 0) rotate(-4)">
        <rect x="-36" y="-48" width="72" height="48" rx="3" fill="${p.paper}" stroke="${p.characterLine}" stroke-width="2"/>
        <path d="M-23 -31 Q-3 -41 16 -30 M-23 -20 Q-3 -30 17 -19" stroke="${p.accent}" stroke-width="2" opacity=".7"/>
        <path d="${starPath(24, -11, 7, 3)}" fill="${p.sun}"/>
      </g>`
    case 'flowers':
      return `<g>
        ${flower(-115, 0, 1.1, p, p.bloom)}
        ${flower(96, 0, 0.9, p, p.accent)}
        ${flower(134, 6, 0.7, p, p.bloom)}
      </g>`
    case 'stream':
      return `<g>
        <path d="M-230 46 C-120 5 -52 58 28 21 C108 -17 164 24 242 0" stroke="${p.water}" stroke-width="30" fill="none" opacity=".55" stroke-linecap="round"/>
        <path d="M-210 43 C-110 14 -45 55 27 28 C105 -4 156 20 220 8" stroke="${p.paper}" stroke-width="3" fill="none" opacity=".45" stroke-dasharray="18 20"/>
      </g>`
    case 'windchime':
      return `<g transform="translate(0 -40)">
        <path d="M0 0 L0 36" stroke="${p.characterLine}" stroke-width="2"/>
        <path d="M-22 36 L22 36" stroke="${p.trunk}" stroke-width="4" stroke-linecap="round"/>
        <path d="M-14 36 L-14 67 M0 36 L0 78 M14 36 L14 59" stroke="${p.characterLine}" stroke-width="1.5"/>
        <path d="M-18 67 L-10 67 M-4 78 L4 78 M10 59 L18 59" stroke="${p.sun}" stroke-width="7" stroke-linecap="round"/>
      </g>`
    case 'hedgehog':
      return `<g transform="translate(0 0)">
        <path d="M-28 -21 L-35 -37 L-18 -34 L-15 -51 L0 -38 L11 -52 L17 -34 L35 -39 L30 -19 C21 2 -17 3 -28 -21Z" fill="${p.trunk}" stroke="${p.characterLine}" stroke-width="2"/>
        <path d="M-28 -18 Q-32 -7 -47 -10 Q-45 -21 -31 -24Z" fill="${p.paper}" stroke="${p.characterLine}" stroke-width="2"/>
        <circle cx="-38" cy="-16" r="2.2" fill="${p.characterLine}"/>
      </g>`
    case 'beetle':
      return `<g transform="translate(0 0)">
        <ellipse cx="0" cy="-10" rx="17" ry="12" fill="${p.accent}" stroke="${p.characterLine}" stroke-width="2"/>
        <circle cx="-15" cy="-12" r="7" fill="${p.characterLine}"/>
        <path d="M0 -22 L0 -5" stroke="${p.characterLine}" stroke-width="1.5"/>
        <path d="M-8 2 L-14 12 M7 2 L13 12" stroke="${p.characterLine}" stroke-width="2"/>
      </g>`
    case 'leaf':
      return `<g transform="translate(0 0) rotate(12)">
        <path d="M0 0 C-19 -13 -25 -35 0 -49 C25 -34 19 -12 0 0Z" fill="${p.foliage}" stroke="${p.characterLine}" stroke-width="1.8"/>
        <path d="M0 -2 L0 -40" stroke="${p.paper}" stroke-width="1.5" opacity=".6"/>
      </g>`
    case 'candy':
      return `<g transform="translate(0 40)">
        <path d="M-140 24 Q-80 -40 -15 5 Q47 -40 130 20" fill="none" stroke="${p.bloom}" stroke-width="26" opacity=".55" stroke-linecap="round"/>
      </g>`
    case 'rainbow':
      return `<g opacity=".55"><path d="M-220 20 Q0 -180 220 20" fill="none" stroke="${p.accent}" stroke-width="12"/><path d="M-196 20 Q0 -152 196 20" fill="none" stroke="${p.sun}" stroke-width="10"/><path d="M-169 20 Q0 -123 169 20" fill="none" stroke="${p.foliage}" stroke-width="9"/></g>`
    case 'rain':
      return `<g opacity=".55" stroke="${p.paper}" stroke-width="2">${Array.from({ length: 16 }, (_, i) => {
        const x = -240 + i * 31 + rand() * 8
        const y = -140 + (i % 4) * 18
        return `<path d="M${x} ${y} l-5 18"/>`
      }).join('')}</g>`
    case 'sun':
      return ''
    case 'cloud':
    case 'clouds':
      return ''
    case 'moon':
    case 'stars':
      return ''
    default:
      return ''
  }
}

function settingBackdrop(setting, time, p, rand) {
  const isNight = time === 'night'
  if (setting === 'ocean') {
    return `<g>
      <path d="M-40 560 Q120 524 280 556 T600 548 T860 566 L860 760 L-40 760Z" fill="${p.water}" opacity=".62"/>
      <path d="M-40 620 Q100 584 245 617 T570 610 T860 628 L860 760 L-40 760Z" fill="${p.water}" opacity=".55"/>
      <path d="M-30 683 Q80 660 180 681 T400 678 T640 690 T830 675" stroke="${p.paper}" stroke-width="4" fill="none" opacity=".38" stroke-dasharray="24 26"/>
      <path d="M610 474 L646 356 L682 474Z" fill="${p.paper}" stroke="${p.characterLine}" stroke-width="3"/>
      <path d="M632 400 L660 400 L666 420 L626 420Z" fill="${p.sun}" opacity=".85"/>
      <path d="M646 355 L646 344" stroke="${p.characterLine}" stroke-width="3"/>
      <path d="M-10 746 Q120 724 246 744 T520 742 T810 744" stroke="${p.foliage}" stroke-width="10" fill="none" opacity=".45"/>
    </g>`
  }
  if (setting === 'space') {
    return `<g>
      <circle cx="642" cy="258" r="107" fill="${p.accent}" opacity=".45"/>
      <circle cx="642" cy="258" r="97" fill="${p.accent}" opacity=".65"/>
      <ellipse cx="642" cy="260" rx="146" ry="27" fill="none" stroke="${p.sun}" stroke-width="3" opacity=".55" transform="rotate(-16 642 260)"/>
      <circle cx="162" cy="286" r="42" fill="${p.companion}" opacity=".65"/>
      <circle cx="142" cy="270" r="11" fill="${p.paper}" opacity=".18"/>
      <path d="M-20 700 Q120 622 280 676 T620 650 T860 690 L860 800 L-20 800Z" fill="${p.hill1}" opacity=".7"/>
      <path d="M-20 746 Q160 696 330 732 T860 728 L860 820 L-20 820Z" fill="${p.ground}" opacity=".7"/>
      ${Array.from({ length: 12 }, () => {
        const x = 40 + rand() * 720
        const y = 100 + rand() * 420
        return `<path d="${starPath(x, y, 4 + rand() * 4, 1.5)}" fill="${p.sun}" opacity="${0.35 + rand() * 0.5}"/>`
      }).join('')}
    </g>`
  }
  if (setting === 'sky') {
    return `<g>
      ${cloud(120, 560, 1.4, p.paper, 0.88)}
      ${cloud(620, 600, 1.7, p.paper, 0.9)}
      ${cloud(330, 660, 2.2, p.paper, 0.95)}
      <path d="M-20 650 Q120 600 270 646 T600 640 T860 656 L860 800 L-20 800Z" fill="${p.paper}" opacity=".55"/>
      <path d="M470 662 Q510 580 570 662Z" fill="${p.foliage}" opacity=".8"/>
      <path d="M-80 720 Q80 640 220 718" fill="none" stroke="${p.paper}" stroke-width="32" opacity=".42" stroke-linecap="round"/>
      <path d="M620 730 Q730 660 860 718" fill="none" stroke="${p.paper}" stroke-width="38" opacity=".45" stroke-linecap="round"/>
    </g>`
  }
  if (setting === 'forest') {
    return `<g>
      ${tree(104, 748, 1.18, p, 0)}
      ${tree(226, 760, 0.82, p, 1)}
      ${tree(672, 748, 1.28, p, 0)}
      ${tree(764, 762, 0.8, p, 1)}
      <path d="M-40 700 Q150 656 338 702 T760 698 L860 760 L-40 760Z" fill="${p.hill2}" opacity=".55"/>
      <path d="M-20 748 Q130 720 280 748 T600 746 T820 754 L820 820 L-20 820Z" fill="${p.ground}" opacity=".8"/>
      <path d="M100 794 Q160 756 235 794" fill="none" stroke="${p.trunk}" stroke-width="2" opacity=".32"/>
      ${isNight ? `<g opacity=".85">${Array.from({ length: 9 }, () => {
        const x = 70 + rand() * 660
        const y = 300 + rand() * 280
        return `<circle cx="${x}" cy="${y}" r="3" fill="${p.sun}"/><circle cx="${x}" cy="${y}" r="9" fill="${p.sun}" opacity=".14"/>`
      }).join('')}</g>` : ''}
    </g>`
  }
  if (setting === 'mountain') {
    return `<g>
      <path d="M-60 690 L150 360 L330 620 L460 290 L660 590 L780 410 L880 700Z" fill="${p.hill1}" opacity=".75"/>
      <path d="M450 290 L500 380 L470 390 L440 360 L410 392 L390 380Z" fill="${p.paper}" opacity=".8"/>
      <path d="M150 360 L194 430 L166 438 L144 414 L120 442 L105 430Z" fill="${p.paper}" opacity=".7"/>
      <path d="M-20 700 Q180 660 360 700 T760 698 L860 820 L-20 820Z" fill="${p.ground}" opacity=".82"/>
      ${tree(90, 756, 0.7, p, 0)}
      ${tree(730, 754, 0.65, p, 1)}
    </g>`
  }
  if (setting === 'city') {
    return `<g>
      <path d="M-20 720 L-20 520 L55 520 L55 474 L120 474 L120 550 L190 550 L190 430 L260 430 L260 584 L340 584 L340 490 L415 490 L415 534 L500 534 L500 420 L570 420 L570 560 L650 560 L650 470 L720 470 L720 530 L820 530 L820 720Z" fill="${p.hill1}" opacity=".82"/>
      ${Array.from({ length: 26 }, (_, i) => {
        const x = -4 + (i % 10) * 79 + rand() * 10
        const y = 490 + Math.floor(i / 10) * 66 + rand() * 18
        return `<rect x="${x}" y="${y}" width="11" height="15" rx="2" fill="${p.sun}" opacity="${0.35 + rand() * 0.55}"/>`
      }).join('')}
      <path d="M-20 718 Q180 690 380 718 T820 712 L820 820 L-20 820Z" fill="${p.ground}" opacity=".9"/>
      <path d="M-10 790 Q200 748 410 790 T820 786" stroke="${p.paper}" stroke-width="10" fill="none" opacity=".32"/>
    </g>`
  }
  if (setting === 'garden' || setting === 'home') {
    return `<g>
      <path d="M-40 624 Q120 578 300 620 T620 614 T880 638 L880 790 L-40 790Z" fill="${p.hill2}" opacity=".7"/>
      <path d="M-40 646 Q120 602 300 640 T620 636 T880 656 L880 790 L-40 790Z" fill="${p.hill2}" opacity=".45"/>
      <path d="M-30 706 Q130 670 300 700 T620 696 T850 712 L850 820 L-30 820Z" fill="${p.ground}" opacity=".9"/>
      <g opacity=".48" stroke="${p.trunk}" stroke-width="4" stroke-linecap="round">
        <path d="M-8 664 L-8 720 M22 660 L22 716 M52 666 L52 718 M82 660 L82 716 M112 666 L112 716"/>
        <path d="M-12 678 L116 674 M-12 698 L116 694"/>
      </g>
      ${setting === 'home' ? house(605, 724, 1.05, p, isNight) : ''}
      ${setting === 'garden' ? house(105, 680, 0.7, p, isNight) : ''}
      ${tree(170, 744, 0.8, p, 0)}
      ${setting === 'home' ? tree(755, 744, 0.85, p, 1) : tree(730, 748, 0.9, p, 1)}
      <g>
        <path d="M276 714 Q390 742 502 781 L470 812 Q360 766 248 748Z" fill="${p.hill3}" opacity=".72"/>
        <path d="M290 724 Q360 746 430 770" stroke="${p.paper}" stroke-width="2" fill="none" opacity=".35" stroke-dasharray="10 12"/>
        <ellipse cx="310" cy="744" rx="16" ry="5" fill="${p.paper}" opacity=".45"/>
        <ellipse cx="352" cy="756" rx="13" ry="4" fill="${p.paper}" opacity=".38"/>
        <ellipse cx="394" cy="770" rx="18" ry="5" fill="${p.paper}" opacity=".4"/>
      </g>
      <g fill="${p.foliage}" opacity=".8">
        <circle cx="62" cy="720" r="25"/><circle cx="88" cy="713" r="20"/><circle cx="42" cy="730" r="18"/>
        <circle cx="718" cy="714" r="20" fill="${p.foliage2}"/><circle cx="744" cy="720" r="24" fill="${p.foliage2}"/>
      </g>
      ${isNight ? `<g>${Array.from({ length: 9 }, () => {
        const x = 100 + rand() * 580
        const y = 360 + rand() * 260
        return `<circle cx="${x}" cy="${y}" r="3.2" fill="${p.sun}"/><circle cx="${x}" cy="${y}" r="11" fill="${p.sun}" opacity=".13"/>`
      }).join('')}</g>` : `<g fill="none" stroke="${p.characterLine}" stroke-width="2" opacity=".22" stroke-linecap="round">
        <path d="M116 302 Q123 295 131 302 Q138 295 146 302"/>
        <path d="M164 326 Q170 320 177 326 Q184 320 191 326"/>
      </g>`}
    </g>`
  }
  return ''
}

function buildSky(scene, p, rand, uid) {
  const time = scene.time || 'day'
  const colors = time === 'night' ? p.skyNight : time === 'dusk' ? p.skyDusk : p.skyDay
  const isSpace = scene.setting === 'space'
  const skyColors = isSpace ? ['#0c1730', '#28365c'] : colors
  let out = `<rect width="800" height="1000" fill="url(#${uid}-sky)"/>`
  out += `<rect width="800" height="1000" fill="url(#${uid}-paperTexture)" opacity="${p.grain}" style="mix-blend-mode:multiply"/>`
  if (scene.setting !== 'space' && scene.time !== 'night') {
    const sunX = scene.composition === 1 ? 176 : 640
    const sunY = scene.time === 'dusk' ? 390 : 186
    out += `<circle cx="${sunX}" cy="${sunY}" r="118" fill="${p.sun}" opacity=".07"/>`
    out += `<circle cx="${sunX}" cy="${sunY}" r="72" fill="${p.sun}" opacity=".18"/>`
    out += `<circle cx="${sunX}" cy="${sunY}" r="45" fill="${p.sun}" opacity=".95"/>`
    out += `<circle cx="${sunX - 12}" cy="${sunY - 9}" r="11" fill="${p.paper}" opacity=".22"/>`
    out += `<g stroke="${p.paper}" stroke-width="2" opacity=".12" stroke-linecap="round">
      <path d="M${sunX - 4} ${sunY + 62} L${sunX - 26} ${sunY + 152}"/>
      <path d="M${sunX + 38} ${sunY + 52} L${sunX + 86} ${sunY + 132}"/>
      <path d="M${sunX - 48} ${sunY + 42} L${sunX - 104} ${sunY + 112}"/>
    </g>`
  }
  if (scene.time === 'night' || isSpace) {
    const moonX = scene.composition === 1 ? 200 : 624
    const moonY = 184
    const moonDim = Boolean(scene.moonDim)
    out += `<circle cx="${moonX}" cy="${moonY}" r="91" fill="${p.moon}" opacity="${moonDim ? '.04' : '.1'}"/>`
    out += `<circle cx="${moonX}" cy="${moonY}" r="59" fill="${p.moon}" opacity="${moonDim ? '.34' : '.96'}"/>`
    if (moonDim) {
      out += `<circle cx="${moonX}" cy="${moonY}" r="59" fill="${p.skyNight[1]}" opacity=".38"/>`
    }
    out += `<circle cx="${moonX - 18}" cy="${moonY - 14}" r="10" fill="${p.characterLine}" opacity=".08"/>`
    out += `<circle cx="${moonX + 17}" cy="${moonY + 13}" r="14" fill="${p.characterLine}" opacity=".06"/>`
    out += `<circle cx="${moonX + 8}" cy="${moonY - 24}" r="6" fill="${p.characterLine}" opacity=".07"/>`
  }
  const starCount = isSpace ? 36 : scene.time === 'night' ? 26 : scene.time === 'dusk' ? 8 : 2
  for (let i = 0; i < starCount; i += 1) {
    const x = 30 + rand() * 740
    const y = 50 + rand() * 480
    const r = 1.2 + rand() * 2.8
    out += `<path d="${starPath(x, y, r * 2.8, r)}" fill="${p.sun}" opacity="${0.28 + rand() * 0.58}"/>`
  }
  const cloudOpacity = scene.time === 'night' ? 0.22 : 0.62
  out += cloud(132, 306, 0.9, p.cloud, cloudOpacity)
  out += cloud(676, 358, 1.2, p.cloud, cloudOpacity * 0.8)
  if (scene.setting === 'sky') {
    out += cloud(390, 490, 1.4, p.cloud, cloudOpacity)
  }
  return out
}

export function renderIllustration(scene = {}, styleId = 'watercolor', options = {}) {
  const style = getStyle(styleId)
  const p = {
    ...style,
    hero: options.heroColor || scene.heroColor || style.hero,
    companion: options.companionColor || scene.companionColor || style.companion,
  }
  const seed = Number(options.seed ?? scene.artSeed ?? 1) >>> 0
  const rand = rng(seed || 1)
  const uid = `il${(seed % 100000).toString(36)}${styleId.slice(0, 2)}`
  const composed = { ...scene, ...options.scene }
  const time = composed.time || 'day'
  const setting = composed.setting || 'garden'
  const composition = composed.composition ?? 0
  const heroKind = composed.heroKind || options.heroKind || 'child'
  const companionKind = composed.companionKind || options.companionKind || 'cat'
  const showCompanion = composed.companion !== false

  const isCover = Boolean(options.cover)
  const rig = isCover
    ? { x: 362, y: 812, scale: 1.46 }
    : [
        { x: 304, y: 748, scale: 1 },
        { x: 512, y: 754, scale: 1.02 },
        { x: 395, y: 760, scale: 0.82 },
        { x: 420, y: 770, scale: 1.22 },
      ][composition % 4]

  const companionRig = isCover
    ? { x: 548, y: 818, scale: 0.98 }
    : [
        { x: rig.x + 116, y: rig.y + 2, scale: 0.72 },
        { x: rig.x - 122, y: rig.y + 4, scale: 0.7 },
        { x: rig.x + 94, y: rig.y + 5, scale: 0.6 },
        { x: rig.x + 140, y: rig.y + 10, scale: 0.72 },
      ][composition % 4]

  const skyBg = time === 'night' ? p.skyNight : time === 'dusk' ? p.skyDusk : p.skyDay
  const skyTop = setting === 'space' ? '#0b1630' : skyBg[0]
  const skyBottom = setting === 'space' ? '#263657' : skyBg[1]

  const props = new Set(composed.props || [])
  const hasMoonProp = props.has('moon')
  const groundY = setting === 'sky' ? 748 : 744

  let body = buildSky({ ...composed, time, setting }, p, rand, uid)

  if (time === 'night') {
    body += `<rect width="800" height="1000" fill="url(#${uid}-nightHaze)" opacity=".6"/>`
  }

  body += settingBackdrop(setting, time, p, rand)

  if (hasMoonProp && time !== 'night') {
    body += `<circle cx="630" cy="180" r="48" fill="${p.moon}" opacity=".9"/>`
  }

  // Hills in front of backdrop
  if (!['ocean', 'space', 'sky', 'city'].includes(setting)) {
    body += `<path d="M-20 780 Q100 726 232 764 T500 762 T820 774 L820 900 L-20 900Z" fill="${p.ground}" opacity=".36"/>`
  }

  // Props that belong behind the character
  const behindProps = ['stream', 'flowers', 'candy', 'rainbow', 'rain', 'parcel', 'hedgehog', 'beetle']
  behindProps.forEach((key) => {
    if (props.has(key)) {
      body += `<g transform="translate(${rig.x} ${rig.y})">${propGroup(key, p, rand)}</g>`
    }
  })

  const flip = composition === 1 ? -1 : 1
  body += `<g transform="translate(${rig.x} ${rig.y}) scale(${rig.scale * flip} ${rig.scale})">${drawHero(heroKind, p)}</g>`

  // Scarf sits on top of the hero for extra colour
  if (props.has('scarf') && heroKind === 'child') {
    body += `<g transform="translate(${rig.x} ${rig.y}) scale(${rig.scale * flip} ${rig.scale})" opacity=".9">
      <path d="M-30 -96 Q0 -85 31 -97 L29 -89 Q0 -78 -30 -88Z" fill="${p.accent}"/>
      <path d="M28 -91 L45 -48 L32 -44 L17 -87Z" fill="${p.accent}"/>
    </g>`
  }

  if (showCompanion) {
    const cFlip = composition === 1 ? 1 : -1
    body += `<g transform="translate(${companionRig.x} ${companionRig.y}) scale(${companionRig.scale * cFlip} ${companionRig.scale})">${drawCompanion(companionKind, p)}</g>`
  }

  // Foreground hand props
  const frontProps = ['lantern', 'umbrella', 'boat', 'jar', 'cake', 'map', 'paper', 'shell', 'brush', 'windchime', 'leaf', 'kite', 'balloon']
  frontProps.forEach((key) => {
    if (!props.has(key)) return
    if (key === 'kite' || key === 'balloon') {
      body += `<g transform="translate(${rig.x + 28} ${rig.y - 20}) scale(.88)">${propGroup(key, p, rand)}</g>`
      return
    }
    if (key === 'windchime') {
      body += `<g transform="translate(${setting === 'forest' ? 110 : 640} ${groundY - 270})">${propGroup(key, p, rand)}</g>`
      return
    }
    body += `<g transform="translate(${rig.x + (composition === 1 ? 92 : -92)} ${rig.y - 6}) scale(.72)">${propGroup(key, p, rand)}</g>`
  })

  // Foreground flowers and grass
  body += grassTufts(groundY + 18, p, rand)
  body += flower(84, groundY + 14, 0.9, p, p.bloom)
  body += flower(724, groundY + 16, 0.8, p, p.accent)
  if (setting !== 'space') {
    body += flower(186, groundY + 22, 0.6, p, p.bloom)
  }

  if (isCover) {
    body += `<g opacity=".9">
      <path d="M-18 126 C72 142 132 190 172 264" stroke="${p.trunk}" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M42 142 C58 116 84 108 104 116 M94 166 C120 142 144 146 158 160" stroke="${p.trunk}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <g fill="${p.foliage}">
        <ellipse cx="58" cy="122" rx="30" ry="13" transform="rotate(-28 58 122)"/>
        <ellipse cx="110" cy="118" rx="34" ry="14" transform="rotate(14 110 118)"/>
        <ellipse cx="150" cy="150" rx="31" ry="12" transform="rotate(26 150 150)"/>
        <ellipse cx="184" cy="198" rx="28" ry="11" transform="rotate(35 184 198)"/>
        <ellipse cx="24" cy="158" rx="26" ry="11" transform="rotate(-8 24 158)"/>
      </g>
      <g fill="${p.foliage2}" opacity=".75">
        <ellipse cx="72" cy="110" rx="18" ry="8" transform="rotate(-28 72 110)"/>
        <ellipse cx="126" cy="136" rx="20" ry="8" transform="rotate(8 126 136)"/>
        <ellipse cx="164" cy="176" rx="17" ry="7" transform="rotate(30 164 176)"/>
      </g>
      <g fill="${p.bloom}" opacity=".8">
        <circle cx="103" cy="102" r="5"/><circle cx="146" cy="142" r="4"/><circle cx="31" cy="150" r="4"/>
      </g>
    </g>`
  }

  if (styleId === 'crayon') {
    body += `<g opacity=".18" stroke="${p.characterLine}" stroke-width="2" fill="none">
      <path d="M40 320 Q180 300 310 318" stroke-dasharray="7 9"/>
      <path d="M470 250 Q600 232 748 260" stroke-dasharray="5 10"/>
      <path d="M70 650 Q150 632 216 650" stroke-dasharray="4 8"/>
    </g>`
  }
  if (styleId === 'papercut') {
    body += `<path d="M20 20 L780 20 L780 980 L20 980Z" fill="none" stroke="${p.paper}" stroke-width="13" opacity=".45"/>`
  }
  if (styleId === 'dream') {
    body += `<rect width="800" height="1000" fill="url(#${uid}-nightHaze)" opacity=".35"/>`
  }
  if (styleId === 'pencil') {
    body += `<g opacity=".13" stroke="${p.characterLine}" stroke-width="1.2" fill="none">
      <path d="M26 430 L195 248 M60 470 L230 288 M594 344 L760 176 M630 382 L790 220" stroke-dasharray="2 7"/>
      <path d="M32 930 Q210 902 398 930 T776 924" stroke-dasharray="3 8"/>
    </g>`
    body += `<rect x="8" y="8" width="784" height="984" fill="none" stroke="${p.paper}" stroke-width="16" opacity=".4"/>`
  }
  if (styleId === 'collage') {
    body += `<g opacity=".7">
      <path d="M-8 88 L216 24 L238 58 L16 126Z" fill="${p.sun}" opacity=".35"/>
      <path d="M604 -8 L810 46 L798 84 L590 32Z" fill="${p.accent}" opacity=".22"/>
      <path d="M-12 910 L152 864 L166 902 L4 948Z" fill="${p.foliage}" opacity=".28"/>
      <path d="M668 944 L824 900 L836 936 L680 980Z" fill="${p.paper}" opacity=".75"/>
      <path d="M34 34 L766 34 L766 966 L34 966Z" fill="none" stroke="${p.paper}" stroke-width="8" opacity=".55" stroke-dasharray="34 8 4 8"/>
    </g>`
  }
  if (styleId === 'ink') {
    body += `<g opacity=".28" filter="url(#${uid}-soft)">
      <ellipse cx="104" cy="382" rx="116" ry="72" fill="${p.characterLine}" opacity=".25"/>
      <ellipse cx="690" cy="586" rx="148" ry="54" fill="${p.characterLine}" opacity=".18"/>
      <ellipse cx="418" cy="826" rx="250" ry="26" fill="${p.characterLine}" opacity=".14"/>
    </g>
    <g transform="translate(710 912) rotate(-3)">
      <rect width="48" height="48" rx="4" fill="${p.accent}" opacity=".9"/>
      <path d="M13 12 L35 12 M13 19 L35 19 M13 27 L28 27 M13 35 L35 35" stroke="${p.paper}" stroke-width="2" opacity=".8"/>
    </g>`
  }
  if (styleId === 'porcelain') {
    body += `<g opacity=".55" stroke="${p.accent}" fill="none">
      <path d="M28 54 Q70 20 112 54 T196 54 M604 54 Q646 20 688 54 T772 54" stroke-width="2"/>
      <path d="M28 946 Q70 912 112 946 T196 946 M604 946 Q646 912 688 946 T772 946" stroke-width="2"/>
      <circle cx="60" cy="76" r="7"/><circle cx="740" cy="76" r="7"/>
      <circle cx="60" cy="924" r="7"/><circle cx="740" cy="924" r="7"/>
    </g>
    <rect x="14" y="14" width="772" height="972" rx="4" fill="none" stroke="${p.accent}" stroke-width="2" opacity=".35"/>`
  }
  if (styleId === 'nianhua') {
    body += `<g opacity=".82" fill="${p.sun}">
      <circle cx="48" cy="48" r="7"/><circle cx="76" cy="48" r="4"/><circle cx="48" cy="76" r="4"/>
      <circle cx="752" cy="48" r="7"/><circle cx="724" cy="48" r="4"/><circle cx="752" cy="76" r="4"/>
      <circle cx="48" cy="952" r="7"/><circle cx="76" cy="952" r="4"/><circle cx="48" cy="924" r="4"/>
      <circle cx="752" cy="952" r="7"/><circle cx="724" cy="952" r="4"/><circle cx="752" cy="924" r="4"/>
    </g>
    <path d="M18 18 L782 18 L782 982 L18 982Z" fill="none" stroke="${p.accent}" stroke-width="4" opacity=".45"/>`
  }
  if (styleId === 'shadow') {
    body += `<rect width="800" height="1000" fill="${p.skyNight[0]}" opacity=".12"/>
    <g opacity=".65" fill="none" stroke="${p.sun}">
      <path d="M20 20 L780 20 L780 980 L20 980Z" stroke-width="1.5"/>
      <path d="M34 40 L766 40 M34 960 L766 960" stroke-width="3" opacity=".45"/>
      <circle cx="400" cy="500" r="372" stroke-width="1" stroke-dasharray="2 12" opacity=".35"/>
    </g>`
  }

  body += `<rect width="800" height="1000" fill="url(#${uid}-vignette)"/>`
  body += `<rect width="800" height="1000" filter="url(#${uid}-grain)" opacity=".2" style="mix-blend-mode:multiply"/>`
  body += `<rect x="18" y="18" width="764" height="964" rx="5" fill="none" stroke="${p.accent}" stroke-width="1.4" opacity=".28"/>`

  const defs = `<defs>
    <linearGradient id="${uid}-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${skyTop}"/>
      <stop offset="1" stop-color="${skyBottom}"/>
    </linearGradient>
    <radialGradient id="${uid}-nightHaze" cx="50%" cy="18%" r="75%">
      <stop offset="0" stop-color="${p.moon}" stop-opacity=".22"/>
      <stop offset="1" stop-color="${p.skyNight[0]}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${uid}-vignette" cx="50%" cy="44%" r="76%">
      <stop offset=".62" stop-color="${p.shadow}" stop-opacity="0"/>
      <stop offset="1" stop-color="${p.shadow}" stop-opacity=".26"/>
    </radialGradient>
    <filter id="${uid}-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".82" numOctaves="3" stitchTiles="stitch" result="noise"/>
      <feColorMatrix in="noise" type="saturate" values="0"/>
    </filter>
    <filter id="${uid}-soft" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="7"/>
    </filter>
    <filter id="${uid}-glow" x="-80%" y="-80%" width="260%" height="260%">
      <feGaussianBlur stdDeviation="13" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <pattern id="${uid}-paperTexture" width="47" height="47" patternUnits="userSpaceOnUse">
      <circle cx="7" cy="9" r=".9" fill="${p.outline}" opacity=".22"/>
      <circle cx="31" cy="25" r=".65" fill="${p.outline}" opacity=".18"/>
      <path d="M2 39 Q11 36 18 40" stroke="${p.outline}" stroke-width=".5" fill="none" opacity=".12"/>
    </pattern>
  </defs>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" role="img" aria-label="${escapeXml(options.alt || '绘本插画')}" preserveAspectRatio="xMidYMid slice">
    ${defs}
    ${body}
  </svg>`
}

export function renderStylePreview(styleId, seed = 42) {
  const previews = {
    dream: { setting: 'garden', time: 'night', props: ['stars', 'moon'] },
    shadow: { setting: 'forest', time: 'night', props: ['lantern', 'stars'] },
    gouache: { setting: 'mountain', time: 'dusk', props: ['lantern'] },
    ink: { setting: 'mountain', time: 'dusk', props: ['clouds'] },
    porcelain: { setting: 'garden', time: 'day', props: ['flowers', 'clouds'] },
    nianhua: { setting: 'home', time: 'day', props: ['lantern', 'flowers'] },
    pencil: { setting: 'garden', time: 'day', props: ['flowers', 'kite'] },
    collage: { setting: 'garden', time: 'day', props: ['flowers', 'stream'] },
  }
  const preview = previews[styleId] || { setting: 'garden', time: 'day', props: ['flowers', 'kite'] }
  return renderIllustration(
    {
      ...preview,
      composition: 1,
      companion: true,
    },
    styleId,
    { seed, heroKind: 'child', companionKind: 'rabbit', alt: '画风预览' },
  )
}

export function svgToDataUri(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
