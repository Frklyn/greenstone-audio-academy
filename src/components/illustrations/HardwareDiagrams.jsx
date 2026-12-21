import { useState } from 'react';
import { Badge } from '../ui';

export function EarAndWaveDiagram() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Human Ear Pathway */}
      <div className="border border-white/15 bg-black p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="eyebrow">Illustration · Human Hearing Pathway</span>
          <Badge>20 Hz – 20 kHz</Badge>
        </div>
        <svg viewBox="0 0 520 210" className="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Outer Ear */}
          <path d="M40 45 C18 65 18 135 45 160 C60 172 78 165 82 145" stroke="#ffffff" strokeWidth="2" />
          <path d="M55 68 C42 82 42 118 58 132" stroke="#737373" strokeWidth="1.5" />
          {/* Ear Canal */}
          <line x1="78" y1="92" x2="185" y2="92" stroke="#ffffff" strokeWidth="2" />
          <line x1="78" y1="118" x2="185" y2="118" stroke="#ffffff" strokeWidth="2" />
          {/* Sound pressure lines */}
          <path d="M98 97 V113 M116 97 V113 M138 97 V113 M154 97 V113" stroke="#a3a3a3" strokeWidth="1.5" strokeDasharray="2 2" />
          {/* Eardrum (Tympanic Membrane) */}
          <ellipse cx="190" cy="105" rx="7" ry="18" stroke="#ffffff" strokeWidth="2.5" fill="#1c1c1c" />
          {/* Middle Ear Ossicles */}
          <path d="M197 105 L230 92 L255 108 L285 102" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="230" cy="92" r="4" fill="#ffffff" />
          <circle cx="255" cy="108" r="4" fill="#ffffff" />
          {/* Cochlea spiral */}
          <path d="M292 102 C315 70 368 72 375 108 C380 138 348 158 322 146 C302 137 302 108 322 100 C338 94 352 108 346 122 C341 132 328 130 326 120" stroke="#ffffff" strokeWidth="2.5" />
          {/* Auditory Nerve */}
          <path d="M375 108 L445 96 M375 112 L445 112 M375 116 L445 128" stroke="#a3a3a3" strokeWidth="1.5" />
          <rect x="448" y="84" width="60" height="52" stroke="#ffffff" strokeWidth="1.5" fill="#121212" />
          <text x="478" y="114" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="600">BRAIN</text>

          {/* Callout labels */}
          <text x="48" y="28" textAnchor="middle" fill="#a3a3a3" fontSize="10">1. OUTER EAR</text>
          <text x="130" y="145" textAnchor="middle" fill="#a3a3a3" fontSize="10">EAR CANAL</text>
          <text x="190" y="145" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="600">2. EARDRUM</text>
          <text x="245" y="72" textAnchor="middle" fill="#a3a3a3" fontSize="10">3. OSSICLES</text>
          <text x="340" y="178" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="600">4. COCHLEA (HAIR CELLS)</text>
          <text x="340" y="193" textAnchor="middle" fill="#737373" fontSize="9">Most sensitive at 2–5 kHz · Protect from high SPL!</text>
        </svg>
      </div>

      {/* Sound Wave Anatomy */}
      <div className="border border-white/15 bg-black p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="eyebrow">Illustration · Sound Wave Anatomy</span>
          <Badge>c ≈ 343 m/s</Badge>
        </div>
        <svg viewBox="0 0 520 210" className="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Center axis */}
          <line x1="25" y1="105" x2="495" y2="105" stroke="#404040" strokeWidth="1" strokeDasharray="4 4" />
          {/* Sine wave */}
          <path d="M35 105 C75 25, 115 25, 155 105 C195 185, 235 185, 275 105 C315 25, 355 25, 395 105 C435 185, 475 185, 495 145" stroke="#ffffff" strokeWidth="2.5" />
          {/* Wavelength bracket */}
          <line x1="95" y1="36" x2="335" y2="36" stroke="#a3a3a3" strokeWidth="1.5" />
          <line x1="95" y1="30" x2="95" y2="48" stroke="#a3a3a3" strokeWidth="1.5" />
          <line x1="335" y1="30" x2="335" y2="48" stroke="#a3a3a3" strokeWidth="1.5" />
          <text x="215" y="26" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="600">WAVELENGTH (λ = 343 ÷ Hz)</text>
          {/* Amplitude arrow */}
          <line x1="215" y1="105" x2="215" y2="165" stroke="#ffffff" strokeWidth="1.5" />
          <text x="225" y="142" fill="#a3a3a3" fontSize="10">AMPLITUDE (dB SPL)</text>
          {/* Compression / Rarefaction */}
          <text x="95" y="195" textAnchor="middle" fill="#ffffff" fontSize="10">COMPRESSION (+)</text>
          <text x="215" y="195" textAnchor="middle" fill="#737373" fontSize="10">RAREFACTION (−)</text>
          <text x="375" y="195" textAnchor="middle" fill="#a3a3a3" fontSize="10">1 CYCLE = 360° PHASE</text>
        </svg>
      </div>
    </div>
  );
}

