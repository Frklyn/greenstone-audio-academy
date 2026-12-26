import { patchRowComplete } from './validation';

// ---------- helpers ----------
export function cryptoSeed() {
  try {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] ^ Date.now();
  } catch {
    return Math.floor(Math.random() * 0xffffffff) ^ Date.now();
  }
}

export function rng(seed = cryptoSeed()) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const shuffle = (arr, r = Math.random) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const uniq = (a) => [...new Set(a.filter((x) => x !== null && x !== undefined && x !== ''))];
const socketsLabel = (s = []) => s.join(' & ');
const outLabel = (o) => `${o.bus}${o.side ? ` ${o.side}` : ''}`;
const isRealName = (n) => n && n !== '-' && !/^\d+$/.test(n);

/** Build a multiple-choice question. Distractors drawn from pool, never equal to answer. */
function mc(id, q, answer, pool, explain, tags, r, source) {
  const distractors = shuffle(uniq(pool.map(String)).filter((x) => x !== String(answer)), r).slice(0, 3);
  if (distractors.length < 1) return null;
  const options = shuffle([String(answer), ...distractors], r);
  return { id, q, options, answer: options.indexOf(String(answer)), explain, tags, source };
}
function tf(id, q, isYes, explain, tags, source, yes = 'Yes', no = 'No') {
  return { id, q, options: [yes, no], answer: isYes ? 0 : 1, explain, tags, source };
}

function uniqueNameInputs(inputs) {
  const counts = {};
  inputs.forEach((i) => { const k = i.name?.toLowerCase(); counts[k] = (counts[k] || 0) + 1; });
  return inputs.filter((i) => isRealName(i.name) && counts[i.name.toLowerCase()] === 1);
}

function phantomReason(i) {
  const t = (i.type || '').toLowerCase();
  if (i.phantom) {
    if (t.includes('di')) return 'Active DI boxes are powered by +48V phantom.';
    if (t.includes('wired mic')) return 'Condenser-type wired mics need +48V phantom.';
    return 'The channel list marks phantom "Yes" for this row.';
  }
  if (t.includes('wireless')) return 'Wireless receivers are self-powered line-level outputs — no phantom.';
  if (t.includes('dante')) return 'Dante channels are digital network audio — phantom does not apply.';
  if (t.includes('line')) return 'Line-level outputs (e.g. Roland VAD716) do not need phantom.';
  return 'The channel list shows "-" for phantom on this row.';
}

