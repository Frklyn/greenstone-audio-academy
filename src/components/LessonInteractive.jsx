import { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, HelpCircle } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, ReferenceLine, Tooltip } from 'recharts';
import { Badge } from './ui';

const EQ_BANDS = [
  { id: 'sub', range: '20 – 60 Hz', name: 'Sub-Bass', instruments: 'Kick fundamental, Bass sub, Synth low-end', good: 'Physical weight and chest punch in the subs.', bad: 'Stage rumble, AC hum, muddy subs. HPF everything except Kick & Bass!', tip: 'Keep clean with HPF on all non-bass channels.' },
  { id: 'bass', range: '60 – 250 Hz', name: 'Bass & Warmth', instruments: 'Kick punch (60–80 Hz), Bass (80–120 Hz), Snare body (150–200 Hz), Male vocal fullness', good: 'Warmth, body, and musical foundation.', bad: 'Boomy, woofy, or cluttered mix if guitars & keys pile up here.', tip: 'Carve a small pocket for Kick vs Bass so they don’t fight.' },
  { id: 'lowmid', range: '250 – 500 Hz', name: 'Low-Mids (Mud Zone)', instruments: 'Piano/Keys body, Acoustic guitar, Toms, Vocal chest', good: 'Fullness and natural body when balanced.', bad: 'Boxy, cardboard, or "blanket over the speakers" muddiness.', tip: 'Gentle cuts (-2 to -4 dB) here open up clarity faster than boosting highs.' },
  { id: 'mid', range: '500 Hz – 2 kHz', name: 'Midrange', instruments: 'Vocal intelligibility, Snare crack, Guitars, Keys', good: 'Forwardness and musical definition.', bad: 'Honky, nasal, or megaphone-like tone around 800 Hz – 1.2 kHz.', tip: 'Avoid over-cutting mids or instruments will vanish on small speakers/livestreams.' },
  { id: 'upmid', range: '2 – 5 kHz', name: 'Upper-Mids (Presence)', instruments: 'Vocal consonants, Guitar bite, Kick beater attack, Ear peak sensitivity', good: 'Clarity, lyric intelligibility, and cutting through a dense band.', bad: 'Harsh, fatiguing, piercing when singers belt (our ears peak right here!).', tip: 'Use dLive Dyn8 dynamic EQ here so it only tames harshness during loud peaks.' },
  { id: 'sib', range: '5 – 8 kHz', name: 'Sibilance & Brilliance', instruments: 'Vocal "S" / "T" / "Sh", Cymbals, Acoustic string sparkle', good: 'Crisp articulation and shimmer.', bad: 'Sharp, piercing "S" sounds.', tip: 'Insert a De-Esser FX on vocals targeting 5–8 kHz.' },
  { id: 'air', range: '8 – 20 kHz', name: 'Air & Shimmer', instruments: 'Cymbal air, Vocal breath, Reverb tails, Acoustic sparkle', good: 'Open, expensive, studio-like sheen.', bad: 'Hiss, cymbal wash, or brittle fizz on electric guitars (use LPF if needed).', tip: 'A gentle high-shelf boost (+1 to +2 dB) adds air without harshness.' },
];

export function EqBandsWidget() {
  const [active, setActive] = useState(EQ_BANDS[4]);
  return (
    <div className="border border-white/15 bg-black p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow">Interactive Explorer · The 7 Audio Frequency Bands</span>
        <Badge>{active.range}</Badge>
      </div>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7">
        {EQ_BANDS.map((b) => (
          <button key={b.id} type="button" onClick={() => setActive(b)}
            className={`border p-2 text-left transition ${active.id === b.id ? 'border-white bg-white text-black' : 'border-white/20 bg-[#0d0d0d] text-neutral-300 hover:border-white'}`}>
            <div className="font-mono text-[10px] opacity-75">{b.range}</div>
            <div className="mt-0.5 text-xs font-semibold leading-tight">{b.name}</div>
          </button>
        ))}
      </div>
      <div className="grid gap-3 border-t border-white/10 pt-3 text-xs sm:grid-cols-2">
        <div><span className="font-semibold uppercase tracking-[0.14em] text-white">What lives here:</span> <span className="text-neutral-300">{active.instruments}</span></div>
        <div><span className="font-semibold uppercase tracking-[0.14em] text-white">When balanced:</span> <span className="text-neutral-300">{active.good}</span></div>
        <div><span className="font-semibold uppercase tracking-[0.14em] text-amber-300">Too much causes:</span> <span className="text-neutral-300">{active.bad}</span></div>
        <div><span className="font-semibold uppercase tracking-[0.14em] text-white">Pro mixing move:</span> <span className="text-neutral-300">{active.tip}</span></div>
      </div>
    </div>
  );
}

