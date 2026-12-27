// Back-button decision + compass heading arithmetic.
// Run: node --experimental-strip-types scripts/test-compass-back.mjs
import assert from 'node:assert';
import { backAction } from '../lib/back-navigation.ts';
import { headingDelta, smoothHeading, unwrapRotation } from '../lib/compass-math.ts';

assert.equal(backAction(true, '/quran'), 'back');
assert.equal(backAction(true, '/'), 'back'); // history behind home still walks back
assert.equal(backAction(false, '/qibla'), 'home'); // cold-opened screen
assert.equal(backAction(false, '/'), 'exit');
assert.equal(backAction(false, ''), 'exit');

assert.equal(headingDelta(359, 1), 2);
assert.equal(headingDelta(1, 359), -2);
assert.equal(Math.abs(headingDelta(10, 190)), 180);
assert.equal(smoothHeading(null, 370), 10);
assert.ok(Math.abs(smoothHeading(359, 1) - 359.5) < 1e-9); // short way across north
assert.ok(Math.abs(smoothHeading(0, 90) - 22.5) < 1e-9);
assert.equal(unwrapRotation(350, 10), 370); // transition goes +20, not -340
assert.equal(unwrapRotation(-350, -10), -370);
assert.equal(Math.abs(unwrapRotation(0, 180)), 180);

console.log('compass/back: all assertions passed');
