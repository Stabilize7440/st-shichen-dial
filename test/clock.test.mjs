import test from 'node:test';
import assert from 'node:assert/strict';
import { latestScene, readAnchor } from '../index.js';

const sample = '<content>\n<bbs_start>某年初一·申时三刻</bbs_start>\n明日辰时再见。\n<bbs_end>某年初一·酉时三刻</bbs_end>\n</content>';

test('按刻换算；子时未标刻则显示跨日区间', () => {
    assert.equal(readAnchor('某年初一·申时三刻').clock, '15:45');
    assert.equal(readAnchor('某年初一·子时').clock, '23:00–次日 01:00');
});

test('打开已有历史时取最新辰时四刻，不回退到卯时三刻', () => {
    const chat = ['卯时三刻', '辰时四刻'].map(label => ({ mes: sample.replace('酉时三刻', label) }));
    const { current, carried } = latestScene(chat);
    assert.equal(current.label, '辰时四刻');
    assert.equal(current.clock, '08:00');
    assert.equal(current.minute, 480);
    assert.equal(carried, false);
});

test('每个时辰有八个刻位，子时四刻过零点，数字和指针一致', () => {
    const labels = ['初刻', '一刻', '二刻', '三刻', '四刻', '五刻', '六刻', '七刻'];
    for (const [i, branch] of [...'子丑寅卯辰巳午未申酉戌亥'].entries()) {
        for (const [q, label] of labels.entries()) {
            const minute = (i * 120 + q * 15 + 1440 - 60) % 1440;
            const stamp = readAnchor(`某年初一·${branch}时${label}`);
            assert.equal(stamp?.minute, minute, `${branch}时${label}`);
            assert.equal(stamp.clock, `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`);
        }
    }
});

test('数字时分：只有开场锚点也能从历史读取；同时有落点则优先落点', () => {
    const date = '二十六元会历3726年7月1日';
    const tag = `<bbs_start>${date} 14:15</bbs_start>`;
    const opening = { date, index: 7, label: '未时五刻', minute: 855, clock: '14:15' };
    for (const mes of [tag, tag + '\n正文', `<content>\r\n${tag}\r\n正文\r\n</content>`]) {
        const scene = latestScene([{ mes: sample }, { mes }]);
        assert.deepEqual(scene.current, opening);
        assert.equal(scene.openingOnly, true);
        assert.equal(scene.carried, false);
    }
    for (const wrapped of [false, true]) {
        const pair = `${tag}\n正文\n<bbs_end>${date} 15:07</bbs_end>`;
        const { current, start, openingOnly } = latestScene([{ mes: wrapped ? `<content>\n${pair}\n</content>` : pair }]);
        assert.deepEqual(start, opening);
        assert.deepEqual(current, { date, index: 8, label: '申时', minute: 907, clock: '15:07' });
        assert.ok(!openingOnly);
    }
});

test('现代钟点不取系统时区，不舍入普通分钟；越界时间和非锚点文字不识别', () => {
    const stamp = t => readAnchor(`示例历3726年7月1日 ${t}`);
    for (const [t, label, minute] of [['00:00', '子时四刻', 0], ['01:00', '丑时初刻', 60], ['13:00', '未时初刻', 780], ['23:59', '子时', 1439]]) {
        assert.equal(stamp(t)?.label, label);
        assert.equal(stamp(t)?.minute, minute);
        assert.equal(stamp(t)?.clock, t);
    }
    for (const t of ['24:00', '14:60', '14:5', '14:15:00']) assert.equal(stamp(t), null);
    const tag = '<bbs_start>示例历3726年7月1日 14:15</bbs_start>';
    for (const mes of ['约在示例历3726年7月1日 14:15', `<erii_draft>\n${tag}\n</erii_draft>`, `<UpdateVariable>\n${tag}\n</UpdateVariable>`]) {
        assert.equal(latestScene([{ mes }]), null);
    }
});

test('只读 AI 正文锚点，忽略用户消息，无新锚点时沿用上次落点', () => {
    assert.equal(latestScene([{ is_user: true, mes: sample }]), null);
    const { current, carried } = latestScene([{ mes: sample }, { mes: '明日辰时见。' }]);
    assert.equal(current.clock, '17:45');
    assert.equal(carried, true);
});
