// Data-quality checks computed from the active profile (nothing hardcoded).

export function patchRowComplete(r) {
  return Boolean(r && r.name && (r.mic || r.diMic));
}

export function patchSheetStats(profile) {
  const rows = profile?.channelList?.patchSheet?.rows || [];
  const complete = rows.filter(patchRowComplete);
  const partial = rows.filter((r) => !patchRowComplete(r) && (r.name || r.mic || r.diMic || r.stand || r.phantom));
  return { total: rows.length, complete: complete.length, partial: partial.length, empty: rows.length - complete.length - partial.length };
}

export function rackPackStats(profile) {
  const racks = profile?.rackPack?.racks || [];
  let cables = 0, toCheck = 0;
  racks.forEach((r) => (r.wiring || []).forEach((w) => { cables++; if ((w.toCheck || []).length || w.reviewerNote) toCheck++; }));
  return { racks: racks.length, cables, toCheck };
}

export function findDataIssues(profile) {
  const issues = [];
  const cl = profile?.channelList || {};
  const bySocket = new Map();
  (cl.inputs || []).forEach((i) => {
    (i.sockets || []).forEach((s) => {
      const k = `${i.device}#${s}`;
      if (!bySocket.has(k)) bySocket.set(k, []);
      bySocket.get(k).push(i);
    });
  });
  bySocket.forEach((rows, k) => {
    if (rows.length > 1) {
      const [dev, s] = k.split('#');
      issues.push({ level: 'warn', area: 'Inputs', text: `${dev} socket ${s} is used by ${rows.map((r) => `Ch ${r.ch} "${r.name}"`).join(' and ')}.` });
    }
  });
  const missingType = (cl.inputs || []).filter((i) => !i.type);
  if (missingType.length) issues.push({ level: 'info', area: 'Inputs', text: `${missingType.length} input rows have no Type (Ch ${missingType.map((i) => i.ch).join(', ')}).` });

  const names = new Map();
  (cl.inputs || []).forEach((i) => { const n = i.name?.toLowerCase(); if (!n) return; names.set(n, [...(names.get(n) || []), i.ch]); });
  names.forEach((chs, n) => { if (chs.length > 1) issues.push({ level: 'info', area: 'Inputs', text: `Name "${n}" appears on channels ${chs.join(', ')} — excluded from "which channel" questions.` }); });

  const ps = patchSheetStats(profile);
  if (ps.total && ps.complete < ps.total) issues.push({ level: 'draft', area: 'Patch sheet', text: `${ps.complete}/${ps.total} rows complete; ${ps.partial} partial, ${ps.empty} empty. Draft — pending admin update.` });
  const rp = rackPackStats(profile);
  if (rp.toCheck) issues.push({ level: 'draft', area: 'Rack pack', text: `${rp.toCheck}/${rp.cables} wiring rows have ends/lengths marked "to check" in the PATCHFLOW PDF.` });
  return issues;
}
