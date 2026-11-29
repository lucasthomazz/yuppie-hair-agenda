import test from 'node:test';
import assert from 'node:assert/strict';
import { dismissSheetGesture } from '../lib/sheet-gesture.mjs';

test('fecha com arrasto para baixo suficientemente longo', () => {
    assert.equal(dismissSheetGesture(0, 90, 600), true);
});
test('toque, arrasto curto, movimento para cima e diagonal não fecham', () => {
    for (const gesture of [[0,0,1],[0,12,5],[0,-120,100],[150,90,150],[0,35,500]]) {
        assert.equal(dismissSheetGesture(...gesture), false);
    }
});
test('gesto rápido exige distância mínima para não confundir com toque', () => {
    assert.equal(dismissSheetGesture(3, 35, 40), true);
    assert.equal(dismissSheetGesture(0, 20, 10), false);
});