export function Me1Diagram() {
  const [view, setView] = useState('front');
  return (
    <div className="border border-white/15 bg-black p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="eyebrow">Official Guide Illustration · Allen &amp; Heath ME-1</div>
          <div className="text-sm font-semibold text-white">Used at Greenstone for the Band AND Vox 1 &amp; Vox 2 IEMs</div>
        </div>
        <div className="flex border border-white/25 text-[11px] uppercase tracking-[0.18em]">
          <button onClick={() => setView('front')} className={`px-3 py-1.5 ${view === 'front' ? 'bg-white text-black font-semibold' : 'text-neutral-400'}`}>Front Panel</button>
          <button onClick={() => setView('rear')} className={`px-3 py-1.5 ${view === 'rear' ? 'bg-white text-black font-semibold' : 'text-neutral-400'}`}>Rear Panel</button>
        </div>
      </div>

      {view === 'front' ? (
        <div className="grid gap-4 lg:grid-cols-5">
          <svg viewBox="0 0 460 280" className="w-full h-auto lg:col-span-3" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Chassis */}
            <rect x="20" y="25" width="420" height="235" stroke="#ffffff" strokeWidth="2" fill="#0d0d0d" />
            {/* 1. Local Mic */}
            <circle cx="85" cy="68" r="18" stroke="#ffffff" strokeWidth="2" fill="#1a1a1a" />
            <line x1="85" y1="68" x2="96" y2="56" stroke="#ffffff" strokeWidth="2" />
            <text x="85" y="42" textAnchor="middle" fill="#a3a3a3" fontSize="9">1. LOCAL MIC</text>
            {/* 2. OLED Screen */}
            <rect x="145" y="48" width="170" height="62" stroke="#ffffff" strokeWidth="2" fill="#000000" />
            <text x="158" y="72" fill="#ffffff" fontSize="13" fontWeight="600">VOX 1</text>
            <text x="158" y="92" fill="#a3a3a3" fontSize="9">Pan [  |  ]   Level ████</text>
            <text x="295" y="64" textAnchor="end" fill="#a3a3a3" fontSize="8">PK! L</text>
            <text x="230" y="40" textAnchor="middle" fill="#a3a3a3" fontSize="9">2. OLED SCREEN</text>
            {/* 4. Master Level */}
            <circle cx="375" cy="68" r="18" stroke="#ffffff" strokeWidth="2" fill="#1a1a1a" />
            <line x1="375" y1="68" x2="375" y2="52" stroke="#ffffff" strokeWidth="2" />
            <text x="375" y="42" textAnchor="middle" fill="#a3a3a3" fontSize="9">4. MASTER LVL</text>
            {/* 9. Shift & 8. Recall */}
            <circle cx="72" cy="118" r="10" stroke="#ffffff" strokeWidth="1.5" />
            <text x="72" y="138" textAnchor="middle" fill="#a3a3a3" fontSize="8">9. SHIFT</text>
            <rect x="102" y="108" width="34" height="18" stroke="#ffffff" strokeWidth="1.5" />
            <text x="119" y="120" textAnchor="middle" fill="#ffffff" fontSize="8">8. RCL</text>
            {/* 3. Group / Solo / Mute */}
            <rect x="158" y="122" width="42" height="18" stroke="#ffffff" strokeWidth="1.5" />
            <text x="179" y="134" textAnchor="middle" fill="#ffffff" fontSize="8">GROUP</text>
            <rect x="209" y="122" width="42" height="18" stroke="#ffffff" strokeWidth="1.5" />
            <text x="230" y="134" textAnchor="middle" fill="#ffffff" fontSize="8">SOLO</text>
            <rect x="260" y="122" width="42" height="18" stroke="#ef4444" strokeWidth="1.5" />
            <text x="281" y="134" textAnchor="middle" fill="#fca5a5" fontSize="8">MUTE</text>
            <text x="230" y="152" textAnchor="middle" fill="#a3a3a3" fontSize="8">3. GROUP / SOLO / MUTE</text>
            {/* 5. Master Key & 6. Push Rotary */}
            <rect x="355" y="98" width="40" height="16" stroke="#ffffff" strokeWidth="1.5" />
            <text x="375" y="109" textAnchor="middle" fill="#ffffff" fontSize="8">5. MSTR</text>
            <circle cx="375" cy="142" r="20" stroke="#ffffff" strokeWidth="2.5" fill="#1a1a1a" />
            <text x="375" y="173" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="600">6. LEVEL / PAN (PUSH)</text>
            {/* 7. 16 Select Keys (2 rows of 8) */}
            {Array.from({ length: 8 }, (_, i) => (
              <g key={`r1-${i}`}>
                <rect x={44 + i * 47} y="188" width="36" height="20" stroke="#ffffff" strokeWidth="1.5" fill="#141414" />
                <text x={62 + i * 47} y="201" textAnchor="middle" fill="#a3a3a3" fontSize="8">{i + 1}</text>
                <rect x={44 + i * 47} y="218" width="36" height="20" stroke="#ffffff" strokeWidth="1.5" fill="#141414" />
                <text x={62 + i * 47} y="231" textAnchor="middle" fill="#a3a3a3" fontSize="8">{i + 9}</text>
              </g>
            ))}
            <text x="230" y="253" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="600">7. 16 ASSIGNABLE SELECT KEYS (40 CHANNELS VIA CAT5e)</text>
          </svg>
          <div className="space-y-2 text-xs text-neutral-300 lg:col-span-2">
            <div className="font-semibold uppercase tracking-[0.18em] text-white">Quick Operation</div>
            <p><strong>1. Local Mic:</strong> Built-in ambient mic so you can hear teammates talk on stage (independent of Master Level).</p>
            <p><strong>4. Master Level &amp; 5. Master EQ/Limiter:</strong> Set Master to mid-position; use the built-in Limiter to protect ears from loud spikes.</p>
            <p><strong>6. Rotary:</strong> Turn = Level · <strong>Push &amp; Turn = Pan</strong> · <strong>Shift + Turn = Trim All</strong>.</p>
            <p><strong>9. Shift shortcuts:</strong> Shift+Mute = Standby (lock &amp; mute) · Shift+Recall = Store Preset · Shift+Group = Setup.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <svg viewBox="0 0 640 155" className="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="20" y="20" width="600" height="105" stroke="#ffffff" strokeWidth="2" fill="#0d0d0d" />
            {/* 1. Phones */}
            <circle cx="70" cy="72" r="10" stroke="#ffffff" strokeWidth="2" />
            <circle cx="108" cy="72" r="16" stroke="#ffffff" strokeWidth="2" />
            <text x="89" y="112" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="600">1. PHONES (3.5mm &amp; ¼" TRS)</text>
            {/* 2. Mono Out */}
            <circle cx="185" cy="72" r="16" stroke="#ffffff" strokeWidth="2" />
            <text x="185" y="112" textAnchor="middle" fill="#a3a3a3" fontSize="9">2. MONO OUT</text>
            {/* 3. Link Out / Link In PoE */}
            <rect x="245" y="48" width="54" height="46" stroke="#ffffff" strokeWidth="2" fill="#171717" />
            <text x="272" y="75" textAnchor="middle" fill="#a3a3a3" fontSize="9">LINK OUT</text>
            <rect x="315" y="48" width="54" height="46" stroke="#ffffff" strokeWidth="2.5" fill="#1f1f1f" />
            <text x="342" y="75" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="600">LINK IN</text>
            <text x="342" y="41" textAnchor="middle" fill="#ffffff" fontSize="8">PoE FROM ME-U</text>
            <text x="307" y="112" textAnchor="middle" fill="#ffffff" fontSize="9">3. ETHERCON (CAT5e 40 CH)</text>
            {/* 4. DC In */}
            <circle cx="430" cy="72" r="12" stroke="#ffffff" strokeWidth="2" />
            <text x="430" y="112" textAnchor="middle" fill="#a3a3a3" fontSize="9">4. 12V DC IN</text>
            {/* 5. USB */}
            <rect x="480" y="60" width="38" height="22" stroke="#ffffff" strokeWidth="2" />
            <text x="499" y="112" textAnchor="middle" fill="#a3a3a3" fontSize="9">5. USB PRESETS</text>
            {/* 6. Aux In */}
            <circle cx="565" cy="72" r="11" stroke="#ffffff" strokeWidth="2" />
            <text x="565" y="112" textAnchor="middle" fill="#a3a3a3" fontSize="9">6. AUX IN (3.5mm)</text>
          </svg>
          <p className="text-xs text-neutral-400">
            <strong>Greenstone Tip:</strong> ME-1s connected to the <strong>ME-U hub</strong> receive both 40 Direct Out channels and PoE power over a single Cat5e EtherCon cable on <strong>Link In</strong>. If daisy-chaining via <strong>Link Out</strong>, remember Link Out does <em>not</em> pass PoE — the next ME-1 needs its 12V DC PSU. For Vox 1 &amp; Vox 2 wireless IEMs, feed the Shure transmitter from the stereo Phones output (Y-cable) or Mono Out.
          </p>
        </div>
      )}
    </div>
  );
}

