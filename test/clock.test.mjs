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

test('只读 AI 正文锚点，忽略用户消息，无新锚点时沿用上次落点', () => {
    assert.equal(latestScene([{ is_user: true, mes: sample }]), null);
    const { current, carried } = latestScene([{ mes: sample }, { mes: '明日辰时见。' }]);
    assert.equal(current.clock, '17:45');
    assert.equal(carried, true);
});
