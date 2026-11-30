const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
const QUARTERS = { 初刻: 0, 一刻: 15, 二刻: 30, 三刻: 45 };
const ANCHOR = new RegExp(`^([^<>·\\r\\n]{1,64})·([${BRANCHES}])时(初刻|一刻|二刻|三刻)?$`);

function hour(value) {
    return `${String(value).padStart(2, '0')}:00`;
}

export function readAnchor(text) {
    const match = ANCHOR.exec(text ?? '');
    if (!match) return null;
    const [, date, branch, quarter] = match;
    const index = BRANCHES.indexOf(branch);
    const from = (23 + index * 2) % 24;
    const minute = quarter ? from * 60 + QUARTERS[quarter] : null;
    const clock = quarter
        ? `${String(from).padStart(2, '0')}:${String(QUARTERS[quarter]).padStart(2, '0')}`
        : `${hour(from)}–${from === 23 ? '次日 ' : ''}${hour((from + 2) % 24)}`;
    return { date, index, label: `${branch}时${quarter ?? ''}`, minute, clock };
}

// shortcut: this card's fixed BBS layout only; add a new adapter when another card has different anchors.
export function readScene(text) {
    if (typeof text !== 'string' || !text.includes('<bbs_end>')) return null;
    if (text.trimStart().startsWith('<erii_draft>')) {
        const end = text.indexOf('</erii_draft>');
        if (end < 0) return null;
        text = text.slice(end + '</erii_draft>'.length);
    }
    const body = /^[ \t]*<content>[ \t]*\r?\n([\s\S]*?)^[ \t]*<\/content>[ \t\r]*$/m.exec(text)?.[1];
    if (!body) return null;
    const start = /^[ \t\r\n]*<bbs_start>([^<>\r\n]{1,80})<\/bbs_start>[ \t]*\r?\n/.exec(body)?.[1];
    const end = /(?:^|\n)[ \t]*<bbs_end>([^<>\r\n]{1,80})<\/bbs_end>[ \t\r\n]*$/.exec(body)?.[1];
    const current = readAnchor(end);
    return start && current ? { current, start: readAnchor(start) } : null;
}

export function latestScene(chat) {
    let carried = false;
    for (let i = (chat?.length ?? 0) - 1; i >= 0; i--) {
        const message = chat[i];
        if (message?.is_user || message?.is_system || typeof message?.mes !== 'string' || !message.mes.trim()) continue;
        // ST syncs the currently selected swipe into mes. Do not read inactive variants.
        const scene = readScene(message.mes);
        if (scene) return { ...scene, carried };
        carried = true;
    }
    return null;
}

function polar(angle, radius) {
    const theta = angle * Math.PI / 180;
    return [(128 + Math.sin(theta) * radius).toFixed(2), (128 - Math.cos(theta) * radius).toFixed(2)];
}

function faceMarkup() {
    const labels = [...BRANCHES].map((branch, index) => {
        const [x, y] = polar(index * 30, 103);
        return `<text data-branch x="${x}" y="${y}" dy=".35em" text-anchor="middle" fill="#493526">${branch}</text>`;
    }).join('');
    const ticks = Array.from({ length: 24 }, (_, i) => {
        const [x1, y1] = polar(i * 15, 85);
        const [x2, y2] = polar(i * 15, i % 2 ? 80 : 76);
        return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${i % 2 ? '0.8' : '1.35'}"/>`;
    }).join('');
    return `<svg class="st-shichen__face" viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
        <defs><radialGradient id="st-shichen-paper"><stop offset="0" stop-color="#fff7e2"/><stop offset="1" stop-color="#eedbb6"/></radialGradient></defs>
        <circle cx="128" cy="128" r="123" fill="url(#st-shichen-paper)" stroke="#785235" stroke-width="1.5"/>
        <circle cx="128" cy="128" r="118" fill="none" stroke="#b49a6e"/>
        <path data-sector d="M${polar(-15, 116).join(' ')} A116 116 0 0 1 ${polar(15, 116).join(' ')} L${polar(15, 91).join(' ')} A91 91 0 0 0 ${polar(-15, 91).join(' ')} Z" fill="#f0c5a2" stroke="#a14334" stroke-width="1.1"/>
        <circle cx="128" cy="128" r="89" fill="none" stroke="#b49a6e"/>
        <circle cx="128" cy="128" r="71" fill="none" stroke="#c6b18d" stroke-dasharray="1 4"/>
        <g stroke="#896d50" stroke-linecap="round">${ticks}</g>
        <g font-family="Songti SC, SimSun, Noto Serif CJK SC, serif" font-size="16">${labels}</g>
        <g data-hand fill="#9e3c2f"><path d="M128 48 L133 77 L130 118 L132 143 L124 143 L126 118 L123 77 Z"/></g>
        <circle cx="128" cy="128" r="6.5" fill="#805b39" stroke="#fff1d2" stroke-width="1.4"/>
        <circle cx="128" cy="128" r="2" fill="#fff1d2"/>
    </svg>`;
}

