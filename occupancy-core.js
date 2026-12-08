/* occupancy-core.js — the pure calculations, with no DOM.
   Loaded by index.html (the tool) and tests.html (the verification suite), so that
   what the tests check is the same code the tool runs. */
(function (root) {
  'use strict';

  const num = v => {
    if (v === null || v === undefined || String(v).trim() === '') return null;
    const str = String(v).trim();
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(str)) return null;
    const n = Number(str);
    return Number.isFinite(n) ? n : null;
  };

  /* Kd (nM) from pKd, and back. pKd is -log10(Kd in molar). */
  const kdFromPkd = p => Math.pow(10, 9 - p);
  const pkdFromKd = kd => 9 - Math.log10(kd);

  /* Total and free plasma concentration in nM from label values.
     Returns null when any required field is missing or out of range. */
  function freeFromLabel(o) {
    const cmax = num(o.cmax), mw = num(o.mw), ppb = num(o.ppb);
    const acc = o.acc === undefined || o.acc === '' ? 1 : num(o.acc);
    const cmin = o.cmin === undefined || o.cmin === '' ? null : num(o.cmin);
    if (cmax === null || mw === null || mw <= 0 || ppb === null || acc === null) return null;
    if (ppb < 0 || ppb >= 100) return null;
    const f = 1 - ppb / 100;
    const total = cmax / mw * 1000 * acc;
    return {
      total: total,
      free: total * f,
      freeMin: cmin === null ? null : (cmin / mw * 1000 * acc) * f,
      cmax: cmax, mw: mw, ppb: ppb, acc: acc
    };
  }

  /* Fractional occupancy. Langmuir / law of mass action at equilibrium. */
  function occupancy(free, kd) {
    if (!(free >= 0) || !(kd > 0)) return null;
    return free / (free + kd);
  }

  /* Free concentration giving a chosen fractional occupancy of a target. */
  function concForOccupancy(kd, theta) {
    if (!(kd > 0) || !(theta > 0) || !(theta < 1)) return null;
    return kd * theta / (1 - theta);
  }

  /* How far free exposure can rise before a target reaches `theta`. */
  function headroom(kd, theta, free) {
    const c = concForOccupancy(kd, theta);
    if (c === null || !(free > 0)) return null;
    return c / free;
  }

  /* One line per target: "GENE, 42" or "GENE, pKd=7.4".
     Separators: comma, tab, or two or more spaces; a single space is a fallback.
     Semicolons are NOT separators, because gene names contain them
     (CSNK2A1;CSNK2A3). Duplicates collapse to the tightest Kd. */
  function parseBindingTable(text) {
    const out = [], bad = [];
    for (const raw of String(text == null ? '' : text).split('\n')) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      let parts = line.split(/[,\t]+|\s{2,}/).map(s => s.trim()).filter(Boolean);
      if (parts.length < 2) parts = line.split(/\s+/).map(s => s.trim()).filter(Boolean);
      if (parts.length < 2) { bad.push(line); continue; }
      const gene = parts[0].toUpperCase();
      const v = parts[1].replace(/\s/g, '');
      let kd = null;
      const pk = v.match(/^pKd=?([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)$/i);
      const kdLabel = v.match(/^Kd=?([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)$/i);
      const numeric = v.match(/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/);
      if (pk) {
        const p = Number(pk[1]);
        if (Number.isFinite(p) && p > 0 && p < 15) kd = kdFromPkd(p);
      } else if (kdLabel) {
        const n = Number(kdLabel[1]);
        if (Number.isFinite(n) && n > 0) kd = n;
      } else if (numeric) {
        const n = Number(v);
        if (Number.isFinite(n) && n > 0) kd = n;
      }
      if (kd === null || !Number.isFinite(kd) || kd <= 0) { bad.push(line); continue; }
      out.push({ gene: gene, kd: kd });
    }
    const seen = new Map();
    for (const r of out) if (!seen.has(r.gene) || r.kd < seen.get(r.gene).kd) seen.set(r.gene, r);
    return { rows: [...seen.values()], bad: bad };
  }

  /* The differential criterion: the higher drug must be engaged above `floor`
     AND the two must differ by at least `minFold`. Both, not either. */
  function differential(oa, ob, floor, minFold) {
    if (oa === null || ob === null || oa === undefined || ob === undefined)
      return { fold: null, dir: null, diff: false };
    const hi = Math.max(oa, ob), lo = Math.min(oa, ob);
    const fold = lo > 0 ? hi / lo : (hi > 0 ? Infinity : null);
    const dir = oa > ob ? 'A' : (ob > oa ? 'B' : null);
    return { fold: fold, dir: dir, diff: hi >= floor && fold !== null && fold >= minFold };
  }

  const api = { num, kdFromPkd, pkdFromKd, freeFromLabel, occupancy,
                concForOccupancy, headroom, parseBindingTable, differential };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.OccCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
