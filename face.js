const branches = '子丑寅卯辰巳午未申酉戌亥';

function point(angle, radius) {
    const rad = angle * Math.PI / 180;
    return [(128 + radius * Math.sin(rad)).toFixed(2), (128 - radius * Math.cos(rad)).toFixed(2)];
}

export function faceMarkup() {
    const labels = [...branches].map((branch, i) => {
        const [x, y] = point(i * 30, 103);
        return `<text data-branch="" x="${x}" y="${y}" dy=".34em">${branch}</text>`;
    }).join('');
    const ticks = Array.from({ length: 96 }, (_, i) => {
        const depth = i % 8 === 0 ? 9 : i % 4 === 0 ? 6 : i % 2 === 0 ? 4 : 2;
        return `M${point(i * 3.75, 85)}L${point(i * 3.75, 85 - depth)}`;
    }).join('');
    const dipper = [[79, 145], [90, 135], [98, 121], [111, 115], [117, 97], [139, 99], [135, 117]];
    return `<svg class="st-shichen__face" viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
        <style>.st-shichen__face [data-branch].is-current {fill:#fff0c8;font-weight:700}</style>
        <defs>
            <linearGradient id="st-shichen-bezel" x2=".85" y2="1"><stop stop-color="#d5c093"/><stop offset=".27" stop-color="#806f50"/><stop offset=".58" stop-color="#b5a17a"/><stop offset="1" stop-color="#615c4c"/></linearGradient>
            <radialGradient id="st-shichen-plate" cx=".38" cy=".32" r=".75"><stop stop-color="#24413f"/><stop offset="1" stop-color="#102728"/></radialGradient>
        </defs>
        <circle cx="128" cy="128" r="124" fill="url(#st-shichen-bezel)" stroke="#514e42"/>
        <circle cx="128" cy="128" r="121" fill="#192e2e" stroke="#424e44"/>
        <circle cx="128" cy="128" r="117.5" fill="none" stroke="#897f63" stroke-width=".6"/>
        <g data-sector="">
            <path d="M${point(-15, 117.5)}A117.5 117.5 0 0 1 ${point(15, 117.5)}L${point(15, 89)}A89 89 0 0 0 ${point(-15, 89)}Z" fill="#365650" stroke="#baad84" stroke-width=".85"/>
            <path d="M124.5 11.1 128 14.6 131.5 11.1Z" fill="#e1c993"/>
        </g>
        <g fill="#ded0ac" font-family="'Songti SC','Noto Serif CJK SC','Noto Serif SC',SimSun,serif" font-size="18" text-anchor="middle">${labels}</g>
        <circle cx="128" cy="128" r="88.5" fill="url(#st-shichen-plate)" stroke="#9c9476" stroke-width=".8"/>
        <path d="${ticks}" fill="none" stroke="#bcad86" stroke-width="1"/>
        <g fill="none" stroke="#78918a" stroke-width=".6" opacity=".48">
            <circle cx="128" cy="128" r="70"/><circle cx="128" cy="128" r="48" stroke-dasharray="1 4"/>
            <ellipse cx="128" cy="128" rx="69.5" ry="37" transform="rotate(-29 128 128)"/>
        </g>
        <g fill="#adb39a" opacity=".66">
            <path d="M${dipper.join('L')}L111 115" fill="none" stroke="#96a898" stroke-width=".7"/>
            ${dipper.map(([x,y]) => `<circle cx="${x}" cy="${y}" r="1.65"/>`).join('')}
            <path d="m158 144 1 2.8 2.8 1-2.8 1-1 2.8-1-2.8-2.8-1 2.8-1Zm-45 23 .7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7Z"/>
        </g>
        <g data-hand="">
            <path d="M128 44 130.4 123 129 149H127L125.6 123Z" fill="#d17460"/>
            <path d="M128 44V124L125.6 123Z" fill="#f1aa83"/>
            <circle cx="128" cy="151" r="3.3" fill="#223936" stroke="#d17460" stroke-width="1.5"/>
        </g>
        <circle cx="128" cy="128" r="5.7" fill="#2f423b" stroke="#d3b983" stroke-width="1.25"/>
        <circle cx="128" cy="128" r="2.45" fill="#ddc697"/>
    </svg>`;
}
