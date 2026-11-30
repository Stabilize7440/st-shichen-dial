// Pigments around the day: sky, horizon, far peaks, ridges, dark ink, river, reflected light, sun.
const washes = [
    [0,    '192c48 8195a2 5a7187 3b536c 1a3044 304c60 deeadf f3dec3'],
    [255,  '3c3c61 b7a4ad 958c9f 6b657c 354153 696f85 e4c7c5 f6b3a1'],
    [370,  'd7a5a5 ffe6b5 c1ada1 849695 3e6162 95afab fff0c7 ffad78'],
    [490,  '9dbec1 f5e9c7 acc5b9 799d96 38635e 92b5a9 fff1cd ffde9e'],
    [735,  '68a3b7 e8edda 9abbba 649199 355f65 7baaa9 fff6d6 fff0bc'],
    [960,  '94aeb6 f7dcaf c0bcae 899d94 48645e 9bb3a4 ffeac0 ffdd9e'],
    [1080, 'b17f91 ffc489 c99689 967c83 535362 b1948b ffd19d ff965f'],
    [1170, '555878 e6ab99 ac909e 766f8b 38475e 7a798d f3c0a1 f5a17b'],
    [1290, '293c59 96a6b4 73859a 4c647c 23394d 425b70 dce4d8 f3dec3'],
].map(([minute, row]) => [minute, row.split(' ').map(hex => parseInt(hex, 16))]);

const clamp = x => Math.max(0, Math.min(1, x));
function ease(x) {
    x = clamp(x);
    return x * x * (3 - 2 * x);
}

function mix(a, b, t) {
    return '#' + [16, 8, 0].map(shift => {
        const start = (a >> shift) & 255, end = (b >> shift) & 255;
        return Math.round(start + (end - start) * t).toString(16).padStart(2, '0');
    }).join('');
}

const titles = [[0, '星河泊舟'], [270, '烟汀初照'], [420, '山岚新霁'], [600, '江亭晴望'],
    [900, '云渡青山'], [1005, '落照渔舟'], [1140, '暮浦渔灯'], [1260, '星河泊舟']];

export function sampleScenery(stamp) {
    // A range without a quarter uses its midpoint: 子 = 00:00, 丑 = 02:00, etc.
    const raw = Number.isFinite(stamp?.minute) ? stamp.minute : Number.isInteger(stamp?.index) ? stamp.index * 120 : 0;
    const minute = ((raw % 1440) + 1440) % 1440;
    const i = washes.findLastIndex(([at]) => at <= minute);
    const [at, from] = washes[i], [next, to] = washes[i + 1] ?? [1440, washes[0][1]];
    const t = ease((minute - at) / (next - at));
    const colors = from.map((color, k) => mix(color, to[k], t));
    const daylight = ease((minute - 265) / 120) * ease((1185 - minute) / 140);
    const dawnMist = Math.exp(-(((minute - 369) / 114) ** 2));
    const duskMist = Math.exp(-(((minute - 1110) / 94) ** 2));
    const sunArc = clamp((minute - 275) / 900);
    const moonArc = clamp(((minute + 1440 - 1080) % 1440) / 745);
    const sun = { x: 34 + 84 * sunArc, y: 115 - 90 * Math.sin(Math.PI * sunArc), opacity: ease((minute - 275) / 62) * ease((1175 - minute) / 58) };
    const moon = { x: 30 + 85 * moonArc, y: 109 - 82 * Math.sin(Math.PI * moonArc), opacity: ease(moonArc / .13) * ease((1 - moonArc) / .15) };
    return { minute, name: titles.findLast(([at]) => at <= minute)[1], colors, daylight, sun, moon,
        stars: (1 - daylight) ** 2, mist: .18 + .62 * dawnMist + .28 * duskMist };
}

