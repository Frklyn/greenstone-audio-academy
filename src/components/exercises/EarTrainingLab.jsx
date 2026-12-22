import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Play, Square, RotateCcw, CheckCircle2, XCircle, Radio } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Badge, Note } from '../ui';

const BANDS = [
  { hz: 63, label: '63 Hz', name: 'Sub', desc: 'Sub-bass weight & kick rumble' },
  { hz: 125, label: '125 Hz', name: 'Warmth', desc: 'Low vocal body & bass boom' },
  { hz: 250, label: '250 Hz', name: 'Mud', desc: 'Muddy low-mid buildup' },
  { hz: 500, label: '500 Hz', name: 'Boxy', desc: 'Hollow / cardboard mid-range' },
  { hz: 1000, label: '1 kHz', name: 'Honk', desc: 'Nasal / megaphone ring' },
  { hz: 2500, label: '2.5 kHz', name: 'Presence / Harsh', desc: 'Vocal bite & ear-fatiguing ring' },
  { hz: 6300, label: '6.3 kHz', name: 'Sibilance', desc: 'Sharp "S" sounds & cymbal edge' },
];

const TOTAL_ROUNDS = 5;
const MAX_SAFE_GAIN = 0.15;

function createPinkNoiseBuffer(ctx, durationSec = 2) {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
    b6 = white * 0.115926;
  }
  return buffer;
}

function pickRandomBand(excludeHz = null) {
  const pool = excludeHz ? BANDS.filter((b) => b.hz !== excludeHz) : BANDS;
  return pool[Math.floor(Math.random() * pool.length)];
}

