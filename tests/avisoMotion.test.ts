import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { noticeFrame, wheelDegrees } from '../src/lib/avisoMotion';

test('bike leads the badge/message at every viewport without overlap', () => {
  for (const width of [320, 390, 412, 820, 886, 1024, 1280, 1920]) {
    const dimensions = { width, messageWidth: 480, leadWidth: 86, desktop: width >= 1024 };
    for (let t = 0; t < 50; t += 0.05) {
      const frame = noticeFrame(t, dimensions);
      assert.ok(frame.bikeX + 76 <= frame.groupX + 86 - 10 + 0.001);
    }
  }
});
test('desktop centers the message and keeps it still as bike exits', () => {
  const dimensions = { width: 1280, messageWidth: 480, leadWidth: 86, desktop: true };
  const parked = noticeFrame(3.2, dimensions);
  assert.equal(parked.groupX + 86, 400);
  assert.equal(noticeFrame(5, dimensions).groupX, parked.groupX);
  assert.ok(noticeFrame(5, dimensions).bikeX + 76 < 0);
});
test('phones start the next pass when ~70% of the phrase has passed, without overlap', () => {
  for (const width of [320, 360, 390, 412, 430]) {
    for (const messageWidth of [200, 480, 900]) {
      const dimensions = { width, messageWidth, leadWidth: 86, desktop: false };
      const spacing = Math.max(width - 0.3 * messageWidth, 48);
      for (let t = 8; t < 80; t += 0.05) {
        const f = noticeFrame(t, dimensions, t);
        assert.ok(f.repeatX! - (f.groupX + 86 + messageWidth) >= 48 - 0.001);
        assert.ok(Math.abs(f.repeatX! - (f.groupX + 86) - messageWidth - spacing) < 0.001);
        assert.ok(f.groupX + 86 + messageWidth >= -0.001);
      }
    }
  }
  const f = noticeFrame(40, { width: 390, messageWidth: 480, leadWidth: 86, desktop: false }, 40);
  assert.equal(f.bikeHidden, true);
});
test('phone entry retains 84px/s and the original 0.7s smooth ramp', () => {
  const dimensions = { width: 390, messageWidth: 480, leadWidth: 86, desktop: false };
  assert.equal(noticeFrame(0.35, dimensions).bikeX, 402 - 84 * 0.35 * 0.35 / 1.4);
  assert.ok(Math.abs(noticeFrame(1, dimensions).bikeX - 347.4) < 0.000001);
});
test('tablets share the exact desktop entry, centering and exit timeline', () => {
  for (const width of [600, 820, 886, 1194]) {
    const dimensions = { width, messageWidth: 480, leadWidth: 78, desktop: false, tablet: true };
    for (const time of [0, 0.35, 1, 3.2, 4, 5, 30]) {
      assert.deepEqual(noticeFrame(time, dimensions), noticeFrame(time, { ...dimensions, desktop: true, tablet: false }));
    }
    const parked = noticeFrame(6, dimensions);
    assert.equal(parked.groupX + 78 + 240, width / 2);
    assert.equal(parked.done, true);
  }
});
test('bike exit cannot reset, hide, pause or change the text timeline', () => {
  const dimensions = { width: 390, messageWidth: 480, leadWidth: 86, desktop: false };
  const before = noticeFrame(7, dimensions, 0);
  const after = noticeFrame(7, dimensions, 30);
  assert.equal(before.groupX, after.groupX);
  assert.equal(before.bikeHidden, false);
  assert.equal(after.bikeHidden, true);
  assert.ok(after.bikeX + 76 < 0);
  assert.ok(Math.abs(noticeFrame(8, dimensions, 30).groupX - after.groupX + 66) < 0.001);
});
test('leftward wheel rotation matches actual distance, one revolution per circumference', () => {
  assert.equal(wheelDegrees(-2 * Math.PI * 8, 8), -360);
  assert.equal(wheelDegrees(0, 8), 0);
});