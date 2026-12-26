import { useEffect, useRef, useState } from 'react';
import { Play, Square, CheckCircle2, RotateCcw, SlidersHorizontal, Activity, Filter } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Badge, Note } from '../ui';
import { fmtHz } from '../../lib/dspMath';
import { BAND_COLORS, CompressorCurveGraph, ParametricEqGraph } from './DspVisuals';

const EQ_MISSIONS = [
  {
    id: 'mud',
    title: 'Mission 1: Carve Out Boxy Mud (300 Hz)',
    problemHz: 300,
    desc: 'Listen to the boxy 300 Hz low-mid buildup. Use Band 2 (LMF) to cut at least −5 dB around 220–420 Hz so the vocal opens up cleanly.',
    check: (b) => b.lmf.freq >= 220 && b.lmf.freq <= 420 && b.lmf.gain <= -5 && Math.abs(b.hf.gain) <= 6,
    hint: 'Select Band 2 (LMF), set Freq near 300 Hz (220–420 Hz), and pull Gain down to −5 dB or lower.',
  },
  {
    id: 'harsh',
    title: 'Mission 2: Tame Harsh Upper-Mid Bite (3 kHz)',
    problemHz: 3000,
    desc: 'A piercing 3 kHz resonance makes vocals fatiguing in the sanctuary. Use Band 3 (HMF) with a focused Q (≥ 1.8) to cut at least −5 dB between 2.2–4 kHz.',
    check: (b) => b.hmf.freq >= 2200 && b.hmf.freq <= 4000 && b.hmf.gain <= -5 && b.hmf.q >= 1.8,
    hint: 'Select Band 3 (HMF), set Freq near 3 kHz, raise Q to ≥ 1.8 (surgical notch), and cut Gain to −5 dB or lower.',
  },
  {
    id: 'air',
    title: 'Mission 3: Add Gentle Vocal Air (10 kHz Shelf)',
    problemHz: 0,
    desc: 'When a vocal sounds dull after cutting mud, use Band 4 (HF Shelf) between 8–12 kHz with a gentle +3 to +7 dB lift for clarity.',
    check: (b) => b.hf.type === 'highshelf' && b.hf.freq >= 8000 && b.hf.freq <= 12000 && b.hf.gain >= 3 && b.hf.gain <= 7,
    hint: 'Select Band 4 (HF), make sure it is set to Shelf, set Freq between 8–12 kHz, and boost Gain +3 to +7 dB.',
  },
];

const HPF_SOURCES = [
  {
    id: 'vocal',
    name: 'Lead Vocal',
    bodyHz: 220,
    rumbleGain: 0.65,
    why: 'Human vocals rarely have useful energy below 90–100 Hz. Cutting below 100 Hz removes footstep thumps, mic handling noise, and proximity boom.',
    check: (s) => s.on && s.freq >= 80 && s.freq <= 130,
    targetLabel: 'HPF ON · 80–130 Hz',
  },
  {
    id: 'acoustic',
    name: 'Acoustic Guitar',
    bodyHz: 196,
    rumbleGain: 0.55,
    why: 'Keeps the acoustic guitar bright and clear without fighting the Bass guitar and Kick drum in the subwoofers.',
    check: (s) => s.on && s.freq >= 75 && s.freq <= 125,
    targetLabel: 'HPF ON · 75–125 Hz',
  },
  {
    id: 'hat',
    name: 'Hi-Hat / Cymbals',
    bodyHz: 3200,
    rumbleGain: 0.6,
    why: 'Cymbals live in the high frequencies. A high HPF (200–350 Hz) strips out stage rumble and kick/tom bleed cleanly.',
    check: (s) => s.on && s.freq >= 200 && s.freq <= 360,
    targetLabel: 'HPF ON · 200–360 Hz',
  },
  {
    id: 'kick',
    name: 'Kick Drum',
    bodyHz: 58,
    rumbleGain: 0.8,
    why: 'Kick drums LIVE at 50–80 Hz! Putting a 100 Hz HPF on a Kick deletes all its weight and sub punch. Leave HPF OFF (or ≤ 35 Hz).',
    check: (s) => !s.on || s.freq <= 35,
    targetLabel: 'HPF OFF (or ≤ 35 Hz)',
  },
];

