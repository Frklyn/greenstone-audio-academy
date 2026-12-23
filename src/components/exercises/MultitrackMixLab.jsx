import { useEffect, useRef, useState } from 'react';
import { Play, Pause, Square, RotateCcw, CheckCircle2, SlidersHorizontal, Volume2, Loader2, Repeat } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Badge, Note } from '../ui';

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
      eqLow: 0,
      eqMidFreq: 400,
      eqMidGain: 0,
      eqHigh: 0,
      compOn: false,
      compThresh: -18,
      compRatio: 4,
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
  const [masterDb, setMasterDb] = useState(-3);
  const [loop, setLoop] = useState(true);

  const [loading, setLoading] = useState(false);
  const [loadedCount, setLoadedCount] = useState(0);
  const [ready, setReady] = useState(false);
  const [loadErr, setLoadErr] = useState('');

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
  const rafRef = useRef(null);
  const channelsRef = useRef(channels);
  const selectedIdRef = useRef(selectedId);
  const playingRef = useRef(playing);
  const loopRef = useRef(loop);

  channelsRef.current = channels;
  selectedIdRef.current = selectedId;
  playingRef.current = playing;
  loopRef.current = loop;

  // Apply channel parameters to live Web Audio nodes
  const syncAudioNodes = (chs, mDb) => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    const now = ctx.currentTime;
    const anySolo = Object.values(chs).some((c) => c.solo);

    if (masterGainRef.current) {
      masterGainRef.current.gain.setTargetAtTime(dbToLin(mDb), now, 0.02);
    }

    STEMS.forEach((s) => {
      const n = nodesRef.current[s.id];
      const c = chs[s.id];
      if (!n || !c) return;
      const audible = !c.mute && (!anySolo || c.solo);
      n.gain.gain.setTargetAtTime(audible ? dbToLin(c.gainDb) : 0, now, 0.02);
      n.pan.pan.setTargetAtTime(c.pan / 100, now, 0.02);
      n.hpf.frequency.setTargetAtTime(c.hpfOn ? c.hpfFreq : 10, now, 0.02);
      n.eqLow.gain.setTargetAtTime(c.eqLow, now, 0.02);
      n.eqMid.frequency.setTargetAtTime(c.eqMidFreq, now, 0.02);
      n.eqMid.gain.setTargetAtTime(c.eqMidGain, now, 0.02);
      n.eqHigh.gain.setTargetAtTime(c.eqHigh, now, 0.02);
      n.comp.threshold.setTargetAtTime(c.compOn ? c.compThresh : 0, now, 0.02);
      n.comp.ratio.setTargetAtTime(c.compOn ? c.compRatio : 1, now, 0.02);
    });
  };

  useEffect(() => {
    syncAudioNodes(channels, masterDb);
  }, [channels, masterDb]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      sourcesRef.current.forEach((src) => { try { src.stop(); } catch {} });
      if (ctxRef.current) { try { ctxRef.current.close(); } catch {} }
    };
  }, []);

  const loadStems = async () => {
    if (loading || ready) return;
    setLoading(true);
    setLoadErr('');
    setLoadedCount(0);
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      ctxRef.current = ctx;

      const masterGain = ctx.createGain();
      masterGain.gain.value = dbToLin(masterDb);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      masterGain.connect(analyser);
      analyser.connect(ctx.destination);
      masterGainRef.current = masterGain;
      analyserRef.current = analyser;

      // Build persistent per-channel DSP chains
      STEMS.forEach((s) => {
        const hpf = ctx.createBiquadFilter();
        hpf.type = 'highpass';
        hpf.Q.value = 0.7;

        const eqLow = ctx.createBiquadFilter();
        eqLow.type = 'lowshelf';
        eqLow.frequency.value = 100;

        const eqMid = ctx.createBiquadFilter();
        eqMid.type = 'peaking';
        eqMid.Q.value = 1.4;

        const eqHigh = ctx.createBiquadFilter();
        eqHigh.type = 'highshelf';
        eqHigh.frequency.value = 8000;

        const comp = ctx.createDynamicsCompressor();
        comp.attack.value = 0.012;
        comp.release.value = 0.06;
        comp.knee.value = 6;

        const gain = ctx.createGain();
        const pan = ctx.createStereoPanner();

        hpf.connect(eqLow);
        eqLow.connect(eqMid);
        eqMid.connect(eqHigh);
        eqHigh.connect(comp);
        comp.connect(gain);
        gain.connect(pan);
        pan.connect(masterGain);

        nodesRef.current[s.id] = { hpf, eqLow, eqMid, eqHigh, comp, gain, pan };
      });

      let count = 0;
      let maxDur = 0;
      await Promise.all(
        STEMS.map(async (s) => {
          const res = await fetch(`./stems/mystery/${s.file}`);
          if (!res.ok) throw new Error(`Failed to load ${s.file} (HTTP ${res.status})`);
          const arr = await res.arrayBuffer();
          const buf = await ctx.decodeAudioData(arr);
          buffersRef.current[s.id] = buf;
          if (buf.duration > maxDur) maxDur = buf.duration;
          count++;
          setLoadedCount(count);
        }),
      );

      setDuration(maxDur);
      syncAudioNodes(channelsRef.current, masterDb);
      setReady(true);
    } catch (err) {
      setLoadErr(String(err.message || err));
    } finally {
      setLoading(false);
    }
  };

  const stopSources = () => {
    sourcesRef.current.forEach((src) => {
      try { src.onended = null; src.stop(); src.disconnect(); } catch {}
    });
    sourcesRef.current = [];
  };

  const startPlayback = async (fromOffset = offsetRef.current) => {
    if (!ready) await loadStems();
    const ctx = ctxRef.current;
    if (!ctx || !Object.keys(buffersRef.current).length) return;
    if (ctx.state === 'suspended') await ctx.resume();

    stopSources();
    const safeOffset = Math.max(0, Math.min(fromOffset, Math.max(0, duration - 0.1)));
    const startAt = ctx.currentTime + 0.05;
    startTimeRef.current = startAt - safeOffset;
    offsetRef.current = safeOffset;

    const newSources = STEMS.map((s) => {
      const src = ctx.createBufferSource();
      src.buffer = buffersRef.current[s.id];
      src.loop = loopRef.current;
      src.connect(nodesRef.current[s.id].hpf);
      src.start(startAt, safeOffset);
      return src;
    });
    sourcesRef.current = newSources;
    setPlaying(true);

    const dataArr = new Uint8Array(analyserRef.current.frequencyBinCount);
    const tick = () => {
      if (!playingRef.current || !ctxRef.current) return;
      const elapsed = ctxRef.current.currentTime - startTimeRef.current;
      const dur = duration || 1;
      if (!loopRef.current && elapsed >= dur) {
        stopSources();
        offsetRef.current = 0;
        setPosition(0);
        setPlaying(false);
        setMasterMeter(0);
        return;
      }
      setPosition(loopRef.current ? elapsed % dur : elapsed);

      // Master meter
      analyserRef.current.getByteTimeDomainData(dataArr);
      let peak = 0;
      for (let i = 0; i < dataArr.length; i++) {
        const v = Math.abs(dataArr[i] - 128) / 128;
        if (v > peak) peak = v;
      }
      setMasterMeter(Math.min(100, Math.round(peak * 140)));

      // Selected channel GR
      const selNode = nodesRef.current[selectedIdRef.current];
      const selCh = channelsRef.current[selectedIdRef.current];
      setSelectedGr(selNode && selCh?.compOn ? Math.abs(selNode.comp.reduction || 0) : 0);

      rafRef.current = requestAnimationFrame(tick);
    };
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);
  };

  const pausePlayback = () => {
    if (!playing) return;
    if (ctxRef.current && duration) {
      offsetRef.current = (ctxRef.current.currentTime - startTimeRef.current) % duration;
    }
    stopSources();
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setPlaying(false);
    setMasterMeter(0);
    setSelectedGr(0);
  };

  const stopPlayback = () => {
    stopSources();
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
    if (playing) startPlayback(sec);
  };

  const updateCh = (id, patch) => {
    setChannels((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
    setGrade(null);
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
        tip: 'Bring Lead Vox up above the backing vocals and engage its Compressor (e.g. 3:1–4:1, Threshold −18 dB).',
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

  return (
    <div className="card space-y-5 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="h-5 w-5 text-white" />
            <h3 className="text-lg font-semibold">Live Multitrack Mixing Desk — “Mystery” (11 Real Stems)</h3>
            <Badge>100 BPM · Web Audio DSP</Badge>
          </div>
          <p className="mt-1 text-sm text-neutral-400">
            Practice real FOH mixing on 11 synchronized stems! Fix the messy rough mix using Faders, Panning, HPF, 3-Band EQ, and Compression, then click <strong>Check My Mix</strong>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-ghost !py-1.5 text-xs" onClick={() => { setChannels(makeRoughMix()); setMasterDb(-3); setGrade(null); }}>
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
            <button type="button" disabled={loading} onClick={async () => { await loadStems(); }} className="btn-primary">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Loading Stems ({loadedCount}/{STEMS.length})…</> : <><Play className="h-4 w-4" /> Load 11 Stems (~8 MB)</>}
            </button>
          ) : (
            <>
              <button type="button" onClick={() => (playing ? pausePlayback() : startPlayback())} className="btn-primary !px-4">
                {playing ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Play</>}
              </button>
              <button type="button" onClick={stopPlayback} className="btn-ghost !px-3"><Square className="h-4 w-4" /></button>
              <button type="button" onClick={() => setLoop((l) => !l)} className={`border px-3 py-2 text-xs uppercase tracking-[0.15em] ${loop ? 'border-white bg-white text-black font-semibold' : 'border-white/25 text-neutral-400'}`}>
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
        {loadErr && <Note tone="warn">{loadErr}</Note>}
      </div>

      {/* 11-Channel Mixer Console Bank */}
      <div className="overflow-x-auto pb-2">
        <div className="grid min-w-[820px] grid-cols-11 gap-1.5">
          {STEMS.map((s) => {
            const c = channels[s.id];
            const isSel = selectedId === s.id;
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
                  <span className={c.hpfOn ? 'text-white font-bold' : 'text-neutral-600'}>HPF</span>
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

      {/* Selected Channel Processing Strip (HPF, 3-Band EQ, Compressor) */}
      <div className="border border-white/20 bg-[#080808] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
          <div className="flex items-center gap-2">
            <span className="inline-block h-3.5 w-3.5" style={{ backgroundColor: selStem.color }} />
            <span className="text-sm font-semibold uppercase tracking-[0.16em] text-white">Channel Strip · {selStem.name}</span>
          </div>
          <span className="text-xs text-neutral-400">Click any channel’s <strong>Sel</strong> button above to shape its HPF, EQ &amp; Compression</span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {/* HPF */}
          <div className="border border-white/10 bg-black p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.16em]">High-Pass Filter</span>
              <button
                type="button"
                onClick={() => updateCh(selectedId, { hpfOn: !sel.hpfOn })}
                className={`border px-2.5 py-0.5 text-[10px] font-bold uppercase ${sel.hpfOn ? 'border-white bg-white text-black' : 'border-white/25 text-neutral-400'}`}
              >
                {sel.hpfOn ? 'IN' : 'OUT'}
              </button>
            </div>
            <label className="label">Cutoff: {sel.hpfFreq} Hz</label>
            <input type="range" min={40} max={300} step={10} value={sel.hpfFreq} onChange={(e) => updateCh(selectedId, { hpfFreq: Number(e.target.value) })} className="w-full accent-white" />
            <p className="text-[11px] text-neutral-500">Use 80–120 Hz on vocals/guitars, 200+ Hz on hats/tamb, OFF on Kick &amp; Bass.</p>
          </div>

          {/* 3-Band EQ */}
          <div className="border border-white/10 bg-black p-3 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-[0.16em]">3-Band EQ</div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="label">Low 100Hz ({sel.eqLow > 0 ? `+${sel.eqLow}` : sel.eqLow} dB)</label>
                <input type="range" min={-12} max={12} step={1} value={sel.eqLow} onChange={(e) => updateCh(selectedId, { eqLow: Number(e.target.value) })} className="w-full accent-white" />
              </div>
              <div>
                <label className="label">High 8kHz ({sel.eqHigh > 0 ? `+${sel.eqHigh}` : sel.eqHigh} dB)</label>
                <input type="range" min={-12} max={12} step={1} value={sel.eqHigh} onChange={(e) => updateCh(selectedId, { eqHigh: Number(e.target.value) })} className="w-full accent-white" />
              </div>
              <div>
                <label className="label">Mid Freq ({sel.eqMidFreq} Hz)</label>
                <input type="range" min={250} max={4000} step={50} value={sel.eqMidFreq} onChange={(e) => updateCh(selectedId, { eqMidFreq: Number(e.target.value) })} className="w-full accent-white" />
              </div>
              <div>
                <label className="label">Mid Gain ({sel.eqMidGain > 0 ? `+${sel.eqMidGain}` : sel.eqMidGain} dB)</label>
                <input type="range" min={-12} max={12} step={1} value={sel.eqMidGain} onChange={(e) => updateCh(selectedId, { eqMidGain: Number(e.target.value) })} className="w-full accent-white" />
              </div>
            </div>
          </div>

          {/* Compressor */}
          <div className="border border-white/10 bg-black p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.16em]">Compressor</span>
              <button
                type="button"
                onClick={() => updateCh(selectedId, { compOn: !sel.compOn })}
                className={`border px-2.5 py-0.5 text-[10px] font-bold uppercase ${sel.compOn ? 'border-amber-400 bg-amber-400 text-black' : 'border-white/25 text-neutral-400'}`}
              >
                {sel.compOn ? 'IN' : 'OUT'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label">Thresh ({sel.compThresh} dB)</label>
                <input type="range" min={-36} max={0} step={1} value={sel.compThresh} onChange={(e) => updateCh(selectedId, { compThresh: Number(e.target.value) })} className="w-full accent-white" />
              </div>
              <div>
                <label className="label">Ratio ({sel.compRatio}:1)</label>
                <input type="range" min={1} max={10} step={1} value={sel.compRatio} onChange={(e) => updateCh(selectedId, { compRatio: Number(e.target.value) })} className="w-full accent-white" />
              </div>
            </div>
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>Gain Reduction</span>
              <span className="font-mono text-amber-300">-{selectedGr.toFixed(1)} dB</span>
            </div>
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