export function DliveSystemDiagram() {
  return (
    <div className="border border-white/15 bg-black p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="eyebrow">Official Guide Illustration · Allen &amp; Heath dLive C3500 + CDM64</div>
          <div className="text-sm font-semibold text-white">Distributed Architecture &amp; Strip LCD I/O Codes</div>
        </div>
        <Badge>24 Faders × 6 Layers = 144 Strips · 96 kHz</Badge>
      </div>

      <svg viewBox="0 0 680 230" className="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* C3500 Surface */}
        <rect x="20" y="20" width="180" height="82" stroke="#ffffff" strokeWidth="2" fill="#121212" />
        <text x="110" y="46" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="600">dLive C3500 SURFACE</text>
        <text x="110" y="64" textAnchor="middle" fill="#a3a3a3" fontSize="9">Twin 12" Touchscreens · FOH</text>
        <text x="110" y="80" textAnchor="middle" fill="#a3a3a3" fontSize="9">6 XLR In/Out · Default IP .71</text>

        {/* gigaACE link */}
        <line x1="200" y1="61" x2="290" y2="61" stroke="#ffffff" strokeWidth="2.5" />
        <text x="245" y="51" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="600">gigaACE</text>
        <text x="245" y="75" textAnchor="middle" fill="#a3a3a3" fontSize="8">300×300 @ 96kHz</text>

        {/* CDM64 MixRack */}
        <rect x="290" y="16" width="190" height="92" stroke="#ffffff" strokeWidth="2.5" fill="#1a1a1a" />
        <text x="385" y="42" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="600">CDM64 MIXRACK (8U)</text>
        <text x="385" y="60" textAnchor="middle" fill="#a3a3a3" fontSize="9">XCVI 96 kHz Core (Audio Engine)</text>
        <text x="385" y="76" textAnchor="middle" fill="#a3a3a3" fontSize="9">64 Mic/Line In · 32 XLR Out</text>
        <text x="385" y="92" textAnchor="middle" fill="#a3a3a3" fontSize="9">Default IP 192.168.1.70</text>

        {/* DX Expanders */}
        <line x1="480" y1="61" x2="535" y2="61" stroke="#a3a3a3" strokeWidth="1.5" />
        <rect x="535" y="34" width="125" height="54" stroke="#a3a3a3" strokeWidth="1.5" fill="#0d0d0d" />
        <text x="597" y="57" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="600">DX EXPANDERS</text>
        <text x="597" y="73" textAnchor="middle" fill="#a3a3a3" fontSize="8">DX 1/2 · 32×32 ch</text>

        {/* IO Port 1 Dante */}
        <line x1="335" y1="108" x2="335" y2="152" stroke="#ffffff" strokeWidth="2" />
        <rect x="200" y="152" width="185" height="58" stroke="#ffffff" strokeWidth="1.5" fill="#121212" />
        <text x="292" y="175" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="600">IO PORT 1 (DANTE 128×128)</text>
        <text x="292" y="192" textAnchor="middle" fill="#a3a3a3" fontSize="8">Ableton Tracks + TIE Recording</text>

        {/* ME-U Personal Mixing */}
        <line x1="435" y1="108" x2="435" y2="152" stroke="#ffffff" strokeWidth="2" />
        <rect x="405" y="152" width="255" height="58" stroke="#ffffff" strokeWidth="1.5" fill="#121212" />
        <text x="532" y="175" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="600">ME-U HUB → ME-1 MIXERS (40 CH)</text>
        <text x="532" y="192" textAnchor="middle" fill="#a3a3a3" fontSize="8">Band + Vox 1 &amp; Vox 2 IEMs (PoE Cat5e)</text>
      </svg>

      <div className="grid gap-2 border-t border-white/10 pt-3 text-xs text-neutral-300 sm:grid-cols-3 lg:grid-cols-6">
        <div><code className="text-white font-semibold">R-nn</code> = MixRack</div>
        <div><code className="text-white font-semibold">S-nn</code> = Surface</div>
        <div><code className="text-white font-semibold">Pn-nn</code> = I/O Port (Dante)</div>
        <div><code className="text-white font-semibold">DXn-nn</code> = DX Expander</div>
        <div><code className="text-white font-semibold">FX-n</code> = RackFX Unit</div>
        <div><code className="text-white font-semibold">0 dB</code> = -18 dBFS</div>
      </div>
    </div>
  );
}