// ---------- generators per module (all read from the active profile + parametric physics/mixing) ----------
const generators = {
  m0(_p, r) {
    const qs = [];
    // Parametric Time Alignment problems (distinct distances -> unique delay questions)
    const distances = [2, 3, 4, 5, 6, 7.5, 8.5, 10, 12, 15];
    distances.forEach((d) => {
      const ms = (d / 0.343).toFixed(1);
      const wrongs = [((d / 0.343) * 0.5).toFixed(1), ((d / 0.343) * 2).toFixed(1), (d * 1.0).toFixed(1), (d * 10).toFixed(1)].map((v) => `${v} ms`);
      qs.push(mc(`m0.delay:${d}m`, `Two speakers are ${d} meters apart. Roughly how much delay is needed to time-align the closer speaker?`, `${ms} ms`, wrongs,
        `Sound travels ~343 m/s (~2.9 ms per meter). ${d} m ÷ 0.343 ≈ ${ms} ms.`, ['time-alignment', 'physics'], r, 'Acoustic Physics'));
    });
    // Parametric Wavelength problems
    const freqs = [
      { hz: 50, lam: '6.9 m' }, { hz: 100, lam: '3.4 m' }, { hz: 200, lam: '1.7 m' },
      { hz: 343, lam: '1.0 m' }, { hz: 1000, lam: '34 cm' }, { hz: 5000, lam: '6.9 cm' },
    ];
    const lamPool = freqs.map((f) => f.lam);
    freqs.forEach((f) => {
      qs.push(mc(`m0.wave:${f.hz}`, `Using c ≈ 343 m/s, what is the approximate wavelength of a ${f.hz} Hz sound wave?`, f.lam, lamPool,
        `Wavelength λ = 343 ÷ ${f.hz} Hz ≈ ${f.lam}. Lower frequencies have much longer physical waves.`, ['physics'], r, 'Acoustic Physics'));
    });
    // Phase & Ear concepts
    const phaseCases = [
      { deg: '0°', res: 'Constructive interference (+6 dB louder)', why: 'In-phase waves align peak-to-peak and sum constructively.' },
      { deg: '180°', res: 'Destructive interference (cancellation)', why: 'Opposite peaks and troughs cancel each other out.' },
      { deg: 'a short time offset (1–10 ms)', res: 'Comb filtering (hollow metallic notches)', why: 'Time-delayed copies cancel some frequencies and boost others.' },
    ];
    phaseCases.forEach((c, i) => {
      qs.push(mc(`m0.phase:${i}`, `When two identical audio signals are summed with ${c.deg}, what is the result?`, c.res,
        phaseCases.map((x) => x.res).concat(['+48V phantom power fault']), c.why, ['phase'], r, 'Acoustic Physics'));
    });
    return qs.filter(Boolean);
  },

  m12(_p, r) {
    const qs = [];
    const micScenarios = [
      { src: 'Choir / Room Ambience', type: 'Condenser (+48V)', why: 'Condensers have ultra-light diaphragms that capture crisp detail from a distance.' },
      { src: 'Loud Snare Drum / Guitar Cab', type: 'Dynamic (no 48V)', why: 'Dynamic moving-coil mics handle extreme SPL cleanly and survive stage knocks.' },
      { src: 'Handheld Lead Vocal near wedges', type: 'Cardioid or Supercardioid Dynamic', why: 'Directional dynamic mics reject rear wedge bleed and handle loud singing.' },
      { src: 'Acoustic Room Measurement (SPL)', type: 'Omnidirectional Condenser', why: 'Measurement mics need flat 360° pressure response with zero proximity effect.' },
    ];
    const pool = micScenarios.map((x) => x.type);
    micScenarios.forEach((s) => {
      qs.push(mc(`m12.pick:${s.src}`, `Which microphone type is best suited for "${s.src}"?`, s.type, pool, s.why, ['mics'], r, 'Microphone Fundamentals'));
    });
    const nulls = [
      { pat: 'Cardioid', deg: '180° (directly behind)', why: 'Rear acoustic vents cancel sound hitting 180° behind a cardioid capsule.' },
      { pat: 'Supercardioid', deg: '125° & 235° (rear sides)', why: 'Supercardioid narrows front pickup but introduces a small rear lobe at 180°.' },
      { pat: 'Omnidirectional', deg: 'None (360° equal pickup)', why: 'Sealed pressure capsules respond equally from every direction.' },
    ];
    nulls.forEach((n) => {
      qs.push(mc(`m12.null:${n.pat}`, `Where is the maximum rejection (null point) of a ${n.pat} microphone?`, n.deg, nulls.map((x) => x.deg).concat(['0° (directly in front)']), n.why, ['mics', 'phase'], r, 'Microphone Fundamentals'));
    });
    return qs.filter(Boolean);
  },

  m13(_p, r) {
    const qs = [];
    const spkScenarios = [
      { use: 'Permanent flown sanctuary Main PA', ans: 'Passive Line Array + Rack Amps (e.g. Martin Audio iK42)', why: 'Lighter to fly, single NL4/NL8 run, and centralized rack DSP/limiting.' },
      { use: 'Pop-up outdoor youth event (no amp rack)', ans: 'Active (Powered) Point-Source Speakers', why: 'Built-in amp + DSP makes portable deployment fast with just XLR + AC power.' },
      { use: 'Dedicated 30–100 Hz chest punch', ans: 'Subwoofers on a dedicated Matrix (SUBS L/R)', why: 'Offloads heavy low-end from the Main PA tops so vocals stay clean.' },
      { use: 'Lobby / Parents Room overflow audio', ans: 'Zone Speakers fed from Matrix (FOYER / MothersRoom)', why: 'Independent matrix level & EQ without affecting the main room.' },
    ];
    const pool = spkScenarios.map((x) => x.ans);
    spkScenarios.forEach((s) => {
      qs.push(mc(`m13.use:${s.use}`, `Which speaker architecture fits "${s.use}" best?`, s.ans, pool, s.why, ['speakers'], r, 'Speaker Systems'));
    });
    return qs.filter(Boolean);
  },

  m1(p, r) {
    const outs = p.channelList.outputs || [];
    const labels = outs.map(outLabel);
    const qs = [];
    outs.forEach((o) => {
      qs.push(mc(`m1.outSocket:${o.device}${o.socket}`, `According to Outputs, what is ${o.device} Socket ${o.socket} used for?`, outLabel(o), labels,
        `Outputs table: ${o.device} socket ${o.socket} → ${o.destType} "${outLabel(o)}".`, ['outputs', 'buses'], r, 'Channel list · Outputs'));
    });
    const byBus = {};
    outs.forEach((o) => { byBus[o.bus] = o.destType; });
    const types = uniq(outs.map((o) => o.destType));
    Object.entries(byBus).forEach(([bus, t]) => {
      qs.push(mc(`m1.outType:${bus}`, `In the Outputs list, what kind of bus feeds "${bus}"?`, t, types,
        `Outputs: "${bus}" is a ${t}. ${/matrix/i.test(t) ? 'Matrices feed zones/feeds built from mixes.' : 'Aux mixes are per-channel sends, typically monitors.'}`, ['buses'], r, 'Channel list · Outputs'));
    });
    return qs.filter(Boolean);
  },

  m11(_p, r) {
    const qs = [];
    // Parametric HPF scenarios
    const hpfCases = [
      { src: 'Lead Vocal (Vox 1–4)', ans: '80–120 Hz', why: 'Removes stage rumble, plosives, and mic-handling thumps without thinning the voice.' },
      { src: 'Acoustic Guitar (Acc GTR)', ans: '80–120 Hz', why: 'Cleans up low-end boominess so Bass and Kick own the subs.' },
      { src: 'Hi-Hat / Cymbals', ans: '200–400 Hz', why: 'Cymbals have no useful sub/low-mid energy — high-passing keeps the kit crisp.' },
      { src: 'Kick Drum (Ch 1)', ans: 'OFF or very low (~30 Hz)', why: 'Kick needs its 50–80 Hz fundamental to punch through the subs.' },
      { src: 'Bass Guitar (Ch 11)', ans: 'OFF or very low (~35 Hz)', why: 'Cutting at 120 Hz would strip away the bass fundamental.' },
    ];
    const hpfPool = ['80–120 Hz', '200–400 Hz', 'OFF or very low (~30 Hz)', 'OFF or very low (~35 Hz)', '2,000 Hz'];
    hpfCases.forEach((c) => {
      qs.push(mc(`m11.hpf:${c.src}`, `What is a safe starting High-Pass Filter (HPF) setting for ${c.src}?`, c.ans, hpfPool, c.why, ['eq', 'filters'], r, 'Mixing Fundamentals'));
    });
    // Insert vs Send/Return classification
    const procCases = [
      { name: 'dLive Dyn8 (Dynamic EQ / Multiband Comp)', kind: 'Insert (100% in-line series)', why: 'Dynamics and dynamic EQ must process 100% of the channel signal in series.' },
      { name: 'Vocal De-Esser FX', kind: 'Insert (100% in-line series)', why: 'A De-Esser catches sibilance directly in-line on the vocal channel or vocal group.' },
      { name: 'Hall / Plate Reverb', kind: 'Send / Return (parallel wet blend)', why: 'Reverb is normally blended alongside the dry signal via an Aux/FX send.' },
      { name: 'Tap Tempo Vocal Delay', kind: 'Send / Return (parallel wet blend)', why: 'Delay repeats sit in parallel so you can ride throws without losing the dry vocal.' },
    ];
    procCases.forEach((c) => {
      qs.push(mc(`m11.proc:${c.name}`, `How should "${c.name}" normally be patched on the dLive console?`, c.kind,
        ['Insert (100% in-line series)', 'Send / Return (parallel wet blend)', 'Matrix to Subwoofers', 'Phantom Power (+48V)'], c.why, ['inserts'], r, 'Mixing Fundamentals'));
    });
    // Panning scenarios
    const panCases = [
      { src: 'Kick (Ch 1) & Bass (Ch 11)', ans: 'Center (Pan 0)', why: 'Low-frequency foundation should always be centered so both sides of the room get equal energy.' },
      { src: 'Lead Vocal (Vox 1)', ans: 'Center (Pan 0)', why: 'Keeping the lead vocal dead center gives clear intelligibility across the sanctuary.' },
      { src: 'Nord Stage 3 (Ch 17–18) & Roland Juno (Ch 19–20)', ans: 'Stereo Spread (L & R)', why: 'Stereo keyboards create width and leave the center pocket open for vocals.' },
      { src: 'VAD716 Toms 1–4 (Ch 4–7)', ans: 'Spread across L → R', why: 'Panning toms across the stereo field makes drum fills feel natural and wide.' },
    ];
    panCases.forEach((c) => {
      qs.push(mc(`m11.pan:${c.src}`, `How should you normally pan ${c.src} in a live church mix?`, c.ans,
        ['Center (Pan 0)', 'Stereo Spread (L & R)', 'Spread across L → R', 'Hard Left only'], c.why, ['mixing', 'panning'], r, 'Mixing Fundamentals'));
    });
    return qs.filter(Boolean);
  },

  m9(p, r) {
    const qs = [];
    const racks = p.rackPack?.racks || [];
    const rackNames = racks.map((rk) => rk.name);
    racks.forEach((rk) => {
      const seenModels = new Set();
      (rk.devices || []).forEach((d) => {
        if (seenModels.has(d.model)) return;
        seenModels.add(d.model);
        if (rackNames.length >= 2) {
          qs.push(mc(`m9.rackOf:${d.model}`, `During setup, which rack houses the "${d.model}"?`, rk.name, rackNames.concat(['FOH Booth Only', 'Stage Wedge Case']),
            `PATCHFLOW Rack Pack: ${d.model} is mounted in ${rk.name} (${d.pos}).`, ['setup', 'racks'], r, 'PATCHFLOW · Racks'));
        }
        qs.push(mc(`m9.posOf:${d.model}`, `In ${rk.name}, what rack unit height (U) does one "${d.model}" occupy?`, `${d.heightU}U`, ['1U', '2U', '4U', '8U'],
          `PATCHFLOW: ${d.model} is ${d.heightU}U at ${d.pos}.`, ['setup', 'racks'], r, 'PATCHFLOW · Racks'));
      });
    });
    return qs.filter(Boolean);
  },

  m2(p, r) {
    const inputs = p.channelList.inputs || [];
    const qs = [];
    const allCh = inputs.map((i) => i.ch);
    uniqueNameInputs(inputs).forEach((i) => {
      const near = allCh.filter((c) => Math.abs(c - i.ch) <= 8);
      qs.push(mc(`m2.channelOf:${i.name}`, `Which console channel is ${i.name} assigned to?`, i.ch, near.length > 3 ? near : allCh,
        `Inputs: ${i.name} is Ch ${i.ch} on ${i.device} socket ${socketsLabel(i.sockets)}.`, ['channels'], r, 'Channel list · Inputs'));
      qs.push(mc(`m2.deviceOf:${i.name}`, `Which rack/device is ${i.name} (Ch ${i.ch}) patched into?`, i.device, inputs.map((x) => x.device),
        `Inputs: Ch ${i.ch} ${i.name} → ${i.device} socket ${socketsLabel(i.sockets)}.`, ['devices'], r, 'Channel list · Inputs'));
      if (i.type) {
        qs.push(tf(`m2.phantom:${i.name}`, `Does ${i.name} (${i.type}) need phantom power (48V) according to the channel list?`, !!i.phantom,
          `Channel list shows "${i.phantom ? 'Yes' : '-'}" for ${i.name}. ${phantomReason(i)}`, ['phantom'], 'Channel list · Inputs'));
      }
    });
    // Official C3500 LCD I/O prefix questions
    const lcdCodes = [
      { code: 'R-nn', mean: 'MixRack socket' }, { code: 'S-nn', mean: 'Surface local socket' },
      { code: 'Pn-nn', mean: 'I/O Port channel (e.g. Dante)' }, { code: 'DXn-nn', mean: 'DX Expander socket' },
      { code: 'FX-n', mean: 'RackExtra FX unit' },
    ];
    lcdCodes.forEach((c) => {
      qs.push(mc(`m2.lcd:${c.code}`, `On a dLive C3500 strip LCD, what does the I/O code "${c.code}" refer to?`, c.mean, lcdCodes.map((x) => x.mean),
        `dLive C-Class Guide: ${c.code} = ${c.mean}.`, ['console'], r, 'dLive C3500 Guide'));
    });
    return qs.filter(Boolean);
  },

  m3(p, r) {
    const inputs = (p.channelList.inputs || []).filter((i) => /^mixrack$/i.test(i.device));
    const qs = [];
    const pool = inputs.map((i) => socketsLabel(i.sockets));
    uniqueNameInputs(inputs).forEach((i) => {
      qs.push(mc(`m3.socketOf:${i.name}`, `What MixRack socket is ${i.name} on?`, socketsLabel(i.sockets), pool,
        `Inputs: ${i.name} (Ch ${i.ch}) is on MixRack socket ${socketsLabel(i.sockets)}. Note the console channel and socket numbers can differ.`, ['sockets', 'patching'], r, 'Channel list · Inputs'));
      qs.push(mc(`m3.nameAt:${socketsLabel(i.sockets)}`, `Reading the patch sheet: which source plugs into MixRack Socket ${socketsLabel(i.sockets)}?`, i.name, inputs.map((x) => x.name),
        `MixRack Socket ${socketsLabel(i.sockets)} carries ${i.name} (Ch ${i.ch}).`, ['sockets', 'patching'], r, 'Channel list · Inputs'));
    });
    const rows = (p.channelList.patchSheet?.rows || []).filter(patchRowComplete);
    const mics = rows.map((x) => x.mic || x.diMic);
    rows.forEach((row) => {
      qs.push(mc(`m3.patchNo:${row.name}`, `On the patch sheet, which patch number is "${row.name}"?`, row.patch, rows.map((x) => x.patch).concat([5, 6, 7, 8, 13, 14]),
        `Patch sheet row ${row.patch}: ${row.name}.`, ['patchsheet'], r, 'Patch sheet (completed rows only)'));
      if (row.mic) qs.push(mc(`m3.patchMic:${row.name}`, `On the patch sheet, what mic/source is listed for "${row.name}"?`, row.mic, mics.concat(['58', 'DI', 'e604', '421']),
        `Patch sheet row ${row.patch}: ${row.name} → ${row.mic}.`, ['patchsheet'], r, 'Patch sheet (completed rows only)'));
      if (row.stand) qs.push(mc(`m3.patchStand:${row.name}`, `What stand/mount is listed for "${row.name}"?`, row.stand, ['Clip', 'Short stane', 'Tall boom', 'Round base', 'Gooseneck'],
        `Patch sheet row ${row.patch}: stand "${row.stand}".`, ['patchsheet'], r, 'Patch sheet (completed rows only)'));
    });
    return qs.filter(Boolean);
  },

  m4(p, r) {
    const inputs = p.channelList.inputs || [];
    const outs = p.channelList.outputs || [];
    const qs = [];
    const types = uniq(inputs.map((i) => i.type));
    uniqueNameInputs(inputs.filter((i) => /wireless/i.test(i.type || ''))).forEach((i) => {
      qs.push(mc(`m4.type:${i.name}`, `What type of source is ${i.name} (Ch ${i.ch})?`, i.type, types,
        `Inputs: ${i.name} is a "${i.type}" on ${i.device} socket ${socketsLabel(i.sockets)}.`, ['rf'], r, 'Channel list · Inputs'));
    });
    const monBuses = {};
    outs.filter((o) => /IEM|Mon|CHOIR|Vox|VOX/i.test(o.bus) && /aux/i.test(o.destType)).forEach((o) => {
      const k = `${o.device}|${o.bus}`; (monBuses[k] = monBuses[k] || { ...o, sockets: [] }).sockets.push(o.socket);
    });
    const sockPool = outs.map((o) => String(o.socket));
    Object.values(monBuses).forEach((m) => {
      qs.push(mc(`m4.monSocket:${m.bus}`, `Which ${m.device} output socket feeds the "${m.bus}" monitor mix?`, socketsLabel(m.sockets), sockPool,
        `Outputs: ${m.bus} (${m.destType}) leaves ${m.device} socket ${socketsLabel(m.sockets)}.`, ['monitors'], r, 'Channel list · Outputs'));
    });
    const gear = p.rackPack?.gearToPull || [];
    gear.forEach((g) => {
      qs.push(mc(`m4.gearQty:${g.model}`, `Rack pack: how many "${g.model}" are listed in Gear to pull?`, g.qty, [1, 2, 3, 4, 6, 7, 8],
        `PATCHFLOW "Gear to pull": ${g.qty} × ${g.model} (${g.rack}).`, ['racks'], r, 'PATCHFLOW · Gear to pull'));
    });
    const wires = [];
    (p.rackPack?.racks || []).forEach((rack) => (rack.wiring || []).forEach((w) => { if (!w.reviewerNote && w.to && /RF|Network/i.test(w.type)) wires.push({ ...w, rack: rack.name }); }));
    const dests = wires.map((w) => `${w.to}${w.toPort ? ` · ${w.toPort}` : ''}`);
    wires.forEach((w) => {
      const ans = `${w.to}${w.toPort ? ` · ${w.toPort}` : ''}`;
      qs.push(mc(`m4.wire:${w.rack}#${w.no}`, `${w.rack}, cable #${w.no}: where does ${w.from} port ${w.fromPort} connect to?`, ans, dests,
        `PATCHFLOW wiring #${w.no}: ${w.from} ${w.fromPort} → ${ans} (${w.type}).${(w.toCheck || []).length ? ' Note: ' + w.toCheck.join('; ') + '.' : ''}`, ['rf', 'racks'], r, 'PATCHFLOW · Wiring (draft)'));
    });
    // ME-1 controls from official guide
    const me1Shortcuts = [
      { combo: 'Press & Turn Rotary', fn: 'Adjust Pan (or Stereo Balance)' },
      { combo: 'Hold Shift + Turn Rotary', fn: 'Trim All levels simultaneously' },
      { combo: 'Hold Shift + Mute', fn: 'Enter/exit Standby (lock & mute)' },
      { combo: 'Press Master key', fn: 'Access 3-band Master EQ and Limiter' },
    ];
    me1Shortcuts.forEach((s) => {
      qs.push(mc(`m4.me1:${s.combo}`, `On an Allen & Heath ME-1 personal mixer, what does "${s.combo}" do?`, s.fn, me1Shortcuts.map((x) => x.fn),
        `ME-1 Getting Started Guide: ${s.combo} → ${s.fn}.`, ['me1', 'monitors'], r, 'ME-1 User Guide'));
    });
    return qs.filter(Boolean);
  },

  m5(p, r) {
    const inputs = p.channelList.inputs || [];
    const types = uniq(inputs.map((i) => i.type));
    const qs = [];
    uniqueNameInputs(inputs.filter((i) => /line out/i.test(i.type || '') || /direct xlr$/i.test(i.type || '') || /piano|keys/i.test(i.name || ''))).forEach((i) => {
      qs.push(mc(`m5.type:${i.name}`, `In the channel list, what signal type is ${i.name} (Ch ${i.ch})?`, i.type, types,
        `Inputs: ${i.name} → "${i.type}", ${i.mode}, phantom ${i.phantom ? 'Yes' : '-'}.`, ['vdkit', 'keys', 'levels'], r, 'Channel list · Inputs'));
      qs.push(tf(`m5.phantom:${i.name}`, `Does ${i.name} (${i.type}) need phantom power (+48V)?`, !!i.phantom, `${phantomReason(i)} Channel list: "${i.phantom ? 'Yes' : '-'}".`, ['vdkit', 'keys', 'phantom'], 'Channel list · Inputs'));
      qs.push(mc(`m5.sock:${i.name}`, `Which MixRack socket(s) carry ${i.name}?`, socketsLabel(i.sockets), inputs.slice(0, 16).map((x) => socketsLabel(x.sockets)),
        `Inputs: ${i.name} (Ch ${i.ch}) is patched to ${i.device} socket ${socketsLabel(i.sockets)}.`, ['vdkit', 'keys'], r, 'Channel list · Inputs'));
    });
    return qs.filter(Boolean);
  },

  m10(p, r) {
    const inputs = uniqueNameInputs(p.channelList.inputs || []);
    const qs = [];
    const allSockets = inputs.map((i) => `${i.device} ${socketsLabel(i.sockets)}`);
    // Generate dynamic fault-finding socket checks across real channels
    inputs.slice(0, 30).forEach((i) => {
      const ans = `${i.device} ${socketsLabel(i.sockets)}`;
      qs.push(mc(`m10.trace:${i.name}`, `Troubleshooting: "${i.name}" (Ch ${i.ch}) has no input meter at FOH. Which physical device & socket should you check on the patch sheet?`, ans, allSockets,
        `Patch sheet row for Ch ${i.ch} "${i.name}": ${ans} (${i.type || 'no type'}, 48V: ${i.phantom ? 'Yes' : '-'}).`, ['troubleshooting', 'patching'], r, 'Channel list · Fault Trace'));
    });
    // Generate dynamic active-DI phantom checks
    inputs.filter((i) => i.phantom && /di/i.test(i.type || '')).forEach((i) => {
      qs.push(mc(`m10.di48:${i.name}`, `"${i.name}" (Ch ${i.ch}, ${i.device} ${socketsLabel(i.sockets)}) is silent even though the source is playing. Checking the patch sheet, what is the #1 culprit?`,
        '+48V Phantom Power is OFF (active DI requires 48V)',
        ['+48V Phantom Power is OFF (active DI requires 48V)', 'Subwoofers are muted', 'Dante sample rate is 48 kHz', 'Main PA needs time alignment'],
        `The patch sheet marks ${i.name} as DI with Phantom = Yes. An active DI passes zero audio without +48V.`, ['troubleshooting', 'phantom'], r, 'Channel list · Fault Trace'));
    });
    return qs.filter(Boolean);
  },

  m6(p, r) {
    const inputs = (p.channelList.inputs || []).filter((i) => /io port/i.test(i.device));
    const qs = [];
    const pool = inputs.map((i) => socketsLabel(i.sockets));
    uniqueNameInputs(inputs).forEach((i) => {
      qs.push(mc(`m6.dante:${i.name}`, `Which ${i.device} Dante channel(s) carry ${i.name}?`, socketsLabel(i.sockets), pool,
        `Inputs: ${i.name} (Ch ${i.ch}) arrives on ${i.device} ${socketsLabel(i.sockets)} via Dante.`, ['dante'], r, 'Channel list · Inputs'));
    });
    const ties = (p.channelList.tieLines || []).filter((t) => isRealName(t.name));
    const tiePool = ties.map((t) => `${t.to} ch ${t.toCh}`);
    ties.forEach((t) => {
      const ans = `${t.to} ch ${t.toCh}`;
      qs.push(mc(`m6.tie:${t.from}${t.fromCh}`, `Looking at TIE Lines, where does ${t.name} (${t.from} ${t.fromCh}) go to be recorded?`, ans, tiePool,
        `TIE Lines: ${t.from} ${t.fromCh} "${t.name}" → ${ans}${t.toName && t.toName !== t.name ? ` (named "${t.toName}")` : ''}.`, ['dante', 'recording'], r, 'Channel list · TIE Lines'));
    });
    return qs.filter(Boolean);
  },

  m7(p, r) {
    const inputs = p.channelList.inputs || [];
    const outs = p.channelList.outputs || [];
    const qs = [];
    inputs.filter((i) => /click|cues/i.test(i.name)).forEach((i) => {
      qs.push(mc(`m7.ch:${i.name}`, `Which console channel is "${i.name}" on?`, i.ch, inputs.map((x) => x.ch).filter((c) => Math.abs(c - i.ch) < 12),
        `Inputs: ${i.name} is Ch ${i.ch} (${i.device} ${socketsLabel(i.sockets)}, ${i.type || 'type not listed'}).`, ['tracks'], r, 'Channel list · Inputs'));
    });
    const dos = p.channelList.directOuts || [];
    dos.forEach((d) => {
      qs.push(mc(`m7.do:${d.name}`, `Which ${d.device} socket carries the "${d.name}" direct out?`, d.socket, dos.map((x) => x.socket),
        `MEu Direct Outs: ${d.name} → ${d.device} socket ${d.socket} (${d.type}).`, ['directouts'], r, 'Channel list · Direct Outs'));
    });
    const blocked = p.roles?.clickBlockedBuses || [];
    const blockedPresent = uniq(outs.filter((o) => blocked.includes(o.bus)).map((o) => o.bus));
    const iems = uniq(outs.filter((o) => /IEM/i.test(o.bus)).map((o) => o.bus));
    iems.forEach((iem) => {
      if (blockedPresent.length >= 3) {
        const opts = shuffle([iem, ...shuffle(blockedPresent, r).slice(0, 3)], r);
        qs.push({ id: `m7.clickDest:${iem}`, q: 'Which of these outputs is an acceptable destination for the Click track?', options: opts, answer: opts.indexOf(iem),
          explain: `Click is band-only. ${iem} is an IEM Aux. ${blockedPresent.join(', ')} reach the room or stream and must never carry Click.`, tags: ['tracks'], source: 'Channel list · Outputs + profile rules' });
      }
    });
    return qs.filter(Boolean);
  },

  k1(p, r) {
    const qs = [];
    (p.channelList.inputs || []).forEach((i) => {
      qs.push(mc(`k1.in:${i.name}`, `In Kids Church (ZED-10), what input/device carries "${i.name}"?`, i.device,
        ['ZED-10 Mic In', 'ZED-10 USB Audio', 'dLive MixRack CDM64', 'Dante IO Port 1'],
        `Kids Church patch: ${i.name} → ${i.device} (${i.type}).`, ['kids', 'zed10'], r, 'Kids ZED-10 Patch'));
    });
    return qs.filter(Boolean);
  },
  k3(_p, r) {
    const qs = [];
    const leds = [
      { color: 'Green', meaning: 'Healthy battery (1 to 6+ hours remaining)' },
      { color: 'Amber', meaning: 'Low battery (~15 to 25 minutes remaining)' },
      { color: 'Red', meaning: 'Critical (<15 minutes — change immediately)' },
    ];
    leds.forEach((l) => {
      qs.push(mc(`k3.led:${l.color}`, `On the Shure PSM900 P9RA+ bodypack, what does a ${l.color} Battery LED indicate?`, l.meaning,
        leds.map((x) => x.meaning).concat(['RF signal muted']), `Shure PSM900 Guide: ${l.color} = ${l.meaning}.`, ['kids', 'psm900'], r, 'Shure PSM900 Guide'));
    });
    return qs.filter(Boolean);
  },

  m14(_p, r) {
    const qs = [];
    const xlrPins = [
      { pin: 'Pin 1', role: 'Shield / Ground (Drain)' },
      { pin: 'Pin 2', role: 'Hot (+)' },
      { pin: 'Pin 3', role: 'Cold (−, polarity inverted)' },
    ];
    xlrPins.forEach((p) => {
      qs.push(mc(`m14.xlr:${p.pin}`, `In a standard 3-pin XLR audio cable (AES14), what is ${p.pin}?`, p.role,
        xlrPins.map((x) => x.role).concat(['+12V DC Power']), `AES14 XLR standard: Pin 1 = Shield/Ground, Pin 2 = Hot (+), Pin 3 = Cold (−).`, ['wiring', 'xlr'], r, 'Cable Wiring'));
    });
    const speakon = [
      { conn: 'NL4', cap: '4 poles (2 amplifier channels: 1+/1− and 2+/2−)' },
      { conn: 'NL8', cap: '8 poles (4 amplifier channels: 1±, 2±, 3±, 4± — used on Martin Audio iK42)' },
    ];
    speakon.forEach((s) => {
      qs.push(mc(`m14.spk:${s.conn}`, `How many poles/channels does a Neutrik speakON ${s.conn} connector carry?`, s.cap,
        speakon.map((x) => x.cap).concat(['2 poles (unbalanced guitar only)', '8 Ethernet data pins (T568B)']),
        `speakON ${s.conn}: ${s.cap}.`, ['wiring', 'speakon'], r, 'Cable Wiring'));
    });
    const cat5 = [
      { q: 'In T568B Cat5e/Cat6 wiring, what color is Pin 1?', a: 'Orange / White', pool: ['Orange / White', 'Green / White', 'Blue', 'Brown'] },
      { q: 'What is the maximum cable length for a Cat5e/Cat6 STP run on gigaACE, DX, or ME-1?', a: '100 meters (330 ft)', pool: ['100 meters (330 ft)', '10 meters', '500 meters', '1 kilometer'] },
      { q: 'What does a Polarity Reverse (Ø) XLR barrel turnaround swap internally?', a: 'Pin 2 and Pin 3 (leaving Pin 1 Ground untouched)', pool: ['Pin 2 and Pin 3 (leaving Pin 1 Ground untouched)', 'Pin 1 and Pin 2', 'All 3 pins disconnected', 'Tip and Sleeve only'] },
      { q: 'How does a Balanced TRS jack map when wired to a 3-pin XLR?', a: 'Tip → Pin 2, Ring → Pin 3, Sleeve → Pin 1', pool: ['Tip → Pin 2, Ring → Pin 3, Sleeve → Pin 1', 'Tip → Pin 1, Ring → Pin 2, Sleeve → Pin 3', 'Tip → Pin 3, Ring → Pin 1, Sleeve → Pin 2', 'TRS cannot be wired to XLR'] },
    ];
    cat5.forEach((c, idx) => {
      qs.push(mc(`m14.c:${idx}`, c.q, c.a, c.pool, `${c.a}.`, ['wiring'], r, 'Cable Wiring'));
    });
    return qs.filter(Boolean);
  },

  m8(_p, r, ctx) {
    const rules = (ctx?.video?.rules || []).filter((x) => x.action);
    const qs = [];
    rules.forEach((rule) => {
      qs.push(tf(`m8.rule:${rule.id}`, `Per our "What Not To Do" list: is this OK? — "${rule.action}"`, false,
        `Not allowed. ${rule.why || ''}${rule.doInstead ? ` Instead: ${rule.doInstead}` : ''}`.trim(), ['workflow'], 'Admin "What Not To Do" checklist', 'Yes, that\'s fine', 'No — it\'s on the What-Not-To-Do list'));
      const withAlt = rules.filter((x) => x.doInstead);
      if (rule.doInstead && withAlt.length >= 3) {
        qs.push(mc(`m8.instead:${rule.id}`, `Instead of "${rule.action}", what should you do?`, rule.doInstead, withAlt.map((x) => x.doInstead),
          `Checklist: ${rule.doInstead}`, ['workflow'], r, 'Admin "What Not To Do" checklist'));
      }
    });
    return qs.filter(Boolean);
  },
};