function sceneAttributes(s) {
    const [sky, horizon, peak, ridge, ink, river, light, solar] = s.colors;
    const stop = color => ({ 'stop-color': color });
    const pose = (x, y, opacity) => ({ transform: `translate(${x.toFixed(2)} ${y.toFixed(2)})`, opacity: opacity.toFixed(3) });
    return {
        sky: stop(sky), horizon: stop(horizon), peak: stop(peak), ridge: stop(ridge), ink: stop(ink),
        river: stop(river), light: stop(light), solar: stop(solar), stars: { opacity: s.stars.toFixed(3) },
        sun: pose(s.sun.x, s.sun.y, s.sun.opacity), moon: pose(s.moon.x, s.moon.y, s.moon.opacity),
        glint: pose(s.sun.x, 143, s.sun.opacity * .84), silver: pose(s.moon.x, 143, s.moon.opacity * .75),
        haze: pose((s.mist - .3) * 9, 0, s.mist), clouds: { opacity: (.18 + .43 * s.daylight).toFixed(3) },
        birds: { opacity: (.12 + .78 * s.daylight).toFixed(3) }, lamp: { opacity: (1 - s.daylight).toFixed(3) },
    };
}

let nextScene = 0;
export function sceneryMarkup() {
    // SVG paint servers live in the document ID space, even when used by an inline SVG.
    const id = `x-land-${++nextScene}-`;
    const initial = sceneAttributes(sampleScenery({ minute: 370 }));
    const bind = key => `data-land="${key}" ` + Object.entries(initial[key]).map(([k, v]) => `${k}="${v}"`).join(' ');
    const grad = (name, a, b) => `<linearGradient id="${id}${name}" x2="0" y2="1"><stop ${bind(a)}/><stop offset="1" ${bind(b)}/></linearGradient>`;
    const stars = [[10,22,.55],[21,42,.8],[33,29,.55],[43,10,.7],[50,40,.5],[61,16,.75],[72,49,.7],[88,11,.6],[103,32,1],[109,54,.55],[130,19,.85],[145,8,.6],[156,43,.7],[186,19,.6],[200,54,.8],[210,33,.6],[238,16,.7],[253,41,.55],[294,26,.7],[316,12,1],[343,35,.75]];
    return `<svg class="st-shichen__landscape" viewBox="0 0 360 216" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
      <defs>
        ${grad('sky', 'sky', 'horizon')}${grad('distance', 'peak', 'horizon')}${grad('ridge', 'ridge', 'peak')}${grad('bluff', 'ink', 'ridge')}${grad('water', 'horizon', 'river')}${grad('sun', 'light', 'solar')}
        <radialGradient id="${id}aureole"><stop ${bind('light')} stop-opacity=".75"/><stop offset=".4" ${bind('light')} stop-opacity=".28"/><stop offset="1" ${bind('light')} stop-opacity="0"/></radialGradient>
        <linearGradient id="${id}mist"><stop ${bind('horizon')} stop-opacity="0"/><stop offset=".36" ${bind('horizon')}/><stop offset=".69" ${bind('horizon')} stop-opacity=".8"/><stop offset="1" ${bind('horizon')} stop-opacity="0"/></linearGradient>
        <linearGradient id="${id}veil" x2="0" y2="1"><stop stop-color="#203941" stop-opacity="0"/><stop offset="1" stop-color="#132b32" stop-opacity=".46"/></linearGradient>
        <filter id="${id}soft" x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation="1.2 .85"/></filter>
        <path id="${id}spine" d="M-5 108 7 99 15 101Q20 99 26 92L32 95 35 96Q41 94 49 84L54 85 57 84 61 79 64 78 69 80Q73 87 80 91L83 91 91 97 101 92 107 93 113 89 117 84 125 87Q131 84 140 75L147 79 150 78 155 73 160 80 163 81 168 87 180 92Q185 91 192 84L201 88 216 77 225 81 233 75 243 80 251 75 256 68 260 64 269 69 276 65Q281 76 291 84L300 87 311 77 321 81 335 70 342 76 347 78 365 72V144H-5Z"/>
        <path id="${id}hills" d="M-5 100 3 96 13 101 24 106 32 105Q40 108 46 115L57 120 63 119 70 122 80 116 86 117 96 109 99 109 108 98 114 100 124 92 129 84 133 87 138 82 144 87 153 94 163 109 169 108 181 116 194 112 200 105 209 108 216 102 223 103 235 87 242 90 253 82 264 89 273 97 282 96 295 111 306 109 315 115 329 101 338 103 349 93 365 99V144H-5Z"/>
        <path id="${id}ripples" d="M-3 1q4 .4 7 0m-10 2q5-.4 10-.1m-6 2.2 8-.1m-15 2.1 9 .2m-3.5 2.4q6.2-.4 12 .1m-16 3.1q5.8.4 12.8 0m-18.5 4.1 8.1-.3m5.4.4 4.2-.1m-10.5 4.1q7.6-.5 14.4-.1m-20.8 4.6 6.7-.1m4.3.5 5-.2m-13.1 5.5q6.8-.4 13.7-.3m-19 7 9.6-.3m4.9.3 3.3-.1m-6.6 7.1 8.9-.2" fill="none" stroke-linecap="round"/>
      </defs>
      <rect width="360" height="146" fill="url(#${id}sky)"/>
      <g ${bind('stars')} fill="#f4ecce">${stars.map(([x,y,r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}
        <path d="m37 18 .5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5Zm81 20 .5 1 1 .5-1 .5-.5 1-.5-1-1-.5 1-.5Z"/>
      </g>
      <g ${bind('sun')}><ellipse rx="55" ry="45" fill="url(#${id}aureole)"/><circle r="9.4" fill="url(#${id}sun)" stroke="#fff0c7" stroke-opacity=".55" stroke-width=".55"/></g>
      <g ${bind('moon')}><circle r="22" fill="url(#${id}aureole)" opacity=".55"/><path d="M3-9A9.5 9.5 0 1 0 9 6 10.4 10.4 0 0 1 3-9Z" fill="#f9eccc"/></g>
      <g ${bind('clouds')} fill="url(#${id}mist)">
        <path d="M-21 50Q3 48 15 45T45 43Q54 44 70 41T106 40Q82 42 72 45T43 47Q33 46 22 49T-21 50Z"/>
        <path d="M38 62Q57 60 67 57Q75 56 83 57T110 55Q104 58 92 59T65 60Q54 62 38 62Z" opacity=".78"/>
        <path d="M145 34Q168 32 182 29T210 27Q222 28 241 24T277 23Q251 26 239 29T203 31Q189 30 175 34T145 34Z"/>
      </g>
      <path d="M-4 100Q9 95 17 86L22 87 27 81 34 85 42 79 46 80Q51 77 58 68L62 69 64 65 68 67 74 76 80 79 87 87Q99 84 107 76L110 77 116 72 125 74Q137 71 144 65L153 71 163 69 180 85 199 91 223 76 238 79 256 64 272 72 289 61 305 74 326 83 351 68 365 70V127H-4Z" fill="url(#${id}distance)" opacity=".39"/>
      <use href="#${id}spine" fill="url(#${id}distance)"/>
      <path d="m43 94 6-10 5 2-4 3-2 5-8 9Zm11-.5 10-15.2-3.3 10.2-4.1 3.9-3.1 7.7-8 6.8Zm7.5 2.1 5.1-9.3 2.8-2.3-4.3 11.2-6.5 7.1Zm13-4.3 5.7 6.2 4.4 2.4 3.9 6.6-8.1-6.1Z" fill="url(#${id}ridge)" opacity=".23"/>
      <path d="m48 85 7 1 9-8-3 7-4 3-1 4Zm70 0 7 2 15-12-6 9-8 6Zm138-17 4-4 9 5 7-4-4 6-7 2Z" fill="#fff4d9" opacity=".28"/>
      <use href="#${id}hills" fill="url(#${id}ridge)"/>
      <g fill="url(#${id}bluff)" opacity=".36"><path d="m97 109 11-11-3 8-7 6-5 9 8-4 8-9 11-7 9-17-3 15-9 9-5 9-9 6-12 3Zm36-22 5-5-2 10-6 9-9 7 3-8Zm96 12 6-12 7 3 11-8-6 10-9 3-9 12Z"/></g>
      <path d="m101 111 6-7m-4 12 7-8 6-3m-5 10 6-4 7-10m3-2 3-7m4 10 4-5 2-5m-11 20 5-4 6-9m7 12-4-8" stroke="#fff0cc" opacity=".39" stroke-width=".7" fill="none" stroke-linecap="round"/>
      <g ${bind('birds')} fill="none" stroke="#516565" stroke-width=".95" stroke-linecap="round"><path d="M83 75q3-1 5 2 1-3 4-4m4-2q2.3-.5 3.5 1.2 1-2 3-2.7m-23 10q1.7-.8 3 .8.5-1.6 2-2"/></g>
      <g ${bind('haze')} fill="url(#${id}mist)" filter="url(#${id}soft)">
        <path d="M-25 119Q9 113 45 117T100 115Q132 110 171 115Q140 114 117 119T47 120Q13 117-25 122Z"/>
        <path d="M21 131Q47 124 85 126T150 122Q179 119 216 122Q181 122 157 127T88 131Q57 128 21 133Z"/>
        <path d="M126 137Q161 130 211 132T291 127Q321 126 368 129Q323 128 298 133T212 137Q175 134 126 139Z"/>
      </g>
      <rect y="143" width="360" height="73" fill="url(#${id}water)"/>
      <g transform="translate(0 143) scale(1 -.4) translate(0 -143)" opacity=".24"><use href="#${id}hills" fill="url(#${id}ridge)"/></g>
      <g fill="none" stroke-linecap="round" stroke-width=".8">
        <use href="#${id}ripples" ${bind('glint')} stroke="url(#${id}sun)"/><use href="#${id}ripples" ${bind('silver')} stroke="#e8e7cd"/>
        <path d="M1 143q13 .7 25 0m20 1.1 26-.4m50-.1 30 .4m29-1 36 .3m38 .7 17-.4M6 152l24-.3m7 4.5 15-.3m65-3 24 .3m-64 25 13-.4m39-8 19-.2m20 18 41 .1m8-24 19-.4m29-14 23 .1m-266 23 19-.3m63 23 25 .3m92-5 19 .1" stroke="#f9efd2" opacity=".54"/>
      </g>
      <g fill="url(#${id}bluff)" opacity=".72">
        <path d="M97 143.3q8-1.6 18-1.8l12.5-2.3 9.4-.5 6.5-2.1 10.6.1 5.2 1.4q9.2-.7 21.4 3.2l21.4 1.5q-25.8 1.8-49 .7-21-.9-43 .1Z"/>
        <path d="m135 139 2.3-3-.3-1.3 1.1.5.9-2.3 1.2 1.8 1.1-.7 1.8 1.3-.1 2Zm9.2-2.1 2-2.9.8.8 1.6-3 1.3 2.3 1.6-1.7 1.9 1.2 1.5-.3 2.6 3.9Z"/>
      </g>
      <path d="M-4 106 3 101 10 103 16 101 22 111 25 119 32 126 37 129 43 138 52 140 60 144Q38 149-4 148Z" fill="url(#${id}bluff)"/>
      <path d="M-2 111 4 104 5 112 10 116 12 121 5 117Zm10 9 6-8 4 2 2 7 7 9-5-2-6-9Zm16 15 6-8 2 2-3 4 5-1 7 7-10-5Z" fill="#d4cdac" opacity=".33"/>
      <path d="M-2 145Q7 142 18 142L30 139 37 139 47 142 54 142 65 145 46 147 20 147-2 150Z" fill="#324b47"/>
      <path d="M-2 151 25 148 46 148 64 145.8 49 149 17 150Z" fill="url(#${id}bluff)" opacity=".38"/>
      <g fill="#304744" stroke="#263e3d" stroke-linecap="round" stroke-linejoin="round">
        <path d="M6 136q5-10 5-22l4-8 1-8 1 9-4 9q0 10-3 20Zm6-18-5-7-6-1 7-.3 5 5Zm2-8 6-4 2-4-1 5-7 5Z" stroke-width=".75"/>
        <path d="M-3 110q1-3 5-3 3-4 7-2l2 2 4 2-7 .8-3-.7Zm12-9q1-2 4-2 1-4 5-4l2 1 3-.2 3 3-6 .7-4-.4-2 1.4Zm7 5q2-3 4-3 2-2 5-1l3 2-4 1-3-.3Z" stroke-width=".45"/>
      </g>
      <g stroke="#30403b" stroke-linejoin="round">
        <path d="M25 125.3h17.7v12.8H25Z" fill="#c5af83" stroke="none"/><path d="M27 126h13.5v11.4H27Z" fill="#53615b" stroke="none"/>
        <path ${bind('lamp')} d="M29 128h3v5h-3Zm6 0h3v5h-3Z" fill="#f6cf7d" stroke="none"/>
        <path d="M23 138h22l2 2H20ZM25 125h17.5M26 125v13m7.6-13v13m7-13v13m-15-4h15" fill="#62675b" stroke-width="1.2"/>
        <path d="M19 123.2q8.5 1.4 14.5-9.2 5.2 8 15.2 9.2-3.1 3-7 3.1h-16q-4-.4-6.7-3.1Z" fill="#354944" stroke-width=".8"/>
        <path d="M21 123.9q6.6 1.2 12.5-8.4m0 .2q4 7.1 12 8.4m-17.8-.2 5.8-8m.1.1 5.5 8.1" fill="none" stroke="#d1bd8c" stroke-width=".65"/><path d="M33.5 114.8v-2" stroke-width="1.2"/>
      </g>
      <g transform="translate(72 162) rotate(-2)" stroke-linejoin="round" stroke-linecap="round">
        <path d="M0 2q11 5 30-1.4l-6.3 4Q11 7 4.4 4.5Z" fill="url(#${id}bluff)" opacity=".31"/>
        <path d="M.5-3Q11.5 1.4 30-4.8q-3.2 4.2-7.3 5.4Q8 3.8 3.7.5Z" fill="#2f4440"/><path d="M1.2-2.6Q13 .7 29-4" fill="none" stroke="#e9cd96" stroke-width=".75"/>
        <path d="M8-2.5q1-7.7 5.2-7.5l5.3.4q3.1 1.1 3.5 6.1Z" fill="#b09a74" stroke="#40504a" stroke-width=".85"/><path d="M14.2-9.5q-3.5 1.4-3.7 6.5m7.4-6.2q-2.8 1.1-3.4 5.8" fill="none" stroke="#625f4d" stroke-width=".7"/>
        <path d="m23.3-4 .3-4.7 1-1 1.2 1.4 1.2 4Z" fill="#344a47"/><circle cx="24.5" cy="-10.8" r="1.2" fill="#424a40"/><path d="m22.5-10.8 2.2-2 2 1.4Z" fill="#ad9b78"/><path d="m24.8-8 1.7 1.3 2-2m-1.2-1.3L34 .8" fill="none" stroke="#51544a" stroke-width=".8"/>
      </g>
      <rect y="170" width="360" height="46" fill="url(#${id}veil)"/>
      <path d="m269 216 9-2 8 .5 12-3.1 5.2.2 3.9-2.7 9.3-.5 7.1-2.9 3.4.5 9-4.4 9.1 1.1 7-4.8 9-1.8V216Z" fill="url(#${id}bluff)"/>
      <path d="M326 207q-1.5-7.7-5.4-11.1m6.7 10.8q1-7.7-1.4-16.3m2.6 16.1q.6-9 5.4-13.8m7 10.6q-1.3-6.1-3.7-8.2m5 8.1q.5-9.2 4-14.8m-.2 14.3q1.1-4.9 4.4-8.5" stroke="#3a504a" stroke-width=".85" fill="none" stroke-linecap="round"/>
    </svg>`;
}

export function applyScenery(svg, stamp) {
    const sample = sampleScenery(stamp), attrs = sceneAttributes(sample);
    for (const node of svg.querySelectorAll('[data-land]')) {
        for (const [name, value] of Object.entries(attrs[node.getAttribute('data-land')])) node.setAttribute(name, value);
    }
    return sample.name;
}