export function Vad716Diagram() {
  return (
    <div className="border border-white/15 bg-black p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="eyebrow">Greenstone Stage Illustration · Roland VAD716 (V71) + Keys</div>
          <div className="text-sm font-semibold text-white">Direct/Phones Outs (Ch 1–8), Master Out Cymbals (Ch 9–10), Nord Stage 3 &amp; Juno</div>
        </div>
        <Badge>Line Level + Stereo DIs</Badge>
      </div>
      <svg viewBox="0 0 680 185" className="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Roland V71 */}
        <rect x="15" y="18" width="215" height="148" stroke="#ffffff" strokeWidth="2" fill="#121212" />
        <text x="122" y="42" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="600">ROLAND VAD716 (V71)</text>
        <rect x="30" y="56" width="185" height="44" stroke="#ef4444" strokeWidth="1.5" fill="#1a0d0d" />
        <text x="122" y="74" textAnchor="middle" fill="#fca5a5" fontSize="9" fontWeight="600">DIRECT / PHONES OUTS (1–8)</text>
        <text x="122" y="90" textAnchor="middle" fill="#d4d4d4" fontSize="8">Kick, Snare, HH, Tom 1–4, Ride</text>
        <rect x="30" y="110" width="185" height="42" stroke="#ffffff" strokeWidth="1.5" fill="#1a1a1a" />
        <text x="122" y="128" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="600">MASTER OUT L/R (CYMBALS)</text>
        <text x="122" y="143" textAnchor="middle" fill="#a3a3a3" fontSize="8">Direct XLR → Ch 9–10 OH L/R</text>

        {/* Arrows to MixRack */}
        <line x1="230" y1="78" x2="290" y2="78" stroke="#ef4444" strokeWidth="2" />
        <line x1="230" y1="131" x2="290" y2="131" stroke="#ffffff" strokeWidth="2" />

        {/* MixRack Inputs */}
        <rect x="290" y="18" width="145" height="148" stroke="#ffffff" strokeWidth="2" fill="#0d0d0d" />
        <text x="362" y="42" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="600">CDM64 MIXRACK</text>
        <text x="362" y="75" textAnchor="middle" fill="#fca5a5" fontSize="9">Sockets 1–8 · 48V OFF</text>
        <text x="362" y="90" textAnchor="middle" fill="#a3a3a3" fontSize="8">Line Out (Mono ×8)</text>
        <text x="362" y="128" textAnchor="middle" fill="#ffffff" fontSize="9">Sockets 9–10 · 48V OFF</text>
        <text x="362" y="143" textAnchor="middle" fill="#a3a3a3" fontSize="8">Stereo Direct XLR</text>

        {/* Keys Rig */}
        <rect x="465" y="18" width="200" height="68" stroke="#fcd34d" strokeWidth="1.5" fill="#171408" />
        <text x="565" y="40" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="600">NORD STAGE 3 (PIANO)</text>
        <text x="565" y="56" textAnchor="middle" fill="#d4d4d4" fontSize="8.5">Stereo DI → MixRack 17 &amp; 18</text>
        <text x="565" y="72" textAnchor="middle" fill="#a3a3a3" fontSize="8">Ch 17–18 · +48V OFF</text>

        <rect x="465" y="98" width="200" height="68" stroke="#fcd34d" strokeWidth="1.5" fill="#171408" />
        <text x="565" y="120" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="600">ROLAND JUNO (2ND KEYS)</text>
        <text x="565" y="136" textAnchor="middle" fill="#d4d4d4" fontSize="8.5">Active Stereo DI → MixRack 19 &amp; 20</text>
        <text x="565" y="152" textAnchor="middle" fill="#fca5a5" fontSize="8" fontWeight="600">Ch 19–20 · +48V ON (REQUIRED)</text>
      </svg>
    </div>
  );
}