export default function EarTrainingLab() {
  const store = useStore();

  // Shared Web Audio Context
  const ctxRef = useRef(null);
  const drillNodesRef = useRef(null);
  const phaseNodesRef = useRef(null);

  // Drill state
  const [volume, setVolume] = useState(0.08);
  const [sourceMode, setSourceMode] = useState('sine'); // 'sine' | 'pink'
  const [isPlayingDrill, setIsPlayingDrill] = useState(false);
  const [targetBand, setTargetBand] = useState(() => pickRandomBand());
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [pickedHz, setPickedHz] = useState(null);
  const [finished, setFinished] = useState(false);

  // Phase demo state
  const [isPlayingPhase, setIsPlayingPhase] = useState(false);
  const [phaseInverted, setPhaseInverted] = useState(false);

  const ensureContext = () => {
    if (!ctxRef.current) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume();
    }
    return ctxRef.current;
  };

  const stopDrillAudio = () => {
    const nodes = drillNodesRef.current;
    const ctx = ctxRef.current;
    if (nodes && ctx) {
      const now = ctx.currentTime;
      try {
        nodes.gain.gain.cancelScheduledValues(now);
        nodes.gain.gain.setValueAtTime(nodes.gain.gain.value, now);
        nodes.gain.gain.linearRampToValueAtTime(0, now + 0.04);
        const src = nodes.source;
        setTimeout(() => {
          try {
            src.stop();
            src.disconnect();
            nodes.filter?.disconnect();
            nodes.gain.disconnect();
          } catch {
            // already stopped
          }
        }, 55);
      } catch {
        // ignore cleanup errors
      }
      drillNodesRef.current = null;
    }
    setIsPlayingDrill(false);
  };

  const stopPhaseAudio = () => {
    const nodes = phaseNodesRef.current;
    const ctx = ctxRef.current;
    if (nodes && ctx) {
      const now = ctx.currentTime;
      try {
        nodes.master.gain.cancelScheduledValues(now);
        nodes.master.gain.setValueAtTime(nodes.master.gain.value, now);
        nodes.master.gain.linearRampToValueAtTime(0, now + 0.04);
        setTimeout(() => {
          try {
            nodes.oscA.stop();
            nodes.oscB.stop();
            nodes.oscA.disconnect();
            nodes.oscB.disconnect();
            nodes.gainA.disconnect();
            nodes.gainB.disconnect();
            nodes.master.disconnect();
          } catch {
            // already stopped
          }
        }, 55);
      } catch {
        // ignore
      }
      phaseNodesRef.current = null;
    }
    setIsPlayingPhase(false);
  };

  const stopAllAudio = () => {
    stopDrillAudio();
    stopPhaseAudio();
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (drillNodesRef.current) {
        try { drillNodesRef.current.source.stop(); } catch { /* noop */ }
        drillNodesRef.current = null;
      }
      if (phaseNodesRef.current) {
        try {
          phaseNodesRef.current.oscA.stop();
          phaseNodesRef.current.oscB.stop();
        } catch { /* noop */ }
        phaseNodesRef.current = null;
      }
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
    };
  }, []);

  // Update active gain smoothly when master volume slider moves
  useEffect(() => {
    const safeVol = Math.min(MAX_SAFE_GAIN, Math.max(0, volume));
    const ctx = ctxRef.current;
    if (!ctx) return;
    const now = ctx.currentTime;
    if (drillNodesRef.current) {
      drillNodesRef.current.gain.gain.cancelScheduledValues(now);
      drillNodesRef.current.gain.gain.setValueAtTime(drillNodesRef.current.gain.gain.value, now);
      drillNodesRef.current.gain.gain.linearRampToValueAtTime(safeVol, now + 0.03);
    }
    if (phaseNodesRef.current) {
      phaseNodesRef.current.master.gain.cancelScheduledValues(now);
      phaseNodesRef.current.master.gain.setValueAtTime(phaseNodesRef.current.master.gain.value, now);
      phaseNodesRef.current.master.gain.linearRampToValueAtTime(safeVol, now + 0.03);
    }
  }, [volume]);

  // Update phase B polarity smoothly when toggled while playing
  useEffect(() => {
    const ctx = ctxRef.current;
    const nodes = phaseNodesRef.current;
    if (!ctx || !nodes) return;
    const now = ctx.currentTime;
    const targetB = phaseInverted ? -0.5 : 0.5;
    nodes.gainB.gain.cancelScheduledValues(now);
    nodes.gainB.gain.setValueAtTime(nodes.gainB.gain.value, now);
    nodes.gainB.gain.linearRampToValueAtTime(targetB, now + 0.04);
  }, [phaseInverted]);

  const playTargetTone = (band = targetBand, mode = sourceMode) => {
    stopAllAudio();
    const ctx = ensureContext();
    const now = ctx.currentTime;
    const safeVol = Math.min(MAX_SAFE_GAIN, Math.max(0, volume));

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(safeVol, now + 0.035);
    gain.connect(ctx.destination);

    let source;
    let filter = null;

    if (mode === 'sine') {
      source = ctx.createOscillator();
      source.type = 'sine';
      source.frequency.setValueAtTime(band.hz, now);
      source.connect(gain);
      source.start(now);
    } else {
      source = ctx.createBufferSource();
      source.buffer = createPinkNoiseBuffer(ctx, 2.5);
      source.loop = true;

      filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(band.hz, now);
      filter.Q.setValueAtTime(8, now);

      // Slight makeup gain for narrow bandpass while still staying under safe ceiling
      const makeup = ctx.createGain();
      makeup.gain.setValueAtTime(1.4, now);

      source.connect(filter);
      filter.connect(makeup);
      makeup.connect(gain);
      source.start(now);
    }

    drillNodesRef.current = { source, filter, gain };
    setIsPlayingDrill(true);
  };

  const togglePhaseDemo = () => {
    if (isPlayingPhase) {
      stopPhaseAudio();
      return;
    }
    stopDrillAudio();
    const ctx = ensureContext();
    const now = ctx.currentTime;
    const safeVol = Math.min(MAX_SAFE_GAIN, Math.max(0, volume));

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = 'sine';
    oscB.type = 'sine';
    oscA.frequency.setValueAtTime(180, now);
    oscB.frequency.setValueAtTime(180, now);

    const gainA = ctx.createGain();
    const gainB = ctx.createGain();
    gainA.gain.setValueAtTime(0.5, now);
    gainB.gain.setValueAtTime(phaseInverted ? -0.5 : 0.5, now);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0, now);
    master.gain.linearRampToValueAtTime(safeVol, now + 0.04);

    oscA.connect(gainA);
    oscB.connect(gainB);
    gainA.connect(master);
    gainB.connect(master);
    master.connect(ctx.destination);

    // Start both oscillators on the exact same sample timestamp so 0° / 180° is sample-accurate
    oscA.start(now);
    oscB.start(now);

    phaseNodesRef.current = { oscA, oscB, gainA, gainB, master };
    setIsPlayingPhase(true);
  };

  const handleGuess = (hz) => {
    if (pickedHz !== null || finished) return;
    stopDrillAudio();
    setPickedHz(hz);
    const isCorrect = hz === targetBand.hz;
    const nextScore = isCorrect ? score + 1 : score;
    setScore(nextScore);
    setStreak((s) => (isCorrect ? s + 1 : 0));

    if (round >= TOTAL_ROUNDS) {
      setFinished(true);
      if (nextScore >= 4) {
        store.recordExercise('earTraining', nextScore / TOTAL_ROUNDS);
      }
    }
  };

  const nextRound = () => {
    const next = pickRandomBand(targetBand.hz);
    setTargetBand(next);
    setPickedHz(null);
    setRound((r) => r + 1);
    playTargetTone(next, sourceMode);
  };

  const resetDrill = () => {
    stopDrillAudio();
    setTargetBand(pickRandomBand());
    setRound(1);
    setScore(0);
    setStreak(0);
    setPickedHz(null);
    setFinished(false);
  };

  const passedDrill = finished && score >= 4;
  const volPct = Math.round((volume / MAX_SAFE_GAIN) * 100);

  return (
    <div className="space-y-5">
      {/* Section 1: Frequency & Feedback Ring Recognition Drill */}
      <div className="card space-y-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="eyebrow">Web Audio Ear Training</div>
            <h3 className="mt-1 text-lg font-semibold">Frequency &amp; Feedback Ring Recognition</h3>
            <p className="text-sm text-neutral-400">
              Press <strong>Play Tone</strong>, identify the ringing frequency band, and score <strong>4/5 or higher</strong> to pass. Output is safety-limited to protect your ears.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Round {Math.min(round, TOTAL_ROUNDS)}/{TOTAL_ROUNDS}</Badge>
            <Badge className={score >= 4 ? '!border-white !bg-white !text-black' : ''}>Score {score}/{TOTAL_ROUNDS}</Badge>
            <Badge>Streak {streak}</Badge>
          </div>
        </div>

        {/* Transport + Mode + Safe Volume Bar */}
        <div className="grid gap-4 border border-white/15 bg-black p-4 md:grid-cols-12 md:items-center">
          <div className="flex flex-wrap items-center gap-2 md:col-span-5">
            {!finished ? (
              <button
                className="btn-primary"
                onClick={() => playTargetTone(targetBand, sourceMode)}
              >
                <Play className="h-4 w-4" />
                {isPlayingDrill ? 'Replay Tone' : 'Play Tone'}
              </button>
            ) : (
              <button className="btn-primary" onClick={resetDrill}>
                <RotateCcw className="h-4 w-4" />
                New 5-Round Set
              </button>
            )}
            <button
              className="btn-ghost"
              onClick={stopAllAudio}
              disabled={!isPlayingDrill && !isPlayingPhase}
            >
              <Square className="h-4 w-4" />
              Stop
            </button>
          </div>

          <div className="flex items-center gap-1.5 md:col-span-3">
            <button
              onClick={() => {
                setSourceMode('sine');
                if (isPlayingDrill) playTargetTone(targetBand, 'sine');
              }}
              className={`flex-1 border px-2.5 py-2 text-[11px] font-medium uppercase tracking-[0.16em] transition ${
                sourceMode === 'sine'
                  ? 'border-white bg-white text-black'
                  : 'border-white/20 text-neutral-400 hover:border-white hover:text-white'
              }`}
            >
              Sine Ring
            </button>
            <button
              onClick={() => {
                setSourceMode('pink');
                if (isPlayingDrill) playTargetTone(targetBand, 'pink');
              }}
              className={`flex-1 border px-2.5 py-2 text-[11px] font-medium uppercase tracking-[0.16em] transition ${
                sourceMode === 'pink'
                  ? 'border-white bg-white text-black'
                  : 'border-white/20 text-neutral-400 hover:border-white hover:text-white'
              }`}
            >
              Pink Band
            </button>
          </div>

          <div className="flex items-center gap-3 md:col-span-4">
            {volume === 0 ? (
              <VolumeX className="h-4 w-4 shrink-0 text-neutral-500" />
            ) : (
              <Volume2 className="h-4 w-4 shrink-0 text-white" />
            )}
            <div className="flex-1">
              <div className="flex justify-between text-[10px] uppercase tracking-[0.18em] text-neutral-400">
                <span>Master Vol (Limited)</span>
                <span className="font-mono text-white">{volPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={MAX_SAFE_GAIN}
                step={0.005}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="mt-1 w-full accent-white"
              />
            </div>
          </div>
        </div>

        {/* 7 Frequency Band Buttons */}
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {BANDS.map((band) => {
            const isPicked = pickedHz === band.hz;
            const isAnswer = targetBand.hz === band.hz;
            let stateStyle = 'border-white/20 bg-black text-white hover:border-white';
            if (pickedHz !== null) {
              if (isAnswer) {
                stateStyle = 'border-white bg-white text-black';
              } else if (isPicked) {
                stateStyle = 'border-red-500/70 bg-red-500/15 text-red-200';
              } else {
                stateStyle = 'border-white/10 bg-black text-neutral-500 opacity-60';
              }
            }
            return (
              <button
                key={band.hz}
                onClick={() => handleGuess(band.hz)}
                disabled={pickedHz !== null || finished}
                className={`border p-3.5 text-left transition ${stateStyle}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-semibold">{band.label}</span>
                  {pickedHz !== null && isAnswer && <CheckCircle2 className="h-4 w-4" />}
                  {pickedHz !== null && isPicked && !isAnswer && <XCircle className="h-4 w-4" />}
                </div>
                <div className={`mt-1 text-xs font-medium uppercase tracking-[0.14em] ${pickedHz !== null && isAnswer ? 'text-black/80' : 'text-neutral-300'}`}>
                  {band.name}
                </div>
                <div className={`mt-1 text-[11px] ${pickedHz !== null && isAnswer ? 'text-black/70' : 'text-neutral-500'}`}>
                  {band.desc}
                </div>
              </button>
            );
          })}
        </div>

        {/* Per-round feedback */}
        {pickedHz !== null && !finished && (
          <div className="flex flex-wrap items-center justify-between gap-3 border border-white/15 bg-[#121212] p-4">
            <div className="text-sm">
              {pickedHz === targetBand.hz ? (
                <span className="text-white">
                  <strong>Correct!</strong> That was <strong>{targetBand.label} ({targetBand.name})</strong> — {targetBand.desc}.
                </span>
              ) : (
                <span className="text-amber-200">
                  <strong>Close!</strong> That was <strong>{targetBand.label} ({targetBand.name})</strong> ({targetBand.desc}).
                </span>
              )}
            </div>
            <button className="btn-primary !py-2" onClick={nextRound}>
              Next Round ({round + 1}/{TOTAL_ROUNDS})
            </button>
          </div>
        )}

        {/* Set completion summary */}
        {finished && (
          <Note tone={passedDrill ? 'ok' : 'warn'}>
            {passedDrill
              ? `Passed! You identified ${score}/${TOTAL_ROUNDS} frequency bands. Ear Training completion has been recorded.`
              : `You scored ${score}/${TOTAL_ROUNDS}. Aim for 4/5 or higher to record completion — click "New 5-Round Set" to try again.`}
          </Note>
        )}
      </div>

      {/* Section 2: Audible Phase Demo */}
      <div className="card space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="eyebrow">Audible Phase Cancellation</div>
            <h3 className="mt-1 text-lg font-semibold">180 Hz Dual-Wave Phase Demo</h3>
            <p className="text-sm text-neutral-400">
              Hear two identical <strong>180 Hz</strong> sine waves summed together. Flip Wave B to <strong>180° Out of Phase</strong> and listen to the sound vanish completely.
            </p>
          </div>
          <Badge className={isPlayingPhase ? '!border-white !text-white' : ''}>
            <Radio className="mr-1.5 h-3 w-3" />
            {isPlayingPhase ? (phaseInverted ? 'ACTIVE · 180° CANCELLED' : 'ACTIVE · 0° REINFORCED') : 'STANDBY'}
          </Badge>
        </div>

        <div className="grid gap-3 border border-white/15 bg-black p-4 sm:grid-cols-3 sm:items-center">
          <button
            className={isPlayingPhase ? 'btn-danger' : 'btn-primary'}
            onClick={togglePhaseDemo}
          >
            {isPlayingPhase ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {isPlayingPhase ? 'Stop 180 Hz Demo' : 'Play 180 Hz Waves'}
          </button>

          <button
            onClick={() => setPhaseInverted(false)}
            className={`border px-4 py-2.5 text-xs font-medium uppercase tracking-[0.18em] transition ${
              !phaseInverted
                ? 'border-white bg-white text-black'
                : 'border-white/25 text-neutral-300 hover:border-white'
            }`}
          >
            0° In Phase (+6 dB)
          </button>

          <button
            onClick={() => setPhaseInverted(true)}
            className={`border px-4 py-2.5 text-xs font-medium uppercase tracking-[0.18em] transition ${
              phaseInverted
                ? 'border-red-500 bg-red-500/20 text-red-200'
                : 'border-white/25 text-neutral-300 hover:border-white'
            }`}
          >
            180° Out of Phase (Ø)
          </button>
        </div>

        <Note tone={phaseInverted ? 'warn' : 'info'}>
          {phaseInverted
            ? '180° Out of Phase: Wave B is inverted (−1 × Wave A). Positive and negative air-pressure peaks collide and cancel to silence — exactly what happens when two snare mics or miswired XLR cables fight each other.'
            : '0° In Phase: Both 180 Hz waves peak at the same instant, adding constructively (+6 dB summed amplitude). Toggle to 180° while playing to hear instant cancellation.'}
        </Note>
      </div>
    </div>
  );
}