const COMP_MISSIONS = [
  {
    id: 'vocal',
    title: 'Mission 1: Smooth Live Worship Vocal',
    desc: 'Tame chorus belting while keeping consonants crisp. Dial Threshold −26 to −14 dB, Ratio 3:1–5:1, Attack 10–25 ms, Release 40–140 ms.',
    check: (c) => c.on && c.thresh >= -26 && c.thresh <= -14 && c.ratio >= 3 && c.ratio <= 5 && c.attack >= 10 && c.attack <= 25 && c.release >= 40 && c.release <= 140,
    hint: 'Engage Compressor, set Threshold −18 dB, Ratio 4:1, Attack 12 ms (preserves T/K/P consonants), Release 70–100 ms.',
  },
  {
    id: 'snare',
    title: 'Mission 2: Punchy Snare (Preserve the Crack)',
    desc: 'Let the initial stick transient punch through BEFORE the compressor clamps down on the ring. Set Attack 20–45 ms, Ratio 4:1–7:1, Threshold −24 to −10 dB.',
    check: (c) => c.on && c.attack >= 20 && c.attack <= 45 && c.ratio >= 4 && c.ratio <= 7 && c.thresh >= -24 && c.thresh <= -10,
    hint: 'A slower Attack (25–35 ms) lets the initial drum crack pass untouched before gain reduction grabs the tail.',
  },
  {
    id: 'limiter',
    title: 'Mission 3: Brickwall Peak Limiter',
    desc: 'Protect speakers or a broadcast feed from sudden spikes. Set Ratio ≥ 10:1, fast Attack ≤ 3 ms, and Hard Knee ≤ 3 dB.',
    check: (c) => c.on && c.ratio >= 10 && c.attack <= 3 && c.knee <= 3,
    hint: 'A Limiter is just a compressor with a high Ratio (10:1+), ultra-fast Attack (1–3 ms), and Hard Knee (0–3 dB).',
  },
];

const DEFAULT_EQ_BANDS = () => ({
  lf: { type: 'lowshelf', freq: 100, gain: 0, q: 0.8 },
  lmf: { type: 'peaking', freq: 350, gain: 0, q: 1.4 },
  hmf: { type: 'peaking', freq: 2500, gain: 0, q: 1.4 },
  hf: { type: 'highshelf', freq: 10000, gain: 0, q: 0.8 },
});

