import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Square,
  RotateCcw,
  CheckCircle2,
  SlidersHorizontal,
  Volume2,
  Loader2,
  Repeat,
  Activity,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../../lib/store';
import { Badge, Note } from '../ui';
import { fmtHz } from '../../lib/dspMath';
import { BAND_COLORS, CompressorCurveGraph, ParametricEqGraph } from './DspVisuals';

const STEMS = [
  { id: 'kick', name: 'Kick', file: '01_Kick.mp3', color: '#ef4444', group: 'drums' },
  { id: 'snare', name: 'Snare', file: '02_Snare.mp3', color: '#ef4444', group: 'drums' },
  { id: 'hat', name: 'Hi-Hat', file: '03_Hat.mp3', color: '#ef4444', group: 'drums' },
  { id: 'tamb', name: 'Tamb', file: '04_VinylTamb.mp3', color: '#ef4444', group: 'drums' },
  { id: 'bass', name: 'Bass', file: '05_Bass.mp3', color: '#86b86b', group: 'strings' },
  { id: 'clav', name: 'Clav', file: '06_Clav.mp3', color: '#fcd34d', group: 'keys' },
  { id: 'synth', name: 'Synth', file: '07_Synth.mp3', color: '#fcd34d', group: 'keys' },
  { id: 'guitars', name: 'Guitars', file: '08_Guitars.mp3', color: '#86b86b', group: 'strings' },
  { id: 'leadvox', name: 'Lead Vox', file: '09_LeadVox.mp3', color: '#4f86e8', group: 'vox' },
  { id: 'lowbv', name: 'Low BVs', file: '10_LowBVs.mp3', color: '#4f86e8', group: 'vox' },
  { id: 'highbv', name: 'High BVs', file: '11_HighBVs.mp3', color: '#4f86e8', group: 'vox' },
];

function makeDefaultEq() {
  return {
    lf: { type: 'lowshelf', freq: 100, gain: 0, q: 0.8 },
    lmf: { type: 'peaking', freq: 350, gain: 0, q: 1.4 },
    hmf: { type: 'peaking', freq: 2500, gain: 0, q: 1.4 },
    hf: { type: 'highshelf', freq: 8000, gain: 0, q: 0.8 },
  };
}

const COMP_PRESETS = [
  { label: 'Vocal', thresh: -18, ratio: 4, attack: 12, release: 70, knee: 6, makeup: 3 },
  { label: 'Drum Punch', thresh: -16, ratio: 5, attack: 25, release: 90, knee: 3, makeup: 2 },
  { label: 'Bass Glue', thresh: -20, ratio: 4, attack: 15, release: 120, knee: 6, makeup: 3 },
  { label: 'Limiter', thresh: -10, ratio: 12, attack: 1, release: 60, knee: 0, makeup: 0 },
];

const BAND_META = [
  { key: 'lf', num: '1', label: 'LF (Low)', minHz: 30, maxHz: 400, stepHz: 5, toggleType: 'lowshelf' },
  { key: 'lmf', num: '2', label: 'LMF (Low-Mid)', minHz: 120, maxHz: 2000, stepHz: 10, toggleType: null },
  { key: 'hmf', num: '3', label: 'HMF (High-Mid)', minHz: 500, maxHz: 8000, stepHz: 50, toggleType: null },
  { key: 'hf', num: '4', label: 'HF (High)', minHz: 2000, maxHz: 16000, stepHz: 100, toggleType: 'highshelf' },
];

// Intentionally flawed rough mix so volunteers have a real mixing problem to solve
function makeRoughMix() {
  const map = {};
  STEMS.forEach((s) => {
    map[s.id] = {
      gainDb: 0,
      pan: 0,
      mute: false,
      solo: false,
      hpfOn: false,
      hpfFreq: 100,
      eqOn: true,
      eq: makeDefaultEq(),
      compOn: false,
      compThresh: -18,
      compRatio: 4,
      compAttack: 12,
      compRelease: 80,
      compKnee: 6,
      compMakeup: 0,
    };
  });
  // Messy rough mix defaults: Bass panned off-center, Lead Vox buried, BVs & Hat too loud, no HPFs
  map.kick.gainDb = -2;
  map.snare.gainDb = -4;
  map.hat.gainDb = 2;
  map.tamb.gainDb = 1;
  map.bass.gainDb = -3;
  map.bass.pan = -45;
  map.clav.gainDb = 0;
  map.synth.gainDb = 1;
  map.guitars.gainDb = 0;
  map.leadvox.gainDb = -10;
  map.lowbv.gainDb = 1;
  map.highbv.gainDb = 2;
  return map;
}

const dbToLin = (db) => (db <= -48 ? 0 : Math.pow(10, db / 20));
const fmtSec = (s) => {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
};