export function SignalChainDiagram() {
  const stages = [
    { n: '1', title: 'SOURCE', sub: 'Mic / DI / VAD716 / Keys' },
    { n: '2', title: 'PREAMP', sub: 'CDM64 Gain + 48V' },
    { n: '3', title: 'CHANNEL', sub: 'HPF · EQ · Comp · Insert' },
    { n: '4', title: 'FADER & PAN', sub: '0 dB Unity Balance' },
    { n: '5', title: 'BUS / MATRIX', sub: 'Aux · Main LR · Matrix' },
    { n: '6', title: 'AMPS / PA', sub: 'iK42 · Speakers · ME-1' },
  ];
  return (
    <div className="border border-white/15 bg-black p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="eyebrow">Illustration · Complete Live Audio Signal Chain</span>
        <Badge>Stage → MixRack → Console → Room</Badge>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {stages.map((s) => (
          <div key={s.n} className="border border-white/20 bg-[#0d0d0d] p-3">
            <div className="font-mono text-[10px] text-neutral-500">STAGE 0{s.n}</div>
            <div className="mt-1 text-xs font-semibold text-white">{s.title}</div>
            <div className="mt-1 text-[10px] leading-snug text-neutral-400">{s.sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GainMeterDiagram() {
  return (
    <div className="border border-white/15 bg-black p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow">Illustration · dLive Digital Meter &amp; Gain Structure Target</span>
        <Badge>0 dB Meter = -18 dBFS (+18 dB Headroom)</Badge>
      </div>
      <div className="grid grid-cols-4 gap-1 text-center text-[11px]">
        <div className="border border-white/15 bg-[#121212] p-2.5 text-neutral-400">
          <div className="font-mono font-semibold text-white">-60 to -30 dBFS</div>
          <div className="mt-0.5">Too Quiet (Noise Floor)</div>
        </div>
        <div className="border border-emerald-500/60 bg-emerald-500/15 p-2.5 text-emerald-200">
          <div className="font-mono font-semibold">-18 dBFS (0 VU)</div>
          <div className="mt-0.5">SWEET SPOT TARGET</div>
        </div>
        <div className="border border-amber-400/60 bg-amber-500/15 p-2.5 text-amber-200">
          <div className="font-mono font-semibold">-12 to -3 dBFS</div>
          <div className="mt-0.5">Loud Peaks (Headroom)</div>
        </div>
        <div className="border border-red-500/70 bg-red-500/20 p-2.5 text-red-200">
          <div className="font-mono font-semibold">0 dBFS (RED PK)</div>
          <div className="mt-0.5">DIGITAL CLIPPING!</div>
        </div>
      </div>
    </div>
  );
}

export function PowerOrderDiagram() {
  return (
    <div className="border border-white/15 bg-black p-4 space-y-3">
      <div className="eyebrow">Illustration · Golden Power-Up &amp; Power-Down Sequence</div>
      <div className="grid gap-3 md:grid-cols-2 text-xs">
        <div className="border border-white/20 bg-[#0d0d0d] p-3 space-y-1.5">
          <div className="font-semibold uppercase tracking-[0.16em] text-white">Power UP (Before Service)</div>
          <div className="text-neutral-300">1. Rack Switches &amp; RF (M4250, ULXD4Q, PA821B)</div>
          <div className="text-neutral-300">2. MixRack CDM64 &amp; Stage Instruments (VAD716, Nord, Juno)</div>
          <div className="text-neutral-300">3. FOH dLive C3500 Surface (confirm link, mute outputs)</div>
          <div className="font-semibold text-amber-200">4. Martin Audio iK42 Amps &amp; Speakers — ALWAYS LAST!</div>
        </div>
        <div className="border border-white/20 bg-[#0d0d0d] p-3 space-y-1.5">
          <div className="font-semibold uppercase tracking-[0.16em] text-white">Power DOWN (After Service)</div>
          <div className="font-semibold text-amber-200">1. Mute Outputs → Martin Audio iK42 Amps OFF FIRST!</div>
          <div className="text-neutral-300">2. dLive C3500 Surface (Touch Power Down on screen first)</div>
          <div className="text-neutral-300">3. MixRack CDM64 &amp; Stage Instruments</div>
          <div className="text-neutral-300">4. Rack Switches &amp; RF Rack</div>
        </div>
      </div>
    </div>
  );
}

export function TroubleshootFlowDiagram() {
  return (
    <div className="border border-white/15 bg-black p-4 space-y-3">
      <div className="eyebrow">Illustration · Half-Split Troubleshooting Flowchart</div>
      <div className="grid gap-3 md:grid-cols-3 text-xs">
        <div className="border border-white bg-white/10 p-3">
          <div className="font-semibold uppercase tracking-[0.14em] text-white">STEP 1: Check Input Meter</div>
          <p className="mt-1 text-neutral-300">Ask the musician/singer to make sound and look at the channel input meter on the console.</p>
        </div>
        <div className="border border-amber-400/50 bg-amber-500/10 p-3">
          <div className="font-semibold uppercase tracking-[0.14em] text-amber-200">IF METER IS DEAD → Look Upstream</div>
          <p className="mt-1 text-neutral-300">Check: 1) Source power / mute switch / battery · 2) Patch Sheet Socket # · 3) Cable / DI · 4) +48V Phantom Power (for Active DI / Condenser).</p>
        </div>
        <div className="border border-emerald-400/50 bg-emerald-500/10 p-3">
          <div className="font-semibold uppercase tracking-[0.14em] text-emerald-200">IF METER MOVES → Look Downstream</div>
          <p className="mt-1 text-neutral-300">Stage side is GOOD! Check: 1) Channel Mute / DCA Mute · 2) Fader level · 3) Main LR / Aux / Matrix assignment · 4) Amp power.</p>
        </div>
      </div>
    </div>
  );
}

