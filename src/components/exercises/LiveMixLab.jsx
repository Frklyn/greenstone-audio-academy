import { useEffect, useRef, useState } from 'react';
import { Play, Square, Volume2, SlidersHorizontal, CheckCircle2, RotateCcw, Activity } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Badge, Note } from '../ui';

const EQ_BANDS = [
  { hz: 250, label: '250 Hz' },
  { hz: 500, label: '500 Hz' },
  { hz: 1000, label: '1 kHz' },
  { hz: 2500, label: '2.5 kHz' },
  { hz: 4000, label: '4 kHz' },
  { hz: 6300, label: '6.3 kHz' },
];

const ROUNDS_TO_PASS = 3;
const MAX_SAFE_GAIN = 0.14;

function buildPinkNoiseBuffer(ctx, durationSec = 3) {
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
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
    b6 = white * 0.115926;
  }
  return buffer;
}

function initialCuts() {
  return Object.fromEntries(EQ_BANDS.map((b) => [b.hz, 0]));
}

function randomTargetBand(excludeHz = null) {
  const pool = excludeHz ? EQ_BANDS.filter((b) => b.hz !== excludeHz) : EQ_BANDS;
  return pool[Math.floor(Math.random() * pool.length)];
}

export default function LiveMixLab() {
  const store = useStore();
  const ctxRef = useRef(null);
  const fbNodesRef = useRef(null);
  const sandboxNodesRef = useRef(null);
  const peakTimerRef = useRef(null);
  const meterRafRef = useRef(null);

  // Feedback Hunter state
  const [volume, setVolume] = useState(0.08);
  const [isRunningFb, setIsRunningFb] = useState(false);
  const [targetBand, setTargetBand] = useState(() => randomTargetBand());
  const [cuts, setCuts] = useState(initialCuts);
  const [roundsCleared, setRoundsCleared] = useState(0);
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  // HPF & Compression Sandbox state
  const [isRunningSandbox, setIsRunningSandbox] = useState(false);
  const [hpfOn, setHpfOn] = useState(false);
  const [compOn, setCompOn] = useState(false);
  const [grDb, setGrDb] = useState(0);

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

  const stopFeedbackAudio = () => {
    const nodes = fbNodesRef.current;
    const ctx = ctxRef.current;
    if (nodes && ctx) {
      const now = ctx.currentTime;
      try {
        nodes.master.gain.cancelScheduledValues(now);
        nodes.master.gain.setValueAtTime(nodes.master.gain.value, now);
        nodes.master.gain.linearRampToValueAtTime(0, now + 0.04);
        setTimeout(() => {
          try {
            nodes.noiseSrc.stop();
            nodes.ringOsc.stop();
            nodes.noiseSrc.disconnect();
            nodes.ringOsc.disconnect();
            nodes.filters.forEach((f) => f.disconnect());
            nodes.master.disconnect();
          } catch { /* noop */ }
        }, 55);
      } catch { /* noop */ }
      fbNodesRef.current = null;
    }
    setIsRunningFb(false);
  };

  const stopSandboxAudio = () => {
    if (peakTimerRef.current) {
      clearInterval(peakTimerRef.current);
      peakTimerRef.current = null;
    }
    if (meterRafRef.current) {
      cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
    const nodes = sandboxNodesRef.current;
    const ctx = ctxRef.current;
    if (nodes && ctx) {
      const now = ctx.currentTime;
      try {
        nodes.master.gain.cancelScheduledValues(now);
        nodes.master.gain.setValueAtTime(nodes.master.gain.value, now);
        nodes.master.gain.linearRampToValueAtTime(0, now + 0.04);
        setTimeout(() => {
          try {
            nodes.oscLow.stop();
            nodes.oscMid.stop();
            nodes.oscHigh.stop();
            nodes.oscLow.disconnect();
            nodes.oscMid.disconnect();
            nodes.oscHigh.disconnect();
            nodes.envGain.disconnect();
            nodes.hpf.disconnect();
            nodes.comp.disconnect();
            nodes.master.disconnect();
          } catch { /* noop */ }
        }, 55);
      } catch { /* noop */ }
      sandboxNodesRef.current = null;
    }
    setGrDb(0);
    setIsRunningSandbox(false);
  };

  useEffect(() => {
    return () => {
      if (peakTimerRef.current) clearInterval(peakTimerRef.current);
      if (meterRafRef.current) cancelAnimationFrame(meterRafRef.current);
      if (fbNodesRef.current) {
        try {
          fbNodesRef.current.noiseSrc.stop();
          fbNodesRef.current.ringOsc.stop();
        } catch { /* noop */ }
        fbNodesRef.current = null;
      }
      if (sandboxNodesRef.current) {
        try {
          sandboxNodesRef.current.oscLow.stop();
          sandboxNodesRef.current.oscMid.stop();
          sandboxNodesRef.current.oscHigh.stop();
        } catch { /* noop */ }
        sandboxNodesRef.current = null;
      }
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
    };
  }, []);

  // Live update master volume
  useEffect(() => {
    const safeVol = Math.min(MAX_SAFE_GAIN, Math.max(0, volume));
    const ctx = ctxRef.current;
    if (!ctx) return;
    const now = ctx.currentTime;
    if (fbNodesRef.current) {
      fbNodesRef.current.master.gain.cancelScheduledValues(now);
      fbNodesRef.current.master.gain.setValueAtTime(fbNodesRef.current.master.gain.value, now);
      fbNodesRef.current.master.gain.linearRampToValueAtTime(safeVol, now + 0.03);
    }
    if (sandboxNodesRef.current) {
      sandboxNodesRef.current.master.gain.cancelScheduledValues(now);
      sandboxNodesRef.current.master.gain.setValueAtTime(sandboxNodesRef.current.master.gain.value, now);
      sandboxNodesRef.current.master.gain.linearRampToValueAtTime(safeVol, now + 0.03);
    }
  }, [volume]);

  // Live update 6-band EQ peaking filters when user drags faders
  useEffect(() => {
    const nodes = fbNodesRef.current;
    const ctx = ctxRef.current;
    if (!nodes || !ctx) return;
    const now = ctx.currentTime;
    EQ_BANDS.forEach((band, i) => {
      const db = cuts[band.hz] ?? 0;
      nodes.filters[i].gain.setTargetAtTime(db, now, 0.025);
    });
    // Also attenuate the dedicated ring oscillator extra strongly when its band is cut so the "kill" is unmistakable
    const targetCut = cuts[targetBand.hz] ?? 0;
    const ringAmp = targetCut <= -9 ? 0.04 : 0.48 * Math.pow(10, targetCut / 20);
    nodes.ringGain.gain.setTargetAtTime(ringAmp, now, 0.03);
  }, [cuts, targetBand]);

  // Live update HPF & Compressor routing in sandbox
  useEffect(() => {
    const nodes = sandboxNodesRef.current;
    const ctx = ctxRef.current;
    if (!nodes || !ctx) return;
    const now = ctx.currentTime;
    // HPF bypass by dropping cutoff to 10 Hz vs 100 Hz (steeply removes the 65 Hz rumble)
    nodes.hpf.frequency.setTargetAtTime(hpfOn ? 115 : 10, now, 0.02);
    // Compressor bypass via ratio 1:1 / threshold 0 dB vs active 10:1 / -26 dB
    nodes.comp.threshold.setTargetAtTime(compOn ? -26 : 0, now, 0.02);
    nodes.comp.ratio.setTargetAtTime(compOn ? 10 : 1, now, 0.02);
  }, [hpfOn, compOn]);

  const startFeedbackDrill = (band = targetBand, currentCuts = cuts) => {
    stopSandboxAudio();
    stopFeedbackAudio();
    const ctx = ensureContext();
    const now = ctx.currentTime;
    const safeVol = Math.min(MAX_SAFE_GAIN, Math.max(0, volume));

    // Soft pink-noise room bed
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buildPinkNoiseBuffer(ctx, 3);
    noiseSrc.loop = true;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.45, now);

    // Narrow feedback ring at target frequency
    const ringOsc = ctx.createOscillator();
    ringOsc.type = 'sine';
    ringOsc.frequency.setValueAtTime(band.hz, now);
    const ringGain = ctx.createGain();
    const initialCut = currentCuts[band.hz] ?? 0;
    ringGain.gain.setValueAtTime(initialCut <= -9 ? 0.04 : 0.48 * Math.pow(10, initialCut / 20), now);

    // 6-band peaking EQ chain
    const filters = EQ_BANDS.map((b) => {
      const f = ctx.createBiquadFilter();
      f.type = 'peaking';
      f.frequency.setValueAtTime(b.hz, now);
      f.Q.setValueAtTime(4.5, now);
      f.gain.setValueAtTime(currentCuts[b.hz] ?? 0, now);
      return f;
    });

    const sumNode = ctx.createGain();
    noiseSrc.connect(noiseGain);
    noiseGain.connect(sumNode);
    ringOsc.connect(ringGain);
    ringGain.connect(sumNode);

    let chain = sumNode;
    filters.forEach((f) => {
      chain.connect(f);
      chain = f;
    });

    const master = ctx.createGain();
    master.gain.setValueAtTime(0, now);
    master.gain.linearRampToValueAtTime(safeVol, now + 0.04);
    chain.connect(master);
    master.connect(ctx.destination);

    noiseSrc.start(now);
    ringOsc.start(now);

    fbNodesRef.current = { noiseSrc, ringOsc, ringGain, filters, master };
    setIsRunningFb(true);
  };

  const setBandCut = (hz, db) => {
    setCuts((prev) => ({ ...prev, [hz]: db }));
  };

  const checkFeedbackKill = () => {
    const targetCut = cuts[targetBand.hz] ?? 0;
    const wrongCuts = EQ_BANDS.filter((b) => b.hz !== targetBand.hz && (cuts[b.hz] ?? 0) <= -6);

    if (targetCut <= -9 && wrongCuts.length === 0) {
      const nextCleared = roundsCleared + 1;
      setRoundsCleared(nextCleared);
      stopFeedbackAudio();
      if (nextCleared >= ROUNDS_TO_PASS) {
        store.recordExercise('liveMix', 1);
        setFeedbackMsg({
          tone: 'ok',
          text: `Feedback killed cleanly at ${targetBand.label}! You cleared ${nextCleared}/${ROUNDS_TO_PASS} rounds — Live Mix Lab passed and recorded.`,
        });
      } else {
        setFeedbackMsg({
          tone: 'ok',
          text: `Surgical cut! You notched ${targetBand.label} (${targetCut} dB) without hollowing out the rest of the mix. Ready for Round ${nextCleared + 1}.`,
        });
      }
    } else if (targetCut > -9) {
      setFeedbackMsg({
        tone: 'warn',
        text: `The feedback ring is still ringing! Pull the offending band down to at least −9 dB or −12 dB. (Listen closely to the pitch of the ring.)`,
      });
    } else {
      setFeedbackMsg({
        tone: 'warn',
        text: `You caught ${targetBand.label}, but you also cut ${wrongCuts.map((b) => b.label).join(', ')}. Reset the wrong bands to 0 dB so you don't destroy the vocal tone!`,
      });
    }
  };

  const nextFeedbackRound = () => {
    const nextBand = randomTargetBand(targetBand.hz);
    const fresh = initialCuts();
    setTargetBand(nextBand);
    setCuts(fresh);
    setFeedbackMsg(null);
    startFeedbackDrill(nextBand, fresh);
  };

  const resetFeedbackLab = () => {
    stopFeedbackAudio();
    setRoundsCleared(0);
    setTargetBand(randomTargetBand());
    setCuts(initialCuts());
    setFeedbackMsg(null);
  };

  const toggleSandbox = () => {
    if (isRunningSandbox) {
      stopSandboxAudio();
      return;
    }
    stopFeedbackAudio();
    const ctx = ensureContext();
    const now = ctx.currentTime;
    const safeVol = Math.min(MAX_SAFE_GAIN, Math.max(0, volume));

    // Warm low rumble (65 Hz) + vocal body (220 Hz) + upper harmonic (440 Hz)
    const oscLow = ctx.createOscillator();
    const oscMid = ctx.createOscillator();
    const oscHigh = ctx.createOscillator();
    oscLow.type = 'sine';
    oscMid.type = 'triangle';
    oscHigh.type = 'sine';
    oscLow.frequency.setValueAtTime(65, now);
    oscMid.frequency.setValueAtTime(220, now);
    oscHigh.frequency.setValueAtTime(440, now);

    const gLow = ctx.createGain();
    const gMid = ctx.createGain();
    const gHigh = ctx.createGain();
    gLow.gain.setValueAtTime(0.65, now);
    gMid.gain.setValueAtTime(0.35, now);
    gHigh.gain.setValueAtTime(0.15, now);

    const envGain = ctx.createGain();
    envGain.gain.setValueAtTime(0.35, now);

    const hpf = ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.setValueAtTime(hpfOn ? 115 : 10, now);
    hpf.Q.setValueAtTime(0.7, now);

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(compOn ? -26 : 0, now);
    comp.knee.setValueAtTime(6, now);
    comp.ratio.setValueAtTime(compOn ? 10 : 1, now);
    comp.attack.setValueAtTime(0.004, now);
    comp.release.setValueAtTime(0.16, now);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0, now);
    master.gain.linearRampToValueAtTime(safeVol, now + 0.04);

    oscLow.connect(gLow);
    oscMid.connect(gMid);
    oscHigh.connect(gHigh);
    gLow.connect(envGain);
    gMid.connect(envGain);
    gHigh.connect(envGain);
    envGain.connect(hpf);
    hpf.connect(comp);
    comp.connect(master);
    master.connect(ctx.destination);

    oscLow.start(now);
    oscMid.start(now);
    oscHigh.start(now);

    // Periodic dynamic peaks every 850ms so the user hears the compressor clamp down on loud transients
    const triggerPeak = () => {
      if (!ctxRef.current || !sandboxNodesRef.current) return;
      const t = ctxRef.current.currentTime;
      const g = sandboxNodesRef.current.envGain.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(0.3, t);
      g.linearRampToValueAtTime(1.0, t + 0.03);
      g.exponentialRampToValueAtTime(0.3, t + 0.28);
    };
    triggerPeak();
    peakTimerRef.current = setInterval(triggerPeak, 850);

    sandboxNodesRef.current = { oscLow, oscMid, oscHigh, envGain, hpf, comp, master };
    setIsRunningSandbox(true);

    const updateMeter = () => {
      if (!sandboxNodesRef.current) return;
      setGrDb(Math.abs(Math.round(sandboxNodesRef.current.comp.reduction * 10) / 10));
      meterRafRef.current = requestAnimationFrame(updateMeter);
    };
    meterRafRef.current = requestAnimationFrame(updateMeter);
  };

  const volPct = Math.round((volume / MAX_SAFE_GAIN) * 100);

  return (
    <div className="space-y-5">
      {/* Section 1: Feedback Hunter & Subtractive EQ Drill */}
      <div className="card space-y-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="eyebrow">Live Subtractive EQ Drill</div>
            <h3 className="mt-1 text-lg font-semibold">Interactive Feedback Hunter</h3>
            <p className="text-sm text-neutral-400">
              Start the room feed, listen for the ringing frequency, and pull down <strong>only</strong> the offending EQ band (−9 dB to −12 dB) to kill the feedback. Clear <strong>{ROUNDS_TO_PASS} rounds</strong> to pass.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge className={roundsCleared >= ROUNDS_TO_PASS ? '!border-white !bg-white !text-black' : ''}>
              {Math.min(roundsCleared, ROUNDS_TO_PASS)}/{ROUNDS_TO_PASS} Cleared
            </Badge>
            <button className="btn-ghost !px-3 !py-1.5" onClick={resetFeedbackLab}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Transport & Volume */}
        <div className="grid gap-4 border border-white/15 bg-black p-4 md:grid-cols-12 md:items-center">
          <div className="flex flex-wrap items-center gap-2 md:col-span-7">
            <button
              className={isRunningFb ? 'btn-danger' : 'btn-primary'}
              onClick={() => (isRunningFb ? stopFeedbackAudio() : startFeedbackDrill())}
            >
              {isRunningFb ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {isRunningFb ? 'Stop Room Feed' : 'Start Room Feed'}
            </button>
            <button
              className="btn-ghost"
              onClick={checkFeedbackKill}
              disabled={feedbackMsg?.tone === 'ok'}
            >
              <CheckCircle2 className="h-4 w-4" />
              Kill the Feedback
            </button>
            {feedbackMsg?.tone === 'ok' && roundsCleared < ROUNDS_TO_PASS && (
              <button className="btn-primary" onClick={nextFeedbackRound}>
                Next Ring
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 md:col-span-5">
            <Volume2 className="h-4 w-4 shrink-0 text-white" />
            <div className="flex-1">
              <div className="flex justify-between text-[10px] uppercase tracking-[0.18em] text-neutral-400">
                <span>Monitor Vol (Safe)</span>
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

        {/* 6-Band Graphic EQ Strip */}
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {EQ_BANDS.map((band) => {
            const val = cuts[band.hz] ?? 0;
            const isCut = val < 0;
            return (
              <div
                key={band.hz}
                className={`flex flex-col justify-between border p-3.5 transition ${
                  isCut ? 'border-white bg-[#121212]' : 'border-white/15 bg-black'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-white">{band.label}</span>
                  <span className={`font-mono text-xs ${val <= -9 ? 'text-white font-semibold' : 'text-neutral-400'}`}>
                    {val === 0 ? '0 dB' : `${val} dB`}
                  </span>
                </div>

                {/* Visual level bar */}
                <div className="my-3 h-20 w-full border border-white/10 bg-black p-1 flex flex-col justify-end">
                  <div
                    className="w-full bg-white transition-all duration-150"
                    style={{ height: `${((12 + val) / 12) * 100}%`, opacity: isCut ? 0.9 : 0.35 }}
                  />
                </div>

                <input
                  type="range"
                  min={-12}
                  max={0}
                  step={3}
                  value={val}
                  onChange={(e) => setBandCut(band.hz, Number(e.target.value))}
                  className="w-full accent-white"
                />

                <div className="mt-2.5 flex gap-1">
                  <button
                    onClick={() => setBandCut(band.hz, 0)}
                    className={`flex-1 border py-1 text-[10px] font-mono uppercase ${
                      val === 0 ? 'border-white bg-white text-black' : 'border-white/20 text-neutral-400 hover:border-white'
                    }`}
                  >
                    0 dB
                  </button>
                  <button
                    onClick={() => setBandCut(band.hz, -12)}
                    className={`flex-1 border py-1 text-[10px] font-mono uppercase ${
                      val === -12 ? 'border-white bg-white text-black' : 'border-white/20 text-neutral-400 hover:border-white'
                    }`}
                  >
                    −12
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {feedbackMsg && <Note tone={feedbackMsg.tone}>{feedbackMsg.text}</Note>}
      </div>

      {/* Section 2: Interactive HPF & Compression Audio Sandbox */}
      <div className="card space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="eyebrow">Live Processing Sandbox</div>
            <h3 className="mt-1 text-lg font-semibold">100 Hz HPF &amp; Dynamics Compressor</h3>
            <p className="text-sm text-neutral-400">
              Audition a synthesized vocal-range signal with <strong>65 Hz rumble</strong> and <strong>periodic loud peaks</strong>. Toggle the 100 Hz High-Pass Filter and Compressor live to hear how they clean up and tame a channel.
            </p>
          </div>
          <Badge className={isRunningSandbox ? '!border-white !text-white' : ''}>
            <Activity className="mr-1.5 h-3 w-3" />
            GR: −{grDb.toFixed(1)} dB
          </Badge>
        </div>

        <div className="grid gap-3 border border-white/15 bg-black p-4 sm:grid-cols-3">
          <button
            className={isRunningSandbox ? 'btn-danger' : 'btn-primary'}
            onClick={toggleSandbox}
          >
            {isRunningSandbox ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {isRunningSandbox ? 'Stop Sandbox' : 'Play Test Signal'}
          </button>

          <button
            onClick={() => setHpfOn((v) => !v)}
            className={`flex items-center justify-center gap-2 border px-4 py-2.5 text-xs font-medium uppercase tracking-[0.18em] transition ${
              hpfOn
                ? 'border-white bg-white text-black'
                : 'border-white/25 text-neutral-300 hover:border-white'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            100 Hz HPF: {hpfOn ? 'ON' : 'OFF'}
          </button>

          <button
            onClick={() => setCompOn((v) => !v)}
            className={`flex items-center justify-center gap-2 border px-4 py-2.5 text-xs font-medium uppercase tracking-[0.18em] transition ${
              compOn
                ? 'border-white bg-white text-black'
                : 'border-white/25 text-neutral-300 hover:border-white'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            Compressor: {compOn ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Live Gain Reduction Meter */}
        <div className="border border-white/15 bg-black p-3">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-neutral-400">
            <span>Compressor Gain Reduction</span>
            <span className="font-mono text-white">−{grDb.toFixed(1)} dB</span>
          </div>
          <div className="mt-2 h-2 w-full bg-[#1a1a1a]">
            <div
              className="h-full bg-white transition-all duration-75"
              style={{ width: `${Math.min(100, (grDb / 18) * 100)}%` }}
            />
          </div>
          <div className="mt-2 text-xs text-neutral-400">
            {hpfOn && compOn
              ? 'Both engaged: 65 Hz sub rumble is stripped out and sudden volume spikes are leveled cleanly.'
              : hpfOn
                ? 'HPF ON: Notice the 65 Hz low-end rumble disappear immediately while the vocal fundamentals stay intact.'
                : compOn
                  ? 'Compressor ON: Notice how the periodic loud surges are clamped down while the quiet sustain stays steady.'
                  : 'Bypassed: You are hearing raw 65 Hz rumble plus uncontrolled dynamic volume spikes.'}
          </div>
        </div>
      </div>
    </div>
  );
}
