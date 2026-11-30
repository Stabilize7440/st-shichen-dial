const branches = '子丑寅卯辰巳午未申酉戌亥';
let serial = 0;

function point(angle, radius, drop = 0) {
    const a = angle * Math.PI / 180;
    return [(128 + Math.sin(a) * radius).toFixed(2), (128 - Math.cos(a) * radius + drop).toFixed(2)];
}

export function scenicFaceMarkup() {
    const id = `x-sc-${++serial}`;
    const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
    const labels = repeat(12, i => {
        const [x, y] = point(30 * i, 100);
        return `<text data-branch="" x="${x}" y="${(y / 1.16).toFixed(2)}" dy=".34em">${branches[i]}</text>`;
    });
    const dividers = repeat(12, i => `M${point(15 + 30 * i, 87)}L${point(15 + 30 * i, 113)}`);
    const ticks = repeat(96, i => `M${point(i * 3.75, 83)}L${point(i * 3.75, i % 8 === 0 ? 75 : i % 4 === 0 ? 77 : 80)}`);
    // Project the inlay onto the vertical wall: motifs narrow naturally at the two ends.
    const fret = repeat(18, i => {
        const p = (a, h) => point(90 + i * 10 + a, 123, h);
        return `M${p(0, 7)}L${p(3, 7)} ${p(3, 12)} ${p(7, 12)} ${p(7, 7)} ${p(10, 7)}`;
    });
    return `<svg class="st-shichen__face st-shichen__relic" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 218" aria-hidden="true" focusable="false">
        <style>.st-shichen__relic [data-branch].is-current{fill:#fff4d3;font-weight:700}</style>
        <defs>
            <linearGradient id="${id}-wall">
                <stop stop-color="#293830"/><stop offset=".09" stop-color="#697560"/><stop offset=".21" stop-color="#a28155"/><stop offset=".37" stop-color="#705d41"/><stop offset=".62" stop-color="#493e32"/><stop offset=".86" stop-color="#2e4139"/><stop offset="1" stop-color="#66583e"/>
            </linearGradient>
            <linearGradient id="${id}-bronze" x1=".08" y1=".08" x2=".89" y2=".94">
                <stop stop-color="#805f3b"/><stop offset=".17" stop-color="#f3dba1"/><stop offset=".32" stop-color="#a48857"/><stop offset=".48" stop-color="#6b6044"/><stop offset=".65" stop-color="#d4af70"/><stop offset=".8" stop-color="#64533d"/><stop offset="1" stop-color="#b79a64"/>
            </linearGradient>
            <linearGradient id="${id}-ivory" x1=".15" y1="0" x2=".74" y2="1">
                <stop stop-color="#f9edd0"/><stop offset=".36" stop-color="#e9d9b2"/><stop offset=".61" stop-color="#f5e7c8"/><stop offset="1" stop-color="#c8b58c"/>
            </linearGradient>
            <radialGradient id="${id}-stone" cx=".33" cy=".27" r=".82">
                <stop stop-color="#c1d7be"/><stop offset=".35" stop-color="#93b8a4"/><stop offset=".68" stop-color="#729787"/><stop offset=".91" stop-color="#527a6e"/><stop offset="1" stop-color="#41675f"/>
            </radialGradient>
            <radialGradient id="${id}-bloom"><stop stop-color="#f4eac8" stop-opacity=".44"/><stop offset=".55" stop-color="#d7e2b8" stop-opacity=".2"/><stop offset="1" stop-color="#b8dfc5" stop-opacity="0"/></radialGradient>
            <radialGradient id="${id}-shade"><stop stop-color="#151e17" stop-opacity=".7"/><stop offset=".65" stop-color="#14231b" stop-opacity=".42"/><stop offset="1" stop-color="#172219" stop-opacity="0"/></radialGradient>
            <clipPath id="${id}-round"><circle cx="128" cy="128" r="72"/></clipPath>
            <path id="${id}-key" d="${fret}"/>
            <path id="${id}-relief" d="M52 151q11-3 18-11l6-3 6-14 5 6 10-10 8-14 4 6 8-16 4 6 3 12 8 9 8-10 6 4 6 12 6-5 9 9 4 7 9 2 17 9 M82 124l-1 11-7 9m31-38-2 12-6 8-3 7m23-36-1 13-5 9-2 7m30-12-1 8 6 7m13-5v6l6 8 M76 155q12-2 18-4t18-1m-30 9q14-4 26-1t24 0 26 0m-46 6q14 1 27-1t26 1 M143 96h14q4 0 4-3t-5-2q-1-5-5-4t-4 4h-4"/>
            <filter id="${id}-cast" filterUnits="userSpaceOnUse" x="39" y="39" width="178" height="179" color-interpolation-filters="sRGB"><feDropShadow dx="2.3" dy="4" stdDeviation="1.05" flood-color="#15281d" flood-opacity=".62"/></filter>
        </defs>
        <ellipse cx="132" cy="191" rx="122" ry="26" fill="url(#${id}-shade)"/>
        <g transform="translate(0 2) scale(1 .76)">
            <path d="M5 128v18a123 123 0 0 0 246 0v-18a123 123 0 0 1-246 0Z" fill="url(#${id}-wall)" stroke="#302d24" stroke-width="1.5"/>
            <path d="M5 144a123 123 0 0 0 246 0" fill="none" stroke="#d2ad70" stroke-width="2"/>
            <path d="M5 141.5a123 123 0 0 0 246 0" fill="none" stroke="#392f26"/>
            <use href="#${id}-key" fill="none" stroke="#302e27" stroke-width="2.7"/>
            <use href="#${id}-key" fill="none" stroke="#d1ad70" stroke-width="1.2"/>
            <circle cx="128" cy="128" r="123" fill="url(#${id}-bronze)" stroke="#3a3529" stroke-width="1.3"/>
            <circle cx="128" cy="128" r="121.8" fill="none" stroke="#f7e3b2" stroke-width=".95"/>
            <circle cx="128" cy="128" r="118.7" fill="none" stroke="#62553a" stroke-width="2.3"/>
            <circle cx="128" cy="128" r="118.7" fill="none" stroke="#c0aa76" stroke-width="1.2" stroke-dasharray="3.5 3.6"/>
            <circle cx="128" cy="128" r="114.4" fill="url(#${id}-ivory)" stroke="#5c4c34" stroke-width="1.6"/>
            <path d="${dividers}" fill="none" stroke="#a5916a" stroke-width=".8"/>
            <g data-sector=""><path d="M${point(-15, 113.4)}A113.4 113.4 0 0 1 ${point(15, 113.4)}L${point(15, 86)}A86 86 0 0 0 ${point(-15, 86)}Z" fill="#813f31" stroke="#f1d395" stroke-width="1.6"/></g>
            <g transform="scale(1 1.16)" fill="#333c32" font-family="'Songti SC',SimSun,serif" font-size="21" font-weight="600" text-anchor="middle">${labels}</g>
            <circle cx="128" cy="128" r="85.4" fill="#354a42" stroke="#f0d69b" stroke-width="1.6"/>
            <path d="${ticks}" fill="none" stroke="#deca98" stroke-width="1.25"/>
            <circle cx="128" cy="128" r="73" fill="url(#${id}-stone)" stroke="url(#${id}-bronze)" stroke-width="2.5"/>
            <g clip-path="url(#${id}-round)">
                <g fill="url(#${id}-bloom)" transform="rotate(-43 128 128)"><ellipse cx="114" cy="99" rx="56" ry="19"/><ellipse cx="115" cy="121" rx="24" ry="6"/><ellipse cx="139" cy="169" rx="43" ry="13"/></g>
                <path d="M53 137q12-9 16-15t8-6q5-3 7-14t9-14l3-5 6-2 8-11q6-8 8-22m-39 63q12-5 17-14t15-19 M128 207q10-22 28-34t19-26q7-10 27-20" fill="none" stroke="#e9ecd1" stroke-width="1.8" opacity=".24"/>
                <path d="M53 141q14-13 20-17l6-11 5-3q2-14 8-19 10-6 19-25m44 112q12-13 19-16t15-13" fill="none" stroke="#eff1d4" stroke-width=".8" opacity=".43"/>
                <path d="M52 151q11-3 18-11l6-3 6-14 5 6 10-10 8-14 4 6 8-16 4 6 3 12 8 9 8-10 6 4 6 12 6-5 9 9 4 7 9 2 17 9-33-8-17-6-19 2-13-6-11 6-18-3Z" fill="#517867" opacity=".42"/>
                <path d="m117 97-1 13-5 9-4 11 13-12 6 1-4-7Zm23 16-2 9 6 7 8 1-6-12Zm-35-7-2 12-6 8 9-5 4-5Z" fill="#e6e6c2" opacity=".28"/>
                <use href="#${id}-relief" transform="translate(0 1.35)" fill="none" stroke="#e6e7bf" stroke-width="1.15" opacity=".78"/>
                <use href="#${id}-relief" fill="none" stroke="#507665" stroke-width="1.1"/>
            </g>
            <g filter="url(#${id}-cast)"><g data-hand="" visibility="hidden">
                <path d="M128 46l4.2 73-2.4 23h-3.6l-2.4-23Z" fill="#883e32" stroke="#49372b" stroke-width="1.4" stroke-linejoin="round"/>
                <path d="M128 46v82l-4.2-9Z" fill="#e4a26d"/><path d="M128 55v72l3.1-8Z" fill="#ad4837"/>
                <path d="M128 136v10" stroke="#8d623b" stroke-width="3.8"/><circle cx="128" cy="150" r="4.7" fill="none" stroke="#49392d" stroke-width="3.4"/><circle cx="128" cy="149.4" r="4.6" fill="none" stroke="#d9b176" stroke-width="1.8"/>
            </g></g>
            <circle cx="128" cy="128.8" r="7.5" fill="#3d4435"/><circle cx="128" cy="127.5" r="6.5" fill="url(#${id}-bronze)" stroke="#6e5a41"/>
            <circle cx="128" cy="127.1" r="3.45" fill="#47796d" stroke="#f1ddaa" stroke-width="1.1"/><circle cx="126.9" cy="126" r=".9" fill="#dde6c4"/>
        </g>
    </svg>`;
}
