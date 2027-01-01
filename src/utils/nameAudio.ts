import type { SacredName } from '../data/sacredNames';

export function nameAudioUrl(name: SacredName) {
  return '/audio/names/' + name.id + '.mp3';
}

export type NamePlayback = {
  name: SacredName;
  position: number;
  count: number;
  paused: boolean;
};

export function createNamePlayer(
  audio: HTMLAudioElement,
  update: (state: NamePlayback | null) => void,
  onError: (name: SacredName) => void,
) {
  let session = 0;
  let speed = 1;
  let current: NamePlayback | null = null;

  function reset() {
    session++;
    current = null;
    audio.onended = audio.onerror = audio.onpause = audio.onplaying = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  }

  function stop() {
    reset();
    update(null);
  }

  function play(queue: readonly SacredName[], index = 0) {
    const name = queue[index];
    if (!name) return stop();
    const ticket = ++session;
    const fail = () => {
      if (session !== ticket) return;
      stop();
      onError(name);
    };
    current = { name, position: index + 1, count: queue.length, paused: false };
    update(current);
    audio.onended = () => {
      if (session === ticket && audio.ended) play(queue, index + 1);
    };
    audio.onerror = () => { if (audio.error) fail(); };
    audio.onpause = () => {
      if (ticket === session && current && audio.paused && !audio.ended) {
        current = { ...current, paused: true };
        update(current);
      }
    };
    audio.onplaying = () => {
      if (ticket === session && current?.paused && !audio.paused) {
        current = { ...current, paused: false };
        update(current);
      }
    };
    audio.src = nameAudioUrl(name);
    audio.playbackRate = speed;
    void audio.play().catch(() => { if (!current?.paused) fail(); });
  }

  return {
    play,
    stop,
    dispose: reset,
    setSpeed(value: number) {
      speed = value;
      audio.defaultPlaybackRate = value;
      audio.playbackRate = value;
    },
    togglePause() {
      if (!current) return;
      if (!current.paused) {
        current = { ...current, paused: true };
        audio.pause();
        update(current);
        return;
      }
      const ticket = session;
      const name = current.name;
      current = { ...current, paused: false };
      update(current);
      void audio.play().catch(() => {
        if (ticket !== session || current?.paused) return;
        stop();
        onError(name);
      });
    },
  };
}