export default function MultitrackMixLab() {
  const store = useStore();
  const [channels, setChannels] = useState(() => makeRoughMix());
  const [selectedId, setSelectedId] = useState('leadvox');
  const [activeBand, setActiveBand] = useState('lmf');
  const [masterDb, setMasterDb] = useState(0);
  const [loop, setLoop] = useState(true);

  const [loading, setLoading] = useState(false);
  const [loadedCount, setLoadedCount] = useState(0);
  const [ready, setReady] = useState(false);
  const [loadErr, setLoadErr] = useState('');
  const [audioState, setAudioState] = useState('idle');

  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [masterMeter, setMasterMeter] = useState(0);
  const [selectedGr, setSelectedGr] = useState(0);
  const [grade, setGrade] = useState(null);

  const ctxRef = useRef(null);
  const buffersRef = useRef({});
  const nodesRef = useRef({});
  const sourcesRef = useRef([]);
  const masterGainRef = useRef(null);
  const analyserRef = useRef(null);
  const startTimeRef = useRef(0);
  const offsetRef = useRef(0);
  const durationRef = useRef(0);
  const rafRef = useRef(null);
  const channelsRef = useRef(channels);
  const selectedIdRef = useRef(selectedId);
  const playingRef = useRef(false);
  const loopRef = useRef(loop);

  channelsRef.current = channels;
  selectedIdRef.current = selectedId;
  loopRef.current = loop;

  // Ensure AudioContext exists and is unlocked synchronously inside a user click gesture
  const ensureAudioContext = () => {
    let ctx = ctxRef.current;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioCtx();
      ctxRef.current = ctx;

      const masterGain = ctx.createGain();
      masterGain.gain.value = dbToLin(masterDb);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      masterGain.connect(analyser);
      analyser.connect(ctx.destination);
      masterGainRef.current = masterGain;
      analyserRef.current = analyser;

      ctx.onstatechange = () => {
        setAudioState(ctx.state);
      };
    }

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    // Play a 1-sample silent buffer to guarantee unlock on Safari/iOS/macOS
    try {
      const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      /* noop */
    }

    setAudioState(ctx.state);
    return ctx;
  };

  // Play a short 440 Hz chime so the user can verify browser audio output immediately
  const playTestTone = async () => {
    const ctx = ensureAudioContext();
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        /* noop */
      }
    }
    setAudioState(ctx.state);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
  };

  const applyChannelToNodes = (ctx, n, c, anySolo, immediate = false) => {
    const now = ctx.currentTime;
    const setP = (param, val) => {
      if (immediate) {
        param.cancelScheduledValues(now);
        param.setValueAtTime(val, now);
      } else {
        param.setTargetAtTime(val, now, 0.02);
      }
    };

    const audible = !c.mute && (!anySolo || c.solo);
    setP(n.gain.gain, audible ? dbToLin(c.gainDb) : 0);
    setP(n.pan.pan, Math.max(-1, Math.min(1, c.pan / 100)));

    // HPF
    setP(n.hpf.frequency, c.hpfOn ? c.hpfFreq : 10);

    // 4-Band Parametric EQ
    const bands = [
      { node: n.eqLf, cfg: c.eq.lf },
      { node: n.eqLmf, cfg: c.eq.lmf },
      { node: n.eqHmf, cfg: c.eq.hmf },
      { node: n.eqHf, cfg: c.eq.hf },
    ];
    bands.forEach(({ node, cfg }) => {
      if (node.type !== cfg.type) node.type = cfg.type;
      setP(node.frequency, cfg.freq);
      setP(node.Q, cfg.q);
      setP(node.gain, c.eqOn ? cfg.gain : 0);
    });

    // Detailed Compressor + Makeup Gain
    setP(n.comp.threshold, c.compOn ? c.compThresh : 0);
    setP(n.comp.ratio, c.compOn ? c.compRatio : 1);
    setP(n.comp.attack, Math.max(0.0005, c.compAttack / 1000));
    setP(n.comp.release, Math.max(0.01, c.compRelease / 1000));
    setP(n.comp.knee, c.compOn ? c.compKnee : 0);
    setP(n.compMakeup.gain, c.compOn ? dbToLin(c.compMakeup) : 1);
  };

  const syncAudioNodes = (chs, mDb, immediate = false) => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    const now = ctx.currentTime;
    const anySolo = Object.values(chs).some((c) => c.solo);

    if (masterGainRef.current) {
      if (immediate) {
        masterGainRef.current.gain.cancelScheduledValues(now);
        masterGainRef.current.gain.setValueAtTime(dbToLin(mDb), now);
      } else {
        masterGainRef.current.gain.setTargetAtTime(dbToLin(mDb), now, 0.02);
      }
    }

    STEMS.forEach((s) => {
      const n = nodesRef.current[s.id];
      const c = chs[s.id];
      if (!n || !c) return;
      applyChannelToNodes(ctx, n, c, anySolo, immediate);
    });
  };

  useEffect(() => {
    syncAudioNodes(channels, masterDb, false);
  }, [channels, masterDb]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      playingRef.current = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      sourcesRef.current.forEach((src) => {
        try {
          src.stop();
        } catch {
          /* noop */
        }
      });
      if (ctxRef.current) {
        try {
          ctxRef.current.close();
        } catch {
          /* noop */
        }
      }
    };
  }, []);

  const buildChannelChains = (ctx) => {
    if (Object.keys(nodesRef.current).length === STEMS.length) return;
    const masterGain = masterGainRef.current;

    STEMS.forEach((s) => {
      const hpf = ctx.createBiquadFilter();
      hpf.type = 'highpass';
      hpf.Q.value = 0.707;

      const eqLf = ctx.createBiquadFilter();
      eqLf.type = 'lowshelf';
      const eqLmf = ctx.createBiquadFilter();
      eqLmf.type = 'peaking';
      const eqHmf = ctx.createBiquadFilter();
      eqHmf.type = 'peaking';
      const eqHf = ctx.createBiquadFilter();
      eqHf.type = 'highshelf';

      const comp = ctx.createDynamicsCompressor();
      const compMakeup = ctx.createGain();
      const gain = ctx.createGain();
      const pan = ctx.createStereoPanner();

      hpf.connect(eqLf);
      eqLf.connect(eqLmf);
      eqLmf.connect(eqHmf);
      eqHmf.connect(eqHf);
      eqHf.connect(comp);
      comp.connect(compMakeup);
      compMakeup.connect(gain);
      gain.connect(pan);
      pan.connect(masterGain);

      nodesRef.current[s.id] = { hpf, eqLf, eqLmf, eqHmf, eqHf, comp, compMakeup, gain, pan };
    });
  };

  const stopSources = () => {
    sourcesRef.current.forEach((src) => {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        /* noop */
      }
    });
    sourcesRef.current = [];
  };

  const startPlayback = async (fromOffset = offsetRef.current) => {
    const ctx = ensureAudioContext();
    if (!Object.keys(buffersRef.current).length) {
      const ok = await loadStems(true);
      if (!ok) return;
      return;
    }

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        /* noop */
      }
    }
    setAudioState(ctx.state);

    stopSources();
    const dur = durationRef.current || 1;
    const safeOffset = Math.max(0, Math.min(fromOffset, Math.max(0, dur - 0.1)));
    const startAt = ctx.currentTime + 0.04;
    startTimeRef.current = startAt - safeOffset;
    offsetRef.current = safeOffset;

    syncAudioNodes(channelsRef.current, masterDb, true);

    const newSources = STEMS.map((s) => {
      const src = ctx.createBufferSource();
      src.buffer = buffersRef.current[s.id];
      src.loop = loopRef.current;
      src.connect(nodesRef.current[s.id].hpf);
      src.start(startAt, safeOffset);
      return src;
    });
    sourcesRef.current = newSources;

    // Set ref synchronously BEFORE starting requestAnimationFrame loop
    playingRef.current = true;
    setPlaying(true);

    const dataArr = new Uint8Array(analyserRef.current.frequencyBinCount);
    const tick = () => {
      if (!playingRef.current || !ctxRef.current) return;
      const elapsed = Math.max(0, ctxRef.current.currentTime - startTimeRef.current);
      const totalDur = durationRef.current || 1;

      if (!loopRef.current && elapsed >= totalDur) {
        stopSources();
        offsetRef.current = 0;
        playingRef.current = false;
        setPosition(0);
        setPlaying(false);
        setMasterMeter(0);
        setSelectedGr(0);
        return;
      }
      setPosition(loopRef.current ? elapsed % totalDur : elapsed);

      // Master meter
      analyserRef.current.getByteTimeDomainData(dataArr);
      let peak = 0;
      for (let i = 0; i < dataArr.length; i++) {
        const v = Math.abs(dataArr[i] - 128) / 128;
        if (v > peak) peak = v;
      }
      setMasterMeter(Math.min(100, Math.round(peak * 165)));

      // Selected channel GR
      const selNode = nodesRef.current[selectedIdRef.current];
      const selCh = channelsRef.current[selectedIdRef.current];
      setSelectedGr(selNode && selCh?.compOn ? Math.abs(selNode.comp.reduction || 0) : 0);

      rafRef.current = requestAnimationFrame(tick);
    };
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);
  };

  const loadStems = async (autoPlay = true) => {
    if (loading) return false;
    if (ready) {
      if (autoPlay) startPlayback(offsetRef.current);
      return true;
    }

    // Unlock AudioContext immediately inside the click gesture
    const ctx = ensureAudioContext();
    buildChannelChains(ctx);

    setLoading(true);
    setLoadErr('');
    setLoadedCount(0);
    try {
      let count = 0;
      let maxDur = 0;
      await Promise.all(
        STEMS.map(async (s) => {
          const url = new URL(`stems/mystery/${s.file}`, window.location.href).href;
          const res = await fetch(url);
          if (!res.ok) throw new Error(`Failed to load ${s.file} (HTTP ${res.status})`);
          const arr = await res.arrayBuffer();
          const buf = await ctx.decodeAudioData(arr);
          buffersRef.current[s.id] = buf;
          if (buf.duration > maxDur) maxDur = buf.duration;
          count++;
          setLoadedCount(count);
        }),
      );

      durationRef.current = maxDur;
      setDuration(maxDur);
      syncAudioNodes(channelsRef.current, masterDb, true);
      setReady(true);
      setLoading(false);

      if (autoPlay) {
        await startPlayback(0);
      }
      return true;
    } catch (err) {
      setLoadErr(String(err.message || err));
      setLoading(false);
      return false;
    }
  };

  const pausePlayback = () => {
    if (!playingRef.current) return;
    const dur = durationRef.current || 1;
    if (ctxRef.current) {
      offsetRef.current = Math.max(0, (ctxRef.current.currentTime - startTimeRef.current) % dur);
    }
    stopSources();
    playingRef.current = false;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setPlaying(false);
    setMasterMeter(0);
    setSelectedGr(0);
  };

  const stopPlayback = () => {
    stopSources();
    playingRef.current = false;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    offsetRef.current = 0;
    setPosition(0);
    setPlaying(false);
    setMasterMeter(0);
    setSelectedGr(0);
  };

  const seek = (sec) => {
    offsetRef.current = sec;
    setPosition(sec);
    if (playingRef.current) startPlayback(sec);
  };

  const updateCh = (id, patch) => {
    setChannels((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
    setGrade(null);
  };

  const updateEqBand = (id, bandKey, patch) => {
    setChannels((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        eq: {
          ...prev[id].eq,
          [bandKey]: { ...prev[id].eq[bandKey], ...patch },
        },
      },
    }));
    setGrade(null);
  };

  const resetChannelEq = (id) => {
    updateCh(id, { eq: makeDefaultEq(), eqOn: true });
  };

  const applyCompPreset = (id, p) => {
    updateCh(id, {
      compOn: true,
      compThresh: p.thresh,
      compRatio: p.ratio,
      compAttack: p.attack,
      compRelease: p.release,
      compKnee: p.knee,
      compMakeup: p.makeup,
    });
  };

  const checkMix = () => {
    const c = channels;
    const checks = [
      {
        label: 'Anchor Foundation Centered (Kick, Snare, Bass, Lead Vox within ±15)',
        ok: ['kick', 'snare', 'bass', 'leadvox'].every((id) => Math.abs(c[id].pan) <= 15 && !c[id].mute),
        tip: 'Center Kick, Snare, Bass, and Lead Vox — remember Bass started panned hard left in the rough mix!',
      },
      {
        label: 'Stereo Width Created (at least 2 melodic/BV/percussion channels panned ≥ 15)',
        ok: ['hat', 'tamb', 'clav', 'synth', 'guitars', 'lowbv', 'highbv'].filter((id) => Math.abs(c[id].pan) >= 15).length >= 2,
        tip: 'Pan Clav, Synth, Guitars, BVs, or Hi-Hat/Tamb slightly L & R to open a pocket for the Lead Vocal.',
      },
      {
        label: 'HPF Discipline (HPF ON for Lead Vox, BVs, Guitars & Hat; OFF on Kick & Bass)',
        ok: c.leadvox.hpfOn && (c.lowbv.hpfOn || c.highbv.hpfOn) && c.guitars.hpfOn && c.hat.hpfOn && !c.kick.hpfOn && !c.bass.hpfOn,
        tip: 'Engage HPF (80–120 Hz) on Lead Vox, BVs, Guitars & Hi-Hat (200+ Hz), and keep HPF OFF on Kick & Bass.',
      },
      {
        label: 'Lead Vocal Presence & Compression (Lead Vox louder than BVs with Compressor ON)',
        ok: !c.leadvox.mute && c.leadvox.gainDb >= -4 && c.leadvox.gainDb >= c.lowbv.gainDb && c.leadvox.gainDb >= c.highbv.gainDb && c.leadvox.compOn,
        tip: 'Bring Lead Vox up above the backing vocals and engage its Compressor (e.g. 3:1–4:1, Threshold −18 dB, Attack 10–15 ms).',
      },
      {
        label: 'Clean Headroom (Master fader ≤ 0 dB)',
        ok: masterDb <= 0,
        tip: 'Keep the Master fader at or below 0 dB unity to avoid digital clipping.',
      },
    ];
    const passed = checks.filter((x) => x.ok).length;
    const score = passed / checks.length;
    setGrade({ checks, passed, total: checks.length, score });
    if (score >= 0.8) store.recordExercise('multitrackMix', score);
  };

  const selStem = STEMS.find((s) => s.id === selectedId) || STEMS[0];
  const sel = channels[selectedId];
  const selEqActive = Object.values(sel.eq).some((b) => Math.abs(b.gain) >= 0.5);

  return (
    <div className="card space-y-5 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="h-5 w-5 text-white" />
            <h3 className="text-lg font-semibold">Live Multitrack Mixing Desk — “Mystery” (11 Real Stems)</h3>
            <Badge>100 BPM · 4-Band Parametric EQ &amp; Dynamics</Badge>
          </div>
          <p className="mt-1 text-sm text-neutral-400">
            Practice real FOH mixing on 11 synchronized stems. Shape every channel with HPF, a visual 4-Band Parametric EQ, and a full Compressor with live Gain Reduction, then click <strong>Check My Mix</strong>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-ghost !py-1.5 text-xs" onClick={playTestTone} title="Play a short 440 Hz tone to verify browser audio output">
            <Volume2 className="h-3.5 w-3.5" /> Test Audio
          </button>
          <button type="button" className="btn-ghost !py-1.5 text-xs" onClick={() => { setChannels(makeRoughMix()); setMasterDb(0); setGrade(null); }}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset Rough Mix
          </button>
          <button type="button" className="btn-primary !py-1.5 text-xs" onClick={checkMix}>
            <CheckCircle2 className="h-3.5 w-3.5" /> Check My Mix
          </button>
        </div>
      </div>

      {/* Prominent Educational Use & Non-Ownership Notice */}
      <Note tone="info">
        <div className="text-xs font-semibold uppercase tracking-[0.16em] text-white">Educational Use Only · Third-Party Audio Notice</div>
        <p className="mt-1 text-xs text-neutral-300">
          Greenstone Audio Academy <strong>does not own</strong> these multitrack recordings. This raw multitrack excerpt from Mike Senior’s <em>“Mystery”</em> (100 BPM) is used strictly for non-commercial educational training via{' '}
          <a href="https://www.cambridge-mt.com" target="_blank" rel="noreferrer" className="underline text-white">cambridge-mt.com</a>. Do not redistribute or use commercially without express permission from the copyright holders.
        </p>
      </Note>

      {/* Transport & Master Meter */}
      <div className="border border-white/15 bg-black p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          {!ready ? (
            <button type="button" disabled={loading} onClick={() => loadStems(true)} className="btn-primary">
              {loading ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Loading Stems ({loadedCount}/{STEMS.length})…</>
              ) : (
                <><Play className="h-4 w-4" /> Load &amp; Play 11 Stems (~8 MB)</>
              )}
            </button>
          ) : (
            <>
              <button type="button" onClick={() => (playing ? pausePlayback() : startPlayback())} className="btn-primary !px-4">
                {playing ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Play</>}
              </button>
              <button type="button" onClick={stopPlayback} className="btn-ghost !px-3" title="Stop">
                <Square className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setLoop((l) => !l)}
                className={`border px-3 py-2 text-xs uppercase tracking-[0.15em] ${loop ? 'border-white bg-white text-black font-semibold' : 'border-white/25 text-neutral-400'}`}
              >
                <Repeat className="inline h-3.5 w-3.5 mr-1" /> Loop
              </button>
            </>
          )}

          {/* Scrubber */}
          <div className="flex flex-1 items-center gap-2 min-w-[180px]">
            <span className="font-mono text-xs text-neutral-400">{fmtSec(position)}</span>
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              disabled={!ready}
              value={position}
              onChange={(e) => seek(Number(e.target.value))}
              className="w-full accent-white"
            />
            <span className="font-mono text-xs text-neutral-500">{fmtSec(duration)}</span>
          </div>

          {/* Master Fader & Meter */}
          <div className="flex items-center gap-2 border-l border-white/15 pl-3">
            <Volume2 className="h-4 w-4 text-neutral-400" />
            <span className="font-mono text-xs text-neutral-300 w-12">MST {masterDb > 0 ? `+${masterDb}` : masterDb}</span>
            <input type="range" min={-24} max={6} step={1} value={masterDb} onChange={(e) => setMasterDb(Number(e.target.value))} className="w-20 accent-white" />
            <div className="h-3 w-20 border border-white/20 bg-[#121212] overflow-hidden">
              <div
                className={`h-full transition-all duration-75 ${masterMeter > 90 ? 'bg-red-500' : masterMeter > 70 ? 'bg-amber-400' : 'bg-white'}`}
                style={{ width: `${masterMeter}%` }}
              />
            </div>
          </div>
        </div>

        {/* Audio engine status bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2 text-[11px] text-neutral-500">
          <div className="flex items-center gap-2">
            <span className={`inline-block h-2 w-2 ${audioState === 'running' ? 'bg-emerald-400' : audioState === 'suspended' ? 'bg-amber-400' : 'bg-neutral-600'}`} />
            <span className="font-mono uppercase tracking-[0.14em]">
              Audio Engine: {audioState === 'running' ? `Running${ctxRef.current ? ` · ${(ctxRef.current.sampleRate / 1000).toFixed(1)} kHz` : ''}` : audioState === 'suspended' ? 'Suspended — Click Test Audio or Play' : 'Ready (Click Load & Play)'}
            </span>
          </div>
          <span>No sound? Check system volume / browser tab mute or click <strong>Test Audio</strong>.</span>
        </div>

        {loadErr && <Note tone="warn">{loadErr}</Note>}
      </div>

      {/* 11-Channel Mixer Console Bank */}
      <div className="overflow-x-auto pb-2">
        <div className="grid min-w-[820px] grid-cols-11 gap-1.5">
          {STEMS.map((s) => {
            const c = channels[s.id];
            const isSel = selectedId === s.id;
            const hasEq = c.eqOn && Object.values(c.eq).some((b) => Math.abs(b.gain) >= 0.5);
            return (
              <div
                key={s.id}
                className={`flex flex-col items-center border p-2 transition ${isSel ? 'border-white bg-[#141414]' : 'border-white/15 bg-black'}`}
              >
                {/* Color Scribble Strip */}
                <button
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  className="w-full px-1 py-1 text-center text-[10px] font-bold uppercase tracking-wider text-black truncate"
                  style={{ backgroundColor: s.color }}
                >
                  {s.name}
                </button>

                {/* Status pills */}
                <div className="mt-1.5 flex gap-1 text-[9px] font-mono">
                  <span className={c.hpfOn ? 'text-emerald-400 font-bold' : 'text-neutral-600'}>HPF</span>
                  <span className={hasEq ? 'text-sky-300 font-bold' : 'text-neutral-600'}>EQ</span>
                  <span className={c.compOn ? 'text-amber-300 font-bold' : 'text-neutral-600'}>CMP</span>
                </div>

                {/* Pan */}
                <div className="mt-2 w-full">
                  <div className="text-center font-mono text-[9px] text-neutral-400">
                    {c.pan === 0 ? 'C' : c.pan < 0 ? `L${Math.abs(c.pan)}` : `R${c.pan}`}
                  </div>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    step={5}
                    value={c.pan}
                    onChange={(e) => updateCh(s.id, { pan: Number(e.target.value) })}
                    className="w-full accent-white"
                    title="Pan"
                  />
                </div>

                {/* Vertical Fader */}
                <div className="my-2 flex h-28 items-center justify-center">
                  <input
                    type="range"
                    min={-48}
                    max={6}
                    step={1}
                    value={c.gainDb}
                    onChange={(e) => updateCh(s.id, { gainDb: Number(e.target.value) })}
                    className="h-24 w-24 -rotate-90 accent-white"
                    title="Fader Level (dB)"
                  />
                </div>
                <div className="font-mono text-[10px] text-neutral-300">
                  {c.gainDb <= -48 ? '-∞' : `${c.gainDb > 0 ? '+' : ''}${c.gainDb}dB`}
                </div>

                {/* Mute / Solo / Sel */}
                <div className="mt-2 grid w-full grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => updateCh(s.id, { mute: !c.mute })}
                    className={`border py-1 text-[9px] font-bold uppercase ${c.mute ? 'border-red-500 bg-red-600 text-white' : 'border-white/20 text-neutral-400 hover:border-white'}`}
                  >
                    M
                  </button>
                  <button
                    type="button"
                    onClick={() => updateCh(s.id, { solo: !c.solo })}
                    className={`border py-1 text-[9px] font-bold uppercase ${c.solo ? 'border-amber-400 bg-amber-400 text-black' : 'border-white/20 text-neutral-400 hover:border-white'}`}
                  >
                    S
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  className={`mt-1 w-full border py-1 text-[9px] font-semibold uppercase tracking-widest ${isSel ? 'border-white bg-white text-black' : 'border-white/20 text-neutral-400 hover:border-white'}`}
                >
                  Sel
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Channel Processing Strip: HPF + Visual 4-Band Parametric EQ + Detailed Compressor */}
      <div className="border border-white/20 bg-[#080808] p-4 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="inline-block h-3.5 w-3.5" style={{ backgroundColor: selStem.color }} />
            <span className="text-sm font-semibold uppercase tracking-[0.16em] text-white">Channel Strip · {selStem.name}</span>
          </div>
          <span className="text-xs text-neutral-400">Select any channel above to inspect its HPF, 4-Band Parametric EQ &amp; Compressor</span>
        </div>

        {/* Row 1: HPF + 4-Band Parametric EQ Visual Graph */}
        <div className="grid gap-4 lg:grid-cols-12">
          {/* 4-Band Parametric EQ Visual + Controls */}
          <div className="lg:col-span-8 space-y-3 border border-white/10 bg-black p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-white">4-Band Parametric EQ + HPF</span>
                <button
                  type="button"
                  onClick={() => updateCh(selectedId, { eqOn: !sel.eqOn })}
                  className={`border px-2.5 py-0.5 text-[10px] font-bold uppercase ${sel.eqOn ? 'border-white bg-white text-black' : 'border-white/25 text-neutral-400'}`}
                >
                  EQ {sel.eqOn ? 'IN' : 'OUT'}
                </button>
                <button
                  type="button"
                  onClick={() => updateCh(selectedId, { hpfOn: !sel.hpfOn })}
                  className={`border px-2.5 py-0.5 text-[10px] font-bold uppercase ${sel.hpfOn ? 'border-emerald-400 bg-emerald-400 text-black' : 'border-white/25 text-neutral-400'}`}
                >
                  HPF {sel.hpfOn ? `IN · ${sel.hpfFreq}Hz` : 'OUT'}
                </button>
              </div>
              <div className="flex items-center gap-2">
                {selEqActive && (
                  <button type="button" onClick={() => resetChannelEq(selectedId)} className="text-[11px] uppercase tracking-[0.14em] text-neutral-400 hover:text-white">
                    Flatten EQ
                  </button>
                )}
              </div>
            </div>

            {/* Live Frequency Response Curve */}
            <ParametricEqGraph
              hpfOn={sel.hpfOn}
              hpfFreq={sel.hpfFreq}
              eqOn={sel.eqOn}
              bands={sel.eq}
              activeBand={activeBand}
              onSelectBand={setActiveBand}
            />

            {/* HPF Cutoff Strip */}
            <div className="flex flex-wrap items-center gap-3 border border-white/10 bg-[#0b0b0b] px-3 py-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-emerald-400 w-24">HPF Cutoff</span>
              <input
                type="range"
                min={20}
                max={400}
                step={5}
                value={sel.hpfFreq}
                onChange={(e) => updateCh(selectedId, { hpfFreq: Number(e.target.value), hpfOn: true })}
                className="flex-1 min-w-[140px] accent-emerald-400"
              />
              <span className="font-mono text-xs text-white w-16 text-right">{sel.hpfFreq} Hz</span>
              <span className="text-[11px] text-neutral-500 hidden sm:inline">Vocals/Gtr 80–120 Hz · Hats 200+ Hz · OFF on Kick/Bass</span>
            </div>

            {/* 4 Parametric Band Controls */}
            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
              {BAND_META.map((bm) => {
                const b = sel.eq[bm.key];
                const isAct = activeBand === bm.key;
                const color = BAND_COLORS[bm.key];
                return (
                  <div
                    key={bm.key}
                    onClick={() => setActiveBand(bm.key)}
                    className={`cursor-pointer border p-2.5 space-y-2 transition ${isAct ? 'border-white bg-[#131313]' : 'border-white/10 bg-[#070707] hover:border-white/30'}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex h-4 w-4 items-center justify-center text-[9px] font-bold font-mono text-black" style={{ backgroundColor: color }}>
                          {bm.num}
                        </span>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-white">{bm.key.toUpperCase()}</span>
                      </div>
                      {bm.toggleType ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateEqBand(selectedId, bm.key, { type: b.type === bm.toggleType ? 'peaking' : bm.toggleType });
                          }}
                          className="border border-white/25 px-1.5 py-0.5 font-mono text-[9px] uppercase text-neutral-300 hover:border-white hover:text-white"
                        >
                          {b.type === 'peaking' ? 'Bell' : 'Shelf'}
                        </button>
                      ) : (
                        <span className="font-mono text-[9px] uppercase text-neutral-500">Bell</span>
                      )}
                    </div>

                    <div>
                      <div className="flex justify-between font-mono text-[10px] text-neutral-400">
                        <span>Gain</span>
                        <span className={b.gain !== 0 ? 'text-white font-semibold' : ''}>{b.gain > 0 ? `+${b.gain}` : b.gain} dB</span>
                      </div>
                      <input
                        type="range"
                        min={-15}
                        max={15}
                        step={0.5}
                        value={b.gain}
                        onChange={(e) => updateEqBand(selectedId, bm.key, { gain: Number(e.target.value) })}
                        className="w-full accent-white"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between font-mono text-[10px] text-neutral-400">
                        <span>Freq</span>
                        <span className="text-neutral-200">{fmtHz(b.freq)}</span>
                      </div>
                      <input
                        type="range"
                        min={bm.minHz}
                        max={bm.maxHz}
                        step={bm.stepHz}
                        value={b.freq}
                        onChange={(e) => updateEqBand(selectedId, bm.key, { freq: Number(e.target.value) })}
                        className="w-full accent-white"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between font-mono text-[10px] text-neutral-400">
                        <span>Q (Width)</span>
                        <span className="text-neutral-200">{b.q.toFixed(1)}</span>
                      </div>
                      <input
                        type="range"
                        min={0.4}
                        max={bm.toggleType ? 6 : 8}
                        step={0.1}
                        value={b.q}
                        onChange={(e) => updateEqBand(selectedId, bm.key, { q: Number(e.target.value) })}
                        className="w-full accent-white"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Detailed Dynamics Compressor + Transfer Curve + Live GR Meter */}
          <div className="lg:col-span-4 border border-white/10 bg-black p-3.5 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Activity className="h-4 w-4 text-amber-400" />
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-white">Dynamics Compressor</span>
                </div>
                <button
                  type="button"
                  onClick={() => updateCh(selectedId, { compOn: !sel.compOn })}
                  className={`border px-2.5 py-0.5 text-[10px] font-bold uppercase ${sel.compOn ? 'border-amber-400 bg-amber-400 text-black' : 'border-white/25 text-neutral-400'}`}
                >
                  {sel.compOn ? 'IN' : 'OUT'}
                </button>
              </div>

              {/* Starter Presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                <Sparkles className="h-3 w-3 text-neutral-500" />
                {COMP_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => applyCompPreset(selectedId, p)}
                    className="border border-white/20 px-2 py-0.5 text-[10px] uppercase tracking-wider text-neutral-300 hover:border-amber-400 hover:text-amber-300"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Transfer Curve + Vertical GR Meter */}
              <div className="flex justify-center">
                <CompressorCurveGraph
                  enabled={sel.compOn}
                  threshold={sel.compThresh}
                  ratio={sel.compRatio}
                  knee={sel.compKnee}
                  makeupDb={sel.compMakeup}
                  grDb={selectedGr}
                />
              </div>

              {/* All 6 Compressor Controls */}
              <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
                <div>
                  <div className="flex justify-between font-mono text-[10px] text-neutral-400">
                    <span>Threshold</span>
                    <span className="text-white">{sel.compThresh} dB</span>
                  </div>
                  <input type="range" min={-40} max={0} step={1} value={sel.compThresh} onChange={(e) => updateCh(selectedId, { compThresh: Number(e.target.value), compOn: true })} className="w-full accent-amber-400" />
                </div>
                <div>
                  <div className="flex justify-between font-mono text-[10px] text-neutral-400">
                    <span>Ratio</span>
                    <span className="text-white">{sel.compRatio}:1</span>
                  </div>
                  <input type="range" min={1} max={20} step={1} value={sel.compRatio} onChange={(e) => updateCh(selectedId, { compRatio: Number(e.target.value), compOn: true })} className="w-full accent-amber-400" />
                </div>
                <div>
                  <div className="flex justify-between font-mono text-[10px] text-neutral-400">
                    <span>Attack</span>
                    <span className="text-white">{sel.compAttack} ms</span>
                  </div>
                  <input type="range" min={1} max={100} step={1} value={sel.compAttack} onChange={(e) => updateCh(selectedId, { compAttack: Number(e.target.value), compOn: true })} className="w-full accent-amber-400" />
                </div>
                <div>
                  <div className="flex justify-between font-mono text-[10px] text-neutral-400">
                    <span>Release</span>
                    <span className="text-white">{sel.compRelease} ms</span>
                  </div>
                  <input type="range" min={20} max={600} step={10} value={sel.compRelease} onChange={(e) => updateCh(selectedId, { compRelease: Number(e.target.value), compOn: true })} className="w-full accent-amber-400" />
                </div>
                <div>
                  <div className="flex justify-between font-mono text-[10px] text-neutral-400">
                    <span>Knee</span>
                    <span className="text-white">{sel.compKnee} dB</span>
                  </div>
                  <input type="range" min={0} max={24} step={1} value={sel.compKnee} onChange={(e) => updateCh(selectedId, { compKnee: Number(e.target.value), compOn: true })} className="w-full accent-amber-400" />
                </div>
                <div>
                  <div className="flex justify-between font-mono text-[10px] text-neutral-400">
                    <span>Makeup</span>
                    <span className="text-white">+{sel.compMakeup} dB</span>
                  </div>
                  <input type="range" min={0} max={15} step={1} value={sel.compMakeup} onChange={(e) => updateCh(selectedId, { compMakeup: Number(e.target.value), compOn: true })} className="w-full accent-amber-400" />
                </div>
              </div>
            </div>

            <p className="border-t border-white/10 pt-2 text-[11px] text-neutral-500">
              Live Vocal starting point: <strong>−18 dB</strong> thresh · <strong>4:1</strong> ratio · <strong>12 ms</strong> attack (keeps consonants crisp) · <strong>70 ms</strong> release · aim for 3–6 dB GR.
            </p>
          </div>
        </div>
      </div>

      {/* Mix Check Results */}
      {grade && (
        <div className="space-y-2 border border-white/20 bg-black p-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">Mix Engineering Check: {grade.passed}/{grade.total} ({Math.round(grade.score * 100)}%)</div>
            <Badge className={grade.score >= 0.8 ? '!border-white !bg-white !text-black' : ''}>
              {grade.score >= 0.8 ? 'MIX PASSED' : 'KEEP TWEAKING'}
            </Badge>
          </div>
          <div className="space-y-1.5 text-xs">
            {grade.checks.map((ck, i) => (
              <div key={i} className={`border p-2.5 ${ck.ok ? 'border-white/20 bg-[#0d0d0d] text-white' : 'border-amber-400/40 bg-amber-500/10 text-amber-200'}`}>
                <div className="font-medium">{ck.ok ? '✓ ' : '✗ '}{ck.label}</div>
                {!ck.ok && <div className="mt-0.5 text-[11px] opacity-85">{ck.tip}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-[11px] text-neutral-500">
        Audio credit: Raw multitrack excerpt from Mike Senior’s <em>“Mystery”</em> (100 BPM), provided for educational purposes only via <a href="https://www.cambridge-mt.com" target="_blank" rel="noreferrer" className="underline hover:text-white">cambridge-mt.com</a>.
      </p>
    </div>
  );
}
