import { faceMarkup } from './face.js';
import { scenicFaceMarkup } from './scenic-face.js';
import { sceneryMarkup, applyScenery } from './scenery.js';

const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
const QUARTERS = '初一二三四五六七';
const ANCHOR = new RegExp(`^([^<>·\\r\\n]{1,64})·([${BRANCHES}])时([${QUARTERS}]刻)?$`);

const DIGITAL = /^([^<>\s]{0,48}?\d{1,6}年\d{1,2}月\d{1,2}日)[ \t\u3000]+([01]?\d|2[0-3]):([0-5]\d)$/;

function hhmm(minute) {
    return `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
}

export function readAnchor(text) {
    const digital = DIGITAL.exec(text ?? '');
    if (digital) {
        const [, date, hours, minutes] = digital;
        const minute = Number(hours) * 60 + Number(minutes);
        const sinceZi = (minute + 60) % 1440; // 子时从 23:00 起。
        const index = Math.floor(sinceZi / 120);
        const quarter = minute % 15 === 0 ? `${QUARTERS[(sinceZi % 120) / 15]}刻` : '';
        return { date, index, label: `${BRANCHES[index]}时${quarter}`, minute, clock: hhmm(minute) };
    }
    const match = ANCHOR.exec(text ?? '');
    if (!match) return null;
    const [, date, branch, quarter] = match;
    const index = BRANCHES.indexOf(branch);
    const from = ((23 + index * 2) % 24) * 60;
    const minute = quarter ? (from + 15 * QUARTERS.indexOf(quarter[0])) % 1440 : null;
    const clock = minute !== null ? hhmm(minute)
        : `${hhmm(from)}–${branch === '子' ? '次日 ' : ''}${hhmm((from + 120) % 1440)}`;
    return { date, index, label: `${branch}时${quarter ?? ''}`, minute, clock };
}

// Only read explicit story anchors, never a time mentioned in dialogue or metadata.
export function readScene(text) {
    if (typeof text !== 'string' || !text.includes('<bbs_start>')) return null;
    if (text.trimStart().startsWith('<erii_draft>')) {
        const end = text.indexOf('</erii_draft>');
        if (end < 0) return null;
        text = text.slice(end + '</erii_draft>'.length);
    }
    const wrapped = /^[ \t]*<content>[ \t]*\r?\n([\s\S]*?)^[ \t]*<\/content>[ \t\r]*$/m.exec(text)?.[1];
    const body = wrapped ?? text;
    const opening = /^[ \t\r\n]*<bbs_start>([^<>\r\n]{1,80})<\/bbs_start>[ \t]*(?:\r?\n|$)/.exec(body)?.[1];
    if (!opening) return null;
    const digitalOpening = DIGITAL.test(opening);
    if (wrapped === undefined && !digitalOpening) return null;
    const start = readAnchor(opening);
    const end = /(?:^|\n)[ \t]*<bbs_end>([^<>\r\n]{1,80})<\/bbs_end>[ \t\r\n]*$/.exec(body)?.[1];
    const current = readAnchor(end);
    if (current) return { current, start };
    return digitalOpening ? { current: start, start: null, openingOnly: true } : null;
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

function createClock(dock, mode) {
    const root = document.createElement('details');
    root.id = 'st-shichen-dial';
    root.className = 'st-shichen';
    root.dataset.mode = mode;
    const scenic = mode === 'scenic';
    // The markup is static. Dates and time strings taken from chat are written as text, never HTML.
    root.innerHTML = `<summary class="st-shichen__summary" title="展开或收起剧情时辰盘">
        <span class="st-shichen__seal" aria-hidden="true">時</span>
        <span data-summary-title>剧情时辰</span><span data-summary aria-live="polite"></span>
        <span class="st-shichen__chevron" aria-hidden="true"></span>
    </summary>
    <div class="st-shichen__panel" role="region" aria-label="剧情时辰盘" tabindex="0">
        <div class="st-shichen__heading"><span aria-hidden="true" class="st-shichen__stamp">晷</span><div><b>十二时辰盘</b><div data-date></div></div></div>
        ${scenic ? `<div class="st-shichen__painting">
            ${sceneryMarkup()}${scenicFaceMarkup()}
            <div class="st-shichen__inscription"><span>时景</span><b data-scene-title></b></div>
        </div>` : faceMarkup()}
        <div class="st-shichen__reading"><strong data-clock></strong><div><span data-status></span><b data-label></b></div></div>
        <div class="st-shichen__origin"><span>开场</span><span data-start></span></div>
    </div>`;
    const summary = root.querySelector('summary');
    const fields = Object.fromEntries(['summary', 'summary-title', 'date', 'label', 'clock', 'start', 'status', 'hand', 'sector'].map(key => [key, root.querySelector(`[data-${key}]`)]));
    const labels = [...root.querySelectorAll('[data-branch]')];
    const landscape = root.querySelector('.st-shichen__landscape');
    const sceneTitle = root.querySelector('[data-scene-title]');
    root.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || !root.open) return;
        root.open = false;
        summary.focus();
    });
    // A tall composer or soft keyboard may leave less room than a viewport-height limit suggests.
    const shell = dock.closest('#sheld') ?? dock.parentElement;
    function fitPanel() {
        if (!root.open || !root.isConnected) return;
        const ceiling = Math.max(shell.getBoundingClientRect().top, window.visualViewport?.offsetTop ?? 0);
        const room = Math.max(0, Math.floor(root.getBoundingClientRect().top - ceiling - 8));
        root.style.setProperty('--st-shichen-room', `${room}px`);
    }
    const observer = window.ResizeObserver && new window.ResizeObserver(fitPanel);
    observer?.observe(dock);
    observer?.observe(shell);
    root.addEventListener('toggle', fitPanel);
    return { root, observer, render({ current, start, carried, openingOnly }) {
        const { date, index, label, minute, clock } = current;
        const summaryText = `${label} · ${clock}`;
        if (fields.summary.textContent !== summaryText) fields.summary.textContent = summaryText;
        root.classList.toggle('is-carried', carried);
        root.classList.toggle('is-range', minute === null);
        fields['summary-title'].textContent = carried ? '上次' : '剧情时辰';
        fields.date.textContent = date;
        fields.label.textContent = label;
        fields.clock.textContent = clock;
        fields.start.textContent = start ? `${start.label} · ${start.clock}` : '';
        fields.start.parentElement.hidden = !start;
        fields.status.textContent = (carried ? '上次' : '本轮') + (openingOnly ? '开场' : '落点');
        fields.sector.setAttribute('transform', `rotate(${index * 30} 128 128)`);
        fields.hand.setAttribute('visibility', minute === null ? 'hidden' : 'visible');
        if (minute !== null) fields.hand.setAttribute('transform', `rotate(${minute / 4} 128 128)`);
        labels.forEach((node, i) => node.classList.toggle('is-current', i === index));
        if (landscape) sceneTitle.textContent = applyScenery(landscape, current);
    } };
}

let dispose;
export function start() {
    if (dispose || !window.SillyTavern?.getContext) return;
    const { eventSource, eventTypes, event_types } = window.SillyTavern.getContext();
    const types = eventTypes ?? event_types;
    if (!types || !eventSource) return;
    let view;
    let staticDock;
    let settings;
    function syncSettings(ctx, mode) {
        if (!settings?.isConnected) {
            const sidebar = document.getElementById('extensions_settings2') ?? document.getElementById('extensions_settings');
            if (!sidebar || !ctx.extensionSettings || !ctx.saveSettingsDebounced) return;
            settings = document.createElement('details');
            settings.id = 'st-shichen-settings';
            settings.className = 'extension_container';
            settings.innerHTML = `<summary><b>剧情时辰盘</b></summary>
                <label for="st-shichen-mode">表盘外观</label>
                <select id="st-shichen-mode" aria-describedby="st-shichen-mode-note">
                    <option value="simple">简约星盘</option><option value="scenic">山河时景</option>
                </select>
                <small id="st-shichen-mode-note">山河时景使用浮雕铜盘与随剧情时辰变化的山水，仅影响时辰盘。</small>`;
            settings.querySelector('select').addEventListener('change', event => {
                const context = window.SillyTavern.getContext();
                const value = event.currentTarget.value;
                if (value !== 'simple' && value !== 'scenic') return;
                context.extensionSettings.st_shichen_dial = { ...context.extensionSettings.st_shichen_dial, mode: value };
                context.saveSettingsDebounced();
                refresh();
            });
            sidebar.append(settings);
        }
        settings.querySelector('select').value = mode;
    }
    function unmount() {
        view?.root.remove();
        view?.observer?.disconnect();
        staticDock?.classList.remove('st-shichen-anchor');
        staticDock = view = undefined;
    }
    function dismissOutside(event) {
        if (view?.root.open && !view.root.contains(event.target) && !settings?.contains(event.target)) view.root.open = false;
    }
    function refresh() {
        const ctx = window.SillyTavern.getContext();
        const mode = ctx.extensionSettings?.st_shichen_dial?.mode === 'scenic' ? 'scenic' : 'simple';
        syncSettings(ctx, mode);
        const scene = latestScene(ctx.chat);
        if (!scene) return unmount();
        if (!view?.root.isConnected || view.root.dataset.mode !== mode) {
            const wasOpen = view?.root.open ?? false;
            unmount();
            const dock = document.getElementById('form_sheld');
            if (!dock) return;
            // Keep sticky/fixed theme docks intact; only a static dock needs a positioning context.
            if (window.getComputedStyle(dock).position === 'static') {
                staticDock = dock;
                dock.classList.add('st-shichen-anchor');
            }
            view = createClock(dock, mode);
            dock.append(view.root);
            view.root.open = wasOpen;
        }
        view.render(scene);
    }
    function changeChat() {
        if (view) view.root.open = false;
        refresh();
    }
    const subscriptions = [
        [types.CHAT_CHANGED, changeChat],
        ...['APP_READY', 'EXTENSION_SETTINGS_LOADED', 'MESSAGE_RECEIVED', 'MESSAGE_SWIPED', 'MESSAGE_SWIPE_DELETED', 'MESSAGE_EDITED', 'MESSAGE_UPDATED', 'MESSAGE_DELETED'].map(key => [types[key], refresh]),
    ].filter(([event]) => event);
    dispose = () => {
        subscriptions.forEach(([event, fn]) => eventSource.removeListener(event, fn));
        document.removeEventListener('pointerdown', dismissOutside, true);
        settings?.remove();
        unmount();
    };
    document.addEventListener('pointerdown', dismissOutside, true);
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
