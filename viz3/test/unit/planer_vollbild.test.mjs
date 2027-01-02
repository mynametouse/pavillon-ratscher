// The whole screen for the garden (grund/vollbild/): which way there is on which device, and when Safari's bars count as gone
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VOLLBILDREIN as R } from '../../src/grund/vollbild/vollbild_rein.js';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ';

test('which way there is', () => {
  for (const [was, U, soll] of [
    ['Safari on an iPhone', { ua: IPHONE + 'Version/26.2 Mobile/15E148 Safari/604.1', platt: 'iPhone', tipp: 5 }, 'wisch'],
    ['Chrome on an iPhone', { ua: IPHONE + 'CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1', platt: 'iPhone', tipp: 5 }, 'wisch'],
    ['an iPhone that gives pages the whole screen one day', { ua: IPHONE + 'Version/29.0 Mobile/15E148 Safari/604.1', kann: true }, 'api'],
    ['the home screen of an iPhone', { ua: IPHONE + 'Mobile/15E148', allein: true }, 'app'],
    ['a page shown inside another app', { ua: IPHONE + 'Mobile/15E148 Instagram 410.0.0.29.70' }, ''],
    ['an iPad', { ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15', platt: 'MacIntel', tipp: 5, kann: true }, 'api'],
    ['the home screen of an iPad', { ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)', platt: 'MacIntel', tipp: 5, kann: true, allein: true }, 'app'],
    ['Safari on a Mac', { ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Safari/605.1.15', platt: 'MacIntel', kann: true }, 'api'],
    ['Chrome on Android', { ua: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36', platt: 'Linux armv81', tipp: 5, kann: true }, 'api'],
    // (an installed page still shows the system's own bars there, and a window on a laptop its title)
    ['the home screen on Android', { ua: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36', kann: true, allein: true }, 'api'],
    ['a page inside another app on Android', { ua: 'Mozilla/5.0 (Linux; Android 15; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36' }, ''],
    ['nothing known', undefined, ''],
  ])
    assert.equal(R.art(U), soll, was);
}); // prettier-ignore
