let audio: AudioContext | undefined;
let wind: GainNode | undefined;
export function ambience(cars: number) {
  if (!audio) return;
  if (cars && !wind) {
    const source = audio.createBufferSource(),
      filter = audio.createBiquadFilter();
    source.buffer = audio.createBuffer(
      1,
      audio.sampleRate * 2,
      audio.sampleRate,
    );
    const samples = source.buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    source.loop = true;
    filter.frequency.value = 350;
    wind = audio.createGain();
    wind.gain.value = 0;
    source.connect(filter).connect(wind).connect(audio.destination);
    source.start();
  }
  wind?.gain.setTargetAtTime(
    localStorage.sound === "false" || localStorage.important === "true"
      ? 0
      : Math.min(0.055, cars * 0.007) * Number(localStorage.volume ?? 0.7),
    audio.currentTime,
    0.25,
  );
}
export function tone(freq: number) {
  if (
    localStorage.sound === "false" ||
    !window.AudioContext ||
    (localStorage.important === "true" && freq > 200 && freq < 800)
  )
    return;
  audio ??= new AudioContext();
  const a = audio.createOscillator(),
    v = audio.createGain();
  a.frequency.value = freq;
  v.gain.value = 0.065 * Number(localStorage.volume ?? 0.7);
  v.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.32);
  a.connect(v).connect(audio.destination);
  a.start();
  a.stop(audio.currentTime + 0.33);
}
