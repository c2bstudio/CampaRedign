import test from 'node:test';
import assert from 'node:assert/strict';
import { ringSlot, samplePose } from '../src/lib/motion.js';

test('ringSlot takes the short way round', () => {
  assert.equal(ringSlot(0, 0, 4), 0);
  assert.equal(ringSlot(3, 0, 4), -1);
  assert.equal(ringSlot(0, 3, 4), 1);
  assert.equal(ringSlot(0, -1, 4), 1);
  assert.equal(ringSlot(1, 4.5, 4), 0.5);
});

test('samplePose holds the ends and passes through each key', () => {
  const k = [{ at: 0, y: 1 }, { at: 10, y: 3 }, { at: 20, y: -1 }];
  assert.equal(samplePose(k, -5).y, 1);
  assert.equal(samplePose(k, 5).y, 2);
  assert.equal(samplePose(k, 10).y, 3);
  assert.equal(samplePose(k, 99).y, -1);
});
