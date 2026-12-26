import channelList from './greenstone-channel-list.json';
import rackPack from './patchflow-rackpack.json';
import kidsZed10 from './kids-zed10.json';

export const GREENSTONE_PROFILE_ID = 'greenstone-dlive-c3500';
export const KIDS_PROFILE_ID = 'greenstone-kids-zed10';

const clone = (o) => JSON.parse(JSON.stringify(o));

/**
 * An equipment profile bundles every piece of data the modules read.
 * Nothing in the UI or quiz engine hardcodes C3500 answers — it all comes from here.
 */
export function buildDefaultProfiles() {
  const now = new Date().toISOString();
  return [
    {
      id: GREENSTONE_PROFILE_ID,
      section: 'auditorium',
      name: 'Auditorium · Allen & Heath dLive C3500 + MixRack CDM64',
      shortName: 'Auditorium · dLive C3500',
      kind: 'console',
      manufacturer: 'Allen & Heath',
      console: 'C3500',
      mixrack: 'CDM64',
      description: 'Greenstone main FOH system: dLive C3500 + CDM64, Roland VAD716 drums (Direct outs Ch 1–8, Cymbals on Master Out Ch 9–10), Nord Stage 3 (PIANO) & Roland Juno (Keys).',
      gearRig: {
        drums: 'Roland VAD716 (Phones/Direct outs: Kick–Ride incl. 4 Toms on Ch 1–8; Cymbals via Master Out on Ch 9–10 OH L/R)',
        keys1: 'Nord Stage 3 (Ch 17–18 PIANO, Stereo DI, 48V OFF)',
        keys2: 'Roland Juno (Ch 19–20 Keys, Stereo Active DI, 48V ON)',
      },
      sourceDocs: ['GREENSTONE CHANNEL LIST.pdf', 'PATCHFLOW.pdf (draft)'],
      channelList: clone(channelList),
      rackPack: clone(rackPack),
      roles: {
        // Which Aux is the drummer's IEM? Not stated in the PDFs — admin sets it.
        drummerIem: null,
        // Buses Click/Cues must never reach. Edit per profile.
        clickBlockedBuses: ['MAIN PA', 'SUBS', 'SIDEFILL', 'Terradek/ATEM', 'ATEM', 'FOYER', 'MothersRoom', 'OutsideS', 'CONTROL Room', 'USB'],
      },
      reviewerNotes: [
        'Console naming: the dLive C3500 is an Allen & Heath product (the rack pack confirms "Allen & Heath dLive CDM64"), not DiGiCo.',
        'Channel list shows "-" (no phantom) for Vox 1 — it is a wireless receiver. Quizzes ask "Does Vox 1 need phantom?" (answer: No) instead of "Why does Vox 1 need phantom?".',
        'TIE line from MixRack socket 10 is named "OH L" (probably OH R). Kept verbatim.',
        'Patch sheet marks Kick out ("52") and Snare bot ("57") as phantom "yes" — these are usually dynamic mics. Confirm.',
        'Patch sheet numbering (patch 3 = Snare top) differs from the Inputs list (Ch 3 = HiHat). Treated as separate documents.',
        'Patch sheet "Short stane" kept verbatim (probably "Short stand").',
        'Rack pack wiring #1 (CDM64 IN 1 ← iK42 OUT 1, ×64, XLR → speakON) looks unusual — confirm.',
      ],
      updatedAt: now,
    },
    {
      id: KIDS_PROFILE_ID,
      section: 'kids',
      name: 'Kids Church · Allen & Heath ZED-10 + PSM900 + Wharfedale PA',
      shortName: 'Kids Church · ZED-10',
      kind: 'console',
      manufacturer: 'Allen & Heath',
      console: 'ZED-10',
      mixrack: 'Local Console I/O',
      description: 'Kids Church Audio Basics training rig: Allen & Heath ZED-10, 2 Vocals (M1/M2), 1 shared Shure PSM900 IEM via Aux Out, USB Backing Track, and Mult → Wharfedale Sub linked to Top speakers.',
      sourceDocs: ['Allen & Heath ZED-10', 'Shure PSM900 User Guide'],
      channelList: clone(kidsZed10),
      rackPack: { source: null, status: 'complete', racks: [], gearToPull: [], cablesNeeded: [] },
      roles: { drummerIem: null, clickBlockedBuses: [] },
      reviewerNotes: [],
      updatedAt: now,
    },
    {
      id: 'template-empty',
      name: 'Template — new console / equipment (empty)',
      shortName: 'Empty template',
      kind: 'template',
      manufacturer: '',
      console: '',
      mixrack: '',
      description: 'Clone or edit this profile to add another console, a Roland VD kit, an RF/IEM rig, etc. Modules adapt automatically.',
      sourceDocs: [],
      channelList: {
        source: null, console: '', mixrack: '', colorLegend: clone(channelList.colorLegend),
        inputs: [], outputs: [], directOuts: [], tieLines: [],
        patchSheet: { title: 'Patch sheet', status: 'draft', rows: [] },
      },
      rackPack: { source: null, status: 'draft', racks: [], gearToPull: [], cablesNeeded: [] },
      roles: { drummerIem: null, clickBlockedBuses: [] },
      reviewerNotes: [],
      updatedAt: now,
    },
  ];
}