export default function EqHpfDynamicsLab() {
  const store = useStore();
  const [tab, setTab] = useState('eq'); // 'eq' | 'hpf' | 'dynamics'

  // EQ Tab State
  const [eqMissionIdx, setEqMissionIdx] = useState(0);
  const [eqBands, setEqBands] = useState(DEFAULT_EQ_BANDS);
  const [activeBand, setActiveBand] = useState('lmf');
  const [eqPassed, setEqPassed] = useState({});
  const [eqMsg, setEqMsg] = useState(null);
  const [eqPlaying, setEqPlaying] = useState(false);

  // HPF Tab State
  const [hpfSrcId, setHpfSrcId] = useState('vocal');
  const [hpfSettings, setHpfSettings] = useState({
    vocal: { on: false, freq: 100 },
    acoustic: { on: false, freq: 100 },
    hat: { on: false, freq: 100 },
    kick: { on: true, freq: 120 }, // intentionally wrong to fix!
  });
  const [hpfChecked, setHpfChecked] = useState(null);
  const [hpfPlaying, setHpfPlaying] = useState(false);

  // Dynamics Tab State
  const [compMissionIdx, setCompMissionIdx] = useState(0);
  const [comp, setComp] = useState({
    on: false,
    thresh: -18,
    ratio: 4,
    attack: 12,
    release: 80,
    knee: 6,
    makeup: 0,
  });
  const [compGr, setCompGr] = useState(0);
  const [compPassed, setCompPassed] = useState({});
  const [compMsg, setCompMsg] = useState(null);
  const [compPlaying, setCompPlaying] = useState(false);

  // Web Audio refs
  const ctxRef = useRef(null);
  const activeAudioRef = useRef(null);
  const timerRef = useRef(null);
  const rafRef = useRef(null);

  const ensureCtx = () => {
    if (!ctxRef.current) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume().catch(() => {});
    }
    return ctxRef.current;
  };

  const stopAllAudio = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (activeAudioRef.current) {
      const a = activeAudioRef.current;
      a.stops?.forEach((fn) => {
        try {
          fn();
        } catch {
          /* noop */
        }
      });
      activeAudioRef.current = null;
    }
    setEqPlaying(false);
    setHpfPlaying(false);
    setCompPlaying(false);
    setCompGr(0);
  };

  useEffect(() => {
    return () => {
      stopAllAudio();
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Stop audio when switching tabs
  const switchTab = (next) => {
    stopAllAudio();
    setTab(next);
  };

  // --- EQ AUDIO ENGINE ---
  const toggleEqAudio = () => {
    if (eqPlaying) {
      stopAllAudio();
      return;
    }
    stopAllAudio();
    const ctx = ensureCtx();
    const now = ctx.currentTime;
    const mission = EQ_MISSIONS[eqMissionIdx];

    // Musical warm chord + pink-ish harmonics + optional problem resonance
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const oscProb = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    oscProb.type = 'sine';
    osc1.frequency.setValueAtTime(165, now);
    osc2.frequency.setValueAtTime(330, now);
    oscProb.frequency.setValueAtTime(mission.problemHz || 440, now);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    const gProb = ctx.createGain();
    g1.gain.value = 0.2;
    g2.gain.value = 0.25;
    gProb.gain.value = mission.problemHz ? 0.35 : 0;

    // Gentle lowpass so sawtooth isn't harsh on its own
    const preLp = ctx.createBiquadFilter();
    preLp.type = 'lowpass';
    preLp.frequency.value = mission.id === 'air' ? 2800 : 9000;

    const eqNodes = {};
    ['lf', 'lmf', 'hmf', 'hf'].forEach((k) => {
      const f = ctx.createBiquadFilter();
      f.type = eqBands[k].type;
      f.frequency.value = eqBands[k].freq;
      f.Q.value = eqBands[k].q;
      f.gain.value = eqBands[k].gain;
      eqNodes[k] = f;
    });

    const master = ctx.createGain();
    master.gain.value = 0.14;

    osc1.connect(g1);
    osc2.connect(g2);
    oscProb.connect(gProb);
    g1.connect(preLp);
    g2.connect(preLp);
    gProb.connect(preLp);
    preLp.connect(eqNodes.lf);
    eqNodes.lf.connect(eqNodes.lmf);
    eqNodes.lmf.connect(eqNodes.hmf);
    eqNodes.hmf.connect(eqNodes.hf);
    eqNodes.hf.connect(master);
    master.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    oscProb.start(now);

    activeAudioRef.current = {
      kind: 'eq',
      eqNodes,
      stops: [() => osc1.stop(), () => osc2.stop(), () => oscProb.stop(), () => master.disconnect()],
    };
    setEqPlaying(true);
  };

  useEffect(() => {
    const a = activeAudioRef.current;
    if (!a || a.kind !== 'eq' || !ctxRef.current) return;
    const now = ctxRef.current.currentTime;
    ['lf', 'lmf', 'hmf', 'hf'].forEach((k) => {
      const n = a.eqNodes[k];
      const b = eqBands[k];
      if (n.type !== b.type) n.type = b.type;
      n.frequency.setTargetAtTime(b.freq, now, 0.02);
      n.Q.setTargetAtTime(b.q, now, 0.02);
      n.gain.setTargetAtTime(b.gain, now, 0.02);
    });
  }, [eqBands]);

  // --- HPF AUDIO ENGINE ---
  const toggleHpfAudio = (srcId = hpfSrcId) => {
    if (hpfPlaying) {
      stopAllAudio();
      return;
    }
    stopAllAudio();
    const ctx = ensureCtx();
    const now = ctx.currentTime;
    const srcMeta = HPF_SOURCES.find((x) => x.id === srcId) || HPF_SOURCES[0];
    const st = hpfSettings[srcId];

    const oscRumble = ctx.createOscillator();
    oscRumble.type = 'sine';
    oscRumble.frequency.setValueAtTime(55, now);
    const gRumble = ctx.createGain();
    gRumble.gain.value = srcMeta.rumbleGain;

    const oscBody = ctx.createOscillator();
    oscBody.type = srcId === 'hat' ? 'square' : 'triangle';
    oscBody.frequency.setValueAtTime(srcMeta.bodyHz, now);
    const gBody = ctx.createGain();
    gBody.gain.value = srcId === 'hat' ? 0.14 : 0.35;

    const hpf = ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.Q.value = 0.707;
    hpf.frequency.value = st.on ? st.freq : 10;

    const master = ctx.createGain();
    master.gain.value = 0.16;

    oscRumble.connect(gRumble);
    oscBody.connect(gBody);
    gRumble.connect(hpf);
    gBody.connect(hpf);
    hpf.connect(master);
    master.connect(ctx.destination);

    oscRumble.start(now);
    oscBody.start(now);

    activeAudioRef.current = {
      kind: 'hpf',
      hpf,
      stops: [() => oscRumble.stop(), () => oscBody.stop(), () => master.disconnect()],
    };
    setHpfPlaying(true);
  };

  useEffect(() => {
    const a = activeAudioRef.current;
    if (!a || a.kind !== 'hpf' || !ctxRef.current) return;
    const st = hpfSettings[hpfSrcId];
    a.hpf.frequency.setTargetAtTime(st.on ? st.freq : 10, ctxRef.current.currentTime, 0.02);
  }, [hpfSettings, hpfSrcId]);

  // --- DYNAMICS / COMPRESSOR AUDIO ENGINE ---
  const toggleCompAudio = () => {
    if (compPlaying) {
      stopAllAudio();
      return;
    }
    stopAllAudio();
    const ctx = ensureCtx();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(220, now);
    osc2.frequency.setValueAtTime(440, now);

    const env = ctx.createGain();
    env.gain.value = 0.25;

    const dComp = ctx.createDynamicsCompressor();
    dComp.threshold.value = comp.on ? comp.thresh : 0;
    dComp.ratio.value = comp.on ? comp.ratio : 1;
    dComp.attack.value = Math.max(0.0005, comp.attack / 1000);
    dComp.release.value = Math.max(0.01, comp.release / 1000);
    dComp.knee.value = comp.on ? comp.knee : 0;

    const makeup = ctx.createGain();
    makeup.gain.value = comp.on ? Math.pow(10, comp.makeup / 20) : 1;

    const master = ctx.createGain();
    master.gain.value = 0.16;

    osc1.connect(env);
    osc2.connect(env);
    env.connect(dComp);
    dComp.connect(makeup);
    makeup.connect(master);
    master.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);

    const pulse = () => {
      if (!ctxRef.current) return;
      const t = ctxRef.current.currentTime;
      env.gain.cancelScheduledValues(t);
      env.gain.setValueAtTime(0.22, t);
      env.gain.linearRampToValueAtTime(1.0, t + 0.015);
      env.gain.exponentialRampToValueAtTime(0.22, t + 0.32);
    };
    pulse();
    timerRef.current = setInterval(pulse, 850);

    activeAudioRef.current = {
      kind: 'comp',
      dComp,
      makeup,
      stops: [() => osc1.stop(), () => osc2.stop(), () => master.disconnect()],
    };
    setCompPlaying(true);

    const meter = () => {
      if (!activeAudioRef.current || activeAudioRef.current.kind !== 'comp') return;
      setCompGr(Math.abs(activeAudioRef.current.dComp.reduction || 0));
      rafRef.current = requestAnimationFrame(meter);
    };
    rafRef.current = requestAnimationFrame(meter);
  };

  useEffect(() => {
    const a = activeAudioRef.current;
    if (!a || a.kind !== 'comp' || !ctxRef.current) return;
    const now = ctxRef.current.currentTime;
    a.dComp.threshold.setTargetAtTime(comp.on ? comp.thresh : 0, now, 0.02);
    a.dComp.ratio.setTargetAtTime(comp.on ? comp.ratio : 1, now, 0.02);
    a.dComp.attack.setTargetAtTime(Math.max(0.0005, comp.attack / 1000), now, 0.02);
    a.dComp.release.setTargetAtTime(Math.max(0.01, comp.release / 1000), now, 0.02);
    a.dComp.knee.setTargetAtTime(comp.on ? comp.knee : 0, now, 0.02);
    a.makeup.gain.setTargetAtTime(comp.on ? Math.pow(10, comp.makeup / 20) : 1, now, 0.02);
  }, [comp]);

  // --- GRADING HANDLERS ---
  const checkEqMission = () => {
    const m = EQ_MISSIONS[eqMissionIdx];
    if (m.check(eqBands)) {
      const next = { ...eqPassed, [m.id]: true };
      setEqPassed(next);
      setEqMsg({ tone: 'ok', text: `Spot on! ${m.title} completed.` });
      if (Object.keys(next).length === EQ_MISSIONS.length) {
        store.recordExercise('eqHpfDynamics', 1);
      }
    } else {
      setEqMsg({ tone: 'warn', text: m.hint });
    }
  };

  const checkAllHpf = () => {
    const results = HPF_SOURCES.map((s) => ({
      ...s,
      ok: s.check(hpfSettings[s.id]),
    }));
    const passed = results.filter((r) => r.ok).length;
    setHpfChecked({ results, passed, total: results.length });
    if (passed === results.length) {
      store.recordExercise('eqHpfDynamics', 1);
    }
  };

  const checkCompMission = () => {
    const m = COMP_MISSIONS[compMissionIdx];
    if (m.check(comp)) {
      const next = { ...compPassed, [m.id]: true };
      setCompPassed(next);
      setCompMsg({ tone: 'ok', text: `Dialed in! ${m.title} completed.` });
      if (Object.keys(next).length === COMP_MISSIONS.length) {
        store.recordExercise('eqHpfDynamics', 1);
      }
    } else {
      setCompMsg({ tone: 'warn', text: m.hint });
    }
  };

  const curEqMission = EQ_MISSIONS[eqMissionIdx];
  const curHpfSrc = HPF_SOURCES.find((s) => s.id === hpfSrcId) || HPF_SOURCES[0];
  const curHpfSt = hpfSettings[hpfSrcId];
  const curCompMission = COMP_MISSIONS[compMissionIdx];
  const activeEqObj = eqBands[activeBand];

  return (
    <div className="card space-y-5 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="h-5 w-5 text-white" />
            <h3 className="text-lg font-semibold">Interactive Trainer: EQ, High-Pass Filter (HPF) &amp; Dynamics</h3>
            <Badge>Hands-On Audio + Visual Curves</Badge>
          </div>
          <p className="mt-1 text-sm text-neutral-400">
            Learn <strong>what</strong> EQ, HPF, and Compression actually do, <strong>why</strong> engineers use them on every service, and practice dialing them in with live sound and visual curves.
          </p>
        </div>
      </div>

      {/* 3-Tab Switcher */}
      <div className="grid gap-2 sm:grid-cols-3">
        {[
          { id: 'eq', label: '1. What is EQ & How to Use It', icon: SlidersHorizontal, done: Object.keys(eqPassed).length === EQ_MISSIONS.length },
          { id: 'hpf', label: '2. Why HPF & How to Use It', icon: Filter, done: hpfChecked?.passed === HPF_SOURCES.length },
          { id: 'dynamics', label: '3. Why Dynamics & How to Use Them', icon: Activity, done: Object.keys(compPassed).length === COMP_MISSIONS.length },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => switchTab(t.id)}
              className={`flex items-center justify-between border px-3.5 py-2.5 text-left text-xs font-semibold uppercase tracking-[0.14em] transition ${
                active ? 'border-white bg-white text-black' : 'border-white/20 bg-black text-neutral-300 hover:border-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon className="h-4 w-4 shrink-0" />
                {t.label}
              </span>
              {t.done && <CheckCircle2 className="h-4 w-4 shrink-0" />}
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: EQ ==================== */}
      {tab === 'eq' && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3 text-xs">
            <div className="border border-white/15 bg-black p-3">
              <div className="font-semibold uppercase tracking-[0.15em] text-white">What is EQ?</div>
              <p className="mt-1 text-neutral-400">
                Equalization is a tone-shaping volume control split by pitch (20 Hz bass → 20 kHz treble). Instead of turning a whole mic up or down, EQ cuts muddy or harsh frequencies so every instrument has its own lane.
              </p>
            </div>
            <div className="border border-white/15 bg-black p-3">
              <div className="font-semibold uppercase tracking-[0.15em] text-white">Freq · Gain · Q</div>
              <p className="mt-1 text-neutral-400">
                <strong>Frequency</strong> picks WHERE to act. <strong>Gain</strong> picks HOW MUCH to boost or cut. <strong>Q (Width)</strong> picks HOW WIDE: low Q (0.7) is broad &amp; musical; high Q (3–8) is a surgical notch for feedback/ringing.
              </p>
            </div>
            <div className="border border-white/15 bg-black p-3">
              <div className="font-semibold uppercase tracking-[0.15em] text-white">Golden Rule: Cut First</div>
              <p className="mt-1 text-neutral-400">
                Subtractive EQ (cutting mud at 250–500 Hz or harshness at 2–4 kHz) keeps headroom clean and prevents stage feedback. Use a gentle High Shelf (8–12 kHz) only after mud is cleaned up.
              </p>
            </div>
          </div>

          {/* Mission selector */}
          <div className="flex flex-wrap gap-2">
            {EQ_MISSIONS.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  stopAllAudio();
                  setEqMissionIdx(idx);
                  setEqBands(DEFAULT_EQ_BANDS());
                  setActiveBand(idx === 0 ? 'lmf' : idx === 1 ? 'hmf' : 'hf');
                  setEqMsg(null);
                }}
                className={`border px-3 py-1.5 text-xs uppercase tracking-[0.12em] ${
                  eqMissionIdx === idx ? 'border-white bg-white text-black font-semibold' : 'border-white/20 text-neutral-300 hover:border-white'
                }`}
              >
                {eqPassed[m.id] ? '✓ ' : ''}{m.title}
              </button>
            ))}
          </div>

          <div className="border border-white/15 bg-[#080808] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-neutral-200">{curEqMission.desc}</p>
              <div className="flex gap-2">
                <button type="button" onClick={toggleEqAudio} className={eqPlaying ? 'btn-danger !py-1.5 text-xs' : 'btn-primary !py-1.5 text-xs'}>
                  {eqPlaying ? <><Square className="h-3.5 w-3.5" /> Stop Tone</> : <><Play className="h-3.5 w-3.5" /> Audition Signal</>}
                </button>
                <button type="button" onClick={() => { setEqBands(DEFAULT_EQ_BANDS()); setEqMsg(null); }} className="btn-ghost !py-1.5 text-xs">
                  <RotateCcw className="h-3.5 w-3.5" /> Flat
                </button>
                <button type="button" onClick={checkEqMission} className="btn-primary !py-1.5 text-xs">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Check EQ
                </button>
              </div>
            </div>

            <ParametricEqGraph
              hpfOn={false}
              hpfFreq={80}
              eqOn={true}
              bands={eqBands}
              activeBand={activeBand}
              onSelectBand={setActiveBand}
            />

            {/* Selected Band Editor */}
            <div className="grid gap-3 border border-white/10 bg-black p-3 sm:grid-cols-4">
              <div className="flex flex-col justify-center gap-1.5">
                <div className="text-[10px] font-mono uppercase text-neutral-400">Editing Band</div>
                <div className="flex gap-1">
                  {['lf', 'lmf', 'hmf', 'hf'].map((k, i) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setActiveBand(k)}
                      className={`border px-2 py-1 font-mono text-[10px] font-bold uppercase ${activeBand === k ? 'border-white text-black' : 'border-white/20 text-neutral-300'}`}
                      style={activeBand === k ? { backgroundColor: BAND_COLORS[k] } : undefined}
                    >
                      {i + 1} {k}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="flex justify-between font-mono text-[11px] text-neutral-300">
                  <span>Frequency</span>
                  <span>{fmtHz(activeEqObj.freq)}</span>
                </div>
                <input
                  type="range"
                  min={activeBand === 'lf' ? 30 : activeBand === 'lmf' ? 120 : activeBand === 'hmf' ? 500 : 2000}
                  max={activeBand === 'lf' ? 400 : activeBand === 'lmf' ? 2000 : activeBand === 'hmf' ? 8000 : 16000}
                  step={activeBand === 'hf' ? 100 : activeBand === 'hmf' ? 50 : 10}
                  value={activeEqObj.freq}
                  onChange={(e) => setEqBands((p) => ({ ...p, [activeBand]: { ...p[activeBand], freq: Number(e.target.value) } }))}
                  className="mt-1 w-full accent-white"
                />
              </div>
              <div>
                <div className="flex justify-between font-mono text-[11px] text-neutral-300">
                  <span>Gain</span>
                  <span>{activeEqObj.gain > 0 ? `+${activeEqObj.gain}` : activeEqObj.gain} dB</span>
                </div>
                <input
                  type="range"
                  min={-15}
                  max={15}
                  step={0.5}
                  value={activeEqObj.gain}
                  onChange={(e) => setEqBands((p) => ({ ...p, [activeBand]: { ...p[activeBand], gain: Number(e.target.value) } }))}
                  className="mt-1 w-full accent-white"
                />
              </div>
              <div>
                <div className="flex justify-between font-mono text-[11px] text-neutral-300">
                  <span>Q (Width)</span>
                  <span>{activeEqObj.q.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={8}
                  step={0.1}
                  value={activeEqObj.q}
                  onChange={(e) => setEqBands((p) => ({ ...p, [activeBand]: { ...p[activeBand], q: Number(e.target.value) } }))}
                  className="mt-1 w-full accent-white"
                />
              </div>
            </div>

            {eqMsg && <Note tone={eqMsg.tone}>{eqMsg.text}</Note>}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: HPF ==================== */}
      {tab === 'hpf' && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 text-xs">
            <div className="border border-white/15 bg-black p-3">
              <div className="font-semibold uppercase tracking-[0.15em] text-white">Why Is There a High-Pass Filter (HPF)?</div>
              <p className="mt-1 text-neutral-400">
                Microphones pick up low-frequency rumble you didn’t ask for: stage footsteps, air conditioning, mic-stand bumps, and sub-bass bleed. Multiply that across 10 open mics and your subwoofers turn to mud. An HPF lets <strong>highs pass</strong> and sharply cuts everything below the cutoff.
              </p>
            </div>
            <div className="border border-white/15 bg-black p-3">
              <div className="font-semibold uppercase tracking-[0.15em] text-white">How to Dial It In</div>
              <p className="mt-1 text-neutral-400">
                Engage HPF on nearly every non-bass channel and sweep upward until the voice/instrument just starts to sound thin, then back down slightly: <strong>Vocals/Guitars ~80–120 Hz</strong>, <strong>Hi-Hat/Cymbals ~200–350 Hz</strong>, and <strong>OFF on Kick &amp; Bass</strong>!
              </p>
            </div>
          </div>

          {/* 4-Source Selector */}
          <div className="grid gap-2 sm:grid-cols-4">
            {HPF_SOURCES.map((s) => {
              const st = hpfSettings[s.id];
              const isSel = hpfSrcId === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    stopAllAudio();
                    setHpfSrcId(s.id);
                  }}
                  className={`border p-3 text-left transition ${isSel ? 'border-white bg-[#141414]' : 'border-white/15 bg-black hover:border-white/40'}`}
                >
                  <div className="text-xs font-semibold uppercase tracking-wider text-white">{s.name}</div>
                  <div className="mt-1 font-mono text-[11px] text-emerald-400">
                    {st.on ? `HPF IN · ${st.freq} Hz` : 'HPF OUT'}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="border border-white/15 bg-[#080808] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-white">Source: {curHpfSrc.name}</div>
                <p className="text-xs text-neutral-400">{curHpfSrc.why}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => toggleHpfAudio(hpfSrcId)} className={hpfPlaying ? 'btn-danger !py-1.5 text-xs' : 'btn-primary !py-1.5 text-xs'}>
                  {hpfPlaying ? <><Square className="h-3.5 w-3.5" /> Stop</> : <><Play className="h-3.5 w-3.5" /> Audition {curHpfSrc.name}</>}
                </button>
                <button type="button" onClick={checkAllHpf} className="btn-primary !py-1.5 text-xs">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Check All 4 Sources
                </button>
              </div>
            </div>

            <ParametricEqGraph
              hpfOn={curHpfSt.on}
              hpfFreq={curHpfSt.freq}
              eqOn={false}
              bands={DEFAULT_EQ_BANDS()}
              activeBand={null}
              height={155}
            />

            <div className="flex flex-wrap items-center gap-4 border border-white/10 bg-black p-3">
              <button
                type="button"
                onClick={() => setHpfSettings((p) => ({ ...p, [hpfSrcId]: { ...p[hpfSrcId], on: !p[hpfSrcId].on } }))}
                className={`border px-3 py-1.5 text-xs font-bold uppercase tracking-wider ${curHpfSt.on ? 'border-emerald-400 bg-emerald-400 text-black' : 'border-white/25 text-neutral-300'}`}
              >
                HPF {curHpfSt.on ? 'IN (ON)' : 'OUT (OFF)'}
              </button>
              <div className="flex flex-1 items-center gap-3 min-w-[200px]">
                <span className="font-mono text-xs text-neutral-400">Cutoff</span>
                <input
                  type="range"
                  min={20}
                  max={400}
                  step={5}
                  value={curHpfSt.freq}
                  onChange={(e) => setHpfSettings((p) => ({ ...p, [hpfSrcId]: { ...p[hpfSrcId], freq: Number(e.target.value), on: true } }))}
                  className="flex-1 accent-emerald-400"
                />
                <span className="font-mono text-xs text-white w-16 text-right">{curHpfSt.freq} Hz</span>
              </div>
            </div>

            {hpfChecked && (
              <div className="space-y-1.5 border border-white/15 bg-black p-3 text-xs">
                <div className="font-semibold text-white">HPF Check: {hpfChecked.passed}/{hpfChecked.total} Correct</div>
                {hpfChecked.results.map((r) => (
                  <div key={r.id} className={r.ok ? 'text-emerald-300' : 'text-amber-300'}>
                    {r.ok ? '✓' : '✗'} <strong>{r.name}</strong> — Target: {r.targetLabel}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: DYNAMICS ==================== */}
      {tab === 'dynamics' && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3 text-xs">
            <div className="border border-white/15 bg-black p-3">
              <div className="font-semibold uppercase tracking-[0.15em] text-white">Why Use Dynamics?</div>
              <p className="mt-1 text-neutral-400">
                A worship singer can whisper a verse (−30 dB) and belt a chorus (−2 dB). Without a <strong>Compressor</strong>, they either vanish on quiet lines or blast the congregation on loud notes. Dynamics automatically ride the volume smoothly in milliseconds.
              </p>
            </div>
            <div className="border border-white/15 bg-black p-3">
              <div className="font-semibold uppercase tracking-[0.15em] text-white">Threshold &amp; Ratio</div>
              <p className="mt-1 text-neutral-400">
                <strong>Threshold</strong> sets the ceiling where compression starts. <strong>Ratio</strong> sets how hard it pushes back above that ceiling (e.g. 4:1 turns +8 dB over threshold into +2 dB). 10:1+ acts as a <strong>Limiter</strong>.
              </p>
            </div>
            <div className="border border-white/15 bg-black p-3">
              <div className="font-semibold uppercase tracking-[0.15em] text-white">Attack, Release &amp; Knee</div>
              <p className="mt-1 text-neutral-400">
                <strong>Attack</strong> = how fast it grabs (slow 20–35 ms keeps drum punch; 10–15 ms keeps vocal consonants). <strong>Release</strong> = how fast it lets go. <strong>Knee</strong> = gradual (soft) vs sudden (hard) bend. <strong>Makeup</strong> restores lost volume.
              </p>
            </div>
          </div>

          {/* Mission selector */}
          <div className="flex flex-wrap gap-2">
            {COMP_MISSIONS.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setCompMissionIdx(idx);
                  setCompMsg(null);
                }}
                className={`border px-3 py-1.5 text-xs uppercase tracking-[0.12em] ${
                  compMissionIdx === idx ? 'border-white bg-white text-black font-semibold' : 'border-white/20 text-neutral-300 hover:border-white'
                }`}
              >
                {compPassed[m.id] ? '✓ ' : ''}{m.title}
              </button>
            ))}
          </div>

          <div className="border border-white/15 bg-[#080808] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-neutral-200">{curCompMission.desc}</p>
              <div className="flex gap-2">
                <button type="button" onClick={toggleCompAudio} className={compPlaying ? 'btn-danger !py-1.5 text-xs' : 'btn-primary !py-1.5 text-xs'}>
                  {compPlaying ? <><Square className="h-3.5 w-3.5" /> Stop Signal</> : <><Play className="h-3.5 w-3.5" /> Audition Dynamic Peaks</>}
                </button>
                <button type="button" onClick={checkCompMission} className="btn-primary !py-1.5 text-xs">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Check Settings
                </button>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-12 items-center">
              <div className="md:col-span-5 flex justify-center">
                <CompressorCurveGraph
                  enabled={comp.on}
                  threshold={comp.thresh}
                  ratio={comp.ratio}
                  knee={comp.knee}
                  makeupDb={comp.makeup}
                  grDb={compGr}
                />
              </div>

              <div className="md:col-span-7 border border-white/10 bg-black p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-white">Compressor Controls</span>
                  <button
                    type="button"
                    onClick={() => setComp((p) => ({ ...p, on: !p.on }))}
                    className={`border px-3 py-1 text-[10px] font-bold uppercase ${comp.on ? 'border-amber-400 bg-amber-400 text-black' : 'border-white/25 text-neutral-400'}`}
                  >
                    {comp.on ? 'IN (ACTIVE)' : 'OUT (BYPASSED)'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="flex justify-between font-mono text-[11px] text-neutral-300">
                      <span>Threshold</span>
                      <span>{comp.thresh} dB</span>
                    </div>
                    <input type="range" min={-40} max={0} step={1} value={comp.thresh} onChange={(e) => setComp((p) => ({ ...p, thresh: Number(e.target.value), on: true }))} className="w-full accent-amber-400" />
                  </div>
                  <div>
                    <div className="flex justify-between font-mono text-[11px] text-neutral-300">
                      <span>Ratio</span>
                      <span>{comp.ratio}:1</span>
                    </div>
                    <input type="range" min={1} max={20} step={1} value={comp.ratio} onChange={(e) => setComp((p) => ({ ...p, ratio: Number(e.target.value), on: true }))} className="w-full accent-amber-400" />
                  </div>
                  <div>
                    <div className="flex justify-between font-mono text-[11px] text-neutral-300">
                      <span>Attack</span>
                      <span>{comp.attack} ms</span>
                    </div>
                    <input type="range" min={1} max={80} step={1} value={comp.attack} onChange={(e) => setComp((p) => ({ ...p, attack: Number(e.target.value), on: true }))} className="w-full accent-amber-400" />
                  </div>
                  <div>
                    <div className="flex justify-between font-mono text-[11px] text-neutral-300">
                      <span>Release</span>
                      <span>{comp.release} ms</span>
                    </div>
                    <input type="range" min={20} max={500} step={10} value={comp.release} onChange={(e) => setComp((p) => ({ ...p, release: Number(e.target.value), on: true }))} className="w-full accent-amber-400" />
                  </div>
                  <div>
                    <div className="flex justify-between font-mono text-[11px] text-neutral-300">
                      <span>Knee</span>
                      <span>{comp.knee} dB</span>
                    </div>
                    <input type="range" min={0} max={24} step={1} value={comp.knee} onChange={(e) => setComp((p) => ({ ...p, knee: Number(e.target.value), on: true }))} className="w-full accent-amber-400" />
                  </div>
                  <div>
                    <div className="flex justify-between font-mono text-[11px] text-neutral-300">
                      <span>Makeup Gain</span>
                      <span>+{comp.makeup} dB</span>
                    </div>
                    <input type="range" min={0} max={15} step={1} value={comp.makeup} onChange={(e) => setComp((p) => ({ ...p, makeup: Number(e.target.value), on: true }))} className="w-full accent-amber-400" />
                  </div>
                </div>
              </div>
            </div>

            {compMsg && <Note tone={compMsg.tone}>{compMsg.text}</Note>}
          </div>
        </div>
      )}
    </div>
  );
}
