'use strict';

(function exposePatterns(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MOOG_MOTHER32_PATTERNS = api;
}(typeof globalThis === 'object' ? globalThis : this, () => {
  const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  function integer(value, min, max, label) {
    if (!Number.isInteger(value) || value < min || value > max) {
      throw new Error(`${label} must be an integer from ${min} to ${max}.`);
    }
    return value;
  }
  const PLAYBACK_DIRECTIONS = Object.freeze(['forward', 'reverse', 'pendulum', 'random']);
  function createPattern() {
    return { length: 8, direction: 'forward', steps: Array.from({ length: 32 }, () => ({
      note: 33, gateLength: 4, rest: false, glide: false
    })) };
  }
  function createBank() { return { selected: 0, patterns: {} }; }
  function normalizePattern(value) {
    if (!record(value)) throw new Error('Mother-32 pattern must be an object.');
    const length = integer(value.length, 1, 32, 'Pattern length');
    const direction = value.direction === undefined ? 'forward' : value.direction;
    if (!PLAYBACK_DIRECTIONS.includes(direction)) {
      throw new Error(`Pattern direction must be one of ${PLAYBACK_DIRECTIONS.join(', ')}.`);
    }
    if (!Array.isArray(value.steps) || value.steps.length !== 32) {
      throw new Error('Mother-32 pattern must store exactly 32 steps.');
    }
    const steps = value.steps.map((step, index) => {
      if (!record(step) || typeof step.rest !== 'boolean' || typeof step.glide !== 'boolean') {
        throw new Error(`Step ${index + 1} needs boolean rest and glide flags.`);
      }
      return {
        note: integer(step.note, 0, 105, `Step ${index + 1} note`),
        gateLength: integer(step.gateLength, 1, 8, `Step ${index + 1} gate length`),
        rest: step.rest, glide: step.glide
      };
    });
    return { length, direction, steps };
  }
  function normalizeBank(value) {
    // Additive v1 migration: old project saves contain no pattern bank.
    if (value === undefined) return createBank();
    if (!record(value) || !record(value.patterns)) throw new Error('Invalid Mother-32 pattern bank.');
    const selected = integer(value.selected, 0, 63, 'Selected pattern');
    const patterns = {};
    const entries = Object.entries(value.patterns);
    if (entries.length > 64) throw new Error('Mother-32 supports 64 patterns.');
    for (const [key, pattern] of entries) {
      if (!/^(?:[0-9]|[1-5][0-9]|6[0-3])$/.test(key)) throw new Error('Invalid pattern slot.');
      patterns[key] = normalizePattern(pattern);
    }
    return { selected, patterns };
  }
  function activePattern(bank) { return bank.patterns[bank.selected] ?? createPattern(); }
  function transposePattern(pattern, semitones) {
    const normalized = normalizePattern(pattern);
    const shift = Math.trunc(semitones);
    return normalizePattern({
      length: normalized.length,
      direction: normalized.direction,
      steps: normalized.steps.map(step => ({
        ...step,
        note: Math.max(0, Math.min(105, step.note + shift))
      }))
    });
  }
  function rotatePattern(pattern, delta) {
    const normalized = normalizePattern(pattern);
    const len = normalized.length;
    const shift = ((Math.trunc(delta) % len) + len) % len;
    if (shift === 0) return normalized;
    const active = normalized.steps.slice(0, len);
    const rotated = active.map((_, index) => ({ ...active[(index - shift + len) % len] }));
    return normalizePattern({
      length: len,
      direction: normalized.direction,
      steps: [...rotated, ...normalized.steps.slice(len).map(step => ({ ...step }))]
    });
  }
  function buildStarter(id, name, activeSteps) {
    const base = createPattern();
    base.length = activeSteps.length;
    activeSteps.forEach((step, index) => {
      base.steps[index] = {
        note: step.note ?? 33,
        gateLength: step.gateLength ?? 4,
        rest: Boolean(step.rest),
        glide: Boolean(step.glide)
      };
    });
    return Object.freeze({ id, name, pattern: normalizePattern(base) });
  }
  const STARTER_PATTERNS = Object.freeze([
    buildStarter('octave-bass', 'Octave bass (8)', [
      { note: 33, gateLength: 4 }, { note: 45, gateLength: 3 },
      { note: 33, gateLength: 4 }, { note: 36, gateLength: 5 },
      { note: 33, gateLength: 4 }, { note: 45, gateLength: 8, glide: true },
      { note: 43, gateLength: 3 }, { note: 31, gateLength: 4, rest: true }
    ]),
    buildStarter('acid-arpeggio', 'Minor arpeggio (8)', [
      { note: 33, gateLength: 4 }, { note: 36, gateLength: 4 },
      { note: 40, gateLength: 5 }, { note: 45, gateLength: 6, glide: true },
      { note: 43, gateLength: 3 }, { note: 40, gateLength: 4 },
      { note: 38, gateLength: 5, glide: true }, { note: 36, gateLength: 4 }
    ]),
    buildStarter('syncopated-fifths', 'Syncopated fifths (8)', [
      { note: 33, gateLength: 5 }, { note: 33, gateLength: 4, rest: true },
      { note: 40, gateLength: 3 }, { note: 33, gateLength: 4 },
      { note: 31, gateLength: 5 }, { note: 31, gateLength: 4, rest: true },
      { note: 38, gateLength: 4, glide: true }, { note: 40, gateLength: 3 }
    ]),
    buildStarter('gliding-drone', 'Gliding phrase (4)', [
      { note: 33, gateLength: 8, glide: true },
      { note: 40, gateLength: 8, glide: true },
      { note: 38, gateLength: 8, glide: true },
      { note: 36, gateLength: 8, glide: true }
    ])
  ]);
  function starterPatterns() {
    return STARTER_PATTERNS.map(entry => ({
      id: entry.id,
      name: entry.name,
      pattern: normalizePattern(entry.pattern)
    }));
  }
  function toSteps(pattern) {
    return pattern.steps.slice(0, pattern.length).map(step => ({
      // Existing core reference is 110 Hz (A2 / MIDI 45) with FREQUENCY centered.
      pitchCv: (step.note - 45) / 12,
      gateLength: step.gateLength, rest: step.rest, glide: step.glide
    }));
  }
  function noteName(note) {
    return ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][note % 12] +
      (Math.floor(note / 12) - 1);
  }
  return Object.freeze({
    PLAYBACK_DIRECTIONS, createPattern, createBank, normalizePattern, normalizeBank, activePattern,
    transposePattern, rotatePattern, starterPatterns, toSteps, noteName
  });
}));
