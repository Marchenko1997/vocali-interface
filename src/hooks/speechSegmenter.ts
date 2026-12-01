const SPEECH_THRESHOLD = 0.02; // громкость, выше которой считаем, что человек говорит
const SILENCE_MS = 700; // столько тишины подряд = конец фразы
const MIN_SPEECH_MS = 300; // фразы короче не отправляем (щелчок, кашель)
const MAX_UTTERANCE_MS = 10000; // страховка: фраза не длиннее 10 секунд
const CHECK_EVERY_MS = 50; // как часто измеряем громкость



export interface SpeechSegmenter {
  stop: () => void;
}

function readVolume(analyser: AnalyserNode, buffer: Float32Array<ArrayBuffer>): number {
  analyser.getFloatTimeDomainData(buffer);
  let sum = 0;
  for (const sample of buffer) sum += sample * sample;
  return Math.sqrt(sum / buffer.length);
}

export function createSpeechSegmenter(
  stream: MediaStream,
  onUtterance: (blob: Blob) => void,
): SpeechSegmenter {
  const audioContext = new AudioContext();
  const analyser = audioContext.createAnalyser();
  analyser.fftSize = 1024;
  audioContext.createMediaStreamSource(stream).connect(analyser);
  const buffer = new Float32Array(analyser.fftSize);

  const mimeType = MediaRecorder.isTypeSupported("audio/webm")
    ? "audio/webm"
    : "audio/ogg";
  let recorder: MediaRecorder | null = null;
  let speechStartedAt = 0;
  let lastLoudAt = 0;

  const startUtterance = (now: number) => {
    recorder = new MediaRecorder(stream, { mimeType });
    recorder.start();
    speechStartedAt = now;
  };

  const endUtterance = () => {
    if (!recorder) return;
    const spokenMs = lastLoudAt - speechStartedAt;
    const finished = recorder;
    recorder = null;
    finished.ondataavailable = (e) => {
      if (spokenMs >= MIN_SPEECH_MS && e.data.size > 0) onUtterance(e.data);
    };
    finished.stop();
  };

  const timer = setInterval(() => {
    const now = performance.now();
    const isLoud = readVolume(analyser, buffer) > SPEECH_THRESHOLD;

    if (isLoud) {
      if (!recorder) startUtterance(now);
      lastLoudAt = now;
    } else if (recorder && now - lastLoudAt > SILENCE_MS) {
      endUtterance();
    }

    if (recorder && now - speechStartedAt > MAX_UTTERANCE_MS) endUtterance();
  }, CHECK_EVERY_MS);

  return {
    stop: () => {
      clearInterval(timer);
      if (recorder) {
        recorder.ondataavailable = null;
        recorder.stop();
        recorder = null;
      }
      audioContext.close();
    },
  };
}