export function CompressorWidget() {
  const [threshold, setThreshold] = useState(-18);
  const [ratio, setRatio] = useState(4);

  const data = useMemo(() => {
    const pts = [];
    for (let inp = -48; inp <= 0; inp += 4) {
      const out = inp <= threshold ? inp : threshold + (inp - threshold) / ratio;
      pts.push({ input: inp, unity: inp, compressed: Number(out.toFixed(1)) });
    }
    return pts;
  }, [threshold, ratio]);

  const peakIn = -6;
  const peakOut = peakIn <= threshold ? peakIn : threshold + (peakIn - threshold) / ratio;
  const gr = Math.max(0, peakIn - peakOut).toFixed(1);

  return (
    <div className="border border-white/15 bg-black p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="eyebrow">Interactive Lab · Compressor Transfer Curve</div>
          <div className="text-xs text-neutral-400">Adjust Threshold and Ratio to see how loud peaks above Threshold get controlled.</div>
        </div>
        <Badge>At -6 dB Peak → {gr} dB Gain Reduction</Badge>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="label">Threshold: {threshold} dB</label>
          <input type="range" min={-36} max={-4} step={2} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} className="w-full accent-white" />
        </div>
        <div>
          <label className="label">Ratio: {ratio}:1 {ratio >= 10 ? '(Limiting)' : ratio >= 4 ? '(Vocal / Drum)' : '(Gentle)'}</label>
          <input type="range" min={1} max={12} step={1} value={ratio} onChange={(e) => setRatio(Number(e.target.value))} className="w-full accent-white" />
        </div>
      </div>
      <div className="h-48 w-full border border-white/10 bg-[#080808] p-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
            <XAxis dataKey="input" tick={{ fill: '#737373', fontSize: 10 }} unit=" dB" />
            <YAxis domain={[-48, 0]} tick={{ fill: '#737373', fontSize: 10 }} unit=" dB" />
            <Tooltip contentStyle={{ backgroundColor: '#000', borderColor: 'rgba(255,255,255,0.2)', borderRadius: 0, fontSize: 11 }} />
            <ReferenceLine x={threshold} stroke="#a3a3a3" strokeDasharray="3 3" />
            <Line type="monotone" dataKey="unity" stroke="#525252" strokeDasharray="4 4" dot={false} name="Uncompressed (1:1)" />
            <Line type="monotone" dataKey="compressed" stroke="#ffffff" strokeWidth={2.5} dot={false} name="Compressed Output" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

const POLAR = {
  cardioid: {
    title: 'Cardioid (Heart-Shaped)',
    nullAt: '180° (Directly behind the mic)',
    wedge: 'Place floor wedges directly behind the mic (180°) for maximum feedback rejection.',
    uses: 'Most live vocal mics (SM58, Beta 58, ULXD handhelds) and snare/tom mics.',
    path: 'M100,105 C50,95 45,35 100,25 C155,35 150,95 100,105 Z',
  },
  supercardioid: {
    title: 'Supercardioid',
    nullAt: '125° & 235° (Rear sides) — small pickup lobe at 180°!',
    wedge: 'Place wedges off to the rear sides (~125°), NOT dead center behind the mic!',
    uses: 'Tight stage isolation (Beta 58A, Beta 57A, choir/vocal mics in loud rooms).',
    path: 'M100,105 C55,90 55,28 100,20 C145,28 145,90 100,105 C88,125 112,125 100,105 Z',
  },
  omni: {
    title: 'Omnidirectional (360°)',
    nullAt: 'None — picks up equally from every direction',
    wedge: 'Avoid near loud stage wedges — feeds back easily!',
    uses: 'Room/crowd ambience mics, measurement mics (SPL Ch 116), and some lavaliers.',
    path: 'M100,30 A55,55 0 1,1 99.9,30 Z',
  },
};

export function MicPolarWidget() {
  const [pat, setPat] = useState('cardioid');
  const p = POLAR[pat];
  return (
    <div className="border border-white/15 bg-black p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow">Interactive Diagram · Microphone Polar Patterns &amp; Feedback Rejection</span>
        <div className="flex border border-white/25 text-[11px] uppercase tracking-[0.15em]">
          {Object.keys(POLAR).map((k) => (
            <button key={k} type="button" onClick={() => setPat(k)} className={`px-3 py-1 ${pat === k ? 'bg-white text-black font-semibold' : 'text-neutral-400'}`}>
              {k}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-3 md:items-center">
        <svg viewBox="0 0 200 165" className="mx-auto h-40 w-48" fill="none">
          <circle cx="100" cy="85" r="65" stroke="#262626" strokeDasharray="3 3" />
          <line x1="100" y1="15" x2="100" y2="155" stroke="#262626" />
          <line x1="30" y1="85" x2="170" y2="85" stroke="#262626" />
          <path d={p.path} stroke="#ffffff" strokeWidth="2.2" fill="rgba(255,255,255,0.12)" />
          <circle cx="100" cy="105" r="4" fill="#ffffff" />
          <text x="100" y="12" textAnchor="middle" fill="#a3a3a3" fontSize="9">0° (FRONT / SINGER)</text>
          <text x="100" y="162" textAnchor="middle" fill="#737373" fontSize="9">180° (REAR)</text>
        </svg>
        <div className="space-y-2 text-xs text-neutral-300 md:col-span-2">
          <div className="text-sm font-semibold text-white">{p.title}</div>
          <p><strong className="text-white">Dead Zone (Null Point):</strong> {p.nullAt}</p>
          <p><strong className="text-white">Monitor Wedge Placement:</strong> {p.wedge}</p>
          <p><strong className="text-white">Typical Live Uses:</strong> {p.uses}</p>
          <p className="border-t border-white/10 pt-2 text-neutral-400">
            <strong>Dynamic vs Condenser:</strong> Dynamic mics use a rugged moving coil (no +48V needed, handles loud SPL). Condenser mics use a lightweight charged capacitor plate (needs +48V phantom power, captures crisp high-frequency detail for choir, acoustic, and crowd mics).
          </p>
        </div>
      </div>
    </div>
  );
}

export function BalancedCableWidget() {
  const [noise, setNoise] = useState(true);
  return (
    <div className="border border-white/15 bg-black p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow">Interactive Physics · Why Balanced XLR Cables Reject Hum &amp; Noise</span>
        <button type="button" onClick={() => setNoise((n) => !n)} className="btn-ghost !px-3 !py-1 text-[11px]">
          {noise ? 'Simulate Interference: ON' : 'Simulate Interference: OFF'}
        </button>
      </div>
      <div className="grid gap-3 text-xs md:grid-cols-3">
        <div className="border border-white/15 bg-[#0d0d0d] p-3">
          <div className="font-semibold text-white">1. Pin 2 (Hot +) &amp; Pin 3 (Cold −)</div>
          <p className="mt-1 text-neutral-400">A balanced XLR sends two copies of your audio: one normal (+) and one flipped 180° out of phase (−).</p>
        </div>
        <div className={`border p-3 ${noise ? 'border-amber-400/50 bg-amber-500/10' : 'border-white/15 bg-[#0d0d0d]'}`}>
          <div className="font-semibold text-white">2. Cable Run Picks Up Hum</div>
          <p className="mt-1 text-neutral-300">{noise ? 'Lighting dimmers & AC power induce the SAME in-phase hum onto BOTH Pin 2 and Pin 3.' : 'Clean environment — no external RF/AC hum induced.'}</p>
        </div>
        <div className="border border-white bg-white/5 p-3">
          <div className="font-semibold text-white">3. Preamp Flips Pin 3 Back</div>
          <p className="mt-1 text-neutral-300">At the MixRack preamp, Pin 3 is inverted again: your audio sums IN PHASE (+6 dB), while the hum flips 180° OUT OF PHASE and cancels out!</p>
        </div>
      </div>
    </div>
  );
}

const SPL_LEVELS = [
  { db: 30, label: 'Quiet sanctuary / whisper', safe: 'Unlimited' },
  { db: 65, label: 'Normal conversation / spoken sermon', safe: 'Unlimited' },
  { db: 85, label: 'OSHA / NIOSH 8-hour safe threshold', safe: '8 hours max' },
  { db: 94, label: 'Energetic church worship target (A-weighted)', safe: '1 hour max' },
  { db: 100, label: 'Loud concert / cranked IEMs without limiter', safe: '15 minutes max' },
  { db: 110, label: 'Danger zone — rapid permanent hair-cell damage', safe: '< 2 minutes!' },
];

export function DecibelScaleWidget() {
  const [idx, setIdx] = useState(3);
  const cur = SPL_LEVELS[idx];
  return (
    <div className="border border-white/15 bg-black p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow">Interactive Reference · Decibels (dB SPL) &amp; Safe Exposure</span>
        <Badge className={cur.db >= 100 ? '!border-red-500 !text-red-300' : ''}>{cur.db} dB SPL · Safe: {cur.safe}</Badge>
      </div>
      <input type="range" min={0} max={SPL_LEVELS.length - 1} value={idx} onChange={(e) => setIdx(Number(e.target.value))} className="w-full accent-white" />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-white">{cur.label}</span>
        <span className="text-neutral-400">Remember: +3 dB = 2× acoustic energy · +10 dB = perceived 2× as loud</span>
      </div>
    </div>
  );
}

export function QuickCheck({ check }) {
  const [picked, setPicked] = useState(null);
  if (!check) return null;
  const answered = picked !== null;
  const ok = picked === check.answer;
  return (
    <div className="mt-4 border border-white/15 bg-[#060606] p-4 space-y-3">
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-300">
        <HelpCircle className="h-3.5 w-3.5 text-white" /> Quick Check — Test Your Grasp
      </div>
      <div className="text-sm font-medium text-white">{check.q}</div>
      <div className="grid gap-2 sm:grid-cols-2">
        {check.options.map((opt, i) => {
          const isSel = picked === i;
          const isRight = i === check.answer;
          let cls = 'border-white/15 bg-black text-neutral-200 hover:border-white';
          if (answered) {
            if (isRight) cls = 'border-white bg-white text-black font-medium';
            else if (isSel) cls = 'border-red-500 bg-red-500/15 text-red-300';
            else cls = 'border-white/10 bg-black text-neutral-500 opacity-50';
          }
          return (
            <button key={i} type="button" disabled={answered} onClick={() => setPicked(i)}
              className={`flex items-center justify-between gap-2 border px-3 py-2 text-left text-xs transition ${cls}`}>
              <span>{opt}</span>
              {answered && isRight && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
              {answered && isSel && !isRight && <XCircle className="h-3.5 w-3.5 shrink-0" />}
            </button>
          );
        })}
      </div>
      {answered && (
        <p className={`text-xs ${ok ? 'text-white' : 'text-amber-200'}`}>
          <strong>{ok ? 'Exactly right: ' : 'Key takeaway: '}</strong>{check.explain}
        </p>
      )}
    </div>
  );
}

export function DiCompareWidget() {
  const [kind, setKind] = useState('passive');
  const data = {
    passive: {
      title: 'Passive DI Box (Transformer — No Power Needed)',
      power: 'None — +48V Phantom OFF',
      impedance: 'Medium input impedance (best for active/hot outputs)',
      bestFor: 'Keyboards with strong outputs (Nord Stage 3), active basses, laptops/playback, DJ mixers, electronic drums.',
      why: 'Uses a physical audio transformer — virtually impossible to overload/clip with hot signals and gives true galvanic isolation to kill ground-loop hum.',
      greenstone: 'Nord Stage 3 (Ch 17–18 PIANO, MixRack 17 & 18, 48V OFF).',
    },
    active: {
      title: 'Active DI Box (Powered Preamp — Needs +48V)',
      power: 'REQUIRES +48V Phantom Power (or 9V battery)',
      impedance: 'Very high input impedance (1 MΩ+) — preserves treble on weak pickups',
      bestFor: 'Passive bass guitars, passive acoustic/piezo pickups, long runs, or sources needing extra clean gain/headroom.',
      why: 'Has an internal powered buffer/preamp so passive instrument pickups do not sound dull or lose high-end sparkle. Passes ZERO audio if +48V is off!',
      greenstone: 'Bass (Ch 11), Roland Juno (Ch 19–20 Keys), BVID (51), RD Live (53), ProPre (55) — all marked 48V: Yes.',
    },
  }[kind];

  return (
    <div className="border border-white/15 bg-black p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow">Interactive Comparison · Passive vs Active DI Boxes</span>
        <div className="flex border border-white/25 text-[11px] uppercase tracking-[0.16em]">
          <button type="button" onClick={() => setKind('passive')} className={`px-3 py-1 ${kind === 'passive' ? 'bg-white text-black font-semibold' : 'text-neutral-400'}`}>Passive DI</button>
          <button type="button" onClick={() => setKind('active')} className={`px-3 py-1 ${kind === 'active' ? 'bg-white text-black font-semibold' : 'text-neutral-400'}`}>Active DI</button>
        </div>
      </div>
      <div className="grid gap-3 text-xs sm:grid-cols-2">
        <div className="sm:col-span-2 text-sm font-semibold text-white">{data.title}</div>
        <div><span className="font-semibold uppercase tracking-[0.14em] text-white">Power:</span> <span className="text-neutral-300">{data.power}</span></div>
        <div><span className="font-semibold uppercase tracking-[0.14em] text-white">Impedance:</span> <span className="text-neutral-300">{data.impedance}</span></div>
        <div><span className="font-semibold uppercase tracking-[0.14em] text-white">Best For:</span> <span className="text-neutral-300">{data.bestFor}</span></div>
        <div><span className="font-semibold uppercase tracking-[0.14em] text-white">Why It Works:</span> <span className="text-neutral-300">{data.why}</span></div>
        <div className="sm:col-span-2 border-t border-white/10 pt-2 text-neutral-400"><strong className="text-white">At Greenstone:</strong> {data.greenstone}</div>
      </div>
    </div>
  );
}

export function SpeakerRigWidget() {
  const [kind, setKind] = useState('passive');
  const data = {
    passive: {
      title: 'Passive Speakers + External Amp Rack',
      cables: 'ONE heavy-gauge speaker cable (NL4 / NL8 speakON) from amp rack to speaker.',
      pros: 'Lighter cabinets to fly safely, centralized DSP/limiting & monitoring in the rack (Martin Audio iK42), no AC power drops needed in the ceiling.',
      where: 'Permanent sanctuary Main PA line arrays, Subwoofers, Sidefills, and large touring rigs.',
      warning: 'NEVER use a thin guitar or XLR mic cable as a speaker cable — it can overheat and damage the amplifier!',
    },
    active: {
      title: 'Active (Powered) Speakers',
      cables: 'TWO cables per speaker: balanced XLR line-level signal + AC Mains power cord.',
      pros: 'Amp & DSP are factory-matched inside the box; super fast to deploy for portable events, youth rooms, foyer fills, or quick stage wedges.',
      where: 'Portable church plants, overflow rooms, small floor wedges, rehearsal rooms, and outdoor pop-up setups.',
      warning: 'Still follow the Golden Power Rule: turn powered speakers ON LAST and OFF FIRST!',
    },
  }[kind];

  return (
    <div className="border border-white/15 bg-black p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow">Interactive Comparison · Passive vs Active Speakers</span>
        <div className="flex border border-white/25 text-[11px] uppercase tracking-[0.16em]">
          <button type="button" onClick={() => setKind('passive')} className={`px-3 py-1 ${kind === 'passive' ? 'bg-white text-black font-semibold' : 'text-neutral-400'}`}>Passive (Amp Rack)</button>
          <button type="button" onClick={() => setKind('active')} className={`px-3 py-1 ${kind === 'active' ? 'bg-white text-black font-semibold' : 'text-neutral-400'}`}>Active (Powered)</button>
        </div>
      </div>
      <div className="grid gap-3 text-xs sm:grid-cols-2">
        <div className="sm:col-span-2 text-sm font-semibold text-white">{data.title}</div>
        <div><span className="font-semibold uppercase tracking-[0.14em] text-white">Cabling:</span> <span className="text-neutral-300">{data.cables}</span></div>
        <div><span className="font-semibold uppercase tracking-[0.14em] text-white">Best Used Where:</span> <span className="text-neutral-300">{data.where}</span></div>
        <div className="sm:col-span-2"><span className="font-semibold uppercase tracking-[0.14em] text-white">Why Engineers Choose It:</span> <span className="text-neutral-300">{data.pros}</span></div>
        <div className="sm:col-span-2 border-t border-white/10 pt-2 text-amber-200"><strong>Safety Rule:</strong> {data.warning}</div>
      </div>
    </div>
  );
}

const WIDGETS = {
  eqBands: EqBandsWidget,
  compSim: CompressorWidget,
  micPolar: MicPolarWidget,
  balancedCable: BalancedCableWidget,
  decibelScale: DecibelScaleWidget,
  diCompare: DiCompareWidget,
  speakerRig: SpeakerRigWidget,
};

export function LessonWidget({ name }) {
  const C = WIDGETS[name];
  return C ? <div className="pt-2"><C /></div> : null;
}
