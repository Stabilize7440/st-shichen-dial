import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleScenery } from '../scenery.js';
import { readAnchor } from '../index.js';

test('天空只取剧情时间；清晨、正午、傍晚、深夜有不同笔墨', () => {
    const [dawn, day, dusk, night] = ['05:45','13:15','17:45','23:30'].map(t => sampleScenery(readAnchor(`示例历3年7月1日 ${t}`)));
    assert.equal(new Set([dawn, day, dusk, night].map(s => s.name)).size, 4);
    assert.equal(new Set([dawn, day, dusk, night].map(s => s.colors[0])).size, 4);
    assert.ok(dawn.mist > day.mist && dusk.mist > day.mist);
    assert.ok(day.sun.opacity > night.sun.opacity && night.moon.opacity > day.moon.opacity && night.stars > day.stars);
});

test('只有时辰时按区间中点着色，不写回时刻，子时按午夜而非正午', () => {
    for (const [i, key] of [...'子丑寅卯辰巳午未申酉戌亥'].entries()) {
        const stamp = Object.freeze(readAnchor(`示例历某日·${key}时`));
        assert.deepEqual(sampleScenery(stamp), sampleScenery({ minute:i * 120 }));
        assert.equal(stamp.minute, null);
    }
    assert.deepEqual(sampleScenery({ minute:1440 }), sampleScenery({ minute:0 }));
});
