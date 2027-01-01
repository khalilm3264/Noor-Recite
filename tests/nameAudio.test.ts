import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNamePlayer, nameAudioUrl, type NamePlayback } from '../src/utils/nameAudio.ts';
import { ALLAH_NAMES, PROPHET_NAMES, searchNames } from '../src/data/sacredNames.ts';

test('every name has its own bundled MP3', () => {
  const files = [...ALLAH_NAMES, ...PROPHET_NAMES].map(name => {
    const url = nameAudioUrl(name);
    assert.match(url, /^\/audio\/names\/(allah|prophet)-[1-9]\d?\.mp3$/);
    const file = readFileSync('public' + url);
    assert.ok(file.length > 2500, url);
    assert.equal(file.toString('ascii', 0, 3), 'ID3', url);
    return url;
  });
  assert.equal(new Set(files).size, 198);
});

function fixture() {
  let state: NamePlayback | null = null;
  const errors: string[] = [];
  const audio = {
    src: '', paused: true, ended: false, playbackRate: 1,
    play() { this.paused = false; this.ended = false; return Promise.resolve(); },
    pause() { this.paused = true; },
    removeAttribute() { this.src = ''; },
    load() {},
    onended: null as null | (() => void),
    finish() { this.ended = true; this.onended?.(); },
  };
  const player = createNamePlayer(audio as unknown as HTMLAudioElement, s => state = s, n => errors.push(n.id));
  return { audio, player, errors, state: () => state };
}

test('filtered playback honors order, speed, pause, resume and end of results', () => {
  const { player, audio, state } = fixture();
  const matches = searchNames(ALLAH_NAMES, 'merciful');
  assert.ok(matches.length >= 2);
  player.setSpeed(0.75);
  player.play(matches);
  assert.equal(audio.playbackRate, 0.75);
  player.togglePause();
  assert.equal(audio.paused, true);
  assert.equal(state()?.paused, true);
  player.togglePause();
  assert.equal(audio.paused, false);
  for (const [i, name] of matches.entries()) {
    assert.equal(audio.src, nameAudioUrl(name));
    assert.equal(state()?.position, i + 1);
    audio.finish();
  }
  assert.equal(state(), null);
  assert.equal(audio.src, '');
});

test('choosing another name or leaving cancels late events and pending play failures', async () => {
  const { player, audio, state, errors } = fixture();
  const play = audio.play;
  audio.play = () => Promise.reject(new Error('interrupted'));
  player.play(ALLAH_NAMES);
  const late = audio.onended;
  audio.play = play;
  player.play([PROPHET_NAMES[0]]);
  await Promise.resolve();
  late?.();
  assert.deepEqual(errors, []);
  assert.equal(state()?.name.id, 'prophet-1');
  player.stop();
  audio.finish();
  assert.equal(state(), null);
  audio.play = () => Promise.reject(new Error('unavailable'));
  player.play([ALLAH_NAMES[2]]);
  await Promise.resolve();
  assert.deepEqual(errors, ['allah-3']);
  assert.equal(state(), null);
  player.play(PROPHET_NAMES);
  player.dispose();
  await Promise.resolve();
  assert.equal(audio.src, '');
  assert.deepEqual(errors, ['allah-3']);
});