function createClock() {
    const root = document.createElement('details');
    root.id = 'st-shichen-dial';
    root.className = 'st-shichen';
    // The markup is static. Dates and time strings taken from chat are written as text, never HTML.
    root.innerHTML = `<summary class="st-shichen__summary">
        <span class="st-shichen__seal" aria-hidden="true">時</span>
        <span class="st-shichen__summary-title" data-summary-title></span><strong data-summary aria-live="polite"></strong>
        <span class="st-shichen__chevron" aria-hidden="true">⌃</span>
    </summary>
    <div class="st-shichen__panel">
        <div class="st-shichen__kicker">十二时辰盘</div>
        <div class="st-shichen__date" data-date></div>
        ${faceMarkup()}
        <div class="st-shichen__reading"><strong data-label></strong><span data-clock></span></div>
        <div class="st-shichen__note"><span data-status></span><span data-start></span></div>
    </div>`;
    const summary = root.querySelector('summary');
    const fields = Object.fromEntries(['summary', 'summary-title', 'date', 'label', 'clock', 'start', 'status', 'hand', 'sector'].map(key => [key, root.querySelector(`[data-${key}]`)]));
    const labels = [...root.querySelectorAll('[data-branch]')];
    root.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || !root.open) return;
        root.open = false;
        summary.focus();
    });
    return { root, render({ current, start, carried }) {
        const { date, index, label, minute, clock } = current;
        const summaryText = `${label} · ${clock}`;
        if (fields.summary.textContent !== summaryText) fields.summary.textContent = summaryText;
        fields['summary-title'].textContent = carried ? '上次时辰' : '剧情时辰';
        fields.date.textContent = date;
        fields.label.textContent = label;
        fields.clock.textContent = clock;
        fields.start.textContent = start ? `开场 ${start.label} · ${start.clock}` : '';
        fields.status.textContent = carried ? '沿用上一条有时间的回复' : '本轮落点';
        fields.sector.setAttribute('transform', `rotate(${index * 30} 128 128)`);
        fields.hand.setAttribute('visibility', minute === null ? 'hidden' : 'visible');
        if (minute !== null) fields.hand.setAttribute('transform', `rotate(${minute / 4} 128 128)`);
        labels.forEach((node, i) => {
            node.setAttribute('fill', i === index ? '#872f26' : '#493526');
            node.setAttribute('font-weight', i === index ? 'bold' : 'normal');
        });
    } };
}

let dispose;
export function start() {
    if (dispose || !window.SillyTavern?.getContext) return;
    const { eventSource, eventTypes, event_types } = window.SillyTavern.getContext();
    const types = eventTypes ?? event_types;
    if (!types || !eventSource) return;
    let view;
    function refresh() {
        const scene = latestScene(window.SillyTavern.getContext().chat);
        if (!scene) {
            view?.root.remove();
            view = undefined;
            return;
        }
        if (!view?.root.isConnected) {
            const dock = document.getElementById('form_sheld');
            if (!dock) return;
            view = createClock();
            dock.before(view.root);
        }
        view.render(scene);
    }
    function changeChat() {
        if (view) view.root.open = false;
        refresh();
    }
    const subscriptions = [
        [types.CHAT_CHANGED, changeChat],
        ...['APP_READY', 'MESSAGE_RECEIVED', 'MESSAGE_SWIPED', 'MESSAGE_SWIPE_DELETED', 'MESSAGE_EDITED', 'MESSAGE_UPDATED', 'MESSAGE_DELETED'].map(key => [types[key], refresh]),
    ].filter(([event]) => event);
    dispose = () => {
        subscriptions.forEach(([event, fn]) => eventSource.removeListener(event, fn));
        view?.root.remove();
    };
    subscriptions.forEach(([event, fn]) => eventSource.on(event, fn));
    refresh();
}

export function stop() {
    document.removeEventListener('DOMContentLoaded', start);
    dispose?.();
    dispose = undefined;
}

if (typeof window !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
}
