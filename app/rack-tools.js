'use strict';

(function exposeRackTools(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MOOG_RACK_TOOLS = api;
}(typeof globalThis === 'object' ? globalThis : this, () => {
  const clamp01 = value => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0.5));
  const roundStep = value => Math.round(clamp01(value) * 1000) / 1000;

  const DFAM_PITCH_IDS = Object.freeze(
    Array.from({ length: 8 }, (_, index) => `seq.pitch[${index}]`)
  );
  const DFAM_VELOCITY_IDS = Object.freeze(
    Array.from({ length: 8 }, (_, index) => `seq.velocity[${index}]`)
  );
  const SUB_SEQ1_IDS = Object.freeze(
    Array.from({ length: 4 }, (_, index) => `seq.seq1.step[${index}]`)
  );
  const SUB_SEQ2_IDS = Object.freeze(
    Array.from({ length: 4 }, (_, index) => `seq.seq2.step[${index}]`)
  );

  const DFAM_STARTERS = Object.freeze([
    Object.freeze({
      id: 'four-on-floor',
      name: 'Four-on-the-floor pulse',
      pitch: Object.freeze([0.32, 0.50, 0.62, 0.50, 0.35, 0.54, 0.68, 0.46]),
      velocity: Object.freeze([0.95, 0.30, 0.60, 0.35, 0.92, 0.28, 0.65, 0.40])
    }),
    Object.freeze({
      id: 'syncopated-tom',
      name: 'Syncopated tom groove',
      pitch: Object.freeze([0.28, 0.48, 0.58, 0.72, 0.40, 0.62, 0.30, 0.55]),
      velocity: Object.freeze([0.92, 0.22, 0.45, 0.88, 0.25, 0.52, 0.90, 0.30])
    }),
    Object.freeze({
      id: 'rising-arp',
      name: 'Rising percussive arp',
      pitch: Object.freeze([0.24, 0.32, 0.40, 0.48, 0.56, 0.64, 0.72, 0.80]),
      velocity: Object.freeze([0.85, 0.48, 0.78, 0.42, 0.88, 0.50, 0.82, 0.58])
    }),
    Object.freeze({
      id: 'sparse-industrial',
      name: 'Sparse industrial',
      pitch: Object.freeze([0.22, 0.50, 0.78, 0.44, 0.50, 0.30, 0.66, 0.50]),
      velocity: Object.freeze([0.98, 0.00, 0.82, 0.35, 0.00, 0.92, 0.45, 0.00])
    })
  ]);

  function rotateArray(values, delta) {
    const length = values.length;
    if (!length) return [];
    const shift = ((delta % length) + length) % length;
    return values.map((_, index) => values[(index - shift + length) % length]);
  }

  function buildChanges(instrumentId, currentParams, updates) {
    const changes = [];
    for (const [parameterId, rawAfter] of updates) {
      const before = clamp01(currentParams?.[parameterId] ?? 0.5);
      const after = roundStep(rawAfter);
      if (Math.abs(before - after) > 1e-6) {
        changes.push({ instrumentId, parameterId, before, after });
      }
    }
    return changes;
  }

  function dfamStarters() {
    return DFAM_STARTERS.map(starter => ({
      id: starter.id,
      name: starter.name,
      pitch: [...starter.pitch],
      velocity: [...starter.velocity]
    }));
  }

  function dfamChangesForStarter(currentParams, starterId) {
    const starter = DFAM_STARTERS.find(entry => entry.id === starterId);
    if (!starter) return [];
    const updates = [
      ...DFAM_PITCH_IDS.map((id, index) => [id, starter.pitch[index]]),
      ...DFAM_VELOCITY_IDS.map((id, index) => [id, starter.velocity[index]])
    ];
    return buildChanges('dfam', currentParams, updates);
  }

  function dfamChangesForRotate(currentParams, row, delta) {
    const updates = [];
    if (row === 'both' || row === 'pitch') {
      const current = DFAM_PITCH_IDS.map(id => clamp01(currentParams?.[id] ?? 0.5));
      const rotated = rotateArray(current, delta);
      DFAM_PITCH_IDS.forEach((id, index) => updates.push([id, rotated[index]]));
    }
    if (row === 'both' || row === 'velocity') {
      const current = DFAM_VELOCITY_IDS.map(id => clamp01(currentParams?.[id] ?? 0.5));
      const rotated = rotateArray(current, delta);
      DFAM_VELOCITY_IDS.forEach((id, index) => updates.push([id, rotated[index]]));
    }
    return buildChanges('dfam', currentParams, updates);
  }

  function dfamChangesForAccentOdd(currentParams) {
    const updates = DFAM_VELOCITY_IDS.map((id, index) => [id, index % 2 === 0 ? 0.9 : 0.35]);
    return buildChanges('dfam', currentParams, updates);
  }

  function dfamChangesForReset(currentParams) {
    const updates = [
      ...DFAM_PITCH_IDS.map(id => [id, 0.5]),
      ...DFAM_VELOCITY_IDS.map(id => [id, 0.5])
    ];
    return buildChanges('dfam', currentParams, updates);
  }

  const SUBHARMONIC_INTERVALS = Object.freeze({
    1: 'unison',
    2: '-1 oct',
    3: '-1 oct - P5',
    4: '-2 oct',
    5: '-2 oct - M3',
    6: '-2 oct - P5',
    7: '-2 oct - m7',
    8: '-3 oct',
    9: '-3 oct - M2',
    10: '-3 oct - M3',
    11: '-3 oct - 11th',
    12: '-3 oct - P5',
    13: '-3 oct - 13th',
    14: '-3 oct - m7',
    15: '-3 oct - M7',
    16: '-4 oct'
  });

  function subharmonicInterval(divisor) {
    const clamped = Math.max(1, Math.min(16, Math.round(Number(divisor) || 1)));
    return SUBHARMONIC_INTERVALS[clamped] ?? `÷${clamped}`;
  }

  // Rhythm knobs are clockwise-decreases (divisor 1 at 1.0, divisor 16 at 0.0).
  function rhythmDivisorToNorm(divisor) {
    const clamped = Math.max(1, Math.min(16, Math.round(divisor)));
    return 1 - (clamped - 1) / 15;
  }

  function normToRhythmDivisor(value) {
    return Math.max(1, Math.min(16, Math.round(1 + (1 - clamp01(value)) * 15)));
  }

  // Subharmonic frequency knobs increase divisor clockwise (divisor 1 at 0.0, 16 at 1.0).
  function subDivisorToNorm(divisor) {
    const clamped = Math.max(1, Math.min(16, Math.round(divisor)));
    return (clamped - 1) / 15;
  }

  function normToSubDivisor(value) {
    return Math.max(1, Math.min(16, Math.round(1 + clamp01(value) * 15)));
  }

  function formatSubharmoniconStructure(params) {
    const v1s1 = normToSubDivisor(params?.['osc1.sub-1-freq-vco-1'] ?? 0);
    const v1s2 = normToSubDivisor(params?.['osc1.sub-2-freq-vco-1'] ?? 0);
    const v2s1 = normToSubDivisor(params?.['osc2.sub-1-freq-vco-2'] ?? 0);
    const v2s2 = normToSubDivisor(params?.['osc2.sub-2-freq-vco-2'] ?? 0);

    const activeRhythms = [];
    for (let index = 0; index < 4; index++) {
      const divisor = normToRhythmDivisor(params?.[`rhythm.generator[${index}]`] ?? 0.5);
      const seq1 = (params?.[`rhythm.generator[${index}].assign.seq1`] ?? 0) >= 0.5;
      const seq2 = (params?.[`rhythm.generator[${index}].assign.seq2`] ?? 0) >= 0.5;
      if (!seq1 && !seq2) continue;
      const target = seq1 && seq2 ? 'SEQ 1+2' : seq1 ? 'SEQ 1' : 'SEQ 2';
      activeRhythms.push(`R${index + 1} ÷${divisor} → ${target}`);
    }

    const subsText = `VCO 1 subs: ÷${v1s1} (${subharmonicInterval(v1s1)}), ÷${v1s2} (${subharmonicInterval(v1s2)}) · ` +
      `VCO 2 subs: ÷${v2s1} (${subharmonicInterval(v2s1)}), ÷${v2s2} (${subharmonicInterval(v2s2)})`;
    const rhythmText = activeRhythms.length
      ? `Active rhythms: ${activeRhythms.join(' · ')}`
      : 'Active rhythms: none routed';
    return `${subsText} | ${rhythmText}`;
  }

  const SUBHARMONICON_STARTERS = Object.freeze([
    Object.freeze({
      id: 'classic-3-4',
      name: '3 against 4 polymeter',
      rhythms: Object.freeze([
        { divisor: 3, seq1: true, seq2: false },
        { divisor: 4, seq1: false, seq2: true },
        { divisor: 8, seq1: false, seq2: false },
        { divisor: 8, seq1: false, seq2: false }
      ]),
      subs: Object.freeze([2, 3, 2, 4]),
      seq1: Object.freeze([0.50, 0.62, 0.56, 0.72]),
      seq2: Object.freeze([0.42, 0.50, 0.64, 0.48]),
      eg: 0.5
    }),
    Object.freeze({
      id: 'shifting-5-7',
      name: '5 against 7 long cycle',
      rhythms: Object.freeze([
        { divisor: 5, seq1: true, seq2: false },
        { divisor: 7, seq1: false, seq2: true },
        { divisor: 8, seq1: false, seq2: false },
        { divisor: 8, seq1: false, seq2: false }
      ]),
      subs: Object.freeze([3, 5, 2, 6]),
      seq1: Object.freeze([0.46, 0.60, 0.52, 0.74]),
      seq2: Object.freeze([0.38, 0.54, 0.48, 0.68]),
      eg: 0.5
    }),
    Object.freeze({
      id: 'stacked-polyrhythm',
      name: 'Stacked 2+3 / 4+5',
      rhythms: Object.freeze([
        { divisor: 2, seq1: true, seq2: false },
        { divisor: 3, seq1: true, seq2: false },
        { divisor: 4, seq1: false, seq2: true },
        { divisor: 5, seq1: false, seq2: true }
      ]),
      subs: Object.freeze([2, 4, 3, 5]),
      seq1: Object.freeze([0.50, 0.58, 0.66, 0.46]),
      seq2: Object.freeze([0.40, 0.52, 0.62, 0.70]),
      eg: 0.5
    })
  ]);

  function subharmoniconStarters() {
    return SUBHARMONICON_STARTERS.map(starter => ({
      id: starter.id,
      name: starter.name
    }));
  }

  function subharmoniconChangesForStarter(currentParams, starterId) {
    const starter = SUBHARMONICON_STARTERS.find(entry => entry.id === starterId);
    if (!starter) return [];
    const updates = [
      ['osc1.sub-1-freq-vco-1', subDivisorToNorm(starter.subs[0])],
      ['osc1.sub-2-freq-vco-1', subDivisorToNorm(starter.subs[1])],
      ['osc2.sub-1-freq-vco-2', subDivisorToNorm(starter.subs[2])],
      ['osc2.sub-2-freq-vco-2', subDivisorToNorm(starter.subs[3])],
      ['transport.eg', starter.eg],
      ...SUB_SEQ1_IDS.map((id, index) => [id, starter.seq1[index]]),
      ...SUB_SEQ2_IDS.map((id, index) => [id, starter.seq2[index]])
    ];
    starter.rhythms.forEach((rhythm, index) => {
      updates.push([`rhythm.generator[${index}]`, rhythmDivisorToNorm(rhythm.divisor)]);
      updates.push([`rhythm.generator[${index}].assign.seq1`, rhythm.seq1 ? 1 : 0]);
      updates.push([`rhythm.generator[${index}].assign.seq2`, rhythm.seq2 ? 1 : 0]);
    });
    return buildChanges('subharmonicon', currentParams, updates);
  }

  function subharmoniconChangesForRotate(currentParams, seq, delta) {
    const ids = seq === 'seq2' ? SUB_SEQ2_IDS : SUB_SEQ1_IDS;
    const current = ids.map(id => clamp01(currentParams?.[id] ?? 0.5));
    const rotated = rotateArray(current, delta);
    return buildChanges('subharmonicon', currentParams, ids.map((id, index) => [id, rotated[index]]));
  }

  function subharmoniconChangesForReset(currentParams) {
    const updates = [
      ...SUB_SEQ1_IDS.map(id => [id, 0.5]),
      ...SUB_SEQ2_IDS.map(id => [id, 0.5]),
      ['osc1.sub-1-freq-vco-1', 0],
      ['osc1.sub-2-freq-vco-1', 0],
      ['osc2.sub-1-freq-vco-2', 0],
      ['osc2.sub-2-freq-vco-2', 0]
    ];
    for (let index = 0; index < 4; index++) {
      updates.push([`rhythm.generator[${index}]`, 0.5]);
      updates.push([`rhythm.generator[${index}].assign.seq1`, 0]);
      updates.push([`rhythm.generator[${index}].assign.seq2`, 0]);
    }
    return buildChanges('subharmonicon', currentParams, updates);
  }

  // Maps any MIDI note (0..127) onto Mother-32's 13-pad octave (C=0 .. C'=12).
  // Notes in C3..C4 (48..60) map directly; other octaves fold into 0..11 so every key plays.
  function midiNoteToMother32PadId(note) {
    if (!Number.isInteger(note) || note < 0 || note > 127) return null;
    const index = note >= 48 && note <= 60 ? note - 48 : ((note % 12) + 12) % 12;
    return `kb.pad[${index}]`;
  }

  // Subharmonicon manual (pp. 42-43) maps CC 103..106 in 8-value buckets from ÷16 (0..7) down to ÷1 (120..127).
  function midiSubharmonicDivisor(ccValue) {
    const clamped = Math.max(0, Math.min(127, Math.round(Number(ccValue) || 0)));
    return 16 - Math.floor(clamped / 8);
  }

  const SUBHARMONICON_CONTINUOUS_CC = Object.freeze({
    4: 'osc1.vco-1-freq',
    23: 'vcf.vcf-attack',
    24: 'vcf.vcf-decay',
    28: 'vca.vca-attack',
    29: 'vca.vca-decay'
  });

  const SUBHARMONICON_DIVISOR_CC = Object.freeze({
    103: 'osc1.sub-1-freq-vco-1',
    104: 'osc1.sub-2-freq-vco-1',
    105: 'osc2.sub-1-freq-vco-2',
    106: 'osc2.sub-2-freq-vco-2'
  });

  // Computes smoothed BPM from recent 24-PPQN MIDI Clock (0xF8) intervals in milliseconds.
  function midiClockBpm(intervalsMs) {
    if (!Array.isArray(intervalsMs) || !intervalsMs.length) return null;
    const valid = intervalsMs.filter(ms => Number.isFinite(ms) && ms > 2 && ms < 250);
    if (!valid.length) return null;
    const avgMs = valid.reduce((sum, ms) => sum + ms, 0) / valid.length;
    const bpm = 60000 / (avgMs * 24);
    return Math.max(20, Math.min(300, Math.round(bpm * 10) / 10));
  }

  // Translates incoming MIDI messages using the documented Mother-32 (manual p. 57) and
  // Subharmonicon (manual pp. 42-43) tables, plus CC 74 for Mother-32 filter cutoff,
  // Pitch Bend (+/-1 octave default), System Real-Time Clock/Start/Stop/Continue, and
  // optional channel (0..15 or 'all') and target ('both' | 'mother32' | 'subharmonicon') filters.
  function mapMidiMessage(data, options = {}) {
    if (!data || data.length < 1) return null;
    const rawStatus = data[0];

    if (rawStatus === 0xf8) return { type: 'midi-clock' };
    if (rawStatus === 0xfa) return { type: 'midi-start' };
    if (rawStatus === 0xfb) return { type: 'midi-continue' };
    if (rawStatus === 0xfc) return { type: 'midi-stop' };

    if (data.length < 2) return null;
    const status = rawStatus & 0xf0;
    const channel = rawStatus & 0x0f;
    if (options.channel !== undefined && options.channel !== 'all' &&
      Number(options.channel) !== channel) {
      return null;
    }
    const target = options.target ?? 'both';
    const allowMother32 = target === 'both' || target === 'mother32';
    const allowSubharmonicon = target === 'both' || target === 'subharmonicon';
    const d1 = data[1];
    const d2 = data.length > 2 ? data[2] : 0;

    if (status === 0x90 && d2 > 0) {
      if (!allowMother32) return null;
      const padId = midiNoteToMother32PadId(d1);
      if (!padId) return null;
      return {
        type: 'note-on',
        instrumentId: 'mother32',
        channel,
        note: d1,
        padId,
        velocity: clamp01(d2 / 127)
      };
    }

    if (status === 0x80 || (status === 0x90 && d2 === 0)) {
      if (!allowMother32) return null;
      const padId = midiNoteToMother32PadId(d1);
      if (!padId) return null;
      return {
        type: 'note-off',
        instrumentId: 'mother32',
        channel,
        note: d1,
        padId
      };
    }

    if (status === 0xe0 && data.length >= 3) {
      if (!allowMother32) return null;
      const raw14 = ((d2 & 0x7f) << 7) | (d1 & 0x7f);
      const octaves = Math.max(-1, Math.min(1, (raw14 - 8192) / 8192));
      return {
        type: 'pitch-bend',
        instrumentId: 'mother32',
        channel,
        octaves,
        semitones: octaves * 12,
        source: 'mother32-manual'
      };
    }

    if (status === 0xc0) {
      if (!allowMother32) return null;
      if (Number.isInteger(d1) && d1 >= 0 && d1 <= 63) {
        return {
          type: 'program-change',
          instrumentId: 'mother32',
          channel,
          patternIndex: d1
        };
      }
      return null;
    }

    if (status === 0xb0 && data.length >= 3) {
      const value = clamp01(d2 / 127);
      if (allowMother32 && d1 === 5) {
        return {
          type: 'parameter',
          instrumentId: 'mother32',
          channel,
          parameterId: 'kb.glide',
          value,
          cc: 5,
          source: 'mother32-manual'
        };
      }
      if (allowMother32 && d1 === 65) {
        const savedGlide = Number.isFinite(options.lastPortamentoTime) && options.lastPortamentoTime > 0
          ? clamp01(options.lastPortamentoTime)
          : 0.5;
        return {
          type: 'parameter',
          instrumentId: 'mother32',
          channel,
          parameterId: 'kb.glide',
          value: d2 >= 64 ? savedGlide : 0,
          cc: 65,
          source: 'mother32-manual'
        };
      }
      if (allowMother32 && d1 === 64) {
        return {
          type: 'parameter',
          instrumentId: 'mother32',
          channel,
          parameterId: 'eg.sustain',
          value: d2 >= 64 ? 1 : 0,
          cc: 64,
          source: 'mother32-manual'
        };
      }
      if (allowMother32 && d1 === 74) {
        return {
          type: 'parameter',
          instrumentId: 'mother32',
          channel,
          parameterId: 'vcf.cutoff',
          value,
          cc: 74,
          source: 'convenience'
        };
      }
      if (allowSubharmonicon && SUBHARMONICON_CONTINUOUS_CC[d1]) {
        return {
          type: 'parameter',
          instrumentId: 'subharmonicon',
          channel,
          parameterId: SUBHARMONICON_CONTINUOUS_CC[d1],
          value,
          cc: d1,
          source: 'subharmonicon-manual'
        };
      }
      if (allowSubharmonicon && SUBHARMONICON_DIVISOR_CC[d1]) {
        const divisor = midiSubharmonicDivisor(d2);
        return {
          type: 'parameter',
          instrumentId: 'subharmonicon',
          channel,
          parameterId: SUBHARMONICON_DIVISOR_CC[d1],
          value: subDivisorToNorm(divisor),
          divisor,
          cc: d1,
          source: 'subharmonicon-manual'
        };
      }
    }

    return null;
  }

  return Object.freeze({
    DFAM_PITCH_IDS,
    DFAM_VELOCITY_IDS,
    SUB_SEQ1_IDS,
    SUB_SEQ2_IDS,
    dfamStarters,
    dfamChangesForStarter,
    dfamChangesForRotate,
    dfamChangesForAccentOdd,
    dfamChangesForReset,
    subharmonicInterval,
    rhythmDivisorToNorm,
    normToRhythmDivisor,
    subDivisorToNorm,
    normToSubDivisor,
    formatSubharmoniconStructure,
    subharmoniconStarters,
    subharmoniconChangesForStarter,
    subharmoniconChangesForRotate,
    subharmoniconChangesForReset,
    midiNoteToMother32PadId,
    midiSubharmonicDivisor,
    midiClockBpm,
    mapMidiMessage
  });
}));
