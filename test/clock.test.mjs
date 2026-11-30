import test from 'node:test';
import assert from 'node:assert/strict';
import { latestScene, readAnchor } from '../index.js';

const sample = '<content>\n<bbs_start>某年初一·申时三刻</bbs_start>\n明日辰时再见。\n<bbs_end>某年初一·酉时三刻</bbs_end>\n</content>';

test('按刻换算；子时未标刻则显示跨日区间', () => {
    assert.equal(readAnchor('某年初一·申时三刻').clock, '15:45');
    assert.equal(readAnchor('某年初一·子时').clock, '23:00–次日 01:00');
});

test('只读 AI 正文锚点，忽略用户消息，无新锚点时沿用上次落点', () => {
    assert.equal(latestScene([{ is_user: true, mes: sample }]), null);
    const { current, carried } = latestScene([{ mes: sample }, { mes: '明日辰时见。' }]);
    assert.equal(current.clock, '17:45');
    assert.equal(carried, true);
});