/** Full pool for a module = static concept questions + data-driven/parametric questions for the active profile. */
export function questionPool(module, profile, ctx = {}, seed = cryptoSeed()) {
  const r = rng(seed);
  const statics = (module.staticQuestions || []).map((s) => {
    const opts = shuffle(s.options.map((o, i) => ({ o, ok: i === s.answer })), r);
    return { ...s, options: opts.map((x) => x.o), answer: opts.findIndex((x) => x.ok), source: 'Curriculum' };
  });
  const gen = generators[module.id];
  const dynamic = gen && profile ? gen(profile, r, ctx) : [];
  return { statics, dynamic };
}

/**
 * Anti-cramming randomized quiz builder:
 * 1. Uses cryptographic randomness every attempt so no two quizzes share the same draw or option order.
 * 2. Strictly prioritizes UNSEEN questions first so retries never repeat the previous quiz while fresh questions exist.
 * 3. Only recycles oldest-seen questions if the learner has already worked through the entire unique pool.
 */
export function buildQuiz(module, profile, { count = 10, seenIds = [], missedIds = [], ctx = {}, seed = cryptoSeed() } = {}) {
  const r = rng(seed);
  const { statics, dynamic } = questionPool(module, profile, ctx, seed);
  const all = shuffle([...statics, ...dynamic], r);
  const seenSet = new Set(seenIds);
  const unseen = shuffle(all.filter((q) => !seenSet.has(q.id)), r);
  const byId = new Map(all.map((q) => [q.id, q]));

  const picked = [];
  const add = (q) => { if (q && !picked.find((x) => x.id === q.id) && picked.length < count) picked.push(q); };

  // 1. Fill from completely unseen questions first (balanced across concept & dynamic)
  const unseenStatic = unseen.filter((q) => q.source === 'Curriculum');
  const unseenDynamic = unseen.filter((q) => q.source !== 'Curriculum');
  unseenStatic.slice(0, Math.min(unseenStatic.length, Math.ceil(count * 0.35))).forEach(add);
  unseenDynamic.forEach(add);
  unseenStatic.forEach(add);

  // 2. If the pool of unseen questions is smaller than `count`, draw from oldest-seen (prioritizing previously missed concepts)
  if (picked.length < count) {
    shuffle(missedIds, r).forEach((id) => add(byId.get(id)));
    seenIds.forEach((id) => add(byId.get(id))); // oldest first
    all.forEach(add);
  }

  return {
    questions: shuffle(picked, r),
    poolSize: all.length,
    unseenCount: unseen.length,
    dataQuestions: dynamic.length,
  };
}
