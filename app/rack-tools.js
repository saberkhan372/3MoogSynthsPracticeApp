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

  // --- Smart Randomizer: curated 3-tier & single-synth archetypes with musical guardrails ---
  const SMART_RANDOM_COMBOS = Object.freeze([
    Object.freeze({
      id: 'polyrhythm',
      name: 'Hypnotic Polyrhythm',
      why: 'Mother-32 locks DFAM and Subharmonicon to one shared clock while contrasting Subharmonicon divisors weave evolving accents and the LFO breathes across the filters.',
      performTip: 'Ride Subharmonicon RHYTHM 1–2 and CUTOFF, or mute DFAM for 2 bars to let the polyrhythm float.',
      coreCables: Object.freeze([
        ['mother32', 'assign-out', 'mother32', 'mult-in'],
        ['mother32', 'mult-1-out', 'dfam', 'advance-clock-in'],
        ['mother32', 'mult-2-out', 'subharmonicon', 'clock-in']
      ]),
      modPool: Object.freeze([
        ['mother32', 'lfo-triangle-out', 'dfam', 'vcf-mod-in'],
        ['mother32', 'lfo-triangle-out', 'subharmonicon', 'cutoff-in'],
        ['dfam', 'vcf-eg-out', 'mother32', 'vcf-cutoff-in'],
        ['subharmonicon', 'vcf-eg-out', 'dfam', 'vcf-decay-in']
      ])
    }),
    Object.freeze({
      id: 'industrial',
      name: 'Driving Drum-Led Groove',
      why: 'DFAM leads the rack clock (kept safely inside Mother-32’s range) and its filter envelope pumps Mother-32’s cutoff on every accented hit.',
      performTip: 'Sweep DFAM VCO DECAY and NOISE / VCF MOD to build tension, then Shift+click Return for a drop.',
      coreCables: Object.freeze([
        ['dfam', 'trigger-out', 'mother32', 'mult-in'],
        ['mother32', 'mult-1-out', 'subharmonicon', 'clock-in'],
        ['mother32', 'mult-2-out', 'mother32', 'tempo-in'],
        ['dfam', 'vcf-eg-out', 'mother32', 'vcf-cutoff-in']
      ]),
      modPool: Object.freeze([
        ['dfam', 'vco-eg-out', 'subharmonicon', 'cutoff-in'],
        ['mother32', 'lfo-square-out', 'dfam', 'fm-1-to-2-amount-in'],
        ['dfam', 'velocity-out', 'mother32', 'vcf-res-in']
      ])
    }),
    Object.freeze({
      id: 'serial-melt',
      name: 'Serial Filter Melt',
      why: 'Subharmonicon clocks the entire rack while its chords flow through Mother-32’s ladder filter and DFAM’s percussive VCA/VCF into tight BPM-locked rhythmic stabs.',
      performTip: 'Blend Mother-32 MIX and DFAM NOISE / EXT LEVEL—try Alt+click on the SUB pill for pure serial filtering.',
      coreCables: Object.freeze([
        ['subharmonicon', 'vca-out', 'mother32', 'ext-audio-in'],
        ['mother32', 'vca-out', 'dfam', 'ext-audio-in'],
        ['subharmonicon', 'clock-out', 'mother32', 'mult-in'],
        ['mother32', 'mult-1-out', 'dfam', 'advance-clock-in'],
        ['mother32', 'mult-2-out', 'mother32', 'tempo-in']
      ]),
      modPool: Object.freeze([
        ['mother32', 'lfo-triangle-out', 'subharmonicon', 'cutoff-in'],
        ['mother32', 'lfo-triangle-out', 'dfam', 'vcf-mod-in'],
        ['dfam', 'vcf-eg-out', 'mother32', 'vcf-cutoff-in']
      ])
    }),
    Object.freeze({
      id: 'envelope-chat',
      name: 'Three-Envelope Conversation',
      why: 'Mother-32 locks all three synths to one shared clock while each synth’s envelope shapes another synth’s filter or VCA in synchronized call-and-response.',
      performTip: 'Slowly open Mother-32 DECAY and Subharmonicon VCA ATTACK to hear all three voices breathe together.',
      coreCables: Object.freeze([
        ['mother32', 'assign-out', 'mother32', 'mult-in'],
        ['mother32', 'mult-1-out', 'dfam', 'advance-clock-in'],
        ['mother32', 'mult-2-out', 'subharmonicon', 'clock-in'],
        ['dfam', 'vcf-eg-out', 'mother32', 'vcf-cutoff-in'],
        ['mother32', 'eg-out', 'subharmonicon', 'cutoff-in'],
        ['subharmonicon', 'vca-eg-out', 'dfam', 'vca-cv-in']
      ]),
      modPool: Object.freeze([
        ['mother32', 'lfo-triangle-out', 'dfam', 'vcf-mod-in'],
        ['subharmonicon', 'vcf-eg-out', 'mother32', 'vco-mod-in']
      ])
    }),
    Object.freeze({
      id: 'baroque-lead',
      name: 'Baroque 3-VCO Stack',
      why: 'Inspired by Moog’s Baroque As A Joke: Mother-32’s KB, GATE, and ASSIGN clock drive DFAM and Subharmonicon together so the whole rack tracks in tight BPM & pitch unison.',
      performTip: 'Raise Mother-32 GLIDE and play the pad keyboard or sequencer—all three synths slide in unison.',
      coreCables: Object.freeze([
        ['mother32', 'kb-out', 'mother32', 'mult-in'],
        ['mother32', 'mult-1-out', 'dfam', 'vco-1-cv-in'],
        ['mother32', 'mult-2-out', 'subharmonicon', 'vco-1-in'],
        ['mother32', 'gate-out', 'dfam', 'trigger-in'],
        ['mother32', 'assign-out', 'subharmonicon', 'clock-in']
      ]),
      modPool: Object.freeze([
        ['mother32', 'lfo-triangle-out', 'subharmonicon', 'vco-1-pwm-in'],
        ['mother32', 'lfo-triangle-out', 'dfam', 'vcf-mod-in'],
        ['mother32', 'eg-out', 'subharmonicon', 'cutoff-in']
      ])
    }),
    Object.freeze({
      id: 'ambient-drift',
      name: 'Ambient Undertone Drift',
      why: 'Subharmonicon clocks both DFAM (via Seq 1) and Mother-32 (via Clock Out) while Mother-32’s slow triangle LFO sweeps both filters in wide frequency lanes.',
      performTip: 'Keep Subharmonicon VCA ATTACK long and gently nudge Mother-32 LFO RATE to shift the tide.',
      coreCables: Object.freeze([
        ['subharmonicon', 'seq-1-clock-out', 'dfam', 'advance-clock-in'],
        ['subharmonicon', 'clock-out', 'mother32', 'tempo-in'],
        ['mother32', 'lfo-triangle-out', 'mother32', 'mult-in'],
        ['mother32', 'mult-1-out', 'subharmonicon', 'cutoff-in'],
        ['mother32', 'mult-2-out', 'dfam', 'vcf-mod-in']
      ]),
      modPool: Object.freeze([
        ['subharmonicon', 'vcf-eg-out', 'mother32', 'vcf-cutoff-in'],
        ['dfam', 'vco-eg-out', 'subharmonicon', 'vco-2-pwm-in']
      ])
    })
  ]);

  const SELF_PATCH_POOLS = Object.freeze({
    dfam: Object.freeze([
      {
        name: 'DFAM Velocity-Sculpted Percussion',
        why: 'Velocity opens filter decay on accented hits while VCO EG bends pitch for snappy analog percussion.',
        performTip: 'Turn DFAM VELOCITY knobs and VCF DECAY to morph ghost notes vs. heavy accents.',
        cables: [['dfam', 'velocity-out', 'dfam', 'vcf-decay-in'], ['dfam', 'vco-eg-out', 'dfam', 'vco-2-cv-in']]
      },
      {
        name: 'DFAM FM & Filter Bite',
        why: 'Routing the VCF envelope into FM depth makes each drum hit ring brighter on the transient and settle cleanly.',
        performTip: 'Ride 1→2 FM AMOUNT and CUTOFF to shift from wooden toms to metallic hits.',
        cables: [['dfam', 'vcf-eg-out', 'dfam', 'fm-1-to-2-amount-in'], ['dfam', 'pitch-out', 'dfam', 'vcf-mod-in']]
      },
      {
        name: 'DFAM Self-Triggered Noise Shimmer',
        why: 'Velocity modulates noise level so soft steps stay tonal while accented hits splash with white noise.',
        performTip: 'Switch VCF MODE to HP and sweep VCA DECAY for crisp shaker grooves.',
        cables: [['dfam', 'velocity-out', 'dfam', 'noise-level-in'], ['dfam', 'vca-eg-out', 'dfam', 'vcf-mod-in']]
      }
    ]),
    mother32: Object.freeze([
      {
        name: 'Mother-32 LFO Filter & PWM Motion',
        why: 'Splits the LFO or routes triangle LFO into cutoff while the envelope animates pulse width.',
        performTip: 'Sweep LFO RATE and RESONANCE to move from warm dub bass to squelchy acid.',
        cables: [['mother32', 'lfo-triangle-out', 'mother32', 'vcf-cutoff-in'], ['mother32', 'eg-out', 'mother32', 'vco-mod-in']]
      },
      {
        name: 'Mother-32 Dynamic Resonance Pluck',
        why: 'Envelope drives resonance alongside cutoff so every note blooms with vocal harmonic bite.',
        performTip: 'Adjust DECAY and CUTOFF together for expressive melodic phrasing.',
        cables: [['mother32', 'eg-out', 'mother32', 'vcf-res-in'], ['mother32', 'lfo-square-out', 'mother32', 'mix-cv-in']]
      },
      {
        name: 'Mother-32 Self-Patched Linear FM',
        why: 'Feeds triangle LFO into VCO linear FM for subtle analog tape-warble or clangorous bell harmonics.',
        performTip: 'Raise LFO RATE slowly from subtle vibrato into audio-rate FM grit.',
        cables: [['mother32', 'lfo-triangle-out', 'mother32', 'vco-lin-fm-in'], ['mother32', 'kb-out', 'mother32', 'vcf-cutoff-in']]
      }
    ]),
    subharmonicon: Object.freeze([
      {
        name: 'Subharmonicon Sequenced Cutoff & PWM',
        why: 'Sequencer 1 steps sweep the filter cutoff while Sequencer 2 modulates oscillator pulse width.',
        performTip: 'Turn RHYTHM 1–2 divisions to hear the timbre cycle shift against the chords.',
        cables: [['subharmonicon', 'seq-1-out', 'subharmonicon', 'cutoff-in'], ['subharmonicon', 'vco-2-sub-1-out', 'subharmonicon', 'vco-1-pwm-in']]
      },
      {
        name: 'Subharmonicon Cross-Rhythm Accent',
        why: 'Sequencer 2’s steps nudge Rhythm 1’s division while VCF EG breathes through the ladder filter.',
        performTip: 'Nudge SUB 1 / SUB 2 frequencies across consonant ÷2, ÷3, ÷4, ÷6 anchors.',
        cables: [['subharmonicon', 'seq-2-out', 'subharmonicon', 'rhythm-1-in'], ['subharmonicon', 'vca-eg-out', 'subharmonicon', 'cutoff-in']]
      },
      {
        name: 'Subharmonicon Undertone FM Texture',
        why: 'Sub-oscillator 1 subtly modulates VCO 2 pitch for shimmering harmonic sidebands.',
        performTip: 'Keep VCF ATTACK medium and adjust VCO 2 MIX to taste.',
        cables: [['subharmonicon', 'vco-1-sub-1-out', 'subharmonicon', 'vco-2-in'], ['subharmonicon', 'seq-1-out', 'subharmonicon', 'vco-2-pwm-in']]
      }
    ])
  });

  const DFAM_GROOVE_CONTOURS = Object.freeze([
    [0.95, 0.00, 0.00, 0.00, 0.90, 0.00, 0.42, 0.00],
    [0.96, 0.25, 0.62, 0.22, 0.92, 0.28, 0.68, 0.34],
    [0.92, 0.00, 0.78, 0.28, 0.00, 0.90, 0.40, 0.18],
    [0.88, 0.45, 0.18, 0.86, 0.24, 0.50, 0.84, 0.22],
    [0.95, 0.15, 0.42, 0.15, 0.86, 0.18, 0.72, 0.30]
  ]);

  const CONSONANT_SUB_DIVS = Object.freeze([1, 2, 3, 4, 6, 8]);
  const SPICY_SUB_DIVS = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 12]);
  const POLYRHYTHM_PAIRS = Object.freeze([[3, 4], [3, 5], [4, 5], [4, 7], [3, 7], [5, 7], [2, 3], [4, 6]]);

  // Exact BPM <-> normalized tempo conversions matching runtime-data.js & DSP engines.
  function dfamBpmToNorm(bpm) {
    return roundStep(clamp01(Math.log(Math.max(10, Math.min(10000, bpm)) / 10) / Math.log(1000)));
  }
  function mother32BpmToNorm(bpm) {
    return roundStep(clamp01((Math.max(20, Math.min(300, bpm)) - 20) / 280));
  }
  function subharmoniconBpmToNorm(bpm) {
    return roundStep(clamp01(Math.log(Math.max(20, Math.min(3000, bpm)) / 20) / Math.log(150)));
  }
  function mother32NormToBpm(norm) {
    return 20 + clamp01(norm) * 280;
  }

  function smartRandomCombos() {
    return SMART_RANDOM_COMBOS.map(c => ({ id: c.id, name: c.name, why: c.why, performTip: c.performTip }));
  }

  function generateSmartRandomPatch(currentState, options = {}) {
    const rng = typeof options.rng === 'function' ? options.rng : Math.random;
    const pick = arr => arr[Math.floor(rng() * arr.length)];
    const between = (min, max) => roundStep(min + rng() * (max - min));
    const blend = (current, target, amount) => roundStep(clamp01(current) + (clamp01(target) - clamp01(current)) * amount);

    const scope = ['dfam', 'mother32', 'subharmonicon'].includes(options.scope) ? options.scope : 'rack';
    const mode = ['knobs', 'patches', 'both'].includes(options.mode) ? options.mode : 'both';
    const intensity = ['subtle', 'musical', 'wild'].includes(options.intensity) ? options.intensity : 'musical';
    const lockPitch = Boolean(options.lockPitch);
    const lockRhythm = Boolean(options.lockRhythm);
    const amount = intensity === 'subtle' ? 0.42 : (intensity === 'wild' ? 1.0 : 0.78);
    const targetInstruments = scope === 'rack' ? ['dfam', 'mother32', 'subharmonicon'] : [scope];

    let archetype;
    let cables = null;

    if (scope === 'rack') {
      archetype = SMART_RANDOM_COMBOS.find(c => c.id === options.comboId) ?? pick(SMART_RANDOM_COMBOS);
      if (mode === 'both' || mode === 'patches') {
        const chosen = [...archetype.coreCables];
        if (archetype.modPool.length && (intensity !== 'subtle' || rng() > 0.35)) {
          const extra1 = pick(archetype.modPool);
          if (!chosen.some(c => c[2] === extra1[2] && c[3] === extra1[3])) chosen.push(extra1);
          if (intensity === 'wild' && archetype.modPool.length > 1) {
            const extra2 = pick(archetype.modPool);
            if (!chosen.some(c => c[2] === extra2[2] && c[3] === extra2[3])) chosen.push(extra2);
          }
        }
        cables = chosen.map((c, idx) => ({
          id: `rand-${idx + 1}`,
          from: { instrumentId: c[0], jackId: c[1] },
          to: { instrumentId: c[2], jackId: c[3] },
          colorIndex: idx
        }));
      }
    } else {
      const selfPick = pick(SELF_PATCH_POOLS[scope]);
      archetype = {
        id: `self-${scope}`,
        name: selfPick.name,
        why: selfPick.why,
        performTip: selfPick.performTip
      };
      if (mode === 'both' || mode === 'patches') {
        const keepOther = (currentState?.patches ?? []).filter(
          p => p.from.instrumentId !== scope || p.to.instrumentId !== scope
        );
        const count = intensity === 'subtle' ? 1 : selfPick.cables.length;
        const added = selfPick.cables.slice(0, count).map((c, idx) => ({
          id: `rand-${keepOther.length + idx + 1}`,
          from: { instrumentId: c[0], jackId: c[1] },
          to: { instrumentId: c[2], jackId: c[3] },
          colorIndex: keepOther.length + idx
        }));
        cables = [...keepOther, ...added];
      }
    }

    const parameterUpdates = { dfam: {}, mother32: {}, subharmonicon: {} };
    let targetBpm = null;
    if (mode === 'both' || mode === 'knobs') {
      const setTarget = (inst, paramId, targetVal, direct = false) => {
        const cur = currentState?.instruments?.[inst]?.parameters?.[paramId];
        if (!Number.isFinite(cur)) return;
        parameterUpdates[inst][paramId] = direct ? roundStep(targetVal) : blend(cur, targetVal, amount);
      };

      const isAmbient = archetype.id === 'ambient-drift';
      const isIndustrial = archetype.id === 'industrial';
      const isSerial = archetype.id === 'serial-melt';
      const isBaroque = archetype.id === 'baroque-lead';
      const maxRes = intensity === 'wild' ? 0.78 : (intensity === 'musical' ? 0.60 : 0.42);

      // Unified BPM target so all three Moogs lock to the exact same tempo (even without clock cables!).
      if (!lockRhythm) {
        if (scope === 'rack') {
          const minBpm = isAmbient ? 78 : (isIndustrial ? 118 : 104);
          const maxBpm = isAmbient ? 104 : (isIndustrial ? 142 : 134);
          targetBpm = Math.round(minBpm + rng() * (maxBpm - minBpm));
        } else {
          // Single-synth roll inherits the current rack's Mother-32 BPM so it stays locked to its neighbors.
          const m32Norm = currentState?.instruments?.mother32?.parameters?.['seq.tempo-gate-length'];
          targetBpm = Math.round(Number.isFinite(m32Norm) ? mother32NormToBpm(m32Norm) : 120);
        }
      }

      // Spectral frequency-lane allocation so the three synths don't fight in the same band.
      const lanes = [between(0.24, 0.40), between(0.42, 0.62), between(0.58, 0.80)];
      const laneOrder = isIndustrial ? [1, 0, 2] : (isAmbient ? [2, 0, 1] : [0, 1, 2]);

      if (targetInstruments.includes('dfam')) {
        setTarget('dfam', 'vcf.cutoff', lanes[laneOrder[0]]);
        setTarget('dfam', 'vcf.resonance', between(0.08, maxRes));
        setTarget('dfam', 'vcf.vcf-mode', isAmbient && rng() > 0.45 ? 1 : (intensity === 'wild' && rng() > 0.7 ? 1 : 0), true);
        setTarget('dfam', 'vcf.vcf-eg-amount', between(0.55, 0.88));
        setTarget('dfam', 'vcf.vcf-decay', isAmbient ? between(0.45, 0.75) : between(0.20, 0.56));
        setTarget('dfam', 'vca.vca-decay', isAmbient ? between(0.42, 0.72) : between(0.22, 0.58));
        setTarget('dfam', 'vco.vco-decay', isIndustrial ? between(0.14, 0.34) : between(0.18, 0.48));
        setTarget('dfam', 'vcf.noise-vcf-mod', between(0.32, 0.72));
        setTarget('dfam', 'mixer.noise-ext-level', isSerial ? between(0.60, 0.82) : between(0.16, 0.56));
        setTarget('dfam', 'mixer.vco-1-level', isSerial ? between(0.24, 0.48) : between(0.48, 0.78));
        setTarget('dfam', 'mixer.vco-2-level', between(0.34, 0.72));
        setTarget('dfam', 'vco.vco1-to-vco2-fm-amount', isIndustrial ? between(0.42, 0.78) : between(0.15, 0.52));
        setTarget('dfam', 'vco.hard-sync', (isIndustrial || intensity === 'wild') && rng() > 0.5 ? 1 : 0, true);
        if (!lockPitch) {
          setTarget('dfam', 'vco.vco-1-frequency', between(0.34, 0.56));
          setTarget('dfam', 'vco.vco-2-frequency', between(0.38, 0.66));
          setTarget('dfam', 'vco.vco-1-eg-amount', between(0.46, 0.74));
          setTarget('dfam', 'vco.vco-2-eg-amount', between(0.42, 0.72));
          DFAM_PITCH_IDS.forEach(pid => setTarget('dfam', pid, between(0.34, 0.66)));
        }
        if (!lockRhythm) {
          // Lock DFAM tempo knob directly to the shared rack BPM (safely inside Mother-32's 300 BPM ceiling).
          setTarget('dfam', 'seq.tempo', dfamBpmToNorm(targetBpm), true);
          const contour = pick(DFAM_GROOVE_CONTOURS);
          DFAM_VELOCITY_IDS.forEach((vid, i) => {
            const jitter = contour[i] > 0.05 ? between(-0.08, 0.08) : 0;
            setTarget('dfam', vid, clamp01(contour[i] + jitter), intensity !== 'subtle');
          });
        }
      }

      if (targetInstruments.includes('mother32')) {
        setTarget('mother32', 'vcf.cutoff', lanes[laneOrder[1]]);
        setTarget('mother32', 'vcf.resonance', between(0.12, maxRes));
        setTarget('mother32', 'vcf.vcf-mode', 0, true);
        setTarget('mother32', 'vcf.vcf-mod-amount', between(0.28, 0.72));
        setTarget('mother32', 'vcf.vcf-mod-source', rng() > 0.45 ? 0 : 1, true);
        setTarget('mother32', 'eg.attack', isAmbient ? between(0.18, 0.48) : between(0.0, 0.14));
        setTarget('mother32', 'eg.decay', isAmbient ? between(0.55, 0.82) : between(0.28, 0.64));
        setTarget('mother32', 'lfo.lfo-rate', isAmbient ? between(0.10, 0.28) : between(0.22, 0.56));
        setTarget('mother32', 'vco.pulse-width', between(0.28, 0.72));
        setTarget('mother32', 'vco.vco-wave', rng() > 0.5 ? 1 : 0, true);
        setTarget('mother32', 'vco.vco-mod-amount', intensity === 'wild' ? between(0.25, 0.62) : between(0.04, 0.28));
        // Critical audibility guardrail: only push MIX toward EXT when serial-patched.
        setTarget('mother32', 'mixer.mix', isSerial ? between(0.56, 0.78) : between(0.10, 0.36), true);
        if (!lockPitch) {
          setTarget('mother32', 'kb.glide', isBaroque ? between(0.16, 0.44) : between(0.0, 0.22));
        }
        if (!lockRhythm) {
          setTarget('mother32', 'seq.tempo-gate-length', mother32BpmToNorm(targetBpm), true);
        }
      }

      if (targetInstruments.includes('subharmonicon')) {
        setTarget('subharmonicon', 'vcf.cutoff', lanes[laneOrder[2]]);
        setTarget('subharmonicon', 'vcf.resonance', between(0.08, Math.min(0.56, maxRes)));
        setTarget('subharmonicon', 'vcf.vcf-eg-amt', between(0.48, 0.80));
        setTarget('subharmonicon', 'vcf.vcf-attack', isAmbient ? between(0.30, 0.62) : between(0.02, 0.28));
        setTarget('subharmonicon', 'vcf.vcf-decay', isAmbient ? between(0.55, 0.84) : between(0.34, 0.68));
        setTarget('subharmonicon', 'vca.vca-attack', isAmbient ? between(0.32, 0.64) : between(0.02, 0.26));
        setTarget('subharmonicon', 'vca.vca-decay', isAmbient ? between(0.58, 0.86) : between(0.38, 0.72));
        // Headroom guardrail across all 6 Subharmonicon sources into the ladder filter.
        setTarget('subharmonicon', 'mixer.vco-1-level', between(0.42, 0.62));
        setTarget('subharmonicon', 'mixer.sub-1-level-vco-1', between(0.32, 0.56));
        setTarget('subharmonicon', 'mixer.sub-2-level-vco-1', between(0.20, 0.48));
        setTarget('subharmonicon', 'mixer.vco-2-level', between(0.38, 0.60));
        setTarget('subharmonicon', 'mixer.sub-1-level-vco-2', between(0.28, 0.54));
        setTarget('subharmonicon', 'mixer.sub-2-level-vco-2', between(0.18, 0.46));
        // Always ensure EG is ON so routed rhythms are immediately audible.
        setTarget('subharmonicon', 'transport.eg', 0.5, true);
        if (!lockPitch) {
          const subPool = intensity === 'wild' ? SPICY_SUB_DIVS : CONSONANT_SUB_DIVS;
          setTarget('subharmonicon', 'osc1.sub-1-freq-vco-1', subDivisorToNorm(pick(subPool)), true);
          setTarget('subharmonicon', 'osc1.sub-2-freq-vco-1', subDivisorToNorm(pick(subPool)), true);
          setTarget('subharmonicon', 'osc2.sub-1-freq-vco-2', subDivisorToNorm(pick(subPool)), true);
          setTarget('subharmonicon', 'osc2.sub-2-freq-vco-2', subDivisorToNorm(pick(subPool)), true);
          SUB_SEQ1_IDS.forEach(sid => setTarget('subharmonicon', sid, between(0.34, 0.68)));
          SUB_SEQ2_IDS.forEach(sid => setTarget('subharmonicon', sid, between(0.34, 0.68)));
        }
        if (!lockRhythm) {
          const [d1, d2] = pick(POLYRHYTHM_PAIRS);
          setTarget('subharmonicon', 'rhythm.generator[0]', rhythmDivisorToNorm(d1), true);
          setTarget('subharmonicon', 'rhythm.generator[1]', rhythmDivisorToNorm(d2), true);
          setTarget('subharmonicon', 'rhythm.generator[0].assign.seq1', 1, true);
          setTarget('subharmonicon', 'rhythm.generator[0].assign.seq2', 0, true);
          setTarget('subharmonicon', 'rhythm.generator[1].assign.seq1', 0, true);
          setTarget('subharmonicon', 'rhythm.generator[1].assign.seq2', 1, true);
          const extraR3 = intensity === 'wild' && rng() > 0.45 ? 1 : 0;
          setTarget('subharmonicon', 'rhythm.generator[2].assign.seq1', extraR3, true);
          setTarget('subharmonicon', 'rhythm.generator[2].assign.seq2', 0, true);
          setTarget('subharmonicon', 'rhythm.generator[3].assign.seq1', 0, true);
          setTarget('subharmonicon', 'rhythm.generator[3].assign.seq2', 0, true);
          if (extraR3) setTarget('subharmonicon', 'rhythm.generator[2]', rhythmDivisorToNorm(pick([2, 3, 5, 6, 8])), true);
          setTarget('subharmonicon', 'rhythm.tempo', subharmoniconBpmToNorm(targetBpm), true);
        }
      }
    }

    return {
      archetype,
      mode,
      scope,
      intensity,
      targetBpm,
      cables,
      parameterUpdates
    };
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
    mapMidiMessage,
    smartRandomCombos,
    generateSmartRandomPatch
  });
}));
