'use strict';

window.MOOG_MOTHER32_EDITOR = Object.freeze({
  create({ getBank, onChange, onToggle }) {
    const api = window.MOOG_MOTHER32_PATTERNS;
    const clone = value => JSON.parse(JSON.stringify(value));
    const element = document.createElement('details');
    element.id = 'mother32PatternEditor';
    element.className = 'pattern-editor';
    const summary = document.createElement('summary');
    const body = document.createElement('div');
    body.className = 'pattern-editor__body';
    element.append(summary, body);
    const toolbar = document.createElement('div');
    toolbar.className = 'pattern-editor__toolbar';
    body.append(toolbar);
    function field(parent, text, input) {
      const label = document.createElement('label');
      const span = document.createElement('span');
      span.textContent = text;
      label.append(span, input);
      parent.append(label);
      return input;
    }
    function options(min, max, name) {
      const select = document.createElement('select');
      for (let i = min; i <= max; i++) select.add(new Option(name(i), String(i)));
      return select;
    }
    const bankSelect = field(toolbar, 'Bank', options(0, 7, i => String(i + 1)));
    bankSelect.id = 'mother32Bank';
    const slotSelect = field(toolbar, 'Pattern', options(0, 7, i => String(i + 1)));
    slotSelect.id = 'mother32Pattern';
    const length = field(toolbar, 'Length', options(1, 32, i => `${i} steps`));
    length.id = 'mother32PatternLength';
    const directionSelect = document.createElement('select');
    directionSelect.id = 'mother32PatternDirection';
    for (const [value, label] of [
      ['forward', 'Forward'],
      ['reverse', 'Reverse'],
      ['pendulum', 'Pendulum'],
      ['random', 'Random']
    ]) {
      directionSelect.add(new Option(label, value));
    }
    field(toolbar, 'Direction', directionSelect);
    const note = document.createElement('p');
    note.className = 'fine-print';
    note.textContent = 'Notes assume FREQUENCY is centered. Pads transpose the sequence. Edits keep its position; selecting a pattern restarts at step 1. Save Local or Export JSON preserves all 64 slots.';
    const actions = document.createElement('div');
    actions.className = 'pattern-editor__actions';
    actions.setAttribute('aria-label', 'Pattern transforms');
    const starters = api.starterPatterns ? api.starterPatterns() : [];
    const starterSelect = document.createElement('select');
    starterSelect.id = 'mother32StarterPattern';
    starterSelect.setAttribute('aria-label', 'Starter pattern');
    for (const starter of starters) starterSelect.add(new Option(starter.name, starter.id));
    function actionButton(text, title, onClick) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      button.title = title;
      button.addEventListener('click', onClick);
      actions.append(button);
      return button;
    }
    function applyTransform(nextPattern) {
      const before = clone(getBank());
      const bank = getBank();
      bank.patterns[bank.selected] = api.normalizePattern(nextPattern);
      refresh();
      onChange(false, before);
    }
    let copiedPattern = null;
    if (starters.length) {
      actions.append(starterSelect);
      actionButton('Load starter', 'Load the selected starter pattern into this slot (undoable)', () => {
        const chosen = starters.find(entry => entry.id === starterSelect.value);
        if (chosen) applyTransform(chosen.pattern);
      });
    }
    actionButton('−1 st', 'Transpose pattern down 1 semitone', () => applyTransform(api.transposePattern(pattern(), -1)));
    actionButton('+1 st', 'Transpose pattern up 1 semitone', () => applyTransform(api.transposePattern(pattern(), 1)));
    actionButton('−1 oct', 'Transpose pattern down 1 octave', () => applyTransform(api.transposePattern(pattern(), -12)));
    actionButton('+1 oct', 'Transpose pattern up 1 octave', () => applyTransform(api.transposePattern(pattern(), 12)));
    actionButton('← Rotate', 'Rotate active steps left by 1', () => applyTransform(api.rotatePattern(pattern(), -1)));
    actionButton('Rotate →', 'Rotate active steps right by 1', () => applyTransform(api.rotatePattern(pattern(), 1)));
    let pasteButton = null;
    actionButton('Copy slot', 'Copy this pattern slot', () => {
      copiedPattern = clone(pattern());
      if (pasteButton) pasteButton.disabled = false;
    });
    pasteButton = actionButton('Paste slot', 'Paste the copied pattern into this slot (undoable)', () => {
      if (copiedPattern) applyTransform(copiedPattern);
    });
    pasteButton.disabled = true;
    actionButton('Reset slot', 'Reset this pattern slot to default (undoable)', () => {
      applyTransform(api.createPattern());
    });
    body.append(note, actions);
    const navigation = document.createElement('div');
    navigation.className = 'pattern-editor__navigation';
    const previous = document.createElement('button');
    previous.type = 'button'; previous.textContent = 'Previous steps';
    const pageLabel = document.createElement('span');
    pageLabel.setAttribute('aria-live', 'polite');
    const next = document.createElement('button');
    next.type = 'button'; next.textContent = 'Next steps';
    navigation.append(previous, pageLabel, next);
    const steps = document.createElement('div');
    steps.className = 'pattern-editor__steps';
    const playhead = document.createElement('output');
    playhead.id = 'mother32PatternPlayhead';
    playhead.setAttribute('aria-live', 'off');
    playhead.textContent = 'Sequencer stopped';
    body.append(navigation, steps, playhead);
    let page = 0;
    let state = null;
    const pattern = () => api.activePattern(getBank());
    function editable() {
      const bank = getBank();
      return bank.patterns[bank.selected] ??= api.createPattern();
    }
    function updatePlayhead(nextState) {
      state = nextState;
      for (const row of steps.children) {
        const active = state?.running && state.indicatorMode !== 'running' &&
          Number(row.dataset.step) === state.currentStep;
        row.dataset.playing = String(Boolean(active));
      }
      playhead.textContent = !state?.running ? 'Sequencer stopped' :
        state.indicatorMode === 'running' ? 'Running · step display suppressed' :
          `Playing step ${state.currentStep + 1}`;
    }
    function renderSteps() {
      const current = pattern();
      page = Math.min(page, Math.floor((current.length - 1) / 8));
      previous.disabled = page === 0;
      next.disabled = (page + 1) * 8 >= current.length;
      pageLabel.textContent = `Steps ${page * 8 + 1}–${Math.min((page + 1) * 8, current.length)}`;
      steps.replaceChildren();
      for (let index = page * 8; index < Math.min((page + 1) * 8, current.length); index++) {
        const step = current.steps[index];
        const row = document.createElement('fieldset');
        row.dataset.step = String(index);
        row.dataset.rest = String(Boolean(step.rest));
        row.dataset.glide = String(Boolean(step.glide));
        const legend = document.createElement('legend');
        legend.textContent = `Step ${index + 1}`;
        row.append(legend);
        const pitch = field(row, 'Note', options(0, 105, api.noteName));
        pitch.dataset.field = 'note'; pitch.value = String(step.note);
        const gate = field(row, 'Gate', options(1, 8, i => i === 8 ? '8/8 · tie' : `${i}/8`));
        gate.dataset.field = 'gateLength'; gate.value = String(step.gateLength);
        for (const key of ['rest', 'glide']) {
          const input = document.createElement('input');
          input.type = 'checkbox'; input.checked = step[key]; input.dataset.field = key;
          field(row, key === 'rest' ? 'Rest' : 'Glide', input);
        }
        row.addEventListener('change', event => {
          const key = event.target.dataset.field;
          if (!key) return;
          const before = clone(getBank());
          editable().steps[index][key] = event.target.type === 'checkbox'
            ? event.target.checked : Number(event.target.value);
          if (key === 'rest' || key === 'glide') {
            row.dataset[key] = String(Boolean(editable().steps[index][key]));
          }
          onChange(false, before);
        });
        steps.append(row);
      }
      updatePlayhead(state);
      onToggle();
    }
    function refresh() {
      const bank = getBank();
      bankSelect.value = String(Math.floor(bank.selected / 8));
      slotSelect.value = String(bank.selected % 8);
      summary.textContent = `Pattern editor · Bank ${Math.floor(bank.selected / 8) + 1} / Pattern ${bank.selected % 8 + 1}`;
      length.value = String(pattern().length);
      directionSelect.value = pattern().direction ?? 'forward';
      renderSteps();
    }
    function selectPattern() {
      const before = clone(getBank());
      getBank().selected = Number(bankSelect.value) * 8 + Number(slotSelect.value);
      page = 0;
      refresh();
      onChange(true, before);
    }
    bankSelect.addEventListener('change', selectPattern);
    slotSelect.addEventListener('change', selectPattern);
    length.addEventListener('change', () => {
      const before = clone(getBank());
      editable().length = Number(length.value);
      renderSteps();
      onChange(false, before);
    });
    directionSelect.addEventListener('change', () => {
      const before = clone(getBank());
      editable().direction = directionSelect.value;
      onChange(false, before);
    });
    previous.addEventListener('click', () => { page--; renderSteps(); });
    next.addEventListener('click', () => { page++; renderSteps(); });
    element.addEventListener('toggle', onToggle);
    refresh();
    return { element, refresh, updatePlayhead, open() {
      element.open = true;
      element.scrollIntoView({ block: 'nearest' });
      bankSelect.focus({ preventScroll: true });
    } };
  }
});
