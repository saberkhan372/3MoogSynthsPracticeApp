'use strict';

(() => {
  const appData = window.MOOG_APP_DATA;
  const coachApi = window.MOOG_COACH;
  const polyrhythm = window.MOOG_POLYRHYTHM;
  const workletSource = window.MOOG_WORKLET_SOURCE;
  const mother32Patterns = window.MOOG_MOTHER32_PATTERNS;
  const mother32EditorApi = window.MOOG_MOTHER32_EDITOR;
  const recorderApi = window.MOOG_AUDIO_RECORDER;
  const historyApi = window.MOOG_HISTORY;
  const variationsApi = window.MOOG_VARIATIONS;
  const experimentsApi = window.MOOG_EXPERIMENTS;
  const rackToolsApi = window.MOOG_RACK_TOOLS;
  const visualizerApi = window.MOOG_VISUALIZER;
  if (!appData || !coachApi || !polyrhythm || !workletSource || !mother32Patterns || !mother32EditorApi || !recorderApi || !historyApi || !variationsApi || !experimentsApi || !rackToolsApi) {
    document.body.textContent = 'The local runtime bundle is incomplete.';
    return;
  }

  const instrumentOrder = ['dfam', 'mother32', 'subharmonicon'];
  const colors = {
    dfam: '#e45336',
    mother32: '#d6a84b',
    subharmonicon: '#65a7b8'
  };
  const cableColors = [
    '#f5c84b', '#eb6f92', '#62c8ff', '#a7e46e',
    '#bd93f9', '#ff8f5c', '#f4a3d7', '#8ad1c2'
  ];
  const storageKey = 'moog-rack-project-v1';
  const liveInstrumentIds = ['dfam', 'mother32', 'subharmonicon'];
  const liveRackLabel = liveInstrumentIds.map(id => appData.specs[id].name).join(' + ');
  const mother32StepPadIds = [
    'kb.pad[0]', 'kb.pad[2]', 'kb.pad[4]', 'kb.pad[5]',
    'kb.pad[7]', 'kb.pad[9]', 'kb.pad[11]', 'kb.pad[12]'
  ];

  const rack = document.querySelector('#rack');
  const rackShell = document.querySelector('#rackShell');
  const cableLayer = document.querySelector('#cableLayer');
  const statusText = document.querySelector('#statusText');
  const stateSummary = document.querySelector('#stateSummary');
  const audioStatus = document.querySelector('#audioStatus');
  const startAudioButton = document.querySelector('#startAudioBtn');
  const midiButton = document.querySelector('#midiBtn');
  const midiTargetSelect = document.querySelector('#midiTarget');
  const midiChannelSelect = document.querySelector('#midiChannel');
  const importInput = document.querySelector('#importInput');
  const hintCard = document.querySelector('#hintCard');
  const hintTitle = document.querySelector('#hintTitle');
  const hintText = document.querySelector('#hintText');
  const hintWhy = document.querySelector('#hintWhy');
  const hintTypicalGroup = document.querySelector('#hintTypicalGroup');
  const hintTypical = document.querySelector('#hintTypical');
  const hintEvidence = document.querySelector('#hintEvidence');
  const hintEvidenceGroup = document.querySelector('#hintEvidenceGroup');
  const hintSource = document.querySelector('#hintSource');
  const hintDetails = hintWhy.closest('.hint-details');
  const dismissHintButton = document.querySelector('#dismissHintBtn');
  const hintDock = document.querySelector('#hintDock');
  const hintActions = document.querySelector('#hintActions');
  const hintTrace = document.querySelector('#hintTrace');
  const hintFeedback = document.querySelector('#hintFeedback');
  const hintGotItButton = document.querySelector('#hintGotItBtn');
  const hintKnowButton = document.querySelector('#hintKnowBtn');
  const hintMore = document.querySelector('#hintMore');
  const hintMoreSummary = document.querySelector('#hintMoreSummary');
  const hintAlternates = document.querySelector('#hintAlternates');
  const guidanceSelect = document.querySelector('#guidanceSelect');
  const scaffoldSelect = document.querySelector('#scaffoldSelect');
  const coachProgressText = document.querySelector('#coachProgress');
  const resetCoachButton = document.querySelector('#resetCoachBtn');
  const stopRecipeButton = document.querySelector('#stopRecipeBtn');
  const recipeIntro = document.querySelector('#recipeIntro');
  const recipeSteps = document.querySelector('#recipeSteps');
  const recipeList = document.querySelector('#recipeList');
  const recipePathways = document.querySelector('#recipePathways');
  const recipeIntroText = recipeIntro.textContent;
  const repeatHorizonReadout = document.querySelector('#repeatHorizonReadout');
  const subharmonicRatiosReadout = document.querySelector('#subharmonicRatiosReadout');
  const analysisTabs = [...document.querySelectorAll('.analysis-tab')];
  const analysisViewButtons = [...document.querySelectorAll('.analysis-view-btn')];
  const projectMenu = document.querySelector('#projectMenu');
  const scopeCanvas = document.querySelector('#scopeCanvas');
  const spectrumCanvas = document.querySelector('#spectrumCanvas');
  const spectrogramCanvas = document.querySelector('#spectrogramCanvas');
  const analysisReadout = document.querySelector('#analysisReadout');
  const analysisCard = document.querySelector('#analysisCard');
  const analysisStemMeters = document.querySelector('#analysisStemMeters');
  const analysisInsights = document.querySelector('#analysisInsights');
  const traceBtn = document.querySelector('#traceBtn');
  const signalTraceBar = document.querySelector('#signalTraceBar');
  const inspectorPanel = document.querySelector('#inspectorPanel');
  const inspectorBody = document.querySelector('#inspectorBody');
  const inspectorTabs = [...document.querySelectorAll('.inspector-tab[data-inspector-tab]')];
  const soundTabDot = document.querySelector('#soundTabDot');
  const moreTabDot = document.querySelector('#moreTabDot');
  const statusStemPills = document.querySelector('#statusStemPills');
  let lastSeenRecapKey = '';
  const recapSummary = document.querySelector('#recapSummary');
  const recapMeta = document.querySelector('#recapMeta');
  const recapSkills = document.querySelector('#recapSkills');
  const recapNext = document.querySelector('#recapNext');
  const copyRecapBtn = document.querySelector('#copyRecapBtn');
  const refreshRecapBtn = document.querySelector('#refreshRecapBtn');
  const snapshotForm = document.querySelector('#snapshotForm');
  const snapshotNameInput = document.querySelector('#snapshotNameInput');
  const snapshotList = document.querySelector('#snapshotList');
  const snapshotEmpty = document.querySelector('#snapshotEmpty');
  const saveSnapshotMenuBtn = document.querySelector('#saveSnapshotMenuBtn');
  const performanceCard = document.querySelector('#performanceCard');
  const performanceMeterFill = document.querySelector('#performanceMeterFill');
  const performanceMeterReadout = document.querySelector('#performanceMeterReadout');
  const patchAssist = document.querySelector('#patchAssist');
  const patchAssistText = document.querySelector('#patchAssistText');
  const patchAssistNav = document.querySelector('#patchAssistNav');
  const patchAssistLegend = document.querySelector('#patchAssistLegend');
  const patchAssistSuggestions = document.querySelector('#patchAssistSuggestions');
  const hintShowButton = document.querySelector('#hintShowBtn');
  const targetLocator = document.querySelector('#targetLocator');
  const appHeader = document.querySelector('.app-header');
  const cancelPatchButton = document.querySelector('#cancelPatchBtn');
  const undoButton = document.querySelector('#undoBtn');
  const redoButton = document.querySelector('#redoBtn');
  const keepButton = document.querySelector('#keepBtn');
  const returnButton = document.querySelector('#returnBtn');
  const performStrip = document.querySelector('#performStrip');
  const performClockBox = document.querySelector('#performClockBox');
  const performClockGlyph = document.querySelector('#performClockGlyph');
  const performClockText = document.querySelector('#performClockText');
  const performClockSub = document.querySelector('#performClockSub');
  const performBpmText = document.querySelector('#performBpmText');
  const performBpmSub = document.querySelector('#performBpmSub');
  const performHorizonText = document.querySelector('#performHorizonText');
  const performHorizonBar = document.querySelector('#performHorizonBar');
  const performLevelFill = document.querySelector('#performLevelFill');
  const performMutes = document.querySelector('#performMutes');
  const syncResetBtn = document.querySelector('#syncResetBtn');
  const phraseResultant = document.querySelector('#phraseResultant');
  const intentButtons = document.querySelector('#intentButtons');
  const intentScope = document.querySelector('#intentScope');
  const intentLockFields = document.querySelector('#intentLocks');
  const intentIncludeCable = document.querySelector('#intentIncludeCable');
  const intentStatus = document.querySelector('#intentStatus');
  const intentRefreshBtn = document.querySelector('#intentRefreshBtn');
  const intentAudioNote = document.querySelector('#intentAudioNote');
  const intentProposals = document.querySelector('#intentProposals');
  const experimentSelect = document.querySelector('#experimentSelect');
  const experimentIntro = document.querySelector('#experimentIntro');
  const experimentStatus = document.querySelector('#experimentStatus');
  const experimentBlockers = document.querySelector('#experimentBlockers');
  const experimentPredictionField = document.querySelector('#experimentPredictionField');
  const experimentPredictionPrompt = document.querySelector('#experimentPredictionPrompt');
  const experimentPrediction = document.querySelector('#experimentPrediction');
  const experimentInstruction = document.querySelector('#experimentInstruction');
  const experimentStartButton = document.querySelector('#experimentStartBtn');
  const experimentShowButton = document.querySelector('#experimentShowBtn');
  const experimentCompareButton = document.querySelector('#experimentCompareBtn');
  const experimentKeepButton = document.querySelector('#experimentKeepBtn');
  const experimentRestoreButton = document.querySelector('#experimentRestoreBtn');
  const constraintDrawBtn = document.querySelector('#constraintDrawBtn');
  const constraintCard = document.querySelector('#constraintCard');
  const constraintTag = document.querySelector('#constraintTag');
  const constraintText = document.querySelector('#constraintText');
  const constraintNextBtn = document.querySelector('#constraintNextBtn');
  const constraintCloseBtn = document.querySelector('#constraintCloseBtn');
  const earDrillSelect = document.querySelector('#earDrillSelect');
  const earStartBtn = document.querySelector('#earStartBtn');
  const earTargetBtn = document.querySelector('#earTargetBtn');
  const earCheckBtn = document.querySelector('#earCheckBtn');
  const earExitBtn = document.querySelector('#earExitBtn');
  const earFeedback = document.querySelector('#earFeedback');
  const recoveryStartBtn = document.querySelector('#recoveryStartBtn');
  const recoveryAbortBtn = document.querySelector('#recoveryAbortBtn');
  const recoveryFeedback = document.querySelector('#recoveryFeedback');
  const exportPatchSheetBtn = document.querySelector('#exportPatchSheetBtn');
  const copyShareLinkBtn = document.querySelector('#copyShareLinkBtn');
  const roleColorsBtn = document.querySelector('#roleColorsBtn');
  const midiLearnBtn = document.querySelector('#midiLearnBtn');
  const randomComboSelect = document.querySelector('#randomComboSelect');
  const randomScopeSelect = document.querySelector('#randomScopeSelect');
  const randomModeSelect = document.querySelector('#randomModeSelect');
  const randomIntensitySelect = document.querySelector('#randomIntensitySelect');
  const randomLockPitch = document.querySelector('#randomLockPitch');
  const randomLockRhythm = document.querySelector('#randomLockRhythm');
  const randomRollBtn = document.querySelector('#randomRollBtn');
  const randomTraceBtn = document.querySelector('#randomTraceBtn');
  const randomResult = document.querySelector('#randomResult');
  const randomResultTitle = document.querySelector('#randomResultTitle');
  const randomResultWhy = document.querySelector('#randomResultWhy');
  const randomResultTip = document.querySelector('#randomResultTip');
  const visualizerCard = document.querySelector('#visualizerCard');
  const visualizerDetails = document.querySelector('#visualizerDetails');
  const visualizerCanvas = document.querySelector('#visualizerCanvas');
  const visualizerModeSelect = document.querySelector('#visualizerModeSelect');
  const visualizerTrails = document.querySelector('#visualizerTrails');
  const visualizerOverlay = document.querySelector('#visualizerOverlay');
  const visualizerRecordBtn = document.querySelector('#visualizerRecordBtn');
  const visualizerPngBtn = document.querySelector('#visualizerPngBtn');
  const visualizerTheaterBtn = document.querySelector('#visualizerTheaterBtn');
  const visualizerPopoutBtn = document.querySelector('#visualizerPopoutBtn');
  const visualizerStatus = document.querySelector('#visualizerStatus');
  const knobPopover = document.createElement('div');
  knobPopover.id = 'knobValuePopover';
  knobPopover.className = 'knob-popover';
  knobPopover.setAttribute('role', 'tooltip');
  knobPopover.hidden = true;
  // The popover is the only place a pointer user learns how far a drag travels, so it
  // carries the live value, the distance from where the gesture started, and a meter
  // showing how fine the current pointer position has made the knob.
  const knobPopoverValue = document.createElement('span');
  knobPopoverValue.className = 'knob-popover__value';
  const knobPopoverDelta = document.createElement('span');
  knobPopoverDelta.className = 'knob-popover__delta';
  const knobPopoverMeter = document.createElement('span');
  knobPopoverMeter.className = 'knob-popover__meter';
  const knobPopoverMeterFill = document.createElement('span');
  knobPopoverMeterFill.className = 'knob-popover__meter-fill';
  knobPopoverMeter.append(knobPopoverMeterFill);
  const knobPopoverDirection = document.createElement('span');
  knobPopoverDirection.className = 'knob-popover__direction';
  const knobPopoverHint = document.createElement('span');
  knobPopoverHint.className = 'knob-popover__hint';
  knobPopover.append(knobPopoverValue, knobPopoverDelta, knobPopoverDirection, knobPopoverMeter, knobPopoverHint);
  document.body.append(knobPopover);

  // Typed entry is a separate element from the read-only popover because it has to take
  // focus and keystrokes, which a `pointer-events: none` tooltip cannot.
  const knobEditor = document.createElement('form');
  knobEditor.className = 'knob-editor';
  knobEditor.hidden = true;
  const knobEditorLabel = document.createElement('label');
  knobEditorLabel.className = 'knob-editor__label';
  knobEditorLabel.htmlFor = 'knobEditorInput';
  const knobEditorInput = document.createElement('input');
  knobEditorInput.id = 'knobEditorInput';
  knobEditorInput.className = 'knob-editor__input';
  knobEditorInput.type = 'text';
  knobEditorInput.autocomplete = 'off';
  knobEditorInput.spellcheck = false;
  const knobEditorHint = document.createElement('span');
  knobEditorHint.className = 'knob-editor__hint';
  knobEditorHint.id = 'knobEditorHint';
  knobEditorInput.setAttribute('aria-describedby', knobEditorHint.id);
  knobEditor.append(knobEditorLabel, knobEditorInput, knobEditorHint);
  document.body.append(knobEditor);
  const panelHint = document.createElement('div');
  panelHint.className = 'panel-hint';
  panelHint.setAttribute('aria-hidden', 'true');
  panelHint.hidden = true;

  let projectState = clone(appData.defaultState);
  // One session checkpoint for fearless exploration. It deliberately stores panel,
  // cable, and pattern settings rather than live DSP phase or held notes.
  let keptCheckpoint = null;
  let patternEditor = null;
  let patternRestartPending = false;
  let selectedOutput = null;
  let previewInput = null;
  // Input-first patching: an input chosen as the destination, and the output being previewed.
  let selectedInput = null;
  let previewOutput = null;
  let targetGrades = new Map();
  let patchSuggestionsKey = '';
  let locatorEntries = [];
  let locatorSignature = '';
  let cableDrawFrame = 0;
  let jackNameFitWidth = -1;
  let cableResizeObserver = null;
  let audioContext = null;
  let audioTransitionPending = false;
  let audioInstrumentNodes = Object.create(null);
  let audioDestinationGains = Object.create(null);
  let audioCrossConnections = [];
  let audioAnalysisGraph = null;
  let visualizerInstance = null;
  let visualizerAudioDest = null;
  const voiceMixState = {
    dfam: { muted: false, serialBypass: false },
    mother32: { muted: false, serialBypass: false },
    subharmonicon: { muted: false, serialBypass: false }
  };
  let subharmoniconPhase = {
    running: false,
    tickOffset: 0,
    anchorAudioTime: 0,
    lastBpm: 120,
    lastHorizonTicks: 0
  };
  let checkpointRampFrame = 0;
  let lastSpectrogramPhaseFraction = -1;
  let lastScopePeakVolts = 0;
  const SCAFFOLD_STORAGE_KEY = 'moog-rack-scaffold-v1';
  const ROLE_COLORS_STORAGE_KEY = 'moog-rack-role-colors-v1';
  const MIDI_MAP_STORAGE_KEY = 'moog-rack-midi-map-v1';
  let roleColoredCables = (() => {
    try { return window.localStorage?.getItem(ROLE_COLORS_STORAGE_KEY) === 'true'; } catch { return false; }
  })();
  let customMidiMap = (() => {
    try {
      const raw = window.localStorage?.getItem(MIDI_MAP_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch { return {}; }
  })();
  let midiLearnArmed = false;
  let midiLearnTarget = null;
  let snapshotGlideFrame = 0;

  function cableRoleInfo(patch) {
    const ids = `${patch?.from?.jackId ?? ''} ${patch?.to?.jackId ?? ''}`;
    if (/clock|tempo|trigger|gate|run-stop|assign|reset|advance/.test(ids)) {
      return { role: 'Clock / Trigger', color: '#56b4e9' };
    }
    if (/vco-1v-oct|kb-out|pitch|vco-1-cv|vco-2-cv|vco-1-in|vco-2-in|sub-1-in|sub-2-in|seq-1-out|seq-2-out/.test(ids)) {
      return { role: 'Pitch CV', color: '#e2b34e' };
    }
    if (/vca-out|vcf-out|vco-1-out|vco-2-out|vco-saw-out|vco-pulse-out|noise-out|ext-audio/.test(ids)) {
      return { role: 'Audio', color: '#ea755f' };
    }
    return { role: 'Modulation', color: '#8fbd75' };
  }

  function syncRoleColorButton() {
    if (!roleColorsBtn) return;
    roleColorsBtn.setAttribute('aria-pressed', String(roleColoredCables));
    roleColorsBtn.textContent = roleColoredCables ? 'Role-colored cables: On' : 'Role-colored cables: Off';
  }

  function knobClockPosition(normalized) {
    if (!Number.isFinite(normalized)) return '12 o’clock';
    // Maps 0..1 across -150deg (7 o'clock) to +150deg (5 o'clock) in half-hour steps.
    const hoursFromSeven = Math.round(normalized * 20) / 2;
    const totalHalfHours = Math.round((7 + hoursFromSeven) * 2);
    const whole = Math.floor(totalHalfHours / 2);
    const hour12 = ((whole - 1) % 12) + 1;
    const isHalf = totalHalfHours % 2 === 1;
    return isHalf ? `${hour12}:30` : `${hour12} o’clock`;
  }

  function exportPatchSheet() {
    const state = stateForSave();
    const defaults = appData.defaultState;
    const esc = str => String(str).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const instCards = liveInstrumentIds.map(id => {
      const name = appData.specs[id]?.name ?? id;
      const rows = [];
      for (const [paramId, val] of Object.entries(state.instruments[id].parameters)) {
        const defVal = defaults.instruments[id].parameters[paramId];
        if (Math.abs(val - defVal) < 0.01) continue;
        const def = definitionFor(id, paramId);
        const label = def?.name ?? paramId;
        const readout = displayParameterValue(def, val);
        const dial = (def?.kind === 'continuous' || def?.kind === 'knob') ? knobClockPosition(val) : readout;
        rows.push(`<tr><td>${esc(label)}</td><td><strong>${esc(dial)}</strong></td><td>${esc(readout)}</td></tr>`);
      }
      const muteNote = voiceMixState[id]?.muted
        ? ' (Muted)'
        : (voiceMixState[id]?.serialBypass && isSerialPatched(id) ? ' (Serial only — unplug rear 1/4" out)' : '');
      return `<section class="inst"><h2>${esc(name)}${esc(muteNote)}</h2>${
        rows.length
          ? `<table><thead><tr><th>Control</th><th>Hardware dial</th><th>Approx.</th></tr></thead><tbody>${rows.join('')}</tbody></table>`
          : '<p class="muted">All controls at default positions.</p>'
      }</section>`;
    }).join('');

    const cableRows = (state.patches ?? []).map((p, idx) => {
      const role = cableRoleInfo(p);
      return `<tr><td>${idx + 1}</td><td><span class="dot" style="background:${role.color}"></span>${esc(role.role)}</td><td>${esc(endpointDisplayName(p.from))}</td><td>→</td><td>${esc(endpointDisplayName(p.to))}</td></tr>`;
    }).join('');

    const rigChecks = [
      'Warm up analog oscillators 20 min before live tuning.',
      'Check Mother-32 Tempo LED: red = internal clock, green = external clock.'
    ];
    if ((state.patches ?? []).some(p => p.from.instrumentId === 'mother32' && p.from.jackId === 'assign-out')) {
      rigChecks.unshift('Confirm Mother-32 Setup Page 1: ASSIGN = Sequencer Clock (v2.0 default).');
    }
    if (liveInstrumentIds.some(id => isSerialPatched(id))) {
      rigChecks.unshift('Serial audio patched (VCA → EXT AUDIO): unplug the source synth’s rear 1/4" output for pure serial filtering.');
    }
    if (subharmoniconRhythms().some(r => r.seq1 || r.seq2)) {
      rigChecks.push('Watch Subharmonicon 6-source mixer headroom so the ladder filter stays controlled.');
    }

    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Moog Three-Tier Hardware Patch Sheet</title><style>
      body{font-family:system-ui,-apple-system,sans-serif;max-width:960px;margin:24px auto;padding:0 16px;color:#181816;line-height:1.4}
      h1{margin:0 0 4px;font-size:20px} .meta{color:#555;font-size:12px;margin:0 0 16px}
      .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:18px}
      .inst{border:1px solid #bbb;border-radius:6px;padding:10px} h2{margin:0 0 8px;font-size:14px;text-transform:uppercase;letter-spacing:.06em}
      table{width:100%;border-collapse:collapse;font-size:12px} th,td{text-align:left;padding:3px 5px;border-bottom:1px solid #e5e5e0}
      .dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;vertical-align:middle}
      .muted{color:#666;font-size:12px} ul{margin:6px 0 0;padding-left:18px;font-size:12px}
      @media print{body{margin:8mm}.no-print{display:none}}
    </style></head><body>
      <h1>Moog Three-Tier Hardware Patch Sheet</h1>
      <p class="meta">Exported ${esc(new Date().toLocaleString())} · ${(state.patches ?? []).length} cable(s) · Mother-32 Pattern ${(state.instruments.mother32.patternBank?.selected ?? 0) + 1} · <button class="no-print" onclick="window.print()">Print</button></p>
      <h2>Patch Cables</h2>
      ${cableRows ? `<table><thead><tr><th>#</th><th>Signal role</th><th>Output</th><th></th><th>Input</th></tr></thead><tbody>${cableRows}</tbody></table>` : '<p class="muted">No patch cables connected.</p>'}
      <h2 style="margin-top:16px">Non-Default Panel Controls</h2>
      <div class="grid">${instCards}</div>
      <h2>Pre-Gig Hardware Checklist</h2>
      <ul>${rigChecks.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
    </body></html>`;

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'moog-3tier-patch-sheet.html';
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatus('Exported printable 3-tier hardware patch sheet (HTML).', 'success');
  }

  function encodePatchToHash() {
    const state = stateForSave();
    const defaults = appData.defaultState;
    const delta = {};
    for (const id of liveInstrumentIds) {
      const changed = {};
      for (const [k, v] of Object.entries(state.instruments[id].parameters)) {
        if (Math.abs(v - defaults.instruments[id].parameters[k]) >= 0.005) {
          changed[k] = Number(v.toFixed(4));
        }
      }
      if (Object.keys(changed).length) delta[id] = changed;
    }
    const compact = {
      v: 1,
      d: delta,
      p: (state.patches ?? []).map(c => [c.from.instrumentId, c.from.jackId, c.to.instrumentId, c.to.jackId]),
      m: state.instruments.mother32.patternBank?.selected ?? 0
    };
    const json = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  async function copyShareLink() {
    try {
      const encoded = encodePatchToHash();
      const base = location.href.split('#')[0];
      const url = `${base}#patch=${encoded}`;
      try { history.replaceState(null, '', `#patch=${encoded}`); } catch {}
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setStatus('Copied shareable patch link (#patch=...) to clipboard.', 'success');
      } else {
        setStatus('Updated page URL with shareable #patch= link.', 'success');
      }
    } catch (error) {
      setStatus(`Could not create share link: ${error.message}`, 'warning');
    }
  }

  function tryLoadPatchFromUrlHash() {
    const hash = location.hash || '';
    const match = /^#patch=([A-Za-z0-9_-]+)$/.exec(hash);
    if (!match) return false;
    try {
      const b64 = match[1].replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b64);
      const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
      const compact = JSON.parse(new TextDecoder().decode(bytes));
      if (!compact || compact.v !== 1) return false;
      const next = clone(appData.defaultState);
      for (const id of liveInstrumentIds) {
        for (const [k, v] of Object.entries(compact.d?.[id] ?? {})) {
          if (Object.hasOwn(next.instruments[id].parameters, k) && Number.isFinite(v)) {
            next.instruments[id].parameters[k] = v;
          }
        }
      }
      if (Number.isInteger(compact.m) && next.instruments.mother32.patternBank) {
        next.instruments.mother32.patternBank.selected = Math.max(0, Math.min(63, compact.m));
      }
      next.patches = (compact.p ?? []).map((entry, idx) => ({
        id: `share-${idx + 1}`,
        from: { instrumentId: entry[0], jackId: entry[1] },
        to: { instrumentId: entry[2], jackId: entry[3] },
        colorIndex: idx
      }));
      const validated = normalizeImportedState(next);
      applyState(validated.state, 'Loaded shared patch from URL link.', { clearHistory: true });
      return true;
    } catch {
      return false;
    }
  }

  function glideToSnapshot(snapshotId) {
    if (activeKnobDrag) {
      setStatus('Release the knob before gliding to a snapshot.', 'warning');
      return;
    }
    const entry = readSnapshots().find(item => item.id === snapshotId);
    if (!entry?.state) return;
    let validated;
    try {
      validated = normalizeImportedState(clone(entry.state));
    } catch (error) {
      setStatus(`Could not glide to snapshot: ${error.message}`, 'error');
      return;
    }
    const before = stateForSave();
    const after = validated.state;
    const samePatches = JSON.stringify(before.patches) === JSON.stringify(after.patches);
    if (!samePatches || audioContext?.state !== 'running') {
      loadSavedSnapshot(snapshotId);
      return;
    }
    if (snapshotGlideFrame) cancelAnimationFrame(snapshotGlideFrame);
    const changes = [];
    for (const id of liveInstrumentIds) {
      for (const [paramId, targetVal] of Object.entries(after.instruments[id].parameters)) {
        const def = definitionFor(id, paramId);
        const curVal = projectState.instruments[id].parameters[paramId];
        if (!Number.isFinite(curVal) || !Number.isFinite(targetVal) || Math.abs(curVal - targetVal) < 1e-4) continue;
        if (def?.kind === 'continuous' || def?.kind === 'knob') {
          changes.push({ id, paramId, from: curVal, to: targetVal });
        } else {
          writeParameterById(id, paramId, targetVal);
        }
      }
    }
    if (!changes.length) {
      loadSavedSnapshot(snapshotId);
      return;
    }
    const startMs = performance.now();
    const durationMs = 1400;
    editHistory = historyApi.record(editHistory, {
      kind: 'project', label: `Glide to snapshot: ${entry.name}`, before, after, at: startMs
    });
    syncHistoryControls();
    setStatus(`Gliding smoothly to "${entry.name}"…`, 'success');
    const step = now => {
      const t = Math.min(1, (now - startMs) / durationMs);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      for (const item of changes) {
        writeParameterById(item.id, item.paramId, item.from + (item.to - item.from) * eased);
      }
      if (t < 1) {
        snapshotGlideFrame = requestAnimationFrame(step);
      } else {
        snapshotGlideFrame = 0;
        setStatus(`Arrived at snapshot "${entry.name}".`, 'success');
        renderSessionRecap();
      }
    };
    snapshotGlideFrame = requestAnimationFrame(step);
  }

  let scaffoldLevel = (() => {
    try {
      const saved = window.localStorage?.getItem(SCAFFOLD_STORAGE_KEY);
      if (saved === 'full' || saved === 'subtle' || saved === 'hardware') return saved;
    } catch {}
    return 'full';
  })();

  function setScaffoldLevel(level) {
    const valid = level === 'subtle' || level === 'hardware' ? level : 'full';
    scaffoldLevel = valid;
    document.body.dataset.scaffold = valid;
    if (scaffoldSelect) scaffoldSelect.value = valid;
    try { window.localStorage?.setItem(SCAFFOLD_STORAGE_KEY, valid); } catch {}
    scheduleCableDraw();
  }

  function autoFocusAnalysisForParameter(parameterId) {
    if (!analysisCard || !parameterId) return;
    let view = 'spectrum';
    if (/decay|attack|sustain|vca|lfo|eg|glide|pulse-width/i.test(parameterId)) view = 'scope';
    else if (/rhythm|tempo|seq|swing/i.test(parameterId)) view = 'spectrogram';
    analysisCard.dataset.autoView = view;
  }
  let midiAccess = null;
  let midiConnected = false;
  let lastMidiPortamentoTime = 0.5;
  let midiClockLastMs = null;
  let midiClockIntervals = [];
  let midiClockTickCount = 0;
  const audioRecorder = recorderApi.create({
    element: document.querySelector('#audioRecorder'),
    ensureAudio: async () => {
      if (audioTransitionPending) throw new Error('An audio transition is in progress. Try Record again.');
      if (audioContext?.state !== 'running') await toggleAudio();
    },
    getAudio: () => ({ context: audioContext, gains: audioDestinationGains }),
    getSnapshot: () => stateForSave(),
    validateSnapshot: snapshot => normalizeImportedState(snapshot).state,
    describeState: describeStateForLog,
    onRecallMarker: (marker, take) => recallMarkerSettings(marker, take)
  });
  let selectedAnalysisSource = 'mix';
  let lastAnalysisFrameMs = 0;
  let lastStemAnalysisMs = 0;
  let lastMeterFrameMs = 0;
  let meterClipUntilMs = 0;
  let lastSpectrogramFrameMs = 0;
  let spectrogramColumnRemainder = 0;
  let traceMode = false;
  let hoveredTraceJack = null;
  let hoveredTracePatchId = null;
  let lastAnalysisInsightsKey = '';
  const makeStemTelemetry = () => ({
    rmsDb: -96,
    smoothRmsDb: -96,
    peakDb: -96,
    lowBandRatio: 0,
    active: false,
    lastActiveAtMs: 0,
    runningSinceMs: 0
  });
  const liveAudioSnapshot = {
    updatedAt: 0,
    stems: {
      dfam: makeStemTelemetry(),
      mother32: makeStemTelemetry(),
      subharmonicon: makeStemTelemetry()
    }
  };
  let spectrumPeakDb = null;
  let spectrumPeakUntilMs = null;
  const audioBlockSizes = { dfam: 128, mother32: 128, subharmonicon: 128 };
  const audioReadyInstruments = new Set();
  const activeSubharmoniconHolds = new Map();
  const activeKeyboardPads = new Map();
  const coachActionHistory = [];
  // One set of display names for everything that talks about the rack in words.
  const jackNamesById = Object.fromEntries(instrumentOrder.flatMap(instrumentId => (
    appData.specs[instrumentId].patchbay.jacks.map(jack => {
      const sources = appData.specs[instrumentId].internalSources ?? [];
      const sourceLabel = sourceId => sources.find(source => source.id === sourceId)?.desc;
      return [`${instrumentId}:${jack.id}`, {
        name: jack.name,
        dir: jack.dir,
        normalledFrom: jack.normalledFrom,
        normalledFromLabel: sourceLabel(jack.normalledFrom),
        normalCondition: jack.normalCondition,
        normalConditionLabel: sourceLabel(jack.normalCondition),
        breaksNormal: jack.breaksNormal,
        breaksNormalLabel: sourceLabel(jack.breaksNormal),
        signal: jack.signal,
        replacesLabel: sourceLabel(jack.replaces)
      }];
    })
  )));
  const instrumentNamesById = Object.fromEntries(
    instrumentOrder.map(id => [id, appData.specs[id].name])
  );
  const controlNamesById = Object.fromEntries(instrumentOrder.flatMap(instrumentId => (
    parameterDefinitions(appData.specs[instrumentId]).map(definition => [
      `${instrumentId}:${definition.id}`,
      { name: definition.name, sectionId: definition.sectionId }
    ])
  )));
  const coachEngine = coachApi.createCoachEngine({
    patchIdeas: appData.patchIdeas,
    coachCues: appData.coachCues,
    jackNames: jackNamesById,
    concepts: appData.concepts,
    rackRecipes: appData.rackRecipes,
    instrumentNames: instrumentNamesById,
    controlNames: controlNamesById
  });
  // Musical intentions. The engine proposes; applying belongs here, as one undoable
  // transaction, and only when the player asks for it.
  const variationEngine = variationsApi.createVariations({
    catalog: appData.intentions,
    manifests: appData.manifests,
    jackNames: jackNamesById,
    instrumentNames: instrumentNamesById,
    controlNames: controlNamesById,
    // Proposals are read before they are accepted, so they show panel values, not the
    // normalized numbers the engine works in.
    format: (instrumentId, parameterId, value) => {
      const definition = definitionFor(instrumentId, parameterId);
      return definition ? displayParameterValue(definition, value) : null;
    }
  });
  const experimentEngine = experimentsApi.createExperiments(appData.experiments);
  experimentSelect.replaceChildren(...experimentEngine.experiments.map(experiment =>
    new Option(experiment.title, experiment.id)));
  // Coaching progress belongs to the learner, not the patch: its own storage key, never
  // part of project save/export, and an in-memory fallback when storage is unavailable.
  const coachProgressKey = 'moog-coach-progress-v1';
  const coachTransport = Object.create(null);
  let coachProgressMemory = null;
  let coachProgressSignature = '';
  let coachSessionModel = coachApi.createSessionModel();
  coachSessionModel = restoreCoachProgress();
  let activeKnobDrag = null;
  let activeKnobEditor = null;
  // Reversible edits: control values and the cable list. Session-only by design, so it
  // is never written into a save. Applying an entry must not record a new one.
  let editHistory = historyApi.createHistory();
  let applyingHistory = false;
  // The last set of variation proposals, the intention that produced them, and the seed
  // they were drawn with. Any edit to the rack clears them: a proposal describes the
  // settings it was drawn against, and applying a stale one would move the wrong knobs.
  let variationOffer = null;
  let variationSeed = 1;
  const variationLocks = new Set();
  let guidedProposal = null;
  let auditionState = null;
  // An experiment baseline is independent of the player's manual checkpoint. It lasts
  // until the task is kept, restored, or abandoned, including through unrelated edits.
  let activeExperiment = null;
  let experimentSetupBlockers = [];
  let activeRecipeSteps = [];
  let activeCoachCue = null;
  let patchIdCounter = 0;
  const signalFlowApi = window.MOOG_SIGNAL_FLOW;
  const signalFlowModel = signalFlowApi && appData.signalFlow
    ? signalFlowApi.createSignalFlow({ specs: appData.specs, signalFlow: appData.signalFlow })
    : null;
  // Constructed without drawing; drawCables() renders it once the rack exists.
  const wiringView = signalFlowApi && signalFlowModel
    ? signalFlowApi.createWiringView({
      flow: signalFlowModel,
      rack,
      button: document.querySelector('#wiringBtn'),
      jackAnchor: (endpoint, bounds) => cableAnchor(endpoint, bounds),
      requestDraw: () => scheduleCableDraw(),
      getState: () => projectState
    })
    : null;

  function clone(value) {
    return typeof structuredClone === 'function'
      ? structuredClone(value)
      : JSON.parse(JSON.stringify(value));
  }

  function assertRuntimeContract() {
    if (appData.dataVersion !== 1) throw new Error('Unsupported local data bundle.');
    if (typeof polyrhythm.repeatHorizon !== 'function' ||
      typeof polyrhythm.repeatSeconds !== 'function') {
      throw new Error('The Subharmonicon polyrhythm helper is incomplete.');
    }
    if (!appData.calibrationManifest || appData.calibrationManifest.slotCount !== 43 ||
      appData.calibrationManifest.slots.some(slot => (
        slot.status !== 'measurement-needed' || Object.keys(slot.values).length !== 0
      ))) {
      throw new Error('Calibration contract is incomplete or contains unverified values.');
    }
    if (appData.patchIdeas?.schemaVersion !== 2 ||
      !Array.isArray(appData.patchIdeas.ideas) || !appData.patchIdeas.ideas.length) {
      throw new Error('The source-grounded patch-idea catalog is incomplete.');
    }
    if (appData.coachCues?.schemaVersion !== 2 ||
      !Array.isArray(appData.coachCues.cues) || !appData.coachCues.cues.length) {
      throw new Error('The coaching-cue catalog is incomplete.');
    }
    if (appData.experiments?.schemaVersion !== 1 ||
      !Array.isArray(appData.experiments.experiments) || !appData.experiments.experiments.length) {
      throw new Error('The listening-experiment catalog is incomplete.');
    }
    for (const instrumentId of instrumentOrder) {
      const spec = appData.specs[instrumentId];
      const manifest = appData.manifests[instrumentId];
      const state = appData.defaultState.instruments[instrumentId];
      if (!spec || spec.patchbay.jacks.length !== spec.patchbay.total) {
        throw new Error(`${instrumentId} patchbay data is incomplete.`);
      }
      if (!manifest || manifest.parameters.length !== manifest.parameterCount) {
        throw new Error(`${instrumentId} parameter manifest is incomplete.`);
      }
      const definitions = parameterDefinitions(spec);
      const definitionIds = new Set(definitions.map(control => control.id));
      if (definitionIds.size !== manifest.parameterCount ||
        manifest.parameters.some(parameter => !definitionIds.has(parameter.id))) {
        throw new Error(`${instrumentId} panel controls do not match the parameter manifest.`);
      }
      if (appData.defaultState.parameterTables[instrumentId] !== manifest.parameterHash ||
        Object.keys(state?.parameters ?? {}).length !== manifest.parameterCount) {
        throw new Error(`${instrumentId} default state does not match its manifest.`);
      }
    }
  }

  function setStatus(message, tone = 'normal') {
    statusText.textContent = message;
    statusText.dataset.tone = tone;
    if (audioRecorder.recording && (tone === 'warning' || tone === 'error')) {
      audioRecorder.noteActivity({ kind: 'status', tone, text: String(message) });
    }
  }

  function allParametersCount() {
    return instrumentOrder.reduce((total, id) => (
      total + appData.manifests[id].parameterCount
    ), 0);
  }

  function endpointKey(endpoint) {
    return `${endpoint.instrumentId}/${endpoint.jackId}`;
  }

  function jackFor(endpoint) {
    const spec = appData.specs[endpoint?.instrumentId];
    return spec?.patchbay.jacks.find(jack => jack.id === endpoint?.jackId) ?? null;
  }

  function physicalJackIds(instrumentId, direction) {
    return appData.specs[instrumentId].patchbay.jacks
      .filter(jack => jack.dir === direction)
      .sort((left, right) => left.row - right.row || left.col - right.col)
      .map(jack => jack.id);
  }

  function describeJack(spec, jack) {
    const voltage = Array.isArray(jack.range)
      ? `${jack.range[0]}…${jack.range[1]} V`
      : jack.rangeNote ?? 'range not published';
    const routing = jack.breaksNormal
      ? ` Breaks ${jack.breaksNormal}.`
      : jack.replaces
        ? ` Replaces ${jack.replaces}.`
        : '';
    return `${spec.name} ${jack.name}; ${jack.dir === 'out' ? 'output' : 'input'}; ${voltage}.${routing}`;
  }

  function endpointsMatch(left, right) {
    return left?.instrumentId === right?.instrumentId && left?.jackId === right?.jackId;
  }

  function endpointLabel(endpoint) {
    const spec = appData.specs[endpoint?.instrumentId];
    const jack = jackFor(endpoint);
    return spec && jack ? `${spec.name} ${jack.name}` : 'patch jack';
  }

  function clearHintTargets() {
    for (const element of rack.querySelectorAll('.control--hint-target, .jack--hint-target')) {
      element.classList.remove('control--hint-target', 'jack--hint-target');
    }
    panelHint.hidden = true;
    panelHint.remove();
  }

  function showPanelHint(target, message) {
    const faceplate = target?.closest('.instrument__faceplate');
    if (!faceplate || projectState.ui?.mode === 'perform') return;
    const faceplateBounds = faceplate.getBoundingClientRect();
    const targetBounds = target.getBoundingClientRect();
    const x = (targetBounds.left + targetBounds.width / 2 - faceplateBounds.left) /
      faceplateBounds.width;
    const top = (targetBounds.top - faceplateBounds.top) / faceplateBounds.height;
    const bottom = (targetBounds.bottom - faceplateBounds.top) / faceplateBounds.height;
    panelHint.textContent = message;
    const patchbay = target.closest('.patchbay');
    if (patchbay) {
      // Jacks sit in a dense grid: anchor the note just outside the patchbay's left edge,
      // level with the jack, so no jack or label in the grid is covered.
      const patchbayLeft = (patchbay.getBoundingClientRect().left - faceplateBounds.left) /
        faceplateBounds.width;
      const middle = (top + bottom) / 2;
      panelHint.dataset.side = 'left';
      panelHint.style.left = `${patchbayLeft * 100}%`;
      panelHint.style.top = `${Math.max(0.06, Math.min(0.94, middle)) * 100}%`;
    } else {
      // Controls: sit beside the target's top or bottom edge, never over it.
      const above = top > 0.22;
      panelHint.dataset.side = above ? 'above' : 'below';
      panelHint.style.left = `${Math.max(0.12, Math.min(0.88, x)) * 100}%`;
      panelHint.style.top = `${(above ? top : bottom) * 100}%`;
    }
    faceplate.append(panelHint);
    panelHint.hidden = false;
  }

  function coachTargetElement(target) {
    if (target.kind === 'jack') return jackElement({
      instrumentId: target.instrumentId,
      jackId: target.targetId
    });
    return rack.querySelector(
      `.control[data-instrument-id="${target.instrumentId}"][data-parameter-id="${target.targetId}"]`
    );
  }

  function presentCoachCue(cue) {
    if (!cue || (projectState.ui?.mode === 'perform' && cue.kind !== 'warning')) return;
    clearHintTargets();
    activeCoachCue = cue;
    hintCard.classList.toggle('card--warning', cue.kind === 'warning');
    hintCard.setAttribute('aria-live', cue.kind === 'warning' ? 'assertive' : 'polite');
    hintTitle.textContent = cue.title;
    hintText.textContent = cue.body;
    hintWhy.textContent = cue.rationale;
    const conceptList = appData.concepts?.concepts ?? [];
    const directConceptId = cue.progress?.conceptId ?? cue.concept ?? null;
    let conceptRecord = directConceptId
      ? conceptList.find(item => item.id === directConceptId)
      : null;
    if (!conceptRecord && cue.targets?.length) {
      for (const target of cue.targets) {
        conceptRecord = conceptList.find(item => (
          target.kind === 'jack'
            ? (item.jacks ?? []).some(j => j.instrumentId === target.instrumentId && j.jackId === target.targetId)
            : (item.controls ?? []).some(c => c.instrumentId === target.instrumentId && c.targetId === target.targetId)
        ));
        if (conceptRecord) break;
      }
    }
    if (hintTypicalGroup && hintTypical) {
      const typicalText = conceptRecord?.typical || '';
      hintTypical.textContent = typicalText;
      hintTypicalGroup.hidden = !typicalText;
    }
    hintEvidence.textContent = cue.evidenceQuote;
    hintSource.textContent = cue.evidenceLabel;
    hintEvidenceGroup.hidden = !cue.evidenceQuote;
    hintDetails.hidden = !cue.rationale && !cue.evidenceQuote && !(conceptRecord?.typical);
    let firstTarget = null;
    for (const target of cue.targets ?? []) {
      const element = coachTargetElement(target);
      element?.classList.add(target.kind === 'jack'
        ? 'jack--hint-target'
        : 'control--hint-target');
      firstTarget ??= element;
    }
    if (firstTarget && cue.panelMessage) showPanelHint(firstTarget, cue.panelMessage);
    // When the hint floats over the rack (narrow layouts), keep it on the side away from
    // the control it is pointing at.
    const targetBounds = firstTarget?.getBoundingClientRect();
    hintDock.dataset.side = targetBounds && targetBounds.left + targetBounds.width / 2 > innerWidth / 2
      ? 'left'
      : 'right';
    hintCard.hidden = false;
    const locatable = (cue.targets ?? []).map(coachTargetElement).filter(Boolean);
    hintShowButton.hidden = !locatable.length;
    hintShowButton.textContent = new Set((cue.targets ?? []).map(target => target.instrumentId)).size > 1
      ? 'Show both ends'
      : 'Show on panel';
    scheduleCableDraw();
    hintTrace.textContent = cue.trace?.length ? `Why this: ${cue.trace.join('; ')}.` : '';
    hintTrace.hidden = !cue.trace?.length;
    const instructional = !['warning', 'event', 'instruction', 'recipe'].includes(cue.kind);
    hintFeedback.hidden = !instructional;
    hintGotItButton.hidden = !cue.concept;
    hintKnowButton.hidden = !cue.concept;
  }

  function clearCoachPresentation() {
    activeCoachCue = null;
    hintCard.hidden = true;
    hintActions.hidden = true;
    hintCard.classList.remove('card--warning');
    clearHintTargets();
    scheduleCableDraw();
  }

  // Controls whose seconds or hertz the coach compares with the rack's measured timing.
  const coachPlainControls = [
    ['mother32', 'eg.attack'], ['mother32', 'lfo.lfo-rate'],
    ['subharmonicon', 'vca.vca-attack'], ['subharmonicon', 'vca.vca-decay'],
    ['subharmonicon', 'vcf.vcf-attack'], ['subharmonicon', 'vcf.vcf-decay']
  ];

  function coachPlainValues() {
    const values = {};
    for (const [instrumentId, targetId] of coachPlainControls) {
      const definition = definitionFor(instrumentId, targetId);
      const value = projectState.instruments[instrumentId]?.parameters?.[targetId];
      const plain = definition && Number.isFinite(value) ? normalizedToPlainValue(definition, value) : null;
      if (Number.isFinite(plain)) values[`${instrumentId}:${targetId}`] = { value: plain, unit: definition.plain?.unit };
    }
    return values;
  }

  // Seconds between note starts, from the worklets' step reports (about every 50 ms). It is
  // measured rather than derived from tempo knobs, so it holds whatever clocks the synth.
  function nextStepTiming(previous, data) {
    const position = JSON.stringify(data.currentSteps ?? data.currentStep);
    if (!data.running) return { position, stepAt: null, intervals: [], stepSeconds: null };
    const now = audioContext?.currentTime ?? 0;
    const intervals = previous?.running ? [...(previous.intervals ?? [])] : [];
    let stepAt = previous?.running ? previous.stepAt ?? null : null;
    if (position !== previous?.position) {
      if (stepAt !== null && now - stepAt > 0.02) intervals.push(now - stepAt);
      stepAt = now;
    }
    const recent = intervals.slice(-5);
    const sorted = [...recent].sort((a, b) => a - b);
    // Above ~10 steps per second several steps share one report, so use the reported rate.
    const stepSeconds = data.reason === 'clock' && data.observedStepRateHz > 10
      ? 1 / data.observedStepRateHz
      : sorted.length >= 2 ? sorted[Math.floor(sorted.length / 2)] : previous?.stepSeconds ?? null;
    return { position, stepAt, intervals: recent, stepSeconds };
  }

  function coachRackState() {
    return {
      patches: projectState.patches,
      instruments: projectState.instruments,
      audio: audioContext ? audioContext.state : 'idle',
      transport: coachTransport,
      heldKeys: activeKeyboardPads.size > 0,
      plainValues: coachPlainValues()
    };
  }

  function restoreCoachProgress() {
    let stored = coachProgressMemory;
    try {
      stored = JSON.parse(localStorage.getItem(coachProgressKey) ?? 'null');
    } catch {
      stored = coachProgressMemory;
    }
    const model = coachEngine.importProgress(stored);
    coachProgressSignature = JSON.stringify(coachApi.exportProgress(model));
    return model;
  }

  function openCardDisclosure(card) {
    const disclosure = card?.querySelector('details.card__disclosure');
    if (disclosure) disclosure.open = true;
  }

  function renderRecipeCard() {
    const progress = coachEngine.recipeProgress(coachSessionModel, coachRackState());
    activeRecipeSteps = progress?.steps ? [...progress.steps] : [];
    if (progress) openCardDisclosure(document.querySelector('#recipeCard'));
    stopRecipeButton.hidden = !progress;
    recipeIntro.textContent = progress
      ? `${progress.title}: ${progress.doneCount} of ${progress.total} steps in place.`
      : recipeIntroText;
    recipeSteps.hidden = !progress;
    recipeSteps.replaceChildren(...activeRecipeSteps.map((step, index) => {
      const item = document.createElement('li');
      const label = document.createElement('span');
      label.textContent = step.panel;
      item.append(label);
      item.title = step.text;
      if (step.done) item.className = 'recipe-step--done';
      else if (step.current) item.className = 'recipe-step--current';
      if (step.current) item.setAttribute('aria-current', 'step');
      if (!step.done && (step.needsAudio || step.targets?.length)) {
        const show = document.createElement('button');
        show.type = 'button';
        show.className = 'recipe-step__show';
        show.dataset.stepIndex = String(index);
        show.textContent = step.needsAudio ? 'Show Start Audio' : 'Show on panel';
        item.append(document.createTextNode(' '), show);
      }
      return item;
    }));
    recipeList.hidden = Boolean(progress);
    recipeList.replaceChildren(...coachEngine.listRecipes(coachSessionModel).map(recipe => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'recipe-option';
      button.dataset.recipeId = recipe.id;
      button.dataset.completed = String(recipe.completed);
      const title = document.createElement('strong');
      title.textContent = recipe.title;
      const summary = document.createElement('span');
      summary.textContent = `${recipe.summary} ${recipe.stepCount} steps.`;
      button.append(title, summary);
      return button;
    }));
    refreshMoreTabBadge();
    // Completed pathways and the ways to build on them (docs/design/10).
    const pathways = coachEngine.pathwaySummary(coachSessionModel, coachRackState());
    recipePathways.hidden = !pathways.length;
    recipePathways.replaceChildren(...pathways.flatMap(pathway => {
      const heading = document.createElement('h3');
      heading.textContent = `On your rack: ${pathway.title} ✓`;
      const recovery = document.createElement('p');
      recovery.className = 'fine-print';
      recovery.textContent = [
        pathway.listeningPrompt ? `Listen: ${pathway.listeningPrompt}` : '',
        pathway.recovery || 'Before branching, choose Keep this sound. Undo backs out one change; Return restores the checkpoint.'
      ].filter(Boolean).join(' ');
      return [heading, recovery, ...pathway.buildOn.map(item => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.buildOn = `${pathway.id}|${item.id}`;
        button.dataset.done = String(item.done);
        button.disabled = item.done || !item.available;
        button.title = item.done || item.available ? '' : 'Its input is already used by another cable.';
        button.textContent = item.done ? `Built: ${item.title}` : `Build on it: ${item.title}`;
        button.setAttribute('aria-description', [item.result, item.listeningPrompt].filter(Boolean).join(' '));
        return button;
      }), ...(activeCoachCue?.id?.includes(pathway.id) ? [(() => {
        const note = document.createElement('p');
        note.className = 'recipe-pathways__active';
        note.textContent = `${activeCoachCue.title}: ${activeCoachCue.body}`;
        return note;
      })()] : [])];
    }));
  }

  function persistCoachProgress() {
    renderRecipeCard();
    const summary = coachEngine.summarizeProgress(coachSessionModel);
    // Say what actually happened. Showing an explanation is not the learner exploring
    // anything, so exposure and action are reported as the separate things they are.
    const parts = [`${summary.tried} of ${summary.total} concepts tried`];
    if (summary.introduced > summary.tried) parts.push(`${summary.introduced} explained`);
    if (summary.heard > 0) parts.push(`${summary.heard} heard`);
    if (summary.known > 0) parts.push(`${summary.known} marked known`);
    coachProgressText.textContent = parts.join(' · ');
    guidanceSelect.value = coachSessionModel.guidanceLevel;
    const progress = coachApi.exportProgress(coachSessionModel);
    const signature = JSON.stringify(progress);
    if (signature === coachProgressSignature) return;
    coachProgressSignature = signature;
    coachProgressMemory = progress;
    try {
      localStorage.setItem(coachProgressKey, signature);
    } catch {
      // Storage can be unavailable; progress then lasts for this session only.
    }
  }

  function renderCoachAlternates() {
    const perform = projectState.ui?.mode === 'perform';
    const alternates = activeCoachCue && !perform ? coachSessionModel.alternates : [];
    hintAlternates.replaceChildren(...alternates.map(cue => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'hint-alternate';
      button.dataset.cueId = cue.id;
      const title = document.createElement('strong');
      title.textContent = cue.title;
      const body = document.createElement('span');
      body.textContent = cue.body;
      button.append(title, body);
      item.append(button);
      return item;
    }));
    hintMore.hidden = alternates.length === 0;
    hintMoreSummary.textContent = `More ideas (${alternates.length})`;
    hintActions.hidden = perform || !activeCoachCue ||
      (hintTrace.hidden && hintFeedback.hidden && alternates.length === 0);
  }

  function applyCoachOutcome(outcome) {
    coachSessionModel = outcome.sessionModel;
    if (outcome.cue) presentCoachCue(outcome.cue);
    else clearCoachPresentation();
    renderCoachAlternates();
    persistCoachProgress();
  }

  // Feedback, tray promotion, guidance, and reset act on the coach itself, so they bypass
  // the semantic action history.
  function activityFromAction(action) {
    const mode = action.mode ?? projectState.ui?.mode ?? 'practice';
    if (action.type === 'output-selected' || action.type === 'input-selected') {
      return {
        kind: 'patch-ui',
        type: action.type,
        instrumentId: action.instrumentId,
        targetId: action.targetId,
        text: `${action.type === 'output-selected' ? 'Selected output' : 'Selected input'} ${endpointLabel(action.endpoint)}`
      };
    }
    if (action.type === 'intent') {
      return {
        kind: 'intent',
        intentId: action.intentId,
        scope: action.scope,
        offered: action.offered,
        text: `Requested intention "${action.intentId}" (scope: ${action.scope}, ${action.offered} offered)`
      };
    }
    if (action.type.startsWith('experiment-')) {
      return {
        kind: 'experiment',
        type: action.type,
        experimentId: action.experimentId ?? null,
        view: action.view ?? null,
        prediction: action.prediction ?? null,
        text: `${action.type}${action.experimentId ? ` (${action.experimentId})` : ''}${action.view ? ` · ${action.view}` : ''}${action.prediction ? ` · ${action.prediction}` : ''}`
      };
    }
    if (action.type === 'practice-mode' || action.type === 'perform-mode') {
      return { kind: 'mode', mode, text: `Switched to ${mode} mode` };
    }
    if (action.type === 'analysis-source') {
      return { kind: 'analysis', source: action.sourceName, text: `Analysis source: ${action.sourceName}` };
    }
    if (action.type === 'audio') {
      return { kind: 'audio', state: action.state, text: action.message || `Audio ${action.state}` };
    }
    if (action.type === 'project') {
      return { kind: 'project-ui', title: action.title, text: action.message ? `${action.title}: ${action.message}` : action.title };
    }
    return { kind: 'action', type: action.type, text: action.message || action.title || action.type };
  }

  function coachControl(action) {
    if (audioRecorder.recording) {
      const detail = action.recipeId ?? action.cueId ?? action.verdict ?? action.level ?? action.itemId ?? '';
      audioRecorder.noteActivity({
        kind: 'coach',
        type: action.type,
        detail: detail || null,
        text: detail ? `${action.type}: ${detail}` : action.type
      });
    }
    applyCoachOutcome(coachEngine.evaluate(
      { mode: projectState.ui?.mode ?? 'practice', ...action },
      coachRackState(),
      coachSessionModel
    ));
    // Choosing an idea, build-on, or guide is a request to see it; plain hints never scroll.
    if (activeCoachCue && ['promote-alternate', 'show-build-on', 'start-recipe'].includes(action.type)) {
      revealElements((activeCoachCue.targets ?? []).map(coachTargetElement), { onlyIfHidden: true });
      if (!hintCard.hidden) hintCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      renderRecipeCard();
    }
  }

  function hideCoachCue(reason = 'hide') {
    if (reason === 'dismiss' && audioRecorder.recording) {
      audioRecorder.noteActivity({
        kind: 'coach',
        type: 'dismiss-cue',
        cueId: activeCoachCue?.id ?? null,
        text: `Dismissed hint${activeCoachCue?.title ? `: ${activeCoachCue.title}` : ''}`
      });
    }
    const outcome = coachEngine.evaluate(
      { type: reason === 'dismiss' ? 'dismiss-cue' : 'clear-cue', mode: 'practice' },
      coachRackState(),
      coachSessionModel
    );
    coachSessionModel = outcome.sessionModel;
    clearCoachPresentation();
    persistCoachProgress();
  }

  function recordAction(action) {
    const normalized = Object.freeze({
      ...action,
      mode: projectState.ui?.mode ?? 'practice',
      timestamp: performance.now()
    });
    if (audioRecorder.recording) {
      const perfEvent = patchLogEvent(normalized);
      if (perfEvent) audioRecorder.note(perfEvent);
      else if (normalized.type !== 'jack-hover' && normalized.type !== 'starter') {
        audioRecorder.noteActivity(activityFromAction(normalized));
      }
    }
    coachActionHistory.push(normalized);
    if (coachActionHistory.length > 64) coachActionHistory.shift();
    const outcome = coachEngine.evaluate(
      normalized,
      coachRackState(),
      coachSessionModel
    );
    // An active listening task owns the guidance surface. Keep coach progress current,
    // but only a warning may interrupt the pinned experiment.
    if (experimentIsActive() && outcome.cue?.kind !== 'warning') {
      coachSessionModel = outcome.sessionModel;
      persistCoachProgress();
      return outcome.cue;
    }
    if (outcome.cue) lastCoachCueActionType = normalized.type;
    applyCoachOutcome(outcome);
    return outcome.cue;
  }

  let lastCoachCueActionType = null;

  function showStarterHint() {
    if (projectState.patches.length !== 0) return;
    recordAction({ type: 'starter' });
  }

  function showHintForJack(endpoint) {
    if (selectedOutput || selectedInput) return;
    if (activeCoachCue && !hintCard.hidden && lastCoachCueActionType !== 'jack-hover') return;
    const occupied = projectState.patches.some(patch => (
      endpointsMatch(patch.from, endpoint) || endpointsMatch(patch.to, endpoint)
    ));
    if (!occupied) recordAction({ type: 'jack-hover', endpoint });
  }

  function showHintForPatch(patch) {
    const fromJack = jackFor(patch.from);
    const toJack = jackFor(patch.to);
    const restored = toJack.breaksNormal
      ? `This patch breaks ${toJack.breaksNormal}.`
      : toJack.replaces
        ? `This patch replaces ${toJack.replaces}.`
        : '';
    recordAction({
      type: 'patch-created',
      patch,
      fromName: fromJack.name,
      toName: toJack.name,
      toRouting: restored,
      signalSummary: describeJack(appData.specs[patch.from.instrumentId], fromJack)
    });
  }

  function parameterDefinitions(spec) {
    return spec.panel.sections.flatMap(section => section.controls.flatMap(control => (
      Array.isArray(control.elements) ? control.elements : [control]
    )).map(control => ({ ...control, sectionId: section.id, sectionLabel: section.label })));
  }

  function definitionFor(instrumentId, parameterId) {
    return parameterDefinitions(appData.specs[instrumentId])
      .find(control => control.id === parameterId) ?? null;
  }

  function switchLabels(definition) {
    if (Array.isArray(definition.positions)) return definition.positions;
    if (Array.isArray(definition.plain?.values)) return definition.plain.values;
    return ['OFF', 'ON'];
  }

  function normalizedStep(definition) {
    if (definition.kind === 'switch') {
      return 1 / Math.max(1, switchLabels(definition).length - 1);
    }
    if (definition.kind === 'stepped' && Array.isArray(definition.plain?.range)) {
      const [minimum, maximum] = definition.plain.range;
      return 1 / Math.max(1, maximum - minimum);
    }
    return 0.001;
  }

  function interactionStep(definition) {
    return definition.kind === 'stepped' ? normalizedStep(definition) : 0.01;
  }

  function numericRange(definition) {
    const plain = definition.plain ?? {};
    for (const candidate of [
      plain.range,
      plain.manualEndpoints,
      plain.manualRange,
      plain.manufacturerReported
    ]) {
      if (Array.isArray(candidate) && candidate.length === 2 &&
        candidate.every(Number.isFinite)) return candidate;
    }
    return null;
  }

  function mappedPlainRange(definition) {
    const plain = definition.plain ?? {};
    if (plain.unit === 'bpm' && Array.isArray(plain.clockRangeHz) &&
      Number.isFinite(plain.stepsPerQuarterNote) && plain.stepsPerQuarterNote > 0) {
      return plain.clockRangeHz.map(clockHz => (
        clockHz * 60 / plain.stepsPerQuarterNote
      ));
    }
    return numericRange(definition);
  }

  function normalizedToPlainValue(definition, value) {
    const range = mappedPlainRange(definition);
    if (!range) return null;
    const [minimum, maximum] = range;
    const directedValue = definition.plain?.direction === 'clockwise-decreases'
      ? 1 - value
      : value;
    if (definition.taper === 'exp' && minimum > 0 && maximum > 0) {
      return minimum * Math.pow(maximum / minimum, directedValue);
    }
    return minimum + directedValue * (maximum - minimum);
  }

  // Inverse of normalizedToPlainValue, so a typed value lands on exactly the knob
  // position that would print it back.
  function plainToNormalizedValue(definition, plainValue) {
    const range = mappedPlainRange(definition);
    if (!range || !Number.isFinite(plainValue)) return null;
    const [minimum, maximum] = range;
    let directedValue;
    if (definition.taper === 'exp' && minimum > 0 && maximum > 0) {
      directedValue = plainValue <= 0
        ? 0
        : Math.log(plainValue / minimum) / Math.log(maximum / minimum);
    } else if (maximum === minimum) {
      directedValue = 0;
    } else {
      directedValue = (plainValue - minimum) / (maximum - minimum);
    }
    return definition.plain?.direction === 'clockwise-decreases'
      ? 1 - directedValue
      : directedValue;
  }

  // What the typed-entry field tells the user to type, matched to how the readout prints.
  function entryUnitHint(definition) {
    const unit = definition.plain?.unit;
    if (unit === 'crossfade') return 'a mix like 30:70, or one number for the B side';
    if (unit === 'divisor') return 'a divisor from 1 to 16';
    if (unit === 'ratio' || unit === 'normalized' || !mappedPlainRange(definition)) {
      return 'a percentage from 0 to 100';
    }
    if (unit === 'percent') return 'a percentage';
    if (unit === 'octaves') return 'a number of octaves';
    if (unit === 'V') return 'a voltage';
    if (unit === 'ms') return 'a time in ms (or "0.5 s")';
    if (unit === 'Hz') return 'a frequency in Hz (or "1.2 kHz")';
    if (unit === 'bpm') return 'a tempo in BPM';
    return 'a number';
  }

  // Accepts whatever the readout prints back ("440 Hz", "+2.00 oct", "30:70", "50%"),
  // plus the words that name a position the pointer cannot land on exactly.
  function parseControlEntry(definition, text) {
    // The readout prefixes uncalibrated mappings with "~"; typing the readout straight
    // back must still parse, so drop it before matching.
    const entry = String(text).trim().toLowerCase().replace(/^[~\u2248\s]+/, '');
    if (!entry) return null;
    if (entry === 'default' || entry === 'def') return definition.defaultNormalized ?? 0;
    const reversed = definition.plain?.direction === 'clockwise-decreases';
    if (entry === 'min') return reversed ? 1 : 0;
    if (entry === 'max') return reversed ? 0 : 1;
    if (entry === 'center' || entry === 'centre' || entry === 'mid') {
      return bipolarCenter(definition) ?? 0.5;
    }

    const unit = definition.plain?.unit;
    if (unit === 'crossfade') {
      const pair = entry.match(/^(-?[\d.]+)\s*[:\/]\s*(-?[\d.]+)$/);
      if (pair) {
        const left = Number(pair[1]);
        const right = Number(pair[2]);
        const total = left + right;
        if (Number.isFinite(total) && total > 0) {
          return plainToNormalizedValue(definition, right / total);
        }
      }
    }

    const numeric = entry.match(/-?\d*\.?\d+/);
    if (!numeric) return null;
    let plainValue = Number(numeric[0]);
    if (!Number.isFinite(plainValue)) return null;
    // A control with no published range prints a percentage of travel, so that is also
    // what it has to accept back.
    if (!mappedPlainRange(definition)) return plainValue / 100;
    // kHz is not a readout unit, but it is the natural way to say a filter cutoff.
    if (unit === 'Hz' && /k\s*(hz)?\s*$/.test(entry)) plainValue *= 1000;
    if (unit === 'ms' && /(^|[^m])s\s*$/.test(entry)) plainValue *= 1000;
    // These print as percentages of a 0-1 plain value, so undo that before mapping.
    if (unit === 'ratio' || unit === 'normalized' || unit === 'crossfade') plainValue /= 100;
    return plainToNormalizedValue(definition, plainValue);
  }

  function bipolarCenter(definition) {
    const range = numericRange(definition);
    if (!range || range[0] >= 0 || range[1] <= 0) return null;
    return (0 - range[0]) / (range[1] - range[0]);
  }

  function formatPlainValue(definition, plainValue) {
    const unit = definition.plain?.unit;
    if (unit === 'divisor') return `÷${Math.round(plainValue)}`;
    if (unit === 'Hz') {
      const digits = plainValue < 10 ? 2 : plainValue < 100 ? 1 : 0;
      return `${plainValue.toFixed(digits)} Hz`;
    }
    if (unit === 'bpm') {
      return `${plainValue < 100 ? plainValue.toFixed(1) : Math.round(plainValue)} BPM`;
    }
    if (unit === 'ms') {
      return `${plainValue < 10 ? plainValue.toFixed(2) : Math.round(plainValue)} ms`;
    }
    if (unit === 'V') {
      const sign = plainValue > 0 ? '+' : '';
      return `${sign}${plainValue.toFixed(2)} V`;
    }
    if (unit === 'octaves') {
      const sign = plainValue > 0 ? '+' : '';
      return `${sign}${plainValue.toFixed(2)} oct`;
    }
    if (unit === 'percent') return `${Math.round(plainValue)}%`;
    if (unit === 'ratio') return `${Math.round(plainValue * 100)}%`;
    if (unit === 'crossfade') {
      return `${Math.round((1 - plainValue) * 100)}:${Math.round(plainValue * 100)}`;
    }
    if (unit === 'normalized') return `${Math.round(plainValue * 100)}%`;
    return Number(plainValue.toFixed(3)).toString();
  }

  function displayParameterValue(definition, value) {
    if (definition.kind === 'switch') {
      const labels = switchLabels(definition);
      const index = Math.round(value * Math.max(1, labels.length - 1));
      return labels[index] ?? labels[0];
    }
    if (definition.kind === 'button') return value >= 0.5 ? 'ON' : 'OFF';
    const plainValue = normalizedToPlainValue(definition, value);
    if (plainValue !== null) {
      const approximation = definition.kind === 'continuous' &&
        definition.mapping?.status === 'measurement-needed' ? '~' : '';
      return `${approximation}${formatPlainValue(definition, plainValue)}`;
    }
    return `${Math.round(value * 100)}%`;
  }

  function subharmoniconRhythms() {
    const parameters = projectState.instruments.subharmonicon.parameters;
    return Array.from({ length: 4 }, (_, index) => {
      const parameterId = `rhythm.generator[${index}]`;
      const divisor = normalizedToPlainValue(
        definitionFor('subharmonicon', parameterId),
        parameters[parameterId]
      );
      return {
        divisor: Math.max(1, Math.min(16, Math.round(divisor))),
        seq1: parameters[`${parameterId}.assign.seq1`] >= 0.5,
        seq2: parameters[`${parameterId}.assign.seq2`] >= 0.5
      };
    });
  }

  function formatDuration(seconds) {
    if (seconds < 10) return `${seconds.toFixed(1)} seconds`;
    if (seconds < 90) return `${Math.round(seconds)} seconds`;
    const minutes = Math.floor(seconds / 60);
    const remainder = Math.round(seconds - minutes * 60);
    return `${minutes}:${String(remainder).padStart(2, '0')}`;
  }

  // Mirrors SubharmoniconTiming's egMode getter: 0 Off, 1 On, 2 Held. Sequencer steps
  // only trigger the envelopes when EG is On or Held (manual PDF p. 28), so an
  // unrouted rhythm and an Off EG explain why the default patch has no sequenced sound.
  function subharmoniconEgMode() {
    const value = projectState.instruments.subharmonicon.parameters['transport.eg'];
    return Math.round((value ?? 0) * 2);
  }

  function renderResultantTrack(container, pattern) {
    if (!container) return;
    const ticksEl = container.querySelector('.phrase-resultant__ticks');
    if (!ticksEl) return;
    if (!pattern) {
      ticksEl.replaceChildren();
      return;
    }
    const nodes = pattern.pulses.map(pulse => {
      const tick = document.createElement('span');
      const kind = pulse.seq1 && pulse.seq2 ? 'both' : (pulse.seq1 ? 'seq1' : 'seq2');
      tick.className = `phrase-resultant__tick phrase-resultant__tick--${kind}`;
      tick.style.left = `${((pulse.tick - 0.5) / pattern.span) * 100}%`;
      return tick;
    });
    ticksEl.replaceChildren(...nodes);
  }

  function isSerialPatched(instrumentId) {
    return (projectState.patches ?? []).some(patch => (
      patch.from.instrumentId === instrumentId &&
      patch.from.jackId === 'vca-out' &&
      patch.to.instrumentId !== instrumentId &&
      patch.to.jackId === 'ext-audio-in'
    ));
  }

  function syncVoiceMixGains() {
    if (!audioContext) return;
    const now = audioContext.currentTime;
    for (const id of liveInstrumentIds) {
      const gainNode = audioDestinationGains[id];
      if (!gainNode) continue;
      const serial = isSerialPatched(id);
      if (!serial && voiceMixState[id].serialBypass) voiceMixState[id].serialBypass = false;
      const silent = voiceMixState[id].muted || (voiceMixState[id].serialBypass && serial);
      const target = silent ? 0 : appData.audioRuntime[id].browserOutputGain;
      gainNode.gain.setTargetAtTime(target, now, 0.012);
    }
    syncVoiceMutePills();
  }

  function syncVoiceMutePills() {
    const containers = [statusStemPills, performMutes].filter(Boolean);
    for (const container of containers) {
      for (const pill of container.querySelectorAll('.status-stem[data-stem]')) {
        const id = pill.dataset.stem;
        const mix = voiceMixState[id];
        if (!mix) continue;
        const serial = isSerialPatched(id);
        pill.dataset.muted = String(mix.muted);
        pill.dataset.serial = mix.serialBypass && serial ? 'bypass' : (serial ? 'patched' : 'none');
        pill.setAttribute('aria-pressed', String(mix.muted));
      }
    }
  }

  function toggleVoiceMute(instrumentId) {
    const mix = voiceMixState[instrumentId];
    if (!mix) return;
    mix.muted = !mix.muted;
    syncVoiceMixGains();
    const name = appData.specs[instrumentId]?.name ?? instrumentId;
    setStatus(mix.muted ? `Muted ${name} direct output.` : `Unmuted ${name}.`, 'success');
  }

  function toggleSerialBypass(instrumentId) {
    const mix = voiceMixState[instrumentId];
    if (!mix) return;
    if (!isSerialPatched(instrumentId)) {
      setStatus(`Patch ${appData.specs[instrumentId]?.name ?? instrumentId} VCA into another synth's EXT AUDIO to use serial dry bypass.`, 'warning');
      return;
    }
    mix.serialBypass = !mix.serialBypass;
    syncVoiceMixGains();
    const name = appData.specs[instrumentId]?.name ?? instrumentId;
    setStatus(
      mix.serialBypass
        ? `${name} direct dry output off (serial filter path only).`
        : `${name} direct dry output restored alongside serial path.`,
      'success'
    );
  }

  function computeClockHierarchy() {
    const patches = projectState.patches ?? [];
    const clockInIds = new Set(['advance-clock-in', 'tempo-in', 'clock-in']);
    const multIn = patches.find(p => p.to.instrumentId === 'mother32' && p.to.jackId === 'mult-in');
    const isExternalMultOut = p => (
      p.from.instrumentId === 'mother32'
      && (p.from.jackId === 'mult-1-out' || p.from.jackId === 'mult-2-out')
      && multIn && multIn.from.instrumentId !== 'mother32'
    );
    const clockPatches = patches.filter(p => (
      clockInIds.has(p.to.jackId)
      && (p.from.instrumentId !== p.to.instrumentId || isExternalMultOut(p))
    ));
    const followers = new Set(clockPatches.map(p => p.to.instrumentId));
    const sources = new Set(clockPatches.map(p => p.from.instrumentId));
    const resolveRoot = id => {
      if (id === 'mother32' && multIn && multIn.from.instrumentId !== 'mother32') {
        const usesMultOut = clockPatches.some(isExternalMultOut);
        if (usesMultOut) return multIn.from.instrumentId;
      }
      return id;
    };
    let leaderId = null;
    for (const s of sources) {
      const root = resolveRoot(s);
      if (!followers.has(root)) { leaderId = root; break; }
    }
    if (!leaderId && sources.size) leaderId = resolveRoot([...sources][0]);

    const tempoParamById = { dfam: 'seq.tempo', mother32: 'seq.tempo-gate-length', subharmonicon: 'rhythm.tempo' };
    const bpmFor = id => {
      const pid = tempoParamById[id];
      const def = definitionFor(id, pid);
      return normalizedToPlainValue(def, projectState.instruments[id].parameters[pid]) ?? 120;
    };

    const hazards = [];
    if (leaderId === 'dfam') {
      const dfamBpm = bpmFor('dfam');
      if (followers.has('mother32') && dfamBpm > 300) {
        hazards.push(`DFAM ≈${Math.round(dfamBpm)} BPM exceeds Mother-32's 300 BPM limit`);
      }
      if (followers.has('subharmonicon') && dfamBpm > 3000) {
        hazards.push(`DFAM ≈${Math.round(dfamBpm)} BPM exceeds Subharmonicon's 3000 BPM limit`);
      }
    }
    const slowClock = clockPatches.find(p => (p.from.jackId === 'lfo-tri-out' || p.from.jackId === 'eg-out') && p.to.jackId === 'advance-clock-in');
    if (slowClock) hazards.push('Slow CV edge into DFAM ADV/CLOCK may miss 1 V/msec threshold');

    const activeBpmId = leaderId ?? (['mother32', 'subharmonicon', 'dfam'].find(id => coachTransport[id]?.running) || 'mother32');
    const masterBpm = bpmFor(activeBpmId);
    const anyRunning = liveInstrumentIds.some(id => coachTransport[id]?.running);
    const state = hazards.length ? 'warn' : (clockPatches.length && anyRunning ? 'locked' : (clockPatches.length ? 'locked' : 'stopped'));
    return { leaderId, activeBpmId, masterBpm, followers, clockPatches, hazards, state };
  }

  function updatePerformStrip(samplePeak = 0) {
    if (!performStrip) return;
    const clock = computeClockHierarchy();
    const leaderName = clock.leaderId ? (appData.specs[clock.leaderId]?.name ?? clock.leaderId) : 'Free-run';
    if (performClockBox) performClockBox.dataset.clockState = clock.state;
    if (performClockGlyph) performClockGlyph.textContent = clock.state === 'locked' ? '●' : (clock.state === 'warn' ? '◐' : '○');
    if (performClockText) performClockText.textContent = clock.leaderId ? `${leaderName} leads` : 'Free-run';
    if (performClockSub) {
      performClockSub.textContent = clock.hazards[0]
        || (clock.followers.size ? `Driving ${[...clock.followers].map(id => appData.specs[id]?.name ?? id).join(' + ')}` : 'No cross-synth clock patched');
    }
    if (performBpmText) performBpmText.textContent = `≈${Math.round(clock.masterBpm)}`;
    if (performBpmSub) performBpmSub.textContent = `${appData.specs[clock.activeBpmId]?.name ?? clock.activeBpmId} tempo`;
    if (performLevelFill) performLevelFill.style.width = `${Math.min(100, samplePeak * 100).toFixed(1)}%`;
    syncVoiceMutePills();
  }

  function currentSubharmoniconPhaseFraction() {
    const rhythms = subharmoniconRhythms();
    const horizon = polyrhythm.repeatHorizon(rhythms);
    if (!horizon || !horizon.ticks) return null;
    const bpm = normalizedToPlainValue(
      definitionFor('subharmonicon', 'rhythm.tempo'),
      projectState.instruments.subharmonicon.parameters['rhythm.tempo']
    ) ?? 120;
    let tickPos = subharmoniconPhase.tickOffset;
    if (subharmoniconPhase.running && audioContext?.state === 'running') {
      const elapsed = Math.max(0, audioContext.currentTime - subharmoniconPhase.anchorAudioTime);
      tickPos += elapsed * (bpm / 60);
    }
    const modTick = ((tickPos % horizon.ticks) + horizon.ticks) % horizon.ticks;
    return {
      horizonTicks: horizon.ticks,
      currentTick: Math.floor(modTick) + 1,
      fraction: modTick / horizon.ticks
    };
  }

  function updatePolyrhythmCursors() {
    const phase = currentSubharmoniconPhaseFraction();
    const bars = [phraseResultant, performHorizonBar].filter(Boolean);
    for (const bar of bars) {
      const cursor = bar.querySelector('.phrase-resultant__cursor');
      if (!cursor) continue;
      if (!phase || !subharmoniconPhase.running) {
        cursor.hidden = true;
      } else {
        cursor.hidden = false;
        cursor.style.left = `${(phase.fraction * 100).toFixed(2)}%`;
      }
    }
    if (performHorizonText) {
      if (!phase) {
        performHorizonText.textContent = 'Not routed';
      } else if (subharmoniconPhase.running) {
        performHorizonText.textContent = `Tick ${phase.currentTick} / ${phase.horizonTicks}`;
      } else {
        performHorizonText.textContent = `${phase.horizonTicks} ticks (stopped)`;
      }
    }
  }

  function updateRepeatHorizon() {
    if (subharmonicRatiosReadout) {
      subharmonicRatiosReadout.value = rackToolsApi.formatSubharmoniconStructure(
        projectState.instruments.subharmonicon.parameters
      );
    }
    const rhythms = subharmoniconRhythms();
    const horizon = polyrhythm.repeatHorizon(rhythms);
    const pattern = horizon ? (polyrhythm.resultantPattern ? polyrhythm.resultantPattern(rhythms) : (() => {
      const active = rhythms.filter(r => r.seq1 || r.seq2);
      const span = Math.min(horizon.ticks, 64);
      const pulses = [];
      for (let tick = 1; tick <= span; tick += 1) {
        let seq1 = false;
        let seq2 = false;
        for (const r of active) {
          if (tick % r.divisor === 0) {
            if (r.seq1) seq1 = true;
            if (r.seq2) seq2 = true;
          }
        }
        if (seq1 || seq2) pulses.push({ tick, seq1, seq2 });
      }
      return { horizon, span, pulses };
    })()) : null;
    const egOff = subharmoniconEgMode() === 0;
    if (phraseResultant) phraseResultant.hidden = !pattern;
    renderResultantTrack(phraseResultant, pattern);
    renderResultantTrack(performHorizonBar, pattern);
    if (!horizon) {
      repeatHorizonReadout.value = 'No rhythm is routed to either Subharmonicon sequencer, so ' +
        'internal rhythms will not advance the steps. Engage SEQ 1 or SEQ 2 under a RHYTHM' +
        (egOff ? ', then press EG so steps trigger the envelopes.' : '.');
      updatePolyrhythmCursors();
      updatePerformStrip();
      return;
    }
    const tempoId = 'rhythm.tempo';
    const tempo = normalizedToPlainValue(
      definitionFor('subharmonicon', tempoId),
      projectState.instruments.subharmonicon.parameters[tempoId]
    );
    if (subharmoniconPhase.running && audioContext?.state === 'running') {
      const elapsed = Math.max(0, audioContext.currentTime - subharmoniconPhase.anchorAudioTime);
      subharmoniconPhase.tickOffset = (subharmoniconPhase.tickOffset + elapsed * (subharmoniconPhase.lastBpm / 60)) % horizon.ticks;
      subharmoniconPhase.anchorAudioTime = audioContext.currentTime;
    }
    subharmoniconPhase.lastBpm = tempo ?? 120;
    subharmoniconPhase.lastHorizonTicks = horizon.ticks;
    const duration = polyrhythm.repeatSeconds(rhythms, tempo);
    repeatHorizonReadout.value = `Structural repeat: ${horizon.ticks} master ` +
      `tick${horizon.ticks === 1 ? '' : 's'} · ≈${formatDuration(duration)} ` +
      `at ≈${Math.round(tempo)} BPM` +
      (egOff
        ? ' · EG is Off, so Subharmonicon sequencer steps do not trigger the envelopes. Press EG to enable sequenced envelopes; manual and external triggers still work.'
        : '');
    updatePolyrhythmCursors();
    updatePerformStrip();
  }

  function syncKnobAccessibility(knob, definition, value) {
    if (!knob) return;
    const plainValue = normalizedToPlainValue(definition, value);
    const range = mappedPlainRange(definition);
    if (plainValue !== null && range) {
      knob.setAttribute('aria-valuemin', String(range[0]));
      knob.setAttribute('aria-valuemax', String(range[1]));
      knob.setAttribute('aria-valuenow', String(Number(plainValue.toFixed(3))));
    } else {
      knob.setAttribute('aria-valuemin', '0');
      knob.setAttribute('aria-valuemax', '100');
      knob.setAttribute('aria-valuenow', String(Math.round(value * 100)));
    }
    knob.setAttribute('aria-valuetext', displayParameterValue(definition, value));
  }

  function syncControlElement(control) {
    const instrumentId = control.dataset.instrumentId;
    const parameterId = control.dataset.parameterId;
    const definition = definitionFor(instrumentId, parameterId);
    const value = projectState.instruments[instrumentId].parameters[parameterId];
    if (!definition || !Number.isFinite(value)) return;

    control.dataset.active = value >= 0.5 ? 'true' : 'false';
    control.style.setProperty('--control-angle', `${-150 + value * 300}deg`);
    const knob = control.querySelector('.control__knob');
    syncKnobAccessibility(knob, definition, value);
    const action = control.querySelector('.control__action');
    if (action) action.setAttribute('aria-pressed', String(value >= 0.5));
    const readout = control.querySelector('.control__readout');
    if (readout) readout.textContent = displayParameterValue(definition, value);
  }

  function syncControlSurface() {
    for (const control of rack.querySelectorAll('.control[data-parameter-id]')) {
      syncControlElement(control);
    }
  }

  function updateSequencerIndicator(instrumentId, state) {
    if (instrumentId === 'mother32') patternEditor?.updatePlayhead(state);
    const instrument = rack.querySelector(`.instrument[data-instrument-id="${instrumentId}"]`);
    if (!instrument) return;
    for (const control of instrument.querySelectorAll('[data-sequencer-step="active"]')) {
      delete control.dataset.sequencerStep;
      control.querySelector('[role="slider"], button')?.removeAttribute('aria-current');
    }

    const output = instrument.querySelector('.instrument__sequencer-state');
    const running = Boolean(state.running);
    const precise = running && state.indicatorMode !== 'running';
    instrument.dataset.sequencerIndicator = running
      ? (precise ? 'step' : 'running')
      : 'stopped';

    const activeIds = [];
    if (precise && instrumentId === 'dfam') {
      activeIds.push(`seq.pitch[${state.currentStep}]`, `seq.velocity[${state.currentStep}]`);
    } else if (precise && instrumentId === 'mother32') {
      activeIds.push(mother32StepPadIds[state.currentStep % mother32StepPadIds.length]);
    } else if (precise && instrumentId === 'subharmonicon') {
      const steps = state.currentSteps ?? [state.currentStep, state.currentStep];
      activeIds.push(`seq.seq1.step[${steps[0]}]`, `seq.seq2.step[${steps[1]}]`);
    }

    for (const parameterId of activeIds) {
      const control = instrument.querySelector(`.control[data-parameter-id="${parameterId}"]`);
      if (!control) continue;
      control.dataset.sequencerStep = 'active';
      control.querySelector('[role="slider"], button')?.setAttribute('aria-current', 'step');
    }

    if (!running) {
      output.value = 'Sequencer stopped';
    } else if (!precise) {
      output.value = 'Running · step display suppressed';
    } else if (instrumentId === 'subharmonicon') {
      const steps = state.currentSteps ?? [state.currentStep, state.currentStep];
      output.value = `SEQ 1 · ${steps[0] + 1}   SEQ 2 · ${steps[1] + 1}`;
    } else {
      output.value = `Step ${state.currentStep + 1}`;
    }
  }

  // Generated from the DSP sources, so a control stops being flagged as soon as its
  // parameter is actually applied by the worklet.
  function engineSupports(instrumentId, parameterId) {
    return !(appData.audioRuntime[instrumentId]?.unsupportedParameterIds ?? [])
      .includes(parameterId);
  }

  const UNSUPPORTED_NOTE = 'Not implemented yet: this control is on the panel but the ' +
    'audio engine does not apply it, so moving it will not change the sound.';

  function makeControl(instrumentId, definition) {
    const control = document.createElement('div');
    control.className = `control control--${definition.kind}`;
    control.dataset.instrumentId = instrumentId;
    control.dataset.parameterId = definition.id;
    control.dataset.mappingStatus = definition.mapping?.status ??
      definition.mapping?.kind ?? definition.kind;
    const supported = engineSupports(instrumentId, definition.id);
    if (!supported) {
      control.dataset.engineSupport = 'not-implemented';
      control.classList.add('control--unimplemented');
    }
    control.title = definition.plain?.manualNotes ??
      `${appData.specs[instrumentId].name} ${definition.name}`;
    if (!supported) {
      control.title += `\n\n${UNSUPPORTED_NOTE}`;
    }
    if (definition.panelPosition) {
      control.classList.add('control--positioned');
      control.classList.add(`control--panel-${definition.panelSize ?? 'medium'}`);
      control.style.setProperty('--panel-x', `${definition.panelPosition.x * 100}%`);
      control.style.setProperty('--panel-y', `${definition.panelPosition.y * 100}%`);
    }

    const name = document.createElement('span');
    name.className = 'control__name';
    name.textContent = definition.panelLegend ?? definition.name;

    const readout = document.createElement('output');
    readout.className = 'control__readout';

    if (definition.kind === 'continuous' || definition.kind === 'stepped') {
      const knob = document.createElement('div');
      knob.className = 'control__knob';
      knob.tabIndex = 0;
      knob.setAttribute('role', 'slider');
      knob.setAttribute('aria-orientation', 'vertical');
      knob.setAttribute('aria-label', `${appData.specs[instrumentId].name} ${definition.name}`);
      if (definition.plain?.manualNotes) {
        knob.setAttribute('aria-description', definition.plain.manualNotes);
      }
      if (!supported) knob.setAttribute('aria-description', UNSUPPORTED_NOTE);

      const dial = document.createElement('span');
      dial.className = 'control__dial';
      dial.setAttribute('aria-hidden', 'true');
      knob.append(dial);
      if (bipolarCenter(definition) !== null) control.classList.add('control--bipolar');
      control.append(knob, name, readout);
    } else {
      const action = document.createElement('button');
      action.type = 'button';
      action.className = 'control__action';
      action.setAttribute('aria-label', `${appData.specs[instrumentId].name} ${definition.name}`);
      if (!supported) action.setAttribute('aria-description', UNSUPPORTED_NOTE);
      action.append(name, readout);
      control.append(action);
    }

    syncControlElement(control);
    return control;
  }

  function makeControlSurface(instrumentId, spec, manifest) {
    const surface = document.createElement('div');
    surface.className = 'control-surface';
    if (spec.panel.layout) surface.classList.add('control-surface--positioned');
    surface.setAttribute('aria-label', `${spec.name} controls`);
    const manifestIds = new Set(manifest.parameters.map(parameter => parameter.id));

    for (const section of spec.panel.sections) {
      const definitions = section.controls.flatMap(control => (
        Array.isArray(control.elements) ? control.elements : [control]
      )).filter(control => manifestIds.has(control.id));
      if (!definitions.length) continue;

      const group = document.createElement('section');
      group.className = 'control-section';
      group.dataset.sectionId = section.id;
      const heading = document.createElement('h3');
      heading.textContent = section.label;
      const labelPosition = spec.panel.layout?.sectionLabels?.[section.id];
      if (labelPosition) {
        heading.style.setProperty('--section-x', `${labelPosition.x * 100}%`);
        heading.style.setProperty('--section-y', `${labelPosition.y * 100}%`);
      }
      const grid = document.createElement('div');
      grid.className = 'control-grid';
      for (const definition of definitions) {
        grid.append(makeControl(instrumentId, definition));
      }
      group.append(heading, grid);
      surface.append(group);
    }
    return surface;
  }

  function applyRackToolChanges(changes, label) {
    if (!changes?.length) return false;
    const values = changes.filter(change => Math.abs(change.before - change.after) > 1e-6);
    if (!values.length) {
      setStatus(`${label}: already set.`, 'normal');
      return false;
    }
    applyingHistory = true;
    try {
      for (const change of values) {
        writeParameterById(change.instrumentId, change.parameterId, change.after);
      }
    } finally {
      applyingHistory = false;
    }
    editHistory = historyApi.record(editHistory, {
      kind: 'settings',
      label,
      values,
      at: performance.now()
    });
    syncHistoryControls();
    syncExperimentViewToProject();
    markVariationOfferStale();
    setStatus(`${label}. Undo returns to the previous settings.`, 'success');
    recordAction({
      type: 'project',
      title: 'Rack tools',
      message: `${label}.`
    });
    return true;
  }

  function makeDfamSequencerTools() {
    const details = document.createElement('details');
    details.id = 'dfamSequencerTools';
    details.className = 'pattern-editor';
    const summary = document.createElement('summary');
    summary.textContent = 'DFAM step tools';
    const body = document.createElement('div');
    body.className = 'pattern-editor__body';
    const toolbar = document.createElement('div');
    toolbar.className = 'pattern-editor__toolbar';

    const starterLabel = document.createElement('label');
    starterLabel.textContent = 'Starter ';
    const starterSelect = document.createElement('select');
    starterSelect.id = 'dfamStarterPattern';
    for (const starter of rackToolsApi.dfamStarters()) {
      starterSelect.add(new Option(starter.name, starter.id));
    }
    starterLabel.append(starterSelect);

    const actions = document.createElement('div');
    actions.className = 'pattern-editor__actions';
    const addButton = (label, onClick) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', onClick);
      actions.append(button);
    };
    addButton('Load starter', () => {
      const selected = starterSelect.selectedOptions[0]?.textContent ?? 'DFAM starter';
      applyRackToolChanges(
        rackToolsApi.dfamChangesForStarter(projectState.instruments.dfam.parameters, starterSelect.value),
        `DFAM starter: ${selected}`
      );
    });
    addButton('← Rotate both', () => applyRackToolChanges(
      rackToolsApi.dfamChangesForRotate(projectState.instruments.dfam.parameters, 'both', -1),
      'DFAM rotate both left'
    ));
    addButton('Rotate both →', () => applyRackToolChanges(
      rackToolsApi.dfamChangesForRotate(projectState.instruments.dfam.parameters, 'both', 1),
      'DFAM rotate both right'
    ));
    addButton('← Pitch', () => applyRackToolChanges(
      rackToolsApi.dfamChangesForRotate(projectState.instruments.dfam.parameters, 'pitch', -1),
      'DFAM rotate pitch left'
    ));
    addButton('Pitch →', () => applyRackToolChanges(
      rackToolsApi.dfamChangesForRotate(projectState.instruments.dfam.parameters, 'pitch', 1),
      'DFAM rotate pitch right'
    ));
    addButton('← Velocity', () => applyRackToolChanges(
      rackToolsApi.dfamChangesForRotate(projectState.instruments.dfam.parameters, 'velocity', -1),
      'DFAM rotate velocity left'
    ));
    addButton('Velocity →', () => applyRackToolChanges(
      rackToolsApi.dfamChangesForRotate(projectState.instruments.dfam.parameters, 'velocity', 1),
      'DFAM rotate velocity right'
    ));
    addButton('Accent odd', () => applyRackToolChanges(
      rackToolsApi.dfamChangesForAccentOdd(projectState.instruments.dfam.parameters),
      'DFAM accent odd steps'
    ));
    addButton('Reset rows', () => applyRackToolChanges(
      rackToolsApi.dfamChangesForReset(projectState.instruments.dfam.parameters),
      'DFAM reset pitch and velocity rows'
    ));

    toolbar.append(starterLabel, actions);
    body.append(toolbar);
    details.append(summary, body);
    details.addEventListener('toggle', scheduleCableDraw);
    return details;
  }

  function makeSubharmoniconTools() {
    const details = document.createElement('details');
    details.id = 'subharmoniconTools';
    details.className = 'pattern-editor';
    const summary = document.createElement('summary');
    summary.textContent = 'Subharmonicon quick setup';
    const body = document.createElement('div');
    body.className = 'pattern-editor__body';
    const toolbar = document.createElement('div');
    toolbar.className = 'pattern-editor__toolbar';

    const starterLabel = document.createElement('label');
    starterLabel.textContent = 'Starter ';
    const starterSelect = document.createElement('select');
    starterSelect.id = 'subharmoniconStarter';
    for (const starter of rackToolsApi.subharmoniconStarters()) {
      starterSelect.add(new Option(starter.name, starter.id));
    }
    starterLabel.append(starterSelect);

    const actions = document.createElement('div');
    actions.className = 'pattern-editor__actions';
    const addButton = (label, onClick) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', onClick);
      actions.append(button);
    };
    addButton('Load starter', () => {
      const selected = starterSelect.selectedOptions[0]?.textContent ?? 'Subharmonicon starter';
      applyRackToolChanges(
        rackToolsApi.subharmoniconChangesForStarter(projectState.instruments.subharmonicon.parameters, starterSelect.value),
        `Subharmonicon starter: ${selected}`
      );
    });
    addButton('← Rotate Seq 1', () => applyRackToolChanges(
      rackToolsApi.subharmoniconChangesForRotate(projectState.instruments.subharmonicon.parameters, 'seq1', -1),
      'Subharmonicon rotate Seq 1 left'
    ));
    addButton('Rotate Seq 1 →', () => applyRackToolChanges(
      rackToolsApi.subharmoniconChangesForRotate(projectState.instruments.subharmonicon.parameters, 'seq1', 1),
      'Subharmonicon rotate Seq 1 right'
    ));
    addButton('← Rotate Seq 2', () => applyRackToolChanges(
      rackToolsApi.subharmoniconChangesForRotate(projectState.instruments.subharmonicon.parameters, 'seq2', -1),
      'Subharmonicon rotate Seq 2 left'
    ));
    addButton('Rotate Seq 2 →', () => applyRackToolChanges(
      rackToolsApi.subharmoniconChangesForRotate(projectState.instruments.subharmonicon.parameters, 'seq2', 1),
      'Subharmonicon rotate Seq 2 right'
    ));
    addButton('Reset rhythms', () => applyRackToolChanges(
      rackToolsApi.subharmoniconChangesForReset(projectState.instruments.subharmonicon.parameters),
      'Subharmonicon reset rhythms and sequences'
    ));

    toolbar.append(starterLabel, actions);
    body.append(toolbar);
    details.append(summary, body);
    details.addEventListener('toggle', scheduleCableDraw);
    return details;
  }

  function renderRack() {
    rack.replaceChildren();

    for (const instrumentId of instrumentOrder) {
      const spec = appData.specs[instrumentId];
      const manifest = appData.manifests[instrumentId];
      const panel = document.createElement('article');
      panel.className = 'instrument';
      panel.dataset.instrumentId = instrumentId;
      panel.style.setProperty('--instrument-color', colors[instrumentId]);

      const header = document.createElement('header');
      header.className = 'instrument__header';
      header.innerHTML = `
        <div>
          <p class="instrument__eyebrow">60HP · ${spec.format.widthIn} × ${spec.format.heightIn} IN</p>
          <h2>${spec.name}</h2>
          <p>${spec.longName}</p>
        </div>
        <dl class="instrument__counts">
          <div><dt>Jacks</dt><dd>${spec.patchbay.total}</dd></div>
          <div><dt>Inputs</dt><dd>${spec.patchbay.inputs}</dd></div>
          <div><dt>Outputs</dt><dd>${spec.patchbay.outputs}</dd></div>
          <div><dt>Controls</dt><dd>${manifest.parameterCount}</dd></div>
        </dl>
        <output class="instrument__sequencer-state" aria-live="off" aria-label="${spec.name} sequencer state">Sequencer stopped</output>
      `;

      const controlSurface = makeControlSurface(instrumentId, spec, manifest);
      const faceplate = document.createElement('div');
      faceplate.className = 'instrument__faceplate';
      faceplate.style.setProperty('--panel-aspect', spec.panel.layout.aspectRatio);
      const patchbay = document.createElement('div');
      patchbay.className = 'patchbay';
      patchbay.style.setProperty('--patch-cols', spec.patchbay.layout.cols);
      patchbay.style.setProperty('--patch-rows', spec.patchbay.layout.rows);
      patchbay.style.setProperty('--patch-x', `${spec.panel.layout.patchbay.x * 100}%`);
      patchbay.style.setProperty('--patch-y', `${spec.panel.layout.patchbay.y * 100}%`);
      patchbay.style.setProperty('--patch-width', `${spec.panel.layout.patchbay.width * 100}%`);
      patchbay.style.setProperty('--patch-height', `${spec.panel.layout.patchbay.height * 100}%`);
      patchbay.setAttribute('aria-label', `${spec.name} patchbay`);

      for (const jack of spec.patchbay.jacks) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `jack jack--${jack.dir}`;
        button.dataset.instrumentId = instrumentId;
        button.dataset.jackId = jack.id;
        button.dataset.direction = jack.dir;
        button.style.gridColumn = String(jack.col);
        button.style.gridRow = String(jack.row);
        button.dataset.baseLabel = describeJack(spec, jack);
        button.title = button.dataset.baseLabel;
        button.setAttribute('aria-label', button.dataset.baseLabel);
        if (jack.dir === 'out') button.setAttribute('aria-pressed', 'false');
        button.innerHTML = `
          <span class="jack__socket" aria-hidden="true"></span>
          <span class="jack__name">${jack.name}</span>
          <span class="jack__direction">${jack.dir}</span>
        `;
        patchbay.append(button);
      }

      faceplate.append(header, controlSurface, patchbay);
      panel.append(faceplate);
      if (instrumentId === 'dfam') panel.append(makeDfamSequencerTools());
      if (instrumentId === 'mother32') {
        patternEditor = mother32EditorApi.create({
          getBank: () => projectState.instruments.mother32.patternBank,
          onChange: (restart, beforeBank) => {
            syncAudioPattern(restart);
            if (!applyingHistory && beforeBank) {
              markVariationOfferStale();
              editHistory = historyApi.record(editHistory, {
                kind: 'pattern',
                label: restart ? 'Mother-32 pattern selection' : 'Mother-32 pattern edit',
                before: beforeBank,
                after: projectState.instruments.mother32.patternBank,
                at: performance.now()
              });
              syncHistoryControls();
              syncExperimentViewToProject();
            }
            if (audioRecorder.recording) {
              audioRecorder.note({
                type: 'pattern', instrumentId: 'mother32', restart,
                text: restart ? 'MOTHER-32 pattern selected (playback restarts at step 1)' : 'MOTHER-32 pattern edited',
                patternBank: clone(projectState.instruments.mother32.patternBank)
              });
            }
            setStatus(restart ? 'Mother-32 pattern selected; playback restarts at step 1.' :
              'Mother-32 pattern edited. Save Local or Export JSON to keep it.', 'success');
          },
          onToggle: scheduleCableDraw
        });
        panel.append(patternEditor.element);
      }
      if (instrumentId === 'subharmonicon') panel.append(makeSubharmoniconTools());
      rack.append(panel);
    }

    refreshSelection();
    scheduleCableDraw();
  }

  function createAudioAnalysisGraph(context, gains) {
    const analyzers = Object.create(null);
    const buffers = Object.create(null);
    for (const sourceId of [...liveInstrumentIds, 'mix']) {
      const analyser = context.createAnalyser();
      analyser.fftSize = 4096;
      analyser.minDecibels = -100;
      analyser.maxDecibels = -10;
      analyser.smoothingTimeConstant = 0.72;
      analyzers[sourceId] = analyser;
      buffers[sourceId] = {
        time: new Float32Array(analyser.fftSize),
        frequency: new Float32Array(analyser.frequencyBinCount)
      };
    }

    const mixBus = context.createGain();
    mixBus.gain.value = 1;
    const meterBus = context.createGain();
    meterBus.gain.value = 1;
    const meterAnalyser = context.createAnalyser();
    meterAnalyser.fftSize = 512;
    meterAnalyser.smoothingTimeConstant = 0;
    const meterBuffer = new Float32Array(meterAnalyser.fftSize);
    for (const instrumentId of liveInstrumentIds) {
      gains[instrumentId].connect(meterBus);
    }
    meterBus.connect(meterAnalyser);
    performanceCard.dataset.meterConnected = 'true';

    return {
      context,
      gains,
      analyzers,
      buffers,
      mixBus,
      meterBus,
      meterAnalyser,
      meterBuffer,
      meterConnected: true,
      connected: false
    };
  }

  function connectAudioAnalysis() {
    const graph = audioAnalysisGraph;
    if (!graph || graph.connected) return;
    for (const instrumentId of liveInstrumentIds) {
      graph.gains[instrumentId].connect(graph.analyzers[instrumentId]);
      graph.gains[instrumentId].connect(graph.mixBus);
    }
    graph.mixBus.connect(graph.analyzers.mix);
    graph.connected = true;
    analysisCard.dataset.tapState = 'connected';
    clearAnalysisViews();
  }

  function disconnectAudioAnalysis() {
    const graph = audioAnalysisGraph;
    if (!graph || !graph.connected) return;
    for (const instrumentId of liveInstrumentIds) {
      graph.gains[instrumentId].disconnect(graph.analyzers[instrumentId]);
      graph.gains[instrumentId].disconnect(graph.mixBus);
    }
    graph.mixBus.disconnect(graph.analyzers.mix);
    graph.connected = false;
    analysisCard.dataset.tapState = 'disconnected';
    lastSpectrogramFrameMs = 0;
  }

  function syncAudioAnalysisMode() {
    if (projectState.ui?.mode === 'perform') disconnectAudioAnalysis();
    else connectAudioAnalysis();
  }

  function prepareAnalysisCanvas(canvas) {
    const bounds = canvas.getBoundingClientRect();
    if (bounds.width < 2 || bounds.height < 2) return null;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(2, Math.round(bounds.width * pixelRatio));
    const height = Math.max(2, Math.round(bounds.height * pixelRatio));
    const resized = canvas.width !== width || canvas.height !== height;
    if (resized) {
      canvas.width = width;
      canvas.height = height;
    }
    return { context: canvas.getContext('2d'), width, height, pixelRatio, resized };
  }

  function clearAnalysisViews() {
    for (const canvas of [scopeCanvas, spectrumCanvas, spectrogramCanvas]) {
      const prepared = prepareAnalysisCanvas(canvas);
      if (!prepared) continue;
      prepared.context.fillStyle = '#0d1010';
      prepared.context.fillRect(0, 0, prepared.width, prepared.height);
    }
    spectrumPeakDb = null;
    spectrumPeakUntilMs = null;
    spectrogramColumnRemainder = 0;
    lastSpectrogramFrameMs = 0;
  }

  function findTriggerOffset(buffer) {
    for (let index = 1; index < buffer.length - 1; index += 1) {
      if (buffer[index - 1] <= 0 && buffer[index] > 0) return index;
    }
    return 0;
  }

  function sourceOutputGain(sourceId) {
    if (sourceId === 'mix') return 0.1;
    return appData.audioRuntime[sourceId]?.browserOutputGain ?? 0.1;
  }

  function drawScope(buffer, sourceId) {
    const prepared = prepareAnalysisCanvas(scopeCanvas);
    if (!prepared) return;
    const { context, width, height, pixelRatio } = prepared;
    context.fillStyle = '#0d1010';
    context.fillRect(0, 0, width, height);

    const voltsPerFloat = 1 / sourceOutputGain(sourceId);
    const voltageToY = voltage => height / 2 - (voltage / 10) * (height * 0.46);
    context.lineWidth = pixelRatio;
    for (const voltage of [-5, -1, 0, 1, 5]) {
      context.beginPath();
      context.strokeStyle = voltage === 0 ? '#62665f' : '#303633';
      context.moveTo(0, voltageToY(voltage));
      context.lineTo(width, voltageToY(voltage));
      context.stroke();
    }
    for (let division = 1; division < 8; division += 1) {
      const x = width * division / 8;
      context.beginPath();
      context.strokeStyle = '#222825';
      context.moveTo(x, 0);
      context.lineTo(x, height);
      context.stroke();
    }

    const triggerOffset = findTriggerOffset(buffer);
    const sampleWindow = Math.min(2048, buffer.length);
    context.beginPath();
    context.strokeStyle = '#76d5dc';
    context.lineWidth = Math.max(1.25 * pixelRatio, 1);
    for (let x = 0; x < width; x += 1) {
      const sampleIndex = (triggerOffset + Math.floor(x / Math.max(1, width - 1) *
        (sampleWindow - 1))) % buffer.length;
      const y = voltageToY(buffer[sampleIndex] * voltsPerFloat);
      if (x === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();

    context.fillStyle = '#777f78';
    context.font = `${9 * pixelRatio}px ui-monospace, monospace`;
    context.fillText('+5V', 4 * pixelRatio, voltageToY(5) - 3 * pixelRatio);
    context.fillText('-5V', 4 * pixelRatio, voltageToY(-5) - 3 * pixelRatio);

    let peakVolts = 0;
    for (let i = 0; i < sampleWindow; i += 4) {
      const v = Math.abs(buffer[(triggerOffset + i) % buffer.length]) * voltsPerFloat;
      if (v > peakVolts) peakVolts = v;
    }
    const stage = peakVolts < 0.08
      ? 'IDLE'
      : (peakVolts < lastScopePeakVolts * 0.88 ? 'DECAY' : 'ACTIVE');
    lastScopePeakVolts = lastScopePeakVolts * 0.6 + peakVolts * 0.4;
    context.save();
    context.textAlign = 'right';
    context.fillStyle = stage === 'ACTIVE' ? '#8fbd75' : (stage === 'DECAY' ? '#e2b34e' : '#777f78');
    context.fillText(`EG ${stage} · ${peakVolts.toFixed(1)}V`, width - 5 * pixelRatio, 11 * pixelRatio);
    context.restore();
  }

  function frequencyForColumn(column, width) {
    return 20 * Math.pow(1000, column / Math.max(1, width - 1));
  }

  function dbForFrequency(buffer, frequency, sampleRate) {
    const nyquist = sampleRate / 2;
    const index = Math.max(0, Math.min(
      buffer.length - 1,
      Math.round(frequency / nyquist * buffer.length)
    ));
    return buffer[index];
  }

  function drawSpectrum(buffer, sampleRate, timestamp) {
    const prepared = prepareAnalysisCanvas(spectrumCanvas);
    if (!prepared) return { peakDb: -100, peakHz: 0 };
    const { context, width, height, pixelRatio, resized } = prepared;
    context.fillStyle = '#0d1010';
    context.fillRect(0, 0, width, height);

    if (resized || !spectrumPeakDb || spectrumPeakDb.length !== width) {
      spectrumPeakDb = new Float32Array(width).fill(-100);
      spectrumPeakUntilMs = new Float64Array(width);
    }

    const dbToY = value => height - ((Math.max(-100, Math.min(-10, value)) + 100) / 90) *
      (height - 12 * pixelRatio);
    for (const db of [-80, -60, -40, -20]) {
      const y = dbToY(db);
      context.beginPath();
      context.strokeStyle = '#29302c';
      context.lineWidth = pixelRatio;
      context.moveTo(0, y);
      context.lineTo(width, y);
      context.stroke();
    }

    for (const frequency of [31.25, 62.5, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]) {
      const x = Math.log(frequency / 20) / Math.log(1000) * width;
      context.beginPath();
      context.strokeStyle = frequency === 1000 ? '#424943' : '#252b28';
      context.moveTo(x, 0);
      context.lineTo(x, height);
      context.stroke();
    }

    let peakDb = -Infinity;
    let peakHz = 0;
    context.beginPath();
    context.strokeStyle = '#e2b34e';
    context.lineWidth = Math.max(1.3 * pixelRatio, 1);
    for (let x = 0; x < width; x += 1) {
      const frequency = frequencyForColumn(x, width);
      const db = dbForFrequency(buffer, frequency, sampleRate);
      if (db > peakDb) {
        peakDb = db;
        peakHz = frequency;
      }
      if (db >= spectrumPeakDb[x]) {
        spectrumPeakDb[x] = db;
        spectrumPeakUntilMs[x] = timestamp + 200;
      } else if (timestamp > spectrumPeakUntilMs[x]) {
        spectrumPeakDb[x] = Math.max(db, spectrumPeakDb[x] - 1.8);
      }
      const y = dbToY(db);
      if (x === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();

    context.beginPath();
    context.strokeStyle = '#f4efe5';
    context.lineWidth = pixelRatio;
    for (let x = 0; x < width; x += 1) {
      const y = dbToY(spectrumPeakDb[x]);
      if (x === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();

    // Live CUTOFF frequency overlay for single-synth inspection (docs/design/05 §3.1).
    if (selectedAnalysisSource && selectedAnalysisSource !== 'mix') {
      const cutoffDef = definitionFor(selectedAnalysisSource, 'vcf.cutoff');
      const cutoffVal = projectState.instruments[selectedAnalysisSource]?.parameters?.['vcf.cutoff'];
      const cutoffHz = cutoffDef && Number.isFinite(cutoffVal)
        ? normalizedToPlainValue(cutoffDef, cutoffVal)
        : null;
      if (Number.isFinite(cutoffHz) && cutoffHz >= 20 && cutoffHz <= 20000) {
        const cx = Math.log(cutoffHz / 20) / Math.log(1000) * width;
        const resVal = projectState.instruments[selectedAnalysisSource]?.parameters?.['vcf.resonance'] ?? 0;
        context.save();
        context.beginPath();
        context.setLineDash([4 * pixelRatio, 3 * pixelRatio]);
        context.strokeStyle = resVal >= 0.65 ? '#e2b34e' : '#7dc5e4';
        context.lineWidth = Math.max(1.2 * pixelRatio, 1);
        context.moveTo(cx, 0);
        context.lineTo(cx, height);
        context.stroke();
        context.setLineDash([]);
        context.font = `${9 * pixelRatio}px ui-monospace, monospace`;
        context.fillStyle = resVal >= 0.65 ? '#ffd85e' : '#cdebf8';
        const label = cutoffHz >= 1000
          ? `CUT ~${(cutoffHz / 1000).toFixed(1)}k${resVal >= 0.65 ? ' · RES' : ''}`
          : `CUT ~${Math.round(cutoffHz)}Hz${resVal >= 0.65 ? ' · RES' : ''}`;
        const alignRight = cx > width * 0.68;
        context.textAlign = alignRight ? 'right' : 'left';
        context.fillText(label, cx + (alignRight ? -4 : 4) * pixelRatio, 11 * pixelRatio);
        context.restore();
      }
    }
    return { peakDb, peakHz };
  }

  function viridisApproximation(value) {
    const clamp = number => Math.min(1, Math.max(0, number));
    return [
      Math.round(255 * clamp(-0.35 + 2.1 * value - 0.85 * value * value)),
      Math.round(255 * clamp(0.06 + 1.25 * value - 0.42 * value * value)),
      Math.round(255 * clamp(0.30 + 1.05 * value - 1.35 * value * value))
    ];
  }

  function drawSpectrogram(buffer, sampleRate, timestamp) {
    const prepared = prepareAnalysisCanvas(spectrogramCanvas);
    if (!prepared) return;
    const { context, width, height, resized } = prepared;
    if (resized) {
      context.fillStyle = '#0d1010';
      context.fillRect(0, 0, width, height);
      spectrogramColumnRemainder = 0;
      lastSpectrogramFrameMs = timestamp;
    }

    const elapsed = Math.max(0, timestamp - (lastSpectrogramFrameMs || timestamp));
    lastSpectrogramFrameMs = timestamp;
    spectrogramColumnRemainder += elapsed * width / 10000;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const columns = reducedMotion
      ? 1
      : Math.min(width, Math.max(1, Math.floor(spectrogramColumnRemainder)));
    if (reducedMotion) spectrogramColumnRemainder = 0;
    else spectrogramColumnRemainder -= Math.floor(spectrogramColumnRemainder);
    if (!reducedMotion) context.drawImage(spectrogramCanvas, -columns, 0);

    const image = context.createImageData(columns, height);
    for (let y = 0; y < height; y += 1) {
      const frequency = frequencyForColumn(height - 1 - y, height);
      const db = dbForFrequency(buffer, frequency, sampleRate);
      const value = Math.max(0, Math.min(1, (db + 100) / 80));
      const [red, green, blue] = viridisApproximation(value);
      for (let x = 0; x < columns; x += 1) {
        const offset = (y * columns + x) * 4;
        image.data[offset] = red;
        image.data[offset + 1] = green;
        image.data[offset + 2] = blue;
        image.data[offset + 3] = 255;
      }
    }
    context.putImageData(image, width - columns, 0);

    // Repeat-horizon vertical gridline on Spectrogram when Subharmonicon cycle wraps.
    const phase = currentSubharmoniconPhaseFraction();
    if (phase && subharmoniconPhase.running) {
      if (lastSpectrogramPhaseFraction >= 0 && phase.fraction < lastSpectrogramPhaseFraction) {
        context.save();
        context.fillStyle = 'rgba(226, 179, 78, 0.72)';
        context.fillRect(width - columns, 0, Math.max(1, Math.min(2, columns)), height);
        context.restore();
      }
      lastSpectrogramPhaseFraction = phase.fraction;
    } else {
      lastSpectrogramPhaseFraction = -1;
    }
  }

  function noteNameForFrequency(frequency) {
    if (!Number.isFinite(frequency) || frequency <= 0) return '—';
    const midi = Math.round(69 + 12 * Math.log2(frequency / 440));
    const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
    return `${names[(midi % 12 + 12) % 12]}${Math.floor(midi / 12) - 1}`;
  }

  function setPerformanceMeterIdle(label = 'Audio idle') {
    performanceCard.dataset.meterState = 'idle';
    performanceMeterFill.style.width = '0%';
    performanceMeterReadout.value = label;
    lastMeterFrameMs = 0;
    meterClipUntilMs = 0;
  }

  function renderPerformanceMeter(timestamp) {
    const graph = audioAnalysisGraph;
    if (!graph?.meterConnected || audioContext?.state !== 'running' ||
      timestamp - lastMeterFrameMs < 50) return;
    lastMeterFrameMs = timestamp;
    graph.meterAnalyser.getFloatTimeDomainData(graph.meterBuffer);
    let samplePeak = 0;
    for (const sample of graph.meterBuffer) samplePeak = Math.max(samplePeak, Math.abs(sample));
    if (samplePeak >= 0.98) meterClipUntilMs = timestamp + 2000;
    const clipAfterglow = timestamp < meterClipUntilMs;
    const volts = samplePeak / sourceOutputGain('mix');
    performanceCard.dataset.meterState = clipAfterglow ? 'clip' : 'running';
    performanceMeterFill.style.width = `${Math.min(100, samplePeak * 100).toFixed(1)}%`;
    performanceMeterReadout.value = `Rack · ${volts.toFixed(2)} V sample peak${
      clipAfterglow ? ' · CLIP RISK' : ''
    }`;
    updatePerformStrip(samplePeak);
  }

  function renderAnalysisFrame(timestamp) {
    requestAnimationFrame(renderAnalysisFrame);
    for (const [token, active] of activeKeyboardPads) {
      if (active.releaseAt !== undefined && audioContext?.currentTime >= active.releaseAt) {
        releaseKeyboardPad(token);
      }
    }
    renderPerformanceMeter(timestamp);
    updatePolyrhythmCursors();
    if (visualizerInstance && (visualizerDetails?.open || visualizerInstance.isRecordingVideo() || visualizerInstance.isPopoutOpen() || visualizerCard?.dataset.theater === 'true')) {
      visualizerInstance.renderFrame(timestamp);
    }
    if (earAuditionEndsAt > 0 && performance.now() >= earAuditionEndsAt) {
      finishEarAudition();
    }
    if (projectState.ui?.mode !== 'practice' || !audioAnalysisGraph?.connected ||
      audioContext?.state !== 'running' || timestamp - lastAnalysisFrameMs < 50) return;
    lastAnalysisFrameMs = timestamp;

    const analyser = audioAnalysisGraph.analyzers[selectedAnalysisSource];
    const buffers = audioAnalysisGraph.buffers[selectedAnalysisSource];
    analyser.getFloatTimeDomainData(buffers.time);
    analyser.getFloatFrequencyData(buffers.frequency);
    drawScope(buffers.time, selectedAnalysisSource);
    const spectrum = drawSpectrum(buffers.frequency, audioContext.sampleRate, timestamp);
    drawSpectrogram(buffers.frequency, audioContext.sampleRate, timestamp);

    const sourceName = selectedAnalysisSource === 'mix'
      ? 'Rack mix'
      : appData.specs[selectedAnalysisSource].name;
    const voltsPerFloat = 1 / sourceOutputGain(selectedAnalysisSource);
    let sumSquares = 0;
    let truePeak = 0;
    for (const sample of buffers.time) {
      sumSquares += sample * sample;
      truePeak = Math.max(truePeak, Math.abs(sample));
    }
    const rmsVolts = Math.sqrt(sumSquares / buffers.time.length) * voltsPerFloat;
    const peakLabel = selectedAnalysisSource === 'subharmonicon'
      ? `${noteNameForFrequency(spectrum.peakHz)} · ${Math.round(spectrum.peakHz)} Hz`
      : `${Math.round(spectrum.peakHz)} Hz`;
    analysisReadout.value = `${sourceName} · ${rmsVolts.toFixed(2)} Vrms · ` +
      `${(truePeak * voltsPerFloat).toFixed(2)} V peak · strongest ${peakLabel}`;
    if (timestamp - lastStemAnalysisMs >= 400) {
      lastStemAnalysisMs = timestamp;
      updateStemMetersAndInsights(timestamp);
    }
  }

  function stackedInputEntries() {
    const byInput = new Map();
    for (const patch of projectState.patches) {
      const key = endpointKey(patch.to);
      if (!byInput.has(key)) byInput.set(key, { key, endpoint: patch.to, patches: [] });
      byInput.get(key).patches.push(patch);
    }
    return [...byInput.values()].filter(entry => entry.patches.length >= 2);
  }

  function setInspectorTab(tabId) {
    if (!inspectorPanel || !tabId) return;
    inspectorPanel.dataset.activeTab = tabId;
    if (inspectorBody) inspectorBody.scrollTop = 0;
    for (const tab of inspectorTabs) {
      tab.setAttribute('aria-selected', String(tab.dataset.inspectorTab === tabId));
    }
    if (tabId === 'more') {
      renderSessionRecap();
      renderSnapshots();
      markRecapSeen();
    }
  }

  function selectAnalysisSourceById(sourceId) {
    setInspectorTab('sound');
    const tab = analysisTabs.find(candidate => candidate.dataset.analysisSource === sourceId);
    if (tab) tab.click();
  }

  function syncStemMeterSelection() {
    if (!analysisStemMeters) return;
    for (const btn of analysisStemMeters.querySelectorAll('.analysis-stem')) {
      btn.dataset.selected = String(btn.dataset.stem === selectedAnalysisSource);
    }
  }

  function computeLowBandRatio(freqDb, sampleRate) {
    const binHz = sampleRate / (freqDb.length * 2);
    const startBin = Math.max(1, Math.floor(30 / binHz));
    const lowEndBin = Math.min(freqDb.length - 1, Math.ceil(220 / binHz));
    const highEndBin = Math.min(freqDb.length - 1, Math.ceil(6000 / binHz));
    let lowEnergy = 0;
    let totalEnergy = 0;
    for (let i = startBin; i <= highEndBin; i += 1) {
      const db = freqDb[i];
      if (!Number.isFinite(db) || db < -90) continue;
      const mag = 10 ** (db / 20);
      const energy = mag * mag;
      totalEnergy += energy;
      if (i <= lowEndBin) lowEnergy += energy;
    }
    return totalEnergy > 1e-12 ? lowEnergy / totalEnergy : 0;
  }

  function renderAnalysisInsights(items) {
    if (soundTabDot) soundTabDot.hidden = !items.some(item => item.level === 'warn');
    if (!analysisInsights) return;
    const key = items.map(item => `${item.id}:${item.level}:${item.title}:${item.body}`).join('|');
    if (key === lastAnalysisInsightsKey) return;
    lastAnalysisInsightsKey = key;
    analysisInsights.replaceChildren(...items.map(item => {
      const box = document.createElement('div');
      box.className = 'analysis-insight';
      box.dataset.level = item.level;
      const text = document.createElement('p');
      const strong = document.createElement('strong');
      strong.textContent = `${item.title}: `;
      text.append(strong, document.createTextNode(item.body));
      box.append(text);
      if (item.actions?.length) {
        const actions = document.createElement('div');
        actions.className = 'analysis-insight__actions';
        for (const action of item.actions) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'analysis-insight__btn';
          button.textContent = action.label;
          button.addEventListener('click', action.onClick);
          actions.append(button);
        }
        box.append(actions);
      }
      return box;
    }));
  }

  function updateStemMetersAndInsights(timestamp) {
    if (!audioAnalysisGraph?.connected || !audioContext) return;
    const ids = ['dfam', 'mother32', 'subharmonicon'];
    const sampleRate = audioContext.sampleRate || 48000;
    for (const id of ids) {
      const analyser = audioAnalysisGraph.analyzers[id];
      const buffers = audioAnalysisGraph.buffers[id];
      if (!analyser || !buffers) continue;
      if (id !== selectedAnalysisSource) {
        analyser.getFloatTimeDomainData(buffers.time);
        analyser.getFloatFrequencyData(buffers.frequency);
      }
      let sumSq = 0;
      let peak = 0;
      for (let i = 0; i < buffers.time.length; i += 1) {
        const sample = buffers.time[i];
        sumSq += sample * sample;
        const abs = Math.abs(sample);
        if (abs > peak) peak = abs;
      }
      const rms = Math.sqrt(sumSq / buffers.time.length);
      const rmsDb = 20 * Math.log10(Math.max(rms, 1e-5));
      const peakDb = 20 * Math.log10(Math.max(peak, 1e-5));
      const stem = liveAudioSnapshot.stems[id];
      const isRunning = Boolean(coachTransport[id]?.running);
      if (isRunning) { if (!stem.runningSinceMs) stem.runningSinceMs = timestamp; } else { stem.runningSinceMs = 0; }
      if (rmsDb > -52) {
        stem.lastActiveAtMs = timestamp;
        stem.smoothRmsDb = stem.smoothRmsDb < -80 ? rmsDb : (stem.smoothRmsDb * 0.65 + rmsDb * 0.35);
      } else if (!stem.lastActiveAtMs || timestamp - stem.lastActiveAtMs > 2400) {
        stem.smoothRmsDb = rmsDb;
      }
      stem.rmsDb = rmsDb;
      stem.peakDb = peakDb;
      stem.lowBandRatio = computeLowBandRatio(buffers.frequency, sampleRate);
      stem.active = rmsDb > -52 || (stem.lastActiveAtMs > 0 && timestamp - stem.lastActiveAtMs < 2400);

      const meterEl = analysisStemMeters?.querySelector(`.analysis-stem[data-stem="${id}"]`);
      if (meterEl) {
        meterEl.dataset.active = String(stem.active);
        meterEl.dataset.selected = String(selectedAnalysisSource === id);
        const dbEl = meterEl.querySelector('.analysis-stem__db');
        const fillEl = meterEl.querySelector('.analysis-stem__fill');
        if (dbEl) {
          dbEl.textContent = stem.active ? `${Math.round(stem.rmsDb)} dB` : (isRunning ? 'quiet' : 'idle');
        }
        if (fillEl) {
          const pct = Math.max(0, Math.min(100, ((stem.rmsDb + 64) / 64) * 100));
          fillEl.style.width = `${stem.active ? Math.max(6, pct) : 0}%`;
        }
      }
    }
    liveAudioSnapshot.updatedAt = timestamp;

    const insights = [];
    const activeIds = ids.filter(id => liveAudioSnapshot.stems[id].active);

    for (const id of ids) {
      const stem = liveAudioSnapshot.stems[id];
      const isRunning = Boolean(coachTransport[id]?.running);
      const isSuppressed = voiceMixState[id]?.muted || (voiceMixState[id]?.serialBypass && isSerialPatched(id));
      if (!isSuppressed && isRunning && stem.runningSinceMs > 0 && timestamp - stem.runningSinceMs > 2600 && !stem.active) {
        const name = appData.specs[id]?.name ?? id;
        const hint = id === 'subharmonicon'
          ? 'Check VOLUME, CUTOFF, or assign a RHYTHM to SEQ 1/2.'
          : 'Check VOLUME, CUTOFF, or VCA level on the panel.';
        insights.push({
          id: `silent-${id}`,
          level: 'warn',
          title: `${name} is running but silent`,
          body: hint,
          actions: [{
            label: `Inspect ${name}`,
            onClick: () => { jumpToSection(id); selectAnalysisSourceById(id); }
          }]
        });
      }
    }

    if (activeIds.length >= 2 && insights.length < 2) {
      const sorted = [...activeIds].sort((a, b) => liveAudioSnapshot.stems[b].smoothRmsDb - liveAudioSnapshot.stems[a].smoothRmsDb);
      const loudest = sorted[0];
      const quietest = sorted[sorted.length - 1];
      const spread = liveAudioSnapshot.stems[loudest].smoothRmsDb - liveAudioSnapshot.stems[quietest].smoothRmsDb;
      if (spread > 11) {
        const loudName = appData.specs[loudest]?.name ?? loudest;
        const quietName = appData.specs[quietest]?.name ?? quietest;
        insights.push({
          id: `imbalance-${quietest}`,
          level: 'warn',
          title: `${quietName} sits ${Math.round(spread)} dB below ${loudName}`,
          body: `Raise ${quietName} VOLUME or pull ${loudName} back slightly so both voices read clearly.`,
          actions: [{
            label: `Inspect ${quietName}`,
            onClick: () => { jumpToSection(quietest); selectAnalysisSourceById(quietest); }
          }]
        });
      }
    }

    if (insights.length < 2 && liveAudioSnapshot.stems.mother32.active && liveAudioSnapshot.stems.subharmonicon.active) {
      const m32 = liveAudioSnapshot.stems.mother32;
      const sub = liveAudioSnapshot.stems.subharmonicon;
      if (m32.lowBandRatio > 0.42 && sub.lowBandRatio > 0.42 && m32.smoothRmsDb > -44 && sub.smoothRmsDb > -44) {
        insights.push({
          id: 'low-overlap',
          level: 'info',
          title: 'Low-end overlap below 220 Hz',
          body: 'Mother-32 and Subharmonicon are both carrying heavy bass energy. Opening one filter or raising an octave will separate them.',
          actions: [{
            label: 'Inspect Subharmonicon',
            onClick: () => { jumpToSection('subharmonicon'); selectAnalysisSourceById('subharmonicon'); }
          }]
        });
      }
    }

    const stacked = stackedInputEntries();
    for (const id of ids) {
      if (insights.length >= 2) break;
      if (!isSerialPatched(id)) continue;
      const name = appData.specs[id]?.name ?? id;
      const bypassed = voiceMixState[id].serialBypass;
      insights.push({
        id: `serial-${id}`,
        level: 'info',
        title: bypassed ? `${name} serial-only (dry off)` : `${name} serial audio + dry mix`,
        body: bypassed
          ? `${name} is feeding EXT AUDIO with its direct output muted, matching an unplugged rear 1/4" cable.`
          : `${name} feeds another synth's EXT AUDIO while still mixed directly. Turn dry output off to hear pure serial filtering.`,
        actions: [{
          label: bypassed ? 'Restore dry output' : 'Dry output off (serial)',
          onClick: () => toggleSerialBypass(id)
        }]
      });
    }
    if (stacked.length && insights.length < 2) {
      const first = stacked[0];
      const label = endpointDisplayName(first.endpoint);
      insights.push({
        id: `stacked-${first.key}`,
        level: 'info',
        title: `Stacked input on ${label} (${first.patches.length} cables)`,
        body: 'This app sums stacked CV cables automatically; on hardware you would patch them through a mixer first.',
        actions: [{
          label: 'Trace signal',
          onClick: () => {
            if (!traceMode) setTraceMode(true);
            hoveredTraceJack = first.endpoint;
            jumpToSection(first.endpoint.instrumentId);
            scheduleCableDraw();
          }
        }]
      });
    }

    if (!insights.length && activeIds.length >= 2) {
      const names = activeIds.map(id => appData.specs[id]?.name ?? id);
      const rmsValues = activeIds.map(id => liveAudioSnapshot.stems[id].smoothRmsDb);
      const spread = Math.round(Math.max(...rmsValues) - Math.min(...rmsValues));
      insights.push({
        id: `balanced-${activeIds.join('-')}`,
        level: 'ok',
        title: 'Balanced mix',
        body: `${names.join(', ')} are all audible within ~${spread} dB.`
      });
    }

    if (statusStemPills) {
      const warnIds = new Set();
      for (const item of insights) {
        if (item.level !== 'warn') continue;
        const m = /^(?:silent|imbalance)-(.+)$/.exec(item.id);
        if (m) warnIds.add(m[1]);
      }
      for (const container of [statusStemPills, performMutes].filter(Boolean)) {
        for (const pill of container.querySelectorAll('.status-stem[data-stem]')) {
          const id = pill.dataset.stem;
          const stem = liveAudioSnapshot.stems[id];
          const state = warnIds.has(id) ? 'warn' : (stem?.active ? 'ok' : 'idle');
          pill.dataset.state = state;
        }
      }
    }
    renderAnalysisInsights(insights.slice(0, 2));
  }

  const patchGrades = ['suggested', 'natural', 'creative', 'occupied', 'connected', 'unusable'];

  function activeSuggestedCablePairs() {
    const pairs = [];
    const addFromTargets = targets => {
      const jacks = (targets ?? []).filter(target => target?.kind === 'jack');
      if (jacks.length < 2) return;
      const outs = jacks.filter(target => jackElement({ instrumentId: target.instrumentId, jackId: target.targetId })?.dataset.direction === 'out');
      const ins = jacks.filter(target => jackElement({ instrumentId: target.instrumentId, jackId: target.targetId })?.dataset.direction === 'in');
      if (outs.length && ins.length) {
        pairs.push({
          from: { instrumentId: outs[0].instrumentId, jackId: outs[0].targetId },
          to: { instrumentId: ins[0].instrumentId, jackId: ins[0].targetId }
        });
      }
    };
    addFromTargets(activeCoachCue?.targets);
    const nextRecipeStep = (activeRecipeSteps ?? []).find(step => !step.done);
    if (nextRecipeStep) addFromTargets(nextRecipeStep.targets);
    if (guidedProposal?.cable) pairs.push({ from: guidedProposal.cable.from, to: guidedProposal.cable.to });
    for (const proposal of variationOffer?.proposals ?? []) {
      if (proposal.cableSuggestion) pairs.push({ from: proposal.cableSuggestion.from, to: proposal.cableSuggestion.to });
    }
    return pairs;
  }

  function refreshSelection() {
    const source = selectedOutput ?? selectedInput;
    const partnerDirection = selectedOutput ? 'in' : selectedInput ? 'out' : null;
    const preview = selectedOutput ? previewInput : previewOutput;
    // Grade every possible partner against the current patch (docs/design/10).
    targetGrades = source
      ? new Map(coachEngine.gradeTargets(source, coachRackState(), coachSessionModel)
        .map(entry => [endpointKey(entry.endpoint), entry]))
      : new Map();
    const cueDestinationKeys = new Set();
    const cueDestinationEndpoints = [];
    if (source) {
      for (const pair of activeSuggestedCablePairs()) {
        const partner = selectedOutput && endpointsMatch(pair.from, selectedOutput)
          ? pair.to
          : (selectedInput && endpointsMatch(pair.to, selectedInput) ? pair.from : null);
        if (!partner) continue;
        const key = endpointKey(partner);
        if (!cueDestinationKeys.has(key)) {
          cueDestinationKeys.add(key);
          cueDestinationEndpoints.push(partner);
          const existing = targetGrades.get(key);
          targetGrades.set(key, {
            ...(existing ?? { endpoint: partner, reasons: [] }),
            endpoint: partner,
            grade: 'suggested',
            suggestionRank: -1,
            summary: `Suggested target · ${existing?.summary || 'completes the active suggestion'}`
          });
        }
      }
    }
    for (const jack of rack.querySelectorAll('.jack')) {
      const endpoint = { instrumentId: jack.dataset.instrumentId, jackId: jack.dataset.jackId };
      const key = endpointKey(endpoint);
      const isSelected = Boolean(source && endpointsMatch(source, endpoint));
      const isCandidate = Boolean(partnerDirection && jack.dataset.direction === partnerDirection);
      const grade = isCandidate ? targetGrades.get(key) : null;
      const isPreview = Boolean(preview && endpointsMatch(preview, endpoint));
      const isCueDest = Boolean(isCandidate && cueDestinationKeys.has(key));
      jack.classList.toggle('jack--selected', isSelected);
      jack.classList.toggle('jack--source-selected', Boolean(isSelected && selectedOutput));
      jack.classList.toggle('jack--destination-selected', Boolean(isSelected && selectedInput));
      jack.classList.toggle('jack--compatible-target', isCandidate);
      jack.classList.toggle('jack--cue-destination', isCueDest);
      jack.classList.toggle('jack--preview-target', isPreview);
      jack.classList.toggle('jack--preview-source', Boolean(isPreview && selectedInput));
      jack.classList.toggle('jack--not-target', Boolean(source && !isSelected && !isCandidate));
      for (const name of patchGrades) jack.classList.toggle(`jack--grade-${name}`, grade?.grade === name);
      if (grade) jack.dataset.patchGrade = grade.grade;
      else delete jack.dataset.patchGrade;
      jack.setAttribute('aria-pressed', String(isSelected));
      if (isCandidate) {
        const connection = selectedOutput
          ? `Connect ${endpointLabel(selectedOutput)} to ${jack.dataset.baseLabel}`
          : `Connect ${jack.dataset.baseLabel} to ${endpointLabel(selectedInput)}`;
        jack.setAttribute('aria-label', grade?.summary ? `${connection}. ${grade.summary}` : connection);
      } else {
        jack.setAttribute('aria-label', jack.dataset.baseLabel);
      }
    }
    syncPatchAssistNav(source, cueDestinationEndpoints);
    renderPatchSuggestions(source);
    const suggestedCount = [...targetGrades.values()].filter(entry => entry.grade === 'suggested').length;
    const fits = suggestedCount ? ` ${suggestedCount} fit${suggestedCount === 1 ? 's' : ''} your patch.` : '';
    const targetHint = cueDestinationEndpoints.length
      ? ` Suggested target: ${cueDestinationEndpoints.map(endpointLabel).join(', ')}.`
      : '';
    patchAssistLegend.hidden = !source;
    if (source) setInspectorTab('play');
    if (!source) {
      patchAssist.hidden = true;
      patchAssistText.textContent = 'Choose a highlighted input.';
    } else if (preview) {
      const from = selectedOutput ?? previewOutput;
      const to = selectedOutput ? previewInput : selectedInput;
      const reasons = targetGrades.get(endpointKey(preview))?.reasons ?? [];
      patchAssist.hidden = false;
      patchAssistText.textContent = `Connect ${endpointLabel(from)} → ${endpointLabel(to)}.` +
        `${reasons.length ? ` ${reasons.join(' ')}` : ''} Click to complete; Escape cancels.`;
    } else if (selectedOutput) {
      patchAssist.hidden = false;
      patchAssistText.textContent = `${endpointLabel(selectedOutput)} is the source.${targetHint} Choose a glowing input; Escape cancels.${fits}`;
    } else {
      const occupants = projectState.patches.filter(patch => endpointsMatch(patch.to, selectedInput));
      const note = occupants.length
        ? ` It already receives ${occupants.map(patch => endpointLabel(patch.from)).join(', ')}; another source needs a mixer.`
        : '';
      patchAssist.hidden = false;
      patchAssistText.textContent = `${endpointLabel(selectedInput)} is the destination.${note}${targetHint} Choose a glowing output; Escape cancels.${fits}`;
    }
  }

  function updateSummary() {
    const mode = projectState.ui?.mode ?? 'practice';
    stateSummary.innerHTML = `
      <span><strong>${projectState.patches.length}</strong> cables</span>
      <span><strong>${allParametersCount()}</strong> parameters</span>
      <span><strong>${appData.calibrationManifest.slotCount}</strong> calibration slots</span>
      <span><strong>${mode}</strong> mode</span>
      <span><strong>${location.protocol.replace(':', '') || 'local'}</strong> runtime</span>
    `;
    document.body.dataset.mode = mode;
    document.querySelector('#modeBtn').textContent = mode === 'practice'
      ? 'Switch to Perform'
      : 'Switch to Practice';
    if (mode === 'perform' && activeCoachCue?.kind !== 'warning') hintCard.hidden = true;
    else if (activeCoachCue) hintCard.hidden = false;
    updateRepeatHorizon();
    syncAudioAnalysisMode();
  }

  function jackElement(endpoint) {
    return rack.querySelector(
      `.jack[data-instrument-id="${endpoint.instrumentId}"][data-jack-id="${endpoint.jackId}"]`
    );
  }

  function jackSocketElement(endpoint) {
    return jackElement(endpoint)?.querySelector('.jack__socket') ?? null;
  }

  function cableAnchor(endpoint, layerBounds) {
    const socket = jackSocketElement(endpoint);
    if (!socket) return null;
    const bounds = socket.getBoundingClientRect();
    return {
      x: bounds.left + bounds.width / 2 - layerBounds.left,
      y: bounds.top + bounds.height / 2 - layerBounds.top
    };
  }

  function cableCurve(from, to) {
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const slack = Math.min(210, Math.max(42, distance * 0.14));
    const sagY = Math.max(from.y, to.y) + slack;
    return `M ${from.x} ${from.y} C ${from.x} ${sagY}, ${to.x} ${sagY}, ${to.x} ${to.y}`;
  }

  function scheduleCableDraw() {
    if (cableDrawFrame) return;
    cableDrawFrame = requestAnimationFrame(() => {
      cableDrawFrame = 0;
      fitJackNames();
      drawCables();
    });
  }

  // Panel legends keep their hardware wording, so a legend wider than its cell is
  // drawn smaller rather than clipped. The ellipsis remains only below the floor.
  function fitJackNames() {
    const width = rack.getBoundingClientRect().width;
    if (width === jackNameFitWidth) return;
    jackNameFitWidth = width;
    const names = [...rack.querySelectorAll('.jack__name')];
    for (const name of names) name.style.removeProperty('--jack-name-fit');
    const fits = names.map(name => {
      if (name.scrollWidth <= name.clientWidth) return 1;
      const padding = parseFloat(getComputedStyle(name).paddingLeft) * 2;
      const ratio = (name.clientWidth - padding) / (name.scrollWidth - padding);
      return Math.max(0.7, Math.floor(ratio * 0.98 * 1000) / 1000);
    });
    names.forEach((name, index) => {
      if (fits[index] < 1) name.style.setProperty('--jack-name-fit', String(fits[index]));
    });
  }

  // ─── Finding suggested targets anywhere on the rack ───────────────────────────────
  const prefersReducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const locatorArrows = { up: '↑', down: '↓', left: '←', right: '→' };

  // The part of the window where rack content is actually visible: below the sticky
  // header and above the narrow-layout hint sheet.
  function visibleViewport() {
    const headerBottom = getComputedStyle(appHeader).position === 'sticky'
      ? Math.max(0, appHeader.getBoundingClientRect().bottom)
      : 0;
    const dockCovers = getComputedStyle(hintDock).position === 'fixed' && !hintCard.hidden;
    const dockTop = dockCovers ? hintDock.getBoundingClientRect().top : window.innerHeight;
    return { top: headerBottom, bottom: Math.min(window.innerHeight, dockTop), left: 0, right: window.innerWidth };
  }

  const rectVisible = (rect, view) => rect.bottom > view.top + 4 && rect.top < view.bottom - 4 &&
    rect.right > view.left + 4 && rect.left < view.right - 4;

  function pulseElements(elements) {
    for (const element of elements) {
      element.classList.remove('is-located');
      void element.offsetWidth;
      element.classList.add('is-located');
    }
  }

  // Scroll so every target fits when possible; otherwise bring the first into view and let
  // the edge locators point at the rest.
  function revealElements(elements, { onlyIfHidden = false } = {}) {
    const targets = elements.filter(Boolean);
    if (!targets.length) return;
    const view = visibleViewport();
    const rects = targets.map(element => element.getBoundingClientRect());
    if (!onlyIfHidden || !rects.every(rect => rectVisible(rect, view))) {
      const top = Math.min(...rects.map(rect => rect.top));
      const bottom = Math.max(...rects.map(rect => rect.bottom));
      const deltaY = bottom - top <= view.bottom - view.top - 48
        ? (top + bottom) / 2 - (view.top + view.bottom) / 2
        : rects[0].top - view.top - 24;
      const first = rects[0];
      const deltaX = first.left < view.left ? first.left - view.left - 24
        : first.right > view.right ? first.right - view.right + 24 : 0;
      window.scrollBy({ top: deltaY, left: deltaX, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
    pulseElements(targets);
  }

  function targetLabel(target) {
    if (target.kind === 'jack') return endpointLabel({ instrumentId: target.instrumentId, jackId: target.targetId });
    const definition = definitionFor(target.instrumentId, target.targetId);
    return `${appData.specs[target.instrumentId]?.name ?? target.instrumentId} ${definition?.name ?? target.targetId}`;
  }

  // The cable the active hint recommends, drawn as a dotted ghost across the rack.
  function ghostCableForCue() {
    if (!activeCoachCue || hintCard.hidden) return null;
    const jacks = (activeCoachCue.targets ?? []).filter(target => target.kind === 'jack')
      .map(target => ({ instrumentId: target.instrumentId, jackId: target.targetId }));
    const from = jacks.find(endpoint => jackFor(endpoint)?.dir === 'out');
    const to = jacks.find(endpoint => jackFor(endpoint)?.dir === 'in');
    if (!from || !to) return null;
    const patched = projectState.patches.some(patch => endpointsMatch(patch.from, from) && endpointsMatch(patch.to, to));
    return patched ? null : { from, to };
  }

  function updateTargetLocators() {
    const view = visibleViewport();
    const directionOf = rect => rect.bottom <= view.top + 4 ? 'up'
      : rect.top >= view.bottom - 4 ? 'down'
        : rect.right <= view.left + 4 ? 'left'
          : rect.left >= view.right - 4 ? 'right' : null;
    const entries = [];
    if (activeCoachCue && !hintCard.hidden) {
      for (const target of activeCoachCue.targets ?? []) {
        const element = coachTargetElement(target);
        const rect = element?.getBoundingClientRect();
        const direction = rect && directionOf(rect);
        if (direction) entries.push({ direction, rect, elements: [element], text: targetLabel(target), kind: 'hint' });
      }
    }
    if (selectedOutput || selectedInput) {
      const groups = {};
      for (const grade of targetGrades.values()) {
        if (grade.grade !== 'suggested') continue;
        const element = jackElement(grade.endpoint);
        const rect = element?.getBoundingClientRect();
        const direction = rect && directionOf(rect);
        if (direction) (groups[direction] ??= []).push({ element, rect, endpoint: grade.endpoint });
      }
      for (const [direction, items] of Object.entries(groups)) {
        items.sort((a, b) => direction === 'up' ? b.rect.bottom - a.rect.bottom : a.rect.top - b.rect.top);
        const instruments = [...new Set(items.map(item => appData.specs[item.endpoint.instrumentId].name))].join(', ');
        entries.push({
          direction,
          rect: items[0].rect,
          elements: [items[0].element],
          text: items.length === 1
            ? endpointLabel(items[0].endpoint)
            : `${items.length} fitting ${selectedOutput ? 'inputs' : 'outputs'} on ${instruments}`,
          kind: 'selection'
        });
      }
    }
    const shown = entries.slice(0, 6);
    const signature = shown.map(entry => `${entry.kind}:${entry.direction}:${entry.text}:${Math.round(view.top)}:${Math.round(view.bottom)}`).join('|');
    locatorEntries = shown;
    if (signature === locatorSignature) return;
    locatorSignature = signature;
    // One wrapping row per edge, centred over the visible rack, so chips never overlap.
    const rackBounds = rackShell.getBoundingClientRect();
    const centreX = Math.min(view.right - 16, Math.max(view.left + 16,
      (Math.max(rackBounds.left, view.left) + Math.min(rackBounds.right, view.right)) / 2));
    const rows = {};
    shown.forEach((entry, index) => {
      if (!rows[entry.direction]) {
        const row = document.createElement('div');
        row.className = `target-locator-row target-locator-row--${entry.direction}`;
        if (entry.direction === 'up') {
          row.style.top = `${view.top + 10}px`;
          row.style.left = `${centreX}px`;
        } else if (entry.direction === 'down') {
          row.style.bottom = `${window.innerHeight - view.bottom + 10}px`;
          row.style.left = `${centreX}px`;
        } else {
          row.style.top = `${(view.top + view.bottom) / 2}px`;
          row.style[entry.direction] = '10px';
        }
        rows[entry.direction] = row;
      }
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `target-locator target-locator--${entry.direction} target-locator--${entry.kind}`;
      chip.dataset.locator = String(index);
      chip.textContent = `${locatorArrows[entry.direction]} ${entry.text}`;
      chip.setAttribute('aria-label', `Scroll to ${entry.text}`);
      rows[entry.direction].append(chip);
    });
    targetLocator.replaceChildren(...Object.values(rows));
  }

  function syncPatchAssistNav(source, cueDestinations = []) {
    if (!patchAssistNav) return;
    const fitActive = document.body.dataset.rackView === 'fit';
    const fitBtn = patchAssistNav.querySelector('[data-patch-fit]');
    if (fitBtn) {
      fitBtn.setAttribute('aria-pressed', String(fitActive));
      fitBtn.textContent = fitActive ? 'Full size' : 'Fit all 3';
    }
    const suggestedSynths = new Set();
    const targetSynths = new Set(cueDestinations.map(endpoint => endpoint.instrumentId));
    if (source) {
      for (const entry of targetGrades.values()) {
        if (entry.grade === 'suggested') suggestedSynths.add(entry.endpoint.instrumentId);
      }
    }
    for (const button of patchAssistNav.querySelectorAll('[data-patch-jump]')) {
      button.dataset.hasSuggested = String(suggestedSynths.has(button.dataset.patchJump));
      button.dataset.hasTarget = String(targetSynths.has(button.dataset.patchJump));
    }
  }

  function renderPatchSuggestions(source) {
    const suggested = source
      ? [...targetGrades.values()]
        .filter(entry => entry.grade === 'suggested')
        .sort((left, right) => (left.suggestionRank ?? Infinity) - (right.suggestionRank ?? Infinity))
        .slice(0, 5)
      : [];
    const key = source ? `${endpointKey(source)}|${suggested.map(entry => endpointKey(entry.endpoint)).join(',')}` : '';
    patchAssistSuggestions.hidden = !suggested.length;
    // Rebuild only when the list changes, so a focused button survives hover previews.
    if (key === patchSuggestionsKey) return;
    patchSuggestionsKey = key;
    patchAssistSuggestions.replaceChildren(...suggested.map(entry => {
      const item = document.createElement('li');
      const show = document.createElement('button');
      show.type = 'button';
      show.className = 'patch-suggestion';
      show.dataset.action = 'show';
      show.dataset.endpoint = endpointKey(entry.endpoint);
      const name = document.createElement('strong');
      name.textContent = endpointLabel(entry.endpoint);
      const why = document.createElement('span');
      why.textContent = entry.summary;
      show.append(name, why);
      const connect = document.createElement('button');
      connect.type = 'button';
      connect.className = 'patch-suggestion__connect';
      connect.dataset.action = 'connect';
      connect.dataset.endpoint = endpointKey(entry.endpoint);
      connect.textContent = 'Connect';
      connect.setAttribute('aria-label', `Connect ${endpointLabel(entry.endpoint)}`);
      item.append(show, connect);
      return item;
    }));
  }

  function endpointDisplayName(endpoint) {
    if (!endpoint) return '';
    const spec = appData.specs[endpoint.instrumentId];
    const jack = spec?.patchbay?.jacks?.find(item => item.id === endpoint.jackId);
    const synthName = spec?.name ?? endpoint.instrumentId;
    return `${synthName} ${jack?.name ?? endpoint.jackId}`;
  }

  function setTraceMode(enabled, { record = true } = {}) {
    traceMode = Boolean(enabled);
    document.body.dataset.traceMode = traceMode ? 'on' : 'off';
    if (traceBtn) traceBtn.setAttribute('aria-pressed', String(traceMode));
    if (!traceMode) hoveredTraceJack = null;
    if (record && audioRecorder.recording) {
      audioRecorder.noteActivity({
        kind: 'trace-mode',
        id: 'traceBtn',
        pressed: String(traceMode),
        text: traceMode ? 'Enabled Trace signal overlay' : 'Disabled Trace signal overlay'
      });
    }
    scheduleCableDraw();
  }

  const internalTraceBridges = new Map([
    ['mother32/mult-in', ['mother32/mult-1-out', 'mother32/mult-2-out']],
    ['mother32/mult-1-out', ['mother32/mult-in', 'mother32/mult-2-out']],
    ['mother32/mult-2-out', ['mother32/mult-in', 'mother32/mult-1-out']]
  ]);

  function computeTracedChain(focus) {
    const patchIds = new Set();
    const jackKeys = new Set();
    const visitedInstruments = new Set();
    if (!focus) return { patchIds, jackKeys, visitedInstruments, focusPatch: null, focusJack: null };

    let focusPatch = null;
    let focusJack = null;
    const queue = [];

    if (focus.type === 'patch') {
      focusPatch = projectState.patches.find(item => item.id === focus.patchId) ?? null;
      if (!focusPatch) return { patchIds, jackKeys, visitedInstruments, focusPatch: null, focusJack: null };
      patchIds.add(focusPatch.id);
      const fromKey = endpointKey(focusPatch.from);
      const toKey = endpointKey(focusPatch.to);
      jackKeys.add(fromKey);
      jackKeys.add(toKey);
      visitedInstruments.add(focusPatch.from.instrumentId);
      visitedInstruments.add(focusPatch.to.instrumentId);
      if (traceMode) queue.push(fromKey, toKey);
    } else if (focus.type === 'jack' && focus.endpoint) {
      focusJack = focus.endpoint;
      const startKey = endpointKey(focus.endpoint);
      jackKeys.add(startKey);
      visitedInstruments.add(focus.endpoint.instrumentId);
      queue.push(startKey);
    }

    if (traceMode && queue.length) {
      const seen = new Set(queue);
      while (queue.length) {
        const key = queue.shift();
        for (const bridged of internalTraceBridges.get(key) ?? []) {
          if (!seen.has(bridged)) {
            seen.add(bridged);
            jackKeys.add(bridged);
            queue.push(bridged);
          }
        }
        for (const patch of projectState.patches) {
          const fromKey = endpointKey(patch.from);
          const toKey = endpointKey(patch.to);
          if (fromKey === key || toKey === key) {
            patchIds.add(patch.id);
            visitedInstruments.add(patch.from.instrumentId);
            visitedInstruments.add(patch.to.instrumentId);
            if (!seen.has(fromKey)) { seen.add(fromKey); jackKeys.add(fromKey); queue.push(fromKey); }
            if (!seen.has(toKey)) { seen.add(toKey); jackKeys.add(toKey); queue.push(toKey); }
          }
        }
      }
    }
    return { patchIds, jackKeys, visitedInstruments, focusPatch, focusJack };
  }

  function applyTraceJackClasses(chain, stackedMap) {
    const hasTraceChain = traceMode && Boolean(chain && (chain.focusJack || chain.focusPatch));
    const hasHoverPatch = !traceMode && Boolean(chain?.focusPatch);
    for (const jack of rack.querySelectorAll('.jack')) {
      const key = endpointKey({ instrumentId: jack.dataset.instrumentId, jackId: jack.dataset.jackId });
      const stackCount = stackedMap.get(key) ?? 0;
      if (stackCount >= 2) jack.dataset.stackedCount = String(stackCount);
      else delete jack.dataset.stackedCount;

      const inChain = Boolean(chain?.jackKeys.has(key));
      jack.classList.toggle('jack--traced', hasTraceChain && inChain);
      jack.classList.toggle('jack--traced-dim', hasTraceChain && !inChain);
      jack.classList.toggle('jack--cable-hover', hasHoverPatch && inChain);
    }
  }

  function updateSignalTraceBar(chain, stackedMap) {
    if (!signalTraceBar) return;
    const stackedList = stackedInputEntries();
    if (!traceMode && !chain?.focusPatch) {
      signalTraceBar.hidden = true;
      signalTraceBar.replaceChildren();
      return;
    }

    signalTraceBar.hidden = false;
    const route = document.createElement('span');
    route.className = 'signal-trace-bar__route';
    const meta = document.createElement('span');
    meta.className = 'signal-trace-bar__meta';

    if (chain?.focusPatch) {
      const patch = chain.focusPatch;
      const fromName = endpointDisplayName(patch.from);
      const toName = endpointDisplayName(patch.to);
      const strong = document.createElement('strong');
      strong.textContent = `${fromName} -> ${toName}`;
      route.append(document.createTextNode('Cable: '), strong);
      const toCount = stackedMap.get(endpointKey(patch.to)) ?? 0;
      if (toCount >= 2) {
        const warn = document.createElement('span');
        warn.className = 'signal-trace-bar__warn';
        warn.textContent = `Stacked input (${toCount} cables summed in software; hardware needs a mixer) · Click cable to unplug`;
        meta.append(warn);
      } else {
        meta.textContent = 'Click cable to unplug';
      }
    } else if (traceMode && chain?.focusJack) {
      const jack = chain.focusJack;
      const jackName = endpointDisplayName(jack);
      const incoming = projectState.patches.filter(p => endpointsMatch(p.to, jack));
      const outgoing = projectState.patches.filter(p => endpointsMatch(p.from, jack));
      const strong = document.createElement('strong');
      strong.textContent = jackName;
      if (incoming.length) {
        const sources = incoming.map(p => endpointDisplayName(p.from)).join(' + ');
        route.append(strong, document.createTextNode(` <- ${sources}`));
      } else if (outgoing.length) {
        const dests = outgoing.map(p => endpointDisplayName(p.to)).join(', ');
        route.append(strong, document.createTextNode(` -> ${dests}`));
      } else {
        route.append(strong, document.createTextNode(' (no patch cables connected)'));
      }
      const desc = signalFlowModel?.describeJack(jack.instrumentId, jack.jackId, projectState);
      const note = desc?.lines?.[0] ?? '';
      if (incoming.length >= 2) {
        const warn = document.createElement('span');
        warn.className = 'signal-trace-bar__warn';
        warn.textContent = `${incoming.length} cables summed here (hardware needs a mixer)${note ? ` · ${note}` : ''}`;
        meta.append(warn);
      } else {
        meta.textContent = note || (chain.patchIds.size ? `${chain.patchIds.size} connected cable${chain.patchIds.size === 1 ? '' : 's'} in chain` : 'Hover another jack to trace');
      }
    } else {
      const count = projectState.patches.length;
      const crossSynth = projectState.patches.filter(p => p.from.instrumentId !== p.to.instrumentId).length;
      const strong = document.createElement('strong');
      strong.textContent = 'Trace signal active';
      route.append(strong, document.createTextNode(
        count
          ? ` · ${count} cable${count === 1 ? '' : 's'} (${crossSynth} cross-synth) · Hover any jack or cable to isolate its chain.`
          : ' · No cables patched yet. Patch an output to an input to see directional flow.'
      ));
      if (stackedList.length) {
        const warn = document.createElement('span');
        warn.className = 'signal-trace-bar__warn';
        const names = stackedList.map(entry => `${endpointDisplayName(entry.endpoint)} (${entry.patches.length})`).join(', ');
        warn.textContent = `Stacked input: ${names}`;
        meta.append(warn);
      } else {
        meta.textContent = 'Shift+T to turn off';
      }
    }

    signalTraceBar.replaceChildren(route, meta);
  }

  function drawCables() {
    const shellBounds = rackShell.getBoundingClientRect();
    const layerWidth = Math.max(shellBounds.width, rackShell.scrollWidth);
    const layerHeight = Math.max(shellBounds.height, rackShell.scrollHeight);
    cableLayer.style.width = `${layerWidth}px`;
    cableLayer.style.height = `${layerHeight}px`;
    cableLayer.setAttribute('viewBox', `0 0 ${layerWidth} ${layerHeight}`);
    const bounds = cableLayer.getBoundingClientRect();
    cableLayer.replaceChildren();
    wiringView?.draw(cableLayer, bounds, projectState, { previewTarget: previewInput ?? selectedInput });

    const stackedMap = new Map();
    for (const patch of projectState.patches) {
      const key = endpointKey(patch.to);
      stackedMap.set(key, (stackedMap.get(key) ?? 0) + 1);
    }

    const activeTraceFocus = hoveredTracePatchId
      ? { type: 'patch', patchId: hoveredTracePatchId }
      : (traceMode && hoveredTraceJack ? { type: 'jack', endpoint: hoveredTraceJack } : null);
    const chain = computeTracedChain(activeTraceFocus);
    const isolateChain = traceMode && Boolean(chain.focusJack || chain.focusPatch);

    // Jacks win over cables. Every jack is cut out of the cables' hit area, so a patched
    // socket can still be hovered, armed for another cable, or chosen as a destination;
    // a cable is removed by clicking along its run.
    const hitClipId = 'cable-hit-clip';
    if (projectState.patches.length) {
      let clipPathData = `M 0 0 H ${bounds.width} V ${bounds.height} H 0 Z`;
      for (const jack of rack.querySelectorAll('.jack')) {
        const box = jack.getBoundingClientRect();
        clipPathData += ` M ${box.left - bounds.left} ${box.top - bounds.top}` +
          ` h ${box.width} v ${box.height} h ${-box.width} Z`;
      }
      const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      const clip = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
      clip.id = hitClipId;
      const clipShape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      clipShape.setAttribute('d', clipPathData);
      clipShape.setAttribute('clip-rule', 'evenodd');
      clip.append(clipShape);
      defs.append(clip);
      cableLayer.append(defs);
    }

    for (const patch of projectState.patches) {
      const from = cableAnchor(patch.from, bounds);
      const to = cableAnchor(patch.to, bounds);
      if (!from || !to) continue;
      const d = cableCurve(from, to);
      const color = roleColoredCables
        ? cableRoleInfo(patch).color
        : cableColors[patch.colorIndex % cableColors.length];
      const isStacked = (stackedMap.get(endpointKey(patch.to)) ?? 0) >= 2;
      const isTraced = isolateChain && chain.patchIds.has(patch.id);
      const isDimmed = isolateChain && !isTraced;

      const shadow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      shadow.setAttribute('d', d);
      shadow.setAttribute('class', `cable cable--shadow${isDimmed ? ' cable--dimmed' : ''}`);

      const visible = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      visible.setAttribute('d', d);
      visible.setAttribute(
        'class',
        `cable cable--visible${isStacked && traceMode ? ' cable--stacked' : ''}${isTraced ? ' cable--traced' : ''}${isDimmed ? ' cable--dimmed' : ''}`
      );
      visible.setAttribute('stroke', color);

      const hit = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      hit.setAttribute('d', d);
      hit.setAttribute('class', 'cable cable--hit');
      hit.dataset.patchId = patch.id;
      hit.setAttribute('clip-path', `url(#${hitClipId})`);

      const fromPlug = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      fromPlug.setAttribute('class', `cable--plug${isDimmed ? ' cable--dimmed' : ''}`);
      fromPlug.setAttribute('cx', from.x);
      fromPlug.setAttribute('cy', from.y);
      fromPlug.setAttribute('r', '5');
      fromPlug.setAttribute('fill', color);

      const toPlug = fromPlug.cloneNode();
      toPlug.setAttribute('cx', to.x);
      toPlug.setAttribute('cy', to.y);

      if (traceMode) {
        const flow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        flow.setAttribute('d', d);
        flow.setAttribute('class', `cable cable--flow${isDimmed ? ' cable--dimmed' : ''}`);
        cableLayer.append(shadow, hit, visible, flow, fromPlug, toPlug);
      } else {
        cableLayer.append(shadow, hit, visible, fromPlug, toPlug);
      }
    }

    const ghost = scaffoldLevel === 'full' ? ghostCableForCue() : null;
    const ghostFrom = ghost && cableAnchor(ghost.from, bounds);
    const ghostTo = ghost && cableAnchor(ghost.to, bounds);
    if (ghostFrom && ghostTo) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('class', 'cable cable--ghost');
      path.setAttribute('d', cableCurve(ghostFrom, ghostTo));
      path.dataset.from = endpointKey(ghost.from);
      path.dataset.to = endpointKey(ghost.to);
      cableLayer.append(path);
    }

    const previewCable = selectedOutput && previewInput
      ? { from: selectedOutput, to: previewInput }
      : selectedInput && previewOutput ? { from: previewOutput, to: selectedInput } : null;
    if (previewCable) {
      const from = cableAnchor(previewCable.from, bounds);
      const to = cableAnchor(previewCable.to, bounds);
      if (from && to) {
        const preview = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        preview.setAttribute('class', 'cable cable--preview');
        preview.setAttribute('d', cableCurve(from, to));
        preview.dataset.from = endpointKey(previewCable.from);
        preview.dataset.to = endpointKey(previewCable.to);
        cableLayer.append(preview);
      }
    }
    applyTraceJackClasses(chain, stackedMap);
    updateSignalTraceBar(chain, stackedMap);
    updateTargetLocators();
  }

  function makePatchId() {
    if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
    patchIdCounter += 1;
    return `patch-${Date.now()}-${patchIdCounter}`;
  }

  function addPatch(from, to) {
    const duplicate = projectState.patches.some(patch => (
      endpointKey(patch.from) === endpointKey(from) &&
      endpointKey(patch.to) === endpointKey(to)
    ));
    if (duplicate) {
      setStatus('That cable is already connected.', 'warning');
      return;
    }

    const patch = {
      id: makePatchId(),
      from,
      to,
      colorIndex: projectState.patches.length % cableColors.length
    };
    const cablesBefore = projectState.patches.map(entry => ({ ...entry }));
    projectState.patches.push(patch);
    recordCableChange('the new cable', cablesBefore);
    setStatus(`Patched ${endpointKey(from)} → ${endpointKey(to)}.`, 'success');
    updateSummary();
    drawCables();
    syncAudioPatches();
    showHintForPatch(patch);
  }

  function clearPatchSelectionState() {
    selectedOutput = null;
    previewInput = null;
    selectedInput = null;
    previewOutput = null;
  }

  function cancelPatchSelection(announce = true) {
    if (!selectedOutput && !selectedInput) return;
    const armedEndpoint = selectedOutput ?? selectedInput;
    const restoreFocus = Boolean(document.activeElement && patchAssist.contains(document.activeElement));
    clearPatchSelectionState();
    refreshSelection();
    scheduleCableDraw();
    if (restoreFocus && armedEndpoint) jackElement(armedEndpoint)?.focus({ preventScroll: true });
    if (announce) setStatus('Cable selection cancelled.', 'normal');
  }

  function setParameterValue(control, rawValue) {
    const instrumentId = control.dataset.instrumentId;
    const parameterId = control.dataset.parameterId;
    const definition = definitionFor(instrumentId, parameterId);
    if (!definition) return;

    let value = Math.max(0, Math.min(1, rawValue));
    const step = normalizedStep(definition);
    if (definition.kind === 'switch' || definition.kind === 'stepped') {
      value = Math.max(0, Math.min(1, Math.round(value / step) * step));
    } else if (definition.kind === 'button') {
      value = value >= 0.5 ? 1 : 0;
    }
    const prevValue = projectState.instruments[instrumentId].parameters[parameterId];
    projectState.instruments[instrumentId].parameters[parameterId] = value;
    if (visualizerInstance && Number.isFinite(prevValue) && Math.abs(value - prevValue) > 0.0005) {
      visualizerInstance.notifyGesture?.({
        kind: 'knob',
        instrumentId,
        parameterId,
        label: definition.name || parameterId,
        value,
        delta: value - prevValue,
        atMs: performance.now()
      });
    }
    syncControlElement(control);
    if (guidedProposal && !auditionState) syncGuidedControls({ commit: false });
    // The readout reports both reasons a routed sequencer can stay silent, so the EG
    // switch has to refresh it too, not just the rhythm assignments.
    if (instrumentId === 'subharmonicon' &&
      (parameterId.startsWith('rhythm.') || parameterId === 'transport.eg' ||
        parameterId.startsWith('osc1.sub-') || parameterId.startsWith('osc2.sub-'))) {
      updateRepeatHorizon();
    }
    scheduleAudioParameter(instrumentId, parameterId, value);
  }

  function recordControlChange(control, before, gesture, startContextTime = null) {
    const instrumentId = control.dataset.instrumentId;
    const targetId = control.dataset.parameterId;
    const definition = definitionFor(instrumentId, targetId);
    const after = projectState.instruments[instrumentId].parameters[targetId];
    if (!definition || before === after) return;
    recordAction({
      type: 'control-change',
      instrumentId,
      targetId,
      targetName: definition.name,
      sectionId: definition.sectionId,
      sectionLabel: definition.sectionLabel,
      before,
      after,
      displayValue: displayParameterValue(definition, after),
      gesture,
      gestureStartContextTime: startContextTime
    });
    // Every parameter write in the app reaches setParameterValue, and every deliberate
    // one is reported here, so this is the only hook undo needs for controls.
    if (applyingHistory) return;
    markVariationOfferStale();
    autoFocusAnalysisForParameter(targetId);
    syncGuidedControls({ commit: true });
    editHistory = historyApi.record(editHistory, {
      kind: 'parameter',
      instrumentId,
      parameterId: targetId,
      label: `${appData.specs[instrumentId].name} ${definition.name}`,
      before,
      after,
      gesture,
      at: performance.now()
    });
    syncHistoryControls();
    if (!observeExperimentTarget(instrumentId, targetId, after)) {
      syncExperimentViewToProject();
    }
    checkLiveRecovery();
  }

  // Restores the cable list wholesale, which covers add, remove, and clear alike.
  function applyPatchList(patches) {
    projectState.patches = patches.map(patch => ({ ...patch }));
    clearPatchSelectionState();
    refreshSelection();
    updateSummary();
    drawCables();
    syncAudioPatches();
    syncExperimentViewToProject();
  }

  function recordCableChange(label, before) {
    if (applyingHistory) return;
    if (visualizerInstance && Array.isArray(before)) {
      const beforeKeys = new Set(before.map(p => `${endpointKey(p.from)}->${endpointKey(p.to)}`));
      const afterKeys = new Set(projectState.patches.map(p => `${endpointKey(p.from)}->${endpointKey(p.to)}`));
      const added = projectState.patches.find(p => !beforeKeys.has(`${endpointKey(p.from)}->${endpointKey(p.to)}`));
      const removed = before.find(p => !afterKeys.has(`${endpointKey(p.from)}->${endpointKey(p.to)}`));
      if (added) {
        visualizerInstance.notifyGesture?.({
          kind: 'patch-add',
          instrumentId: added.from.instrumentId,
          from: added.from,
          to: added.to,
          label: `${endpointLabel(added.from)} → ${endpointLabel(added.to)}`,
          count: projectState.patches.length,
          atMs: performance.now()
        });
      } else if (removed) {
        visualizerInstance.notifyGesture?.({
          kind: 'patch-remove',
          instrumentId: removed.from.instrumentId,
          from: removed.from,
          to: removed.to,
          label: `${endpointLabel(removed.from)} ✕ ${endpointLabel(removed.to)}`,
          count: projectState.patches.length,
          atMs: performance.now()
        });
      }
    }
    markVariationOfferStale();
    syncGuidedControls({ commit: true });
    editHistory = historyApi.record(editHistory, {
      kind: 'cables', label, before, after: projectState.patches, at: performance.now()
    });
    syncHistoryControls();
    syncExperimentViewToProject();
  }

  function syncHistoryControls() {
    const undoLabel = historyApi.describe(editHistory, 'undo');
    const redoLabel = historyApi.describe(editHistory, 'redo');
    undoButton.disabled = !undoLabel;
    redoButton.disabled = !redoLabel;
    undoButton.title = undoLabel ? `Undo ${undoLabel}` : 'Nothing to undo';
    redoButton.title = redoLabel ? `Redo ${redoLabel}` : 'Nothing to redo';
    undoButton.setAttribute('aria-label', undoButton.title);
    redoButton.setAttribute('aria-label', redoButton.title);
  }

  // Writes a value to a control by id, through the panel when the control is on screen
  // so its readout and audio follow, and straight into the project when it is not.
  function writeParameterById(instrumentId, parameterId, value) {
    const control = rack.querySelector(
      `.control[data-instrument-id="${instrumentId}"][data-parameter-id="${
        CSS.escape ? CSS.escape(parameterId) : parameterId}"]`
    );
    if (control) setParameterValue(control, value);
    else {
      const prevValue = projectState.instruments[instrumentId].parameters[parameterId];
      projectState.instruments[instrumentId].parameters[parameterId] = value;
      if (visualizerInstance && Number.isFinite(prevValue) && Math.abs(value - prevValue) > 0.0005) {
        visualizerInstance.notifyGesture?.({
          kind: 'knob',
          instrumentId,
          parameterId,
          label: definitionFor(instrumentId, parameterId)?.name || parameterId,
          value,
          delta: value - prevValue,
          atMs: performance.now()
        });
      }
      scheduleAudioParameter(instrumentId, parameterId, value);
    }
  }

  function applyHistoryEntry(entry, direction) {
    applyingHistory = true;
    try {
      if (entry.kind === 'parameter') {
        writeParameterById(entry.instrumentId, entry.parameterId,
          direction === 'undo' ? entry.before : entry.after);
      } else if (entry.kind === 'settings') {
        for (const value of entry.values) {
          writeParameterById(value.instrumentId, value.parameterId,
            direction === 'undo' ? value.before : value.after);
        }
      } else if (entry.kind === 'project') {
        applyState(clone(direction === 'undo' ? entry.before : entry.after),
          direction === 'undo'
            ? `Restored the project from before ${entry.label}.`
            : `Reapplied ${entry.label}.`,
          { clearHistory: false });
      } else if (entry.kind === 'pattern') {
        projectState.instruments.mother32.patternBank = mother32Patterns.normalizeBank(
          clone(direction === 'undo' ? entry.before : entry.after));
        patternRestartPending = true;
        patternEditor.refresh();
        syncAudioPattern(true);
      } else {
        applyPatchList(direction === 'undo' ? entry.before : entry.after);
      }
    } finally {
      applyingHistory = false;
    }
  }

  function syncCheckpointControls() {
    returnButton.disabled = !keptCheckpoint;
    returnButton.title = keptCheckpoint
      ? 'Return to kept sound (Shift+click or Alt+R for smooth 1-beat drop); Undo restores the settings you leave'
      : 'Keep a sound first';
  }

  function keepCheckpoint() {
    if (activeKnobDrag) {
      setStatus('Release the knob before keeping this sound.', 'warning');
      return;
    }
    keptCheckpoint = clone(stateForSave());
    syncCheckpointControls();
    setStatus('Kept this sound for the current session. Return restores these settings.', 'success');
    recordAction({
      type: 'project', title: 'Checkpoint kept',
      message: 'Kept the current controls, cables, and Mother-32 patterns for this session.'
    });
  }

  const SNAPSHOT_STORAGE_KEY = 'moog-rack-snapshots-v1';
  const PRACTICE_STORAGE_KEY = 'moog-rack-practice-v1';
  const MAX_SAVED_SNAPSHOTS = 12;

  function readPracticeProgress() {
    try {
      const raw = window.localStorage?.getItem(PRACTICE_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && Array.isArray(parsed.skills)) return parsed;
    } catch {}
    return { skills: [], maxCables: 0 };
  }

  function savePracticeProgress(progress) {
    try {
      window.localStorage?.setItem(PRACTICE_STORAGE_KEY, JSON.stringify(progress));
    } catch {}
  }

  function detectPracticeSkills() {
    const progress = readPracticeProgress();
    const skills = new Set(progress.skills ?? []);
    const patches = projectState.patches ?? [];
    const crossSynth = patches.filter(p => p.from.instrumentId !== p.to.instrumentId);
    if (patches.length > (progress.maxCables ?? 0)) progress.maxCables = patches.length;
    if (patches.some(p => /clock-in|tempo-in|advance-clock-in/.test(p.to.jackId))) skills.add('Clock distribution');
    if (crossSynth.some(p => /cutoff-in|vcf-cutoff-in|vcf-mod-in|vcf-decay-in/.test(p.to.jackId))) skills.add('Cross-synth filter mod');
    if (crossSynth.some(p => /vco-1-cv-in|vco-2-cv-in|vco-1-in|vco-2-in|vco-1v-oct-in/.test(p.to.jackId))) skills.add('Shared pitch CV');
    const usesMultIn = patches.some(p => p.to.instrumentId === 'mother32' && p.to.jackId === 'mult-in');
    const usesMultOut = patches.some(p => p.from.instrumentId === 'mother32' && (p.from.jackId === 'mult-1-out' || p.from.jackId === 'mult-2-out'));
    if (usesMultIn && usesMultOut) skills.add('Mult splitting');
    if ((projectState.instruments?.mother32?.parameters?.['lfo.lfo-rate'] ?? 0) > 0.72) skills.add('Audio-rate LFO');
    const subParams = projectState.instruments?.subharmonicon?.parameters ?? {};
    const subRouted = [0, 1, 2, 3].some(i => subParams[`rhythm.generator[${i}].assign.seq1`] || subParams[`rhythm.generator[${i}].assign.seq2`]);
    if (subRouted && subParams['transport.eg']) skills.add('Subharmonicon polyrhythms');
    if (stackedInputEntries().length) skills.add('Stacked CV');
    if ((coachSessionModel?.completedExperiments?.length ?? 0) > 0) skills.add('Listening experiments');
    progress.skills = [...skills];
    savePracticeProgress(progress);
    return progress;
  }

  function recapProgressKey() {
    const progress = detectPracticeSkills();
    const recipes = coachEngine.listRecipes(coachSessionModel);
    const completedIds = recipes.filter(recipe => recipe.completed).map(recipe => recipe.id);
    return `${progress.skills.length}:${completedIds.length}:${completedIds.join(',')}`;
  }

  function markRecapSeen() {
    lastSeenRecapKey = recapProgressKey();
    if (moreTabDot) moreTabDot.hidden = true;
  }

  function refreshMoreTabBadge() {
    if (!moreTabDot) return;
    const key = recapProgressKey();
    if (!lastSeenRecapKey) {
      lastSeenRecapKey = key;
      return;
    }
    if (key !== lastSeenRecapKey && inspectorPanel?.dataset.activeTab !== 'more') {
      moreTabDot.hidden = false;
      moreTabDot.title = 'New progress in Session recap';
    }
  }

  function formatRecapNotes() {
    const progress = detectPracticeSkills();
    const patches = projectState.patches ?? [];
    const routes = patches.length
      ? patches.map(p => `- ${endpointDisplayName(p.from)} -> ${endpointDisplayName(p.to)}`).join('\n')
      : '- No cables patched';
    const stemLines = ['dfam', 'mother32', 'subharmonicon'].map(id => {
      const name = appData.specs[id]?.name ?? id;
      const stem = liveAudioSnapshot.stems[id];
      return `${name}: ${stem?.active ? `${Math.round(stem.smoothRmsDb)} dBFS` : 'idle'}`;
    }).join(' | ');
    const recipes = coachEngine.listRecipes(coachSessionModel);
    const completedRecipes = recipes.filter(recipe => recipe.completed).length;
    const totalRecipes = recipes.length;
    const dateLabel = new Date().toLocaleString();
    return [
      `Moog Three-Tier Practice Session (${dateLabel})`,
      `Recipes completed: ${completedRecipes}/${totalRecipes}`,
      `Techniques practiced: ${progress.skills.length ? progress.skills.join(', ') : 'None recorded yet'}`,
      `Live stem balance: ${stemLines}`,
      `Active cables (${patches.length}):`,
      routes
    ].join('\n');
  }

  function renderSessionRecap() {
    if (!recapSummary || !recapMeta || !recapSkills || !recapNext) return;
    const progress = detectPracticeSkills();
    const patches = projectState.patches ?? [];
    const crossCount = patches.filter(p => p.from.instrumentId !== p.to.instrumentId).length;
    const stacked = stackedInputEntries();
    const recipes = coachEngine.listRecipes(coachSessionModel);
    const completedCount = recipes.filter(recipe => recipe.completed).length;
    const activeIds = ['dfam', 'mother32', 'subharmonicon'].filter(id => liveAudioSnapshot.stems[id]?.active);

    if (patches.length) {
      recapSummary.textContent = `${patches.length} active cable${patches.length === 1 ? '' : 's'} (${crossCount} cross-synth)` +
        (stacked.length ? `, including ${stacked.length} stacked input` : '') +
        (activeIds.length ? `, with ${activeIds.map(id => appData.specs[id]?.name ?? id).join(', ')} currently audible.` : '.');
    } else if (activeIds.length) {
      recapSummary.textContent = `${activeIds.map(id => appData.specs[id]?.name ?? id).join(', ')} currently audible with no patch cables connected yet.`;
    } else {
      recapSummary.textContent = 'Start playing or patching to build a live session recap.';
    }

    const audioRunning = audioContext?.state === 'running';
    const mixNote = activeIds.length >= 2
      ? (() => {
        const vals = activeIds.map(id => liveAudioSnapshot.stems[id].smoothRmsDb);
        const spread = Math.round(Math.max(...vals) - Math.min(...vals));
        return `Live balance spread: ~${spread} dB.`;
      })()
      : audioRunning
        ? (activeIds.length === 1
          ? 'Bring in a second synth to measure live balance.'
          : 'Play two or more synths to measure live balance.')
        : 'Start audio to measure live three-synth balance.';
    recapMeta.textContent = `Patch all three mastery: ${completedCount} of ${recipes.length} recipes completed. ${mixNote}`;

    recapSkills.replaceChildren(...progress.skills.map(skill => {
      const chip = document.createElement('span');
      chip.className = 'recap-skill';
      chip.textContent = skill;
      return chip;
    }));

    const nextRecipe = recipes.find(recipe => !recipe.completed);
    recapNext.replaceChildren();
    if (nextRecipe) {
      recapNext.hidden = false;
      const line = document.createElement('span');
      const strong = document.createElement('strong');
      strong.textContent = 'Next focus: ';
      line.append(strong, document.createTextNode(`Try "${nextRecipe.title}" to expand your three-synth routing.`));
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'analysis-insight__btn';
      btn.textContent = `Start "${nextRecipe.title}"`;
      btn.addEventListener('click', () => {
        setInspectorTab('play');
        const recipeDetails = document.querySelector('#recipeCard > details');
        if (recipeDetails) recipeDetails.open = true;
        document.querySelector(`#recipeList [data-recipe-id="${nextRecipe.id}"]`)?.click();
      });
      recapNext.append(line, btn);
    } else if (recipes.length) {
      recapNext.hidden = false;
      const line = document.createElement('span');
      const strong = document.createElement('strong');
      strong.textContent = 'All guided recipes complete: ';
      line.append(strong, document.createTextNode('Test a subtle patch difference in Listening experiment or save your own patch snapshot below.'));
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'analysis-insight__btn';
      btn.textContent = 'Open Listening experiment';
      btn.addEventListener('click', () => {
        setInspectorTab('sound');
        const expDetails = document.querySelector('#experimentCard > details');
        if (expDetails) expDetails.open = true;
      });
      recapNext.append(line, btn);
    } else {
      recapNext.hidden = true;
    }
  }

  function readSnapshots() {
    try {
      const raw = window.localStorage?.getItem(SNAPSHOT_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeSnapshots(list) {
    try {
      window.localStorage?.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(list.slice(0, MAX_SAVED_SNAPSHOTS)));
      return true;
    } catch {
      return false;
    }
  }

  function saveCurrentSnapshot(rawName) {
    if (activeKnobDrag) {
      setStatus('Release the knob before saving a snapshot.', 'warning');
      return;
    }
    const existing = readSnapshots();
    const cleanName = String(rawName ?? '').trim().slice(0, 60) || `Patch ${existing.length + 1}`;
    const entry = {
      id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      savedAt: new Date().toISOString(),
      cableCount: projectState.patches.length,
      state: clone(stateForSave())
    };
    const next = [entry, ...existing].slice(0, MAX_SAVED_SNAPSHOTS);
    if (!writeSnapshots(next)) {
      setStatus('Browser storage is full or blocked; could not save snapshot.', 'error');
      return;
    }
    if (snapshotNameInput) snapshotNameInput.value = '';
    renderSnapshots();
    setStatus(`Saved snapshot "${cleanName}" (${entry.cableCount} cables).`, 'success');
  }

  function loadSavedSnapshot(snapshotId) {
    if (activeKnobDrag) {
      setStatus('Release the knob before loading a snapshot.', 'warning');
      return;
    }
    const entry = readSnapshots().find(item => item.id === snapshotId);
    if (!entry?.state) return;
    let validated;
    try {
      validated = normalizeImportedState(clone(entry.state));
    } catch (error) {
      setStatus(`Could not load snapshot: ${error.message}`, 'error');
      return;
    }
    const before = stateForSave();
    const after = validated.state;
    editHistory = historyApi.record(editHistory, {
      kind: 'project', label: `Load snapshot: ${entry.name}`, before, after, at: performance.now()
    });
    applyState(after, `Loaded snapshot "${entry.name}".`, { clearHistory: false });
    syncHistoryControls();
    renderSessionRecap();
  }

  function deleteSavedSnapshot(snapshotId) {
    const next = readSnapshots().filter(item => item.id !== snapshotId);
    writeSnapshots(next);
    renderSnapshots();
    setStatus('Removed patch snapshot.', 'success');
  }

  function renderSnapshots() {
    if (!snapshotList || !snapshotEmpty) return;
    const snapshots = readSnapshots();
    snapshotEmpty.hidden = snapshots.length > 0;
    snapshotList.replaceChildren(...snapshots.map(entry => {
      const li = document.createElement('li');
      li.className = 'snapshot-item';
      const info = document.createElement('div');
      info.className = 'snapshot-item__info';
      const nameEl = document.createElement('span');
      nameEl.className = 'snapshot-item__name';
      nameEl.textContent = entry.name;
      const metaEl = document.createElement('span');
      metaEl.className = 'snapshot-item__meta';
      const dateStr = entry.savedAt ? new Date(entry.savedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
      metaEl.textContent = `${entry.cableCount ?? 0} cable${entry.cableCount === 1 ? '' : 's'}${dateStr ? ` · ${dateStr}` : ''}`;
      info.append(nameEl, metaEl);
      const actions = document.createElement('div');
      actions.className = 'snapshot-item__actions';
      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.textContent = 'Load';
      loadBtn.addEventListener('click', () => loadSavedSnapshot(entry.id));
      const glideBtn = document.createElement('button');
      glideBtn.type = 'button';
      glideBtn.textContent = 'Glide';
      glideBtn.title = 'Smoothly morph knobs into this snapshot over 1.4 s (when cables match)';
      glideBtn.addEventListener('click', () => glideToSnapshot(entry.id));
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => deleteSavedSnapshot(entry.id));
      actions.append(loadBtn, glideBtn, delBtn);
      li.append(info, actions);
      return li;
    }));
  }

  function returnToCheckpoint({ smooth = false } = {}) {
    if (!keptCheckpoint) return;
    if (activeKnobDrag) {
      setStatus('Release the knob before returning to the kept sound.', 'warning');
      return;
    }
    if (checkpointRampFrame) {
      cancelAnimationFrame(checkpointRampFrame);
      checkpointRampFrame = 0;
    }
    const before = stateForSave();
    const after = clone(keptCheckpoint);
    const samePatches = JSON.stringify(before.patches) === JSON.stringify(after.patches);
    const samePatterns = JSON.stringify(before.instruments?.mother32?.patternBank) === JSON.stringify(after.instruments?.mother32?.patternBank);

    if (smooth && samePatches && samePatterns && audioContext?.state === 'running') {
      const clock = computeClockHierarchy();
      const beatMs = Math.max(240, Math.min(900, Math.round(60000 / Math.max(30, clock.masterBpm))));
      const changes = [];
      for (const id of liveInstrumentIds) {
        for (const [paramId, targetVal] of Object.entries(after.instruments[id].parameters)) {
          const def = definitionFor(id, paramId);
          const curVal = projectState.instruments[id].parameters[paramId];
          if (!Number.isFinite(curVal) || !Number.isFinite(targetVal) || Math.abs(curVal - targetVal) < 1e-4) continue;
          if (def?.kind === 'continuous' || def?.kind === 'knob') {
            changes.push({ id, paramId, from: curVal, to: targetVal });
          } else {
            writeParameterById(id, paramId, targetVal, { recordUndo: false });
          }
        }
      }
      if (changes.length) {
        const startMs = performance.now();
        editHistory = historyApi.record(editHistory, {
          kind: 'project', label: 'Smooth return to kept sound', before, after, at: startMs
        });
        syncHistoryControls();
        setStatus(`Gliding back to kept sound (${beatMs} ms)…`, 'success');
        const step = now => {
          const t = Math.min(1, (now - startMs) / beatMs);
          const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          for (const item of changes) {
            const val = item.from + (item.to - item.from) * eased;
            writeParameterById(item.id, item.paramId, val, { recordUndo: false });
          }
          if (t < 1) {
            checkpointRampFrame = requestAnimationFrame(step);
          } else {
            checkpointRampFrame = 0;
            setStatus('Returned smoothly to the kept sound.', 'success');
            recordAction({
              type: 'project', title: 'Checkpoint returned',
              message: 'Glided smoothly back to the kept controls.'
            });
          }
        };
        checkpointRampFrame = requestAnimationFrame(step);
        return;
      }
    }

    editHistory = historyApi.record(editHistory, {
      kind: 'project', label: 'Return to kept sound', before, after, at: performance.now()
    });
    applyState(after, 'Returned to the kept controls, cables, and patterns.', { clearHistory: false });
    syncHistoryControls();
    recordAction({
      type: 'project', title: 'Checkpoint returned',
      message: 'Returned to the kept controls, cables, and Mother-32 patterns.'
    });
  }

  function resetActiveSequencers() {
    if (!audioContext || audioContext.state !== 'running') {
      setStatus('Start audio before resetting sequencers.', 'warning');
      return;
    }
    if (audioInstrumentNodes.mother32) {
      audioInstrumentNodes.mother32.port.postMessage({ type: 'trigger', parameterId: 'seq.reset-accent' });
    }
    if (audioInstrumentNodes.subharmonicon) {
      audioInstrumentNodes.subharmonicon.port.postMessage({ type: 'trigger', parameterId: 'transport.reset' });
    }
    if (audioInstrumentNodes.dfam && coachTransport.dfam?.running) {
      // Stop and immediately re-trigger DFAM to realign to step 1.
      audioInstrumentNodes.dfam.port.postMessage({ type: 'trigger', parameterId: 'seq.run-stop' });
      audioInstrumentNodes.dfam.port.postMessage({ type: 'trigger', parameterId: 'seq.run-stop' });
    }
    subharmoniconPhase.tickOffset = 0;
    subharmoniconPhase.anchorAudioTime = audioContext.currentTime;
    updatePolyrhythmCursors();
    setStatus('Synchronized reset sent to active sequencers (Step 1).', 'success');
  }

  function recallMarkerSettings(marker, take) {
    if (!marker?.state) {
      setStatus('This marker does not have a saved settings snapshot.', 'warning');
      return;
    }
    if (activeKnobDrag) {
      setStatus('Release the knob before recalling marker settings.', 'warning');
      return;
    }
    let validated;
    try {
      validated = normalizeImportedState(clone(marker.state));
    } catch (error) {
      setStatus(`Could not recall marker settings: ${error.message}`, 'error');
      return;
    }
    const before = stateForSave();
    const after = validated.state;
    const momentLabel = `${take?.name ?? 'Take'} · ${marker.label} (${recorderApi.formatLogTime(marker.seconds)})`;
    editHistory = historyApi.record(editHistory, {
      kind: 'project',
      label: `Settings recall (${momentLabel})`,
      before,
      after,
      at: performance.now()
    });
    applyState(
      after,
      `Settings recalled from ${momentLabel}. Restores controls, cables, and Mother-32 patterns via Undo; oscillator phase, envelopes, held notes, and delay memory are not reconstructed.`,
      { clearHistory: false }
    );
    syncHistoryControls();
    recordAction({
      type: 'project',
      title: 'Marker settings recalled',
      message: `Recalled settings from ${momentLabel} (controls, cables, and Mother-32 patterns).`
    });
  }

  function stepHistory(direction) {
    // A knob drag tracks its own value from where it was grabbed, so it would overwrite
    // a restoration on the next pointer move and then record a change that spans it.
    // The gesture in progress owns the control until it is released.
    if (activeKnobDrag) {
      setStatus(`Release the knob before ${direction === 'undo' ? 'undoing' : 'redoing'}.`, 'warning');
      return;
    }
    const step = direction === 'undo'
      ? historyApi.undo(editHistory)
      : historyApi.redo(editHistory);
    if (!step) return;
    editHistory = step.history;
    applyHistoryEntry(step.entry, direction);
    syncHistoryControls();
    syncExperimentViewToProject();
    markVariationOfferStale();
    syncGuidedControls({ commit: true });
    const verb = direction === 'undo' ? 'Undid' : 'Redid';
    setStatus(`${verb} ${step.entry.label}.`, 'success');
    // A restoration is one semantic project change. It is not a replay of the gestures
    // that produced the original value, and the log must not imply that it is.
    recordAction({
      type: 'project',
      title: direction === 'undo' ? 'Undo' : 'Redo',
      message: `${verb} ${step.entry.label}.`
    });
  }

  // ─── Listening experiment ──────────────────────────────────────────────────────

  function experimentIsActive() {
    return experimentEngine.isActive(activeExperiment?.session);
  }

  function experimentContext() {
    return {
      audioRunning: audioContext?.state === 'running',
      transport: coachTransport
    };
  }

  function setupExperimentPrediction(experiment) {
    if (experimentPrediction.dataset.experimentId === experiment.id) return;
    experimentPrediction.replaceChildren();
    experimentPrediction.dataset.experimentId = experiment.id;
    experimentPrediction.add(new Option('Choose if you want to predict', ''));
    for (const prediction of experiment.predictions) {
      experimentPrediction.add(new Option(prediction.label, prediction.id));
    }
  }

  function selectedExperiment() {
    return experimentEngine.get(experimentSelect.value) ?? experimentEngine.experiments[0];
  }

  function renderExperiment() {
    const experiment = activeExperiment?.experiment ?? selectedExperiment();
    if (!experiment) return;
    setupExperimentPrediction(experiment);
    const session = activeExperiment?.session ?? null;
    const state = session?.state ?? 'offered';
    const active = experimentEngine.isActive(session);
    const reflecting = state === 'reflecting';
    const terminal = experimentEngine.isTerminal(session);
    experimentSelect.disabled = active;
    experimentSelect.value = experiment.id;

    experimentIntro.textContent = `${experiment.title}. ${experiment.summary}`;
    experimentBlockers.replaceChildren(...experimentSetupBlockers.map((entry, index) => {
      const item = document.createElement('li');
      const text = document.createElement('span');
      text.textContent = typeof entry === 'string' ? entry : entry.message;
      item.append(text);
      const targets = typeof entry === 'string' ? [] : (entry.targets ?? []);
      if (targets.length) {
        const show = document.createElement('button');
        show.type = 'button';
        show.className = 'experiment-blocker__show';
        show.dataset.blockerIndex = String(index);
        show.textContent = targets.some(target => target.kind === 'audio')
          ? 'Show Start Audio'
          : 'Show on panel';
        item.append(document.createTextNode(' '), show);
      }
      return item;
    }));
    experimentStartButton.hidden = active;
    experimentStartButton.textContent = terminal ? 'Run again' :
      (experimentSetupBlockers.length ? 'Check setup again' : 'Start experiment');
    experimentShowButton.hidden = !active;
    experimentShowButton.textContent = `Show ${controlNamesById[`${experiment.instrumentId}:${experiment.target.controlId}`]?.name ?? experiment.target.controlId}`;
    experimentCompareButton.hidden = !reflecting;
    experimentKeepButton.hidden = !reflecting;
    experimentRestoreButton.hidden = !active;
    experimentPredictionField.hidden = !active;
    experimentPredictionPrompt.textContent = experiment.predictionPrompt;
    experimentPrediction.value = session?.prediction ?? '';

    if (state === 'offered') {
      experimentStatus.value = experimentSetupBlockers.length
        ? 'The rack was not changed. Fix any setup item, then check again.'
        : 'Optional. Starting captures a separate settings baseline; it does not replace Keep this sound.';
      experimentInstruction.textContent = experiment.listenFor;
      return;
    }
    if (state === 'trying') {
      const definition = definitionFor(experiment.instrumentId, experiment.target.controlId);
      const suggested = session.baselineValue <= 0.5
        ? experiment.target.highTarget : experiment.target.lowTarget;
      experimentStatus.value = 'Baseline captured. Change the named control by hand; unrelated edits will not complete the task.';
      experimentInstruction.textContent = `${experiment.instruction} A clear contrast from this baseline is about ${
        displayParameterValue(definition, suggested)}. ${experiment.listenFor}`;
      return;
    }
    if (state === 'reflecting') {
      experimentStatus.value = session.view === 'baseline'
        ? 'Baseline is playing. The changed settings remain available.'
        : session.view === 'changed'
          ? 'Changed settings are playing. Compare them with the captured baseline.'
          : 'The rack has moved beyond both snapshots. Baseline and changed settings remain available.';
      experimentCompareButton.textContent = session.view === 'baseline'
        ? 'Hear changed settings' : 'Compare baseline';
      experimentInstruction.textContent = `${experiment.listenFor} Sequential recall restores settings, not oscillator or envelope phase.`;
      return;
    }
    experimentStatus.value = state === 'kept'
      ? 'Changed settings kept. The completed experiment does not judge your description.'
      : state === 'restored'
        ? 'Baseline restored. Undo can recover the settings that restoration displaced.'
        : 'Experiment ended.';
    experimentInstruction.textContent = experiment.listenFor;
  }

  function syncExperimentViewToProject() {
    if (activeExperiment?.session.state !== 'reflecting') return;
    const current = JSON.stringify(stateForSave());
    const desired = current === JSON.stringify(activeExperiment.baseline)
      ? 'baseline'
      : current === JSON.stringify(activeExperiment.changed)
        ? 'changed'
        : 'current';
    if (activeExperiment.session.view === desired) return;
    activeExperiment.session = experimentEngine.transition(activeExperiment.session, {
      type: `show-${desired}`
    });
    renderExperiment();
  }

  function beginExperiment() {
    openCardDisclosure(document.querySelector('#experimentCard'));
    const experiment = selectedExperiment();
    const result = experimentEngine.check(
      experiment.id,
      { instruments: projectState.instruments, patches: projectState.patches },
      experimentContext()
    );
    experimentSetupBlockers = result.blockerItems
      ? [...result.blockerItems]
      : result.blockers.map(message => ({ message, targets: [] }));
    if (!result.ready) {
      activeExperiment = null;
      renderExperiment();
      setStatus('The listening experiment needs setup first. Nothing was changed.', 'warning');
      return;
    }
    const baselineValue = projectState.instruments[experiment.instrumentId]
      .parameters[experiment.target.controlId];
    let session = experimentEngine.createSession(experiment.id, baselineValue);
    session = experimentEngine.transition(session, { type: 'begin' });
    activeExperiment = {
      experiment,
      session,
      baseline: clone(stateForSave()),
      changed: null
    };
    experimentSetupBlockers = [];
    clearVariationOffer();
    hideCoachCue();
    renderExperiment();
    setStatus(`${experiment.title} started. Its settings baseline is ready.`, 'success');
    recordAction({ type: 'experiment-started', experimentId: experiment.id });
  }

  function showExperimentTarget() {
    if (!experimentIsActive()) return;
    const { instrumentId, target } = activeExperiment.experiment;
    const control = rack.querySelector(
      `.control[data-instrument-id="${instrumentId}"][data-parameter-id="${target.controlId}"]`
    );
    if (!control) return;
    revealElements([control], { onlyIfHidden: true });
    control.querySelector('[role="slider"], button')?.focus({ preventScroll: true });
  }

  function observeExperimentTarget(instrumentId, parameterId, value) {
    if (!experimentIsActive()) return false;
    const experiment = activeExperiment.experiment;
    if (experiment.instrumentId !== instrumentId || experiment.target.controlId !== parameterId) return false;
    const next = experimentEngine.transition(activeExperiment.session, {
      type: 'target-change', value
    });
    if (next === activeExperiment.session) return false;
    activeExperiment.session = next;
    activeExperiment.changed = clone(stateForSave());
    renderExperiment();
    setStatus('The experiment has a clear contrast. Compare or choose which settings to keep.', 'success');
    recordAction({ type: 'experiment-tried', experimentId: experiment.id, targetId: parameterId });
    return true;
  }

  function applyExperimentSnapshot(snapshot, label) {
    const before = stateForSave();
    const changed = JSON.stringify(before) !== JSON.stringify(snapshot);
    editHistory = historyApi.record(editHistory, {
      kind: 'project', label, before, after: snapshot, at: performance.now()
    });
    applyState(clone(snapshot), label, { clearHistory: false });
    syncHistoryControls();
    return changed;
  }

  function compareExperiment() {
    if (activeExperiment?.session.state !== 'reflecting') return;
    const showBaseline = activeExperiment.session.view !== 'baseline';
    applyExperimentSnapshot(
      showBaseline ? activeExperiment.baseline : activeExperiment.changed,
      showBaseline ? 'Experiment: compare baseline' : 'Experiment: hear changed settings'
    );
    activeExperiment.session = experimentEngine.transition(activeExperiment.session, {
      type: showBaseline ? 'show-baseline' : 'show-changed'
    });
    renderExperiment();
    recordAction({ type: 'experiment-compared', experimentId: activeExperiment.experiment.id,
      view: activeExperiment.session.view });
  }

  function keepExperimentResult() {
    if (activeExperiment?.session.state !== 'reflecting') return;
    const restoreFocus = document.activeElement === experimentKeepButton;
    if (activeExperiment.session.view !== 'changed') {
      applyExperimentSnapshot(activeExperiment.changed, 'Experiment: keep changed settings');
    }
    activeExperiment.session = experimentEngine.transition(activeExperiment.session, { type: 'keep' });
    renderExperiment();
    if (restoreFocus) experimentStartButton.focus({ preventScroll: true });
    setStatus('Kept the changed experiment settings.', 'success');
    recordAction({ type: 'experiment-kept', experimentId: activeExperiment.experiment.id });
  }

  function restoreExperimentBaseline() {
    if (!experimentIsActive()) return;
    const restoreFocus = document.activeElement === experimentRestoreButton;
    const changed = applyExperimentSnapshot(
      activeExperiment.baseline, 'Experiment: restore baseline');
    activeExperiment.session = experimentEngine.transition(activeExperiment.session, { type: 'restore' });
    renderExperiment();
    if (restoreFocus) experimentStartButton.focus({ preventScroll: true });
    setStatus(changed
      ? 'Restored the experiment baseline. Undo recovers the settings you left.'
      : 'The experiment baseline was already restored.', 'success');
    recordAction({ type: 'experiment-restored', experimentId: activeExperiment.experiment.id });
  }

  // ─── Musical intentions ─────────────────────────────────────────────────────────

  function renderIntentControls() {
    intentButtons.replaceChildren(...variationEngine.intents.map(intent => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.intentId = intent.id;
      button.textContent = intent.label;
      button.title = intent.summary;
      button.setAttribute('aria-pressed', String(variationOffer?.intentId === intent.id));
      return button;
    }));
    if (intentLockFields.querySelector('label')) return;
    intentLockFields.append(...variationEngine.locks.map(lock => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.dataset.lockId = lock.id;
      // The summary is the honest part: a lock holds named settings still. It does not
      // promise that the rhythm or the pitch you hear cannot change by another route.
      label.title = `${lock.summary} These are settings locks, not a guarantee about what you hear.`;
      label.append(input, document.createTextNode(lock.label.replace(/^Lock /, '')));
      return label;
    }));
  }

  function isGuidedChangeReached(change) {
    const current = projectState.instruments[change.instrumentId]?.parameters?.[change.parameterId];
    const definition = definitionFor(change.instrumentId, change.parameterId);
    if (!Number.isFinite(current) || !Number.isFinite(change.to)) return false;
    const tolerance = definition && (definition.kind === 'stepped' || definition.kind === 'toggle') ? 0.035 : 0.045;
    return Math.abs(current - change.to) <= tolerance;
  }

  function isProposalCableConnected(cable) {
    if (!cable) return false;
    return projectState.patches.some(patch => (
      endpointKey(patch.from) === endpointKey(cable.from) &&
      endpointKey(patch.to) === endpointKey(cable.to)
    ));
  }

  function clearGuidedPanelMarkers() {
    for (const el of rack.querySelectorAll('.control--guide-target, .control--guide-done')) {
      el.classList.remove('control--guide-target', 'control--guide-done');
      el.style.removeProperty('--guide-target-angle');
    }
  }

  function syncGuidedControls({ commit = false } = {}) {
    clearGuidedPanelMarkers();
    if (!guidedProposal) return;
    let reachedCount = 0;
    const totalCount = guidedProposal.changes.length + (guidedProposal.cable ? 1 : 0);
    const card = intentProposals.querySelector(`.intent-proposal[data-proposal-id="${CSS.escape(guidedProposal.proposalId)}"]`);
    guidedProposal.changes.forEach((change, index) => {
      const reached = isGuidedChangeReached(change);
      if (reached) reachedCount += 1;
      const el = coachTargetElement({
        kind: 'control',
        instrumentId: change.instrumentId,
        targetId: change.parameterId
      });
      if (el) {
        el.style.setProperty('--guide-target-angle', `${-150 + change.to * 300}deg`);
        el.classList.add(reached ? 'control--guide-done' : 'control--guide-target');
      }
      const line = card?.querySelector(`.intent-proposal__change[data-change-index="${index}"]`);
      if (line) line.dataset.reached = String(reached);
    });
    if (guidedProposal.cable) {
      const cableDone = isProposalCableConnected(guidedProposal.cable);
      if (cableDone) reachedCount += 1;
      const cableBtn = card?.querySelector('[data-connect-cable]');
      if (cableBtn) {
        cableBtn.disabled = cableDone;
        cableBtn.textContent = cableDone ? 'Cable connected' : 'Connect cable';
      }
    }
    const progressEl = card?.querySelector('.intent-proposal__guide-progress');
    const allDone = totalCount > 0 && reachedCount >= totalCount;
    if (!allDone) guidedProposal.completed = false;
    if (progressEl) {
      progressEl.hidden = false;
      progressEl.dataset.complete = String(allDone);
      progressEl.textContent = allDone
        ? (commit || guidedProposal.completed
          ? `All ${totalCount} targets reached by hand.`
          : `On target (${totalCount} of ${totalCount}) · release knob to lock in.`)
        : `Guided by hand: ${reachedCount} of ${totalCount} reached · turn the amber-marked knobs.`;
    }
    if (commit && allDone && !guidedProposal.completed) {
      guidedProposal.completed = true;
      setStatus(`Guided by hand complete: ${guidedProposal.title}.`, 'success');
      if (audioRecorder.recording) {
        audioRecorder.noteActivity({
          kind: 'intent',
          text: `Completed guided proposal by hand: ${guidedProposal.title}`
        });
      }
    }
  }

  function stopGuidedProposal(silent = false) {
    if (!guidedProposal) return;
    guidedProposal = null;
    clearGuidedPanelMarkers();
    if (!silent) renderVariationOffer();
  }

  function toggleGuidedProposal(proposalId) {
    if (guidedProposal?.proposalId === proposalId) {
      stopGuidedProposal();
      setStatus('Stopped guided hand-dial mode.', 'success');
      return;
    }
    const proposal = variationOffer?.proposals.find(item => item.id === proposalId);
    if (!proposal) return;
    guidedProposal = {
      intentId: variationOffer.intentId,
      proposalId: proposal.id,
      title: proposal.title,
      changes: proposal.changes,
      cable: proposal.cableSuggestion ?? null,
      completed: false
    };
    renderVariationOffer();
    const elements = proposal.changes.map(change => coachTargetElement({
      kind: 'control',
      instrumentId: change.instrumentId,
      targetId: change.parameterId
    })).filter(Boolean);
    if (elements.length) {
      revealElements(elements);
      elements[0].querySelector('[role="slider"], button')?.focus({ preventScroll: true });
    }
    setStatus(`Guiding by hand: ${proposal.title}. Turn the amber-marked controls toward the target dots.`, 'success');
    if (audioRecorder.recording) {
      audioRecorder.noteActivity({
        kind: 'intent',
        text: `Started guided by hand: ${proposal.title}`
      });
    }
  }

  function stopAudition() {
    if (!auditionState) return;
    const { restore, button, title } = auditionState;
    auditionState = null;
    applyingHistory = true;
    try {
      for (const entry of restore) {
        writeParameterById(entry.instrumentId, entry.parameterId, entry.before);
      }
    } finally {
      applyingHistory = false;
    }
    if (button) {
      button.setAttribute('aria-pressed', 'false');
      button.textContent = 'Hold to audition';
    }
    syncGuidedControls();
    setStatus(`Returned from audition (${title}).`, 'success');
  }

  function startAudition(proposalId, button) {
    const proposal = variationOffer?.proposals.find(item => item.id === proposalId);
    if (!proposal) return;
    if (auditionState) stopAudition();
    const restore = proposal.changes.map(change => ({
      instrumentId: change.instrumentId,
      parameterId: change.parameterId,
      before: projectState.instruments[change.instrumentId].parameters[change.parameterId]
    }));
    applyingHistory = true;
    try {
      for (const change of proposal.changes) {
        writeParameterById(change.instrumentId, change.parameterId, change.to);
      }
    } finally {
      applyingHistory = false;
    }
    auditionState = { proposalId, button, restore, title: proposal.title };
    if (button) {
      button.setAttribute('aria-pressed', 'true');
      button.textContent = 'Auditioning…';
    }
    const audioRunning = Boolean(audioContext && audioContext.state === 'running');
    setStatus(audioRunning
      ? `Auditioning ${proposal.title}. Release to return.`
      : `Auditioning ${proposal.title} (start audio to hear it). Release to return.`, 'success');
    if (audioRecorder.recording) {
      audioRecorder.noteActivity({
        kind: 'intent',
        text: `Auditioned proposal: ${proposal.title}`
      });
    }
  }

  function matchingExperimentForProposal(proposal) {
    const experiments = appData.experiments?.experiments ?? [];
    if (!experiments.length || !proposal) return null;
    for (const change of proposal.changes ?? []) {
      const match = experiments.find(exp => (
        exp.instrumentId === change.instrumentId &&
        exp.target?.controlId === change.parameterId
      ));
      if (match) return match;
    }
    if (proposal.cableSuggestion) {
      const { from, to } = proposal.cableSuggestion;
      if (from.instrumentId === 'mother32' && /lfo/i.test(from.jackId) && to.instrumentId === 'dfam') {
        const cross = experiments.find(exp => exp.id === 'cross-lfo-rate');
        if (cross) return cross;
      }
    }
    return null;
  }

  function attachCableSuggestions(offer, intentId, scope, seed) {
    if (!intentIncludeCable?.checked || !offer?.proposals?.length) return offer;
    const rawCandidates = coachEngine.suggestCables(coachModel, {
      instruments: projectState.instruments,
      patches: projectState.patches
    });
    const scoped = rawCandidates.filter(entry => (
      scope === 'rack' ||
      entry.cable.from.instrumentId === scope ||
      entry.cable.to.instrumentId === scope
    ));
    if (!scoped.length) return offer;
    const intentPatterns = {
      'tighter-rhythm': /clk|clock|trig|vel|decay|rhythm|adv|gate|tempo/i,
      'more-movement': /lfo|vcf|cutoff|pwm|eg|mod|freq|fm/i,
      'gentler': /vcf|cutoff|vca|lfo|mix|eg/i,
      'surprise': /.*/
    };
    const pattern = intentPatterns[intentId] ?? /.*/;
    const preferred = scoped.filter(entry => pattern.test(`${entry.cable.from.jackId} ${entry.cable.to.jackId} ${entry.reason ?? ''}`));
    const pool = preferred.length ? preferred : scoped;
    const used = new Set();
    const proposals = offer.proposals.map((proposal, index) => {
      let chosen = null;
      for (let offset = 0; offset < pool.length; offset += 1) {
        const candidate = pool[(seed + index + offset) % pool.length];
        const key = `${endpointKey(candidate.cable.from)}->${endpointKey(candidate.cable.to)}`;
        if (!used.has(key)) {
          used.add(key);
          chosen = {
            from: candidate.cable.from,
            to: candidate.cable.to,
            reason: candidate.reason || 'Suggested for this rack patch.'
          };
          break;
        }
      }
      return chosen ? { ...proposal, cableSuggestion: chosen } : proposal;
    });
    return { ...offer, proposals };
  }

  function clearVariationOffer() {
    stopAudition();
    stopGuidedProposal(true);
    if (!variationOffer) return;
    variationOffer = null;
    renderVariationOffer();
  }

  function markVariationOfferStale() {
    if (!variationOffer || variationOffer.stale) return;
    variationOffer = { ...variationOffer, stale: true };
    renderVariationOffer();
  }

  function runningInstrumentIds() {
    const audioLive = audioContext?.state === 'running';
    return ['dfam', 'mother32', 'subharmonicon'].filter(id =>
      Boolean(coachTransport[id]?.running) || (audioLive && Boolean(liveAudioSnapshot.stems[id]?.active))
    );
  }

  function renderVariationOffer() {
    renderIntentControls();
    const offer = variationOffer;
    const runningIds = new Set(runningInstrumentIds());
    intentProposals.replaceChildren(...(offer?.proposals ?? []).map(proposal => {
      const isGuided = guidedProposal?.proposalId === proposal.id;
      const item = document.createElement('li');
      item.className = 'intent-proposal';
      item.dataset.proposalId = proposal.id;
      if (isGuided) item.dataset.guided = 'true';
      const title = document.createElement('h3');
      title.textContent = proposal.title;
      const changes = proposal.changes.map((change, index) => {
        const line = document.createElement('p');
        line.className = 'intent-proposal__change';
        line.dataset.changeIndex = String(index);
        if (isGuided) line.dataset.reached = String(isGuidedChangeReached(change));
        line.textContent = `${change.label}: ${change.fromText} → ${change.toText}`;
        return line;
      });
      const progress = document.createElement('p');
      progress.className = 'intent-proposal__guide-progress';
      progress.hidden = !isGuided;
      const why = document.createElement('p');
      why.textContent = proposal.why;
      const listen = document.createElement('p');
      listen.className = 'intent-proposal__listen';
      listen.textContent = `Listen for: ${proposal.listenFor}`;
      const fit = document.createElement('p');
      fit.className = 'fine-print';
      fit.textContent = `${proposal.routes}${proposal.because.length
        ? ` Offered because ${proposal.because.join(', and ')}.`
        : ''}`;
      let stoppedNote = null;
      if (runningIds.size > 0) {
        const touchedInstruments = [...new Set(proposal.changes.map(change => change.instrumentId))];
        const stoppedTouched = touchedInstruments.filter(id => !runningIds.has(id));
        if (stoppedTouched.length === touchedInstruments.length && stoppedTouched.length > 0) {
          stoppedNote = document.createElement('p');
          stoppedNote.className = 'intent-proposal__stopped-note';
          const names = stoppedTouched.map(id => appData.specs[id]?.name ?? id).join(', ');
          stoppedNote.textContent = `Note: ${names} is currently stopped; start it to hear this change.`;
        }
      }
      let cableBox = null;
      if (proposal.cableSuggestion) {
        const cable = proposal.cableSuggestion;
        const alreadyPatched = isProposalCableConnected(cable);
        cableBox = document.createElement('div');
        cableBox.className = 'intent-proposal__cable';
        const cableTitle = document.createElement('p');
        cableTitle.className = 'intent-proposal__cable-title';
        cableTitle.textContent = `Optional cable: ${endpointLabel(cable.from)} → ${endpointLabel(cable.to)}`;
        const cableWhy = document.createElement('p');
        cableWhy.textContent = cable.reason;
        const cableActions = document.createElement('div');
        cableActions.className = 'intent-proposal__cable-actions';
        const showCable = document.createElement('button');
        showCable.type = 'button';
        showCable.dataset.showCable = proposal.id;
        showCable.textContent = 'Show jacks';
        const connectCable = document.createElement('button');
        connectCable.type = 'button';
        connectCable.dataset.connectCable = proposal.id;
        connectCable.disabled = alreadyPatched;
        connectCable.textContent = alreadyPatched ? 'Cable connected' : 'Connect cable';
        cableActions.append(showCable, connectCable);
        cableBox.append(cableTitle, cableWhy, cableActions);
      }
      const actions = document.createElement('div');
      actions.className = 'intent-proposal__actions';
      const guide = document.createElement('button');
      guide.type = 'button';
      guide.className = 'intent-proposal__guide';
      guide.dataset.guideProposal = proposal.id;
      guide.setAttribute('aria-pressed', String(isGuided));
      guide.textContent = isGuided ? 'Stop guiding' : 'Guide by hand';
      const audition = document.createElement('button');
      audition.type = 'button';
      audition.className = 'intent-proposal__audition';
      audition.dataset.auditionProposal = proposal.id;
      audition.setAttribute('aria-pressed', 'false');
      audition.textContent = 'Hold to audition';
      const apply = document.createElement('button');
      apply.type = 'button';
      apply.dataset.applyProposal = proposal.id;
      apply.textContent = 'Apply';
      const show = document.createElement('button');
      show.type = 'button';
      show.className = 'intent-proposal__show';
      show.dataset.showProposal = proposal.id;
      show.textContent = 'Show controls';
      actions.append(guide, audition, apply, show);
      const matchedExp = matchingExperimentForProposal(proposal);
      let expButton = null;
      if (matchedExp) {
        expButton = document.createElement('button');
        expButton.type = 'button';
        expButton.className = 'intent-proposal__experiment';
        expButton.dataset.launchExperiment = matchedExp.id;
        expButton.textContent = `Listening experiment: ${matchedExp.title}`;
      }
      item.append(title, ...changes, progress, why, listen, fit);
      if (stoppedNote) item.append(stoppedNote);
      if (cableBox) item.append(cableBox);
      item.append(actions);
      if (expButton) item.append(expButton);
      return item;
    }));
    syncGuidedControls({ commit: false });
    if (intentAudioNote) {
      if (offer && offer.proposals.length && runningIds.size === 0) {
        intentAudioNote.hidden = false;
        intentAudioNote.replaceChildren();
        const msg = document.createElement('p');
        msg.textContent = 'All three synths are stopped right now, so these adjustments will not be audible yet. Start a sequencer or open Patch all three to get a groove running first.';
        const openRecipes = document.createElement('button');
        openRecipes.type = 'button';
        openRecipes.textContent = 'Open Patch all three';
        openRecipes.addEventListener('click', () => {
          const card = document.querySelector('#recipeCard');
          openCardDisclosure(card);
          card?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
        intentAudioNote.append(msg, openRecipes);
      } else {
        intentAudioNote.hidden = true;
        intentAudioNote.replaceChildren();
      }
    }
    if (!offer) {
      intentStatus.value = '';
      if (intentRefreshBtn) {
        intentRefreshBtn.hidden = true;
        delete intentRefreshBtn.dataset.refreshIntent;
      }
      return;
    }
    const isStale = Boolean(offer.stale && offer.proposals.length);
    if (intentRefreshBtn) {
      intentRefreshBtn.hidden = !isStale;
      if (isStale) intentRefreshBtn.dataset.refreshIntent = offer.intentId;
      else delete intentRefreshBtn.dataset.refreshIntent;
    }
    intentStatus.value = isStale
      ? `Settings changed since this draw (${offer.label} · seed ${offer.seed}). Refresh for updated values, or apply these targets directly.`
      : (offer.proposals.length
        ? `${offer.label} · seed ${offer.seed}. Nothing has changed yet; press the same button again for another draw.`
        : offer.explanation);
  }

  function offerVariations(intentId) {
    stopAudition();
    stopGuidedProposal(true);
    openCardDisclosure(document.querySelector('#intentCard'));
    const seed = variationSeed++;
    const rawOffer = variationEngine.propose({
      intentId,
      rack: { instruments: projectState.instruments, patches: projectState.patches },
      locks: [...variationLocks],
      scope: intentScope.value,
      // A fresh draw each time it is asked for, and the seed is shown so the same
      // proposals can be asked for again.
      seed
    });
    const runningIds = new Set(runningInstrumentIds());
    const sortedRaw = (intentScope.value === 'rack' && runningIds.size > 0 && runningIds.size < 3 && rawOffer.proposals.length > 1)
      ? {
        ...rawOffer,
        proposals: [...rawOffer.proposals].sort((left, right) => {
          const leftRunning = left.changes.some(change => runningIds.has(change.instrumentId)) ? 0 : 1;
          const rightRunning = right.changes.some(change => runningIds.has(change.instrumentId)) ? 0 : 1;
          return leftRunning - rightRunning;
        })
      }
      : rawOffer;
    const offer = attachCableSuggestions(sortedRaw, intentId, intentScope.value, seed);
    variationOffer = offer;
    renderVariationOffer();
    setStatus(offer.proposals.length
      ? `${offer.label}: ${offer.proposals.length} variation${offer.proposals.length === 1 ? '' : 's'} to read before anything changes.`
      : offer.explanation, offer.proposals.length ? 'success' : 'warning');
    recordAction({ type: 'intent', intentId, scope: intentScope.value, offered: offer.proposals.length });
  }

  function applyVariation(proposalId) {
    stopAudition();
    stopGuidedProposal(true);
    const proposal = variationOffer?.proposals.find(item => item.id === proposalId);
    if (!proposal) return;
    const values = proposal.changes.map(change => ({
      instrumentId: change.instrumentId,
      parameterId: change.parameterId,
      label: change.label,
      before: projectState.instruments[change.instrumentId].parameters[change.parameterId],
      after: change.to
    }));
    // One deliberate act, so one history entry: undo takes back the whole variation.
    applyingHistory = true;
    try {
      for (const value of values) writeParameterById(value.instrumentId, value.parameterId, value.after);
    } finally {
      applyingHistory = false;
    }
    const label = `${variationOffer.label} · ${proposal.title}`;
    editHistory = historyApi.record(editHistory, {
      kind: 'settings', label, values, at: performance.now()
    });
    syncHistoryControls();
    syncExperimentViewToProject();
    const summary = proposal.changes
      .map(change => `${change.label} ${change.fromText} → ${change.toText}`).join('; ');
    setStatus(`${label}. Undo returns to the previous settings.`, 'success');
    recordAction({
      type: 'project',
      title: 'Variation applied',
      message: `${label}: ${summary}.`,
      next: `Listen for: ${proposal.listenFor}`
    });
    clearVariationOffer();
  }

  function controlValueMessage(control) {
    const instrumentId = control.dataset.instrumentId;
    const parameterId = control.dataset.parameterId;
    const definition = definitionFor(instrumentId, parameterId);
    const value = projectState.instruments[instrumentId].parameters[parameterId];
    return `${appData.specs[instrumentId].name} ${definition.name}: ${
      displayParameterValue(definition, value)
    }.`;
  }

  // Trackpad users cannot give a knob the fine travel a physical one has, so the pointer's
  // horizontal distance from the knob's own centre picks the resolution: over the knob
  // body a full sweep costs KNOB_COARSE_TRAVEL_PX, and moving aside stretches that sweep
  // out to KNOB_FINE_TRAVEL_PX. Horizontal distance is used rather than straight-line
  // distance so that the vertical drag itself never changes the resolution mid-gesture.
  const KNOB_COARSE_TRAVEL_PX = 200;
  const KNOB_FINE_TRAVEL_PX = 1600;
  const KNOB_FINE_REACH_RADII = 7;
  const KNOB_SHIFT_FINE_FACTOR = 5;
  // Shift on top of an already-distant pointer would otherwise ask for a sweep longer
  // than any screen, which reads as a dead knob rather than a precise one.
  const KNOB_MAX_TRAVEL_PX = 3200;

  function knobDragPrecision(knob, clientX, shiftHeld = false) {
    const bounds = knob.getBoundingClientRect();
    const radius = Math.max(1, bounds.width / 2);
    const offset = Math.abs(clientX - (bounds.left + bounds.width / 2));
    const reach = Math.max(0, Math.min(
      1,
      (offset / radius - 1) / (KNOB_FINE_REACH_RADII - 1)
    ));
    const travelPx = Math.min(
      KNOB_MAX_TRAVEL_PX,
      (KNOB_COARSE_TRAVEL_PX + reach * (KNOB_FINE_TRAVEL_PX - KNOB_COARSE_TRAVEL_PX)) *
        (shiftHeld ? KNOB_SHIFT_FINE_FACTOR : 1)
    );
    return {
      reach,
      shiftHeld,
      travelPx,
      tier: reach < 0.15 ? 'Coarse' : reach < 0.65 ? 'Fine' : 'Ultra fine'
    };
  }

  function knobGestureHint(precision) {
    if (!precision) {
      return 'Drag ↕ to set · move aside while dragging for finer steps · ' +
        'Alt/Shift+scroll ± 1 step · double-click to type · Alt-click to reset';
    }
    return `${precision.tier}${precision.shiftHeld ? ' + Shift' : ''} · ` +
      `full sweep ≈ ${Math.round(precision.travelPx)}px · ` +
      (precision.reach > 0.9
        ? 'back towards the knob for coarse'
        : 'move further from the knob for finer');
  }

  function knobDirectionGuide(instrumentId, parameterId) {
    const exact = {
      'vcf.cutoff': ['darker, muffled', 'brighter, open'],
      'vcf.resonance': ['smooth, flat', 'sharper peak / self-oscillates'],
      'vcf.vcf-decay': ['tight, plucky', 'longer filter tail'],
      'vcf.vcf-attack': ['instant snap', 'slower filter swell'],
      'vcf.vcf-eg-amount': ['closes filter on hit', 'opens filter on hit'],
      'vcf.vcf-eg-amt': ['closes filter on hit', 'opens filter on hit'],
      'vcf.vcf-mod-amount': ['steady cutoff', 'deeper filter sweep'],
      'vcf.noise-vcf-mod': ['clean filter', 'grittier noise-modulated cutoff'],
      'vca.volume': ['quieter / silent', 'louder'],
      'out.volume': ['quieter / silent', 'louder'],
      'vca.vca-decay': ['short, percussive', 'longer ring-out'],
      'eg.decay': ['short, percussive', 'longer ring-out'],
      'vca.vca-attack': ['sharp attack', 'soft fade-in'],
      'eg.attack': ['sharp attack', 'soft fade-in'],
      'vco.vco-decay': ['fast pitch snap', 'slower pitch drop'],
      'vco.vco-1-frequency': ['lower pitch', 'higher pitch'],
      'vco.vco-2-frequency': ['lower pitch', 'higher pitch'],
      'vco.frequency': ['lower pitch', 'higher pitch'],
      'osc1.vco-1-freq': ['lower pitch', 'higher pitch'],
      'osc2.vco-2-freq': ['lower pitch', 'higher pitch'],
      'osc1.sub-1-freq-vco-1': ['lower subharmonic', 'higher subharmonic'],
      'osc1.sub-2-freq-vco-1': ['lower subharmonic', 'higher subharmonic'],
      'osc2.sub-1-freq-vco-2': ['lower subharmonic', 'higher subharmonic'],
      'osc2.sub-2-freq-vco-2': ['lower subharmonic', 'higher subharmonic'],
      'vco.vco-1-eg-amount': ['pitch dips down on hit', 'pitch snaps up on hit'],
      'vco.vco-2-eg-amount': ['pitch dips down on hit', 'pitch snaps up on hit'],
      'vco.vco1-to-vco2-fm-amount': ['pure VCO 2 tone', 'metallic FM grit'],
      'vco.pulse-width': ['narrower, nasal pulse', 'wider, fuller pulse'],
      'vco.vco-mod-amount': ['steady pitch / PW', 'deeper vibrato or PWM'],
      'kb.glide': ['instant note jumps', 'slower portamento slide'],
      'mixer.noise-ext-level': ['less noise / ext audio', 'more noise / ext audio'],
      'mixer.mix': ['more VCO', 'more noise / ext audio'],
      'util.vc-mix': ['more Mix 1', 'more Mix 2'],
      'seq.tempo': ['slower pulse', 'faster pulse'],
      'rhythm.tempo': ['slower pulse', 'faster pulse'],
      'seq.tempo-gate-length': ['slower / shorter gate', 'faster / longer gate'],
      'seq.swing': ['straight timing', 'more swing groove'],
      'lfo.lfo-rate': ['slower modulation', 'faster (up to audio-rate)']
    };
    if (exact[parameterId]) return { down: exact[parameterId][0], up: exact[parameterId][1] };
    if (parameterId.startsWith('mixer.')) return { down: 'less in mix', up: 'more in mix' };
    if (parameterId.startsWith('rhythm.generator[')) return { down: 'rarer hits (wider division)', up: 'denser hits (tighter division)' };
    if (parameterId.startsWith('seq.pitch[') || parameterId.startsWith('seq.seq1.step[') || parameterId.startsWith('seq.seq2.step[')) {
      return { down: 'lower step note', up: 'higher step note' };
    }
    if (parameterId.startsWith('seq.velocity[')) return { down: 'softer hit / darker filter', up: 'harder accent' };
    return { down: 'lower', up: 'higher' };
  }

  function showKnobPopover(control, clientX = null, clientY = null, drag = null) {
    const instrumentId = control.dataset.instrumentId;
    const parameterId = control.dataset.parameterId;
    const definition = definitionFor(instrumentId, parameterId);
    const value = projectState.instruments[instrumentId].parameters[parameterId];
    if (!definition || !Number.isFinite(value)) return;
    // Opening typed entry moves the layout under the cursor, which makes the browser
    // replay a hover; the read-only popover must not reappear behind the field.
    if (activeKnobEditor) return;

    knobPopoverValue.textContent =
      `${definition.name} · ${displayParameterValue(definition, value)}`;
    const startValue = drag?.startValue;
    const moved = Number.isFinite(startValue) && Math.abs(value - startValue) > 0.0005;
    // A whole percent would round every fine drag down to a frozen "0%".
    const sweepPercent = Math.abs(value - startValue) * 100;
    knobPopoverDelta.textContent = moved
      ? `from ${displayParameterValue(definition, startValue)} ` +
        `(${value > startValue ? '+' : '−'}${
          sweepPercent < 10 ? sweepPercent.toFixed(1) : Math.round(sweepPercent)
        }% of sweep)`
      : '';
    knobPopoverDelta.hidden = !moved;
    const guide = knobDirectionGuide(instrumentId, parameterId);
    const downSpan = document.createElement('span');
    downSpan.className = `knob-popover__dir${moved && value < startValue ? ' knob-popover__dir--active' : ''}`;
    downSpan.textContent = `⟲ ${guide.down}`;
    const upSpan = document.createElement('span');
    upSpan.className = `knob-popover__dir${moved && value > startValue ? ' knob-popover__dir--active' : ''}`;
    upSpan.textContent = `⟳ ${guide.up}`;
    knobPopoverDirection.replaceChildren(downSpan, upSpan);
    const precision = drag?.precision ?? null;
    knobPopoverMeter.hidden = !precision;
    if (precision) {
      knobPopoverMeterFill.style.width = `${Math.round(precision.reach * 100)}%`;
    }
    knobPopoverHint.textContent = knobGestureHint(precision);
    knobPopover.style.setProperty('--instrument-color', colors[instrumentId]);
    knobPopover.hidden = false;
    const controlBounds = control.querySelector('.control__knob').getBoundingClientRect();
    const anchorX = Number.isFinite(clientX)
      ? clientX
      : controlBounds.left + controlBounds.width / 2;
    const anchorY = Number.isFinite(clientY) ? clientY : controlBounds.top;
    const popoverBounds = knobPopover.getBoundingClientRect();
    const inspectorBounds = inspectorPanel && !inspectorPanel.hidden
      ? inspectorPanel.getBoundingClientRect()
      : null;
    const rightLimit = inspectorBounds && inspectorBounds.left > 240
      ? inspectorBounds.left - 12
      : window.innerWidth - 8;
    const preferredRight = anchorX + 14;
    const left = preferredRight + popoverBounds.width <= rightLimit
      ? Math.max(8, preferredRight)
      : Math.max(8, Math.min(rightLimit - popoverBounds.width, anchorX - popoverBounds.width - 14));
    const aboveTop = anchorY - popoverBounds.height - 14;
    const top = aboveTop >= 84
      ? aboveTop
      : Math.min(window.innerHeight - popoverBounds.height - 8, anchorY + 18);
    knobPopover.style.left = `${left}px`;
    knobPopover.style.top = `${top}px`;
  }

  function hideKnobPopover() {
    knobPopover.hidden = true;
  }

  function positionKnobEditor(control) {
    const bounds = control.querySelector('.control__knob').getBoundingClientRect();
    const editorBounds = knobEditor.getBoundingClientRect();
    const left = Math.max(8, Math.min(
      window.innerWidth - editorBounds.width - 8,
      bounds.left + bounds.width / 2 - editorBounds.width / 2
    ));
    // Prefer sitting above the knob, but drop below it rather than off the top edge.
    const above = bounds.top - editorBounds.height - 10;
    const top = above >= 8 ? above : Math.min(
      window.innerHeight - editorBounds.height - 8,
      bounds.bottom + 10
    );
    knobEditor.style.left = `${left}px`;
    knobEditor.style.top = `${top}px`;
  }

  function openKnobEditor(control) {
    const instrumentId = control.dataset.instrumentId;
    const parameterId = control.dataset.parameterId;
    const definition = definitionFor(instrumentId, parameterId);
    const value = projectState.instruments[instrumentId].parameters[parameterId];
    if (!definition || !Number.isFinite(value)) return;
    hideKnobPopover();
    activeKnobEditor = {
      control,
      startValue: value,
      startContextTime: audioContext?.currentTime ?? null
    };
    knobEditor.style.setProperty('--instrument-color', colors[instrumentId]);
    knobEditorLabel.textContent = `${appData.specs[instrumentId].name} ${definition.name}`;
    knobEditorHint.textContent = `Type ${entryUnitHint(definition)}, or ` +
      'min / max / center / default. Enter applies, Esc cancels.';
    // The readout's "~" marks an uncalibrated mapping; a field you are about to type an
    // exact request into should not start with it.
    knobEditorInput.value = displayParameterValue(definition, value).replace(/^~/, '');
    knobEditor.hidden = false;
    positionKnobEditor(control);
    knobEditorInput.focus();
    knobEditorInput.select();
  }

  function closeKnobEditor({ restoreFocus = false } = {}) {
    if (!activeKnobEditor) return;
    const { control } = activeKnobEditor;
    activeKnobEditor = null;
    knobEditor.hidden = true;
    if (restoreFocus) control.querySelector('.control__knob')?.focus({ preventScroll: true });
  }

  function commitKnobEditor() {
    if (!activeKnobEditor) return;
    const { control, startValue, startContextTime } = activeKnobEditor;
    const definition = definitionFor(
      control.dataset.instrumentId,
      control.dataset.parameterId
    );
    const parsed = parseControlEntry(definition, knobEditorInput.value);
    if (parsed === null || !Number.isFinite(parsed)) {
      knobEditor.dataset.invalid = 'true';
      knobEditorHint.textContent = `"${knobEditorInput.value.trim()}" is not ` +
        `${entryUnitHint(definition)}. Try again, or min / max / center / default.`;
      knobEditorInput.select();
      return;
    }
    delete knobEditor.dataset.invalid;
    setParameterValue(control, parsed);
    closeKnobEditor({ restoreFocus: true });
    setStatus(controlValueMessage(control), 'success');
    recordControlChange(control, startValue, 'typed', startContextTime);
  }

  knobEditor.addEventListener('submit', event => {
    event.preventDefault();
    commitKnobEditor();
  });

  knobEditorInput.addEventListener('input', () => {
    delete knobEditor.dataset.invalid;
  });

  knobEditorInput.addEventListener('keydown', event => {
    // The rack and document both listen for Escape; typed entry claims it first.
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    closeKnobEditor({ restoreFocus: true });
  });

  knobEditorInput.addEventListener('blur', () => closeKnobEditor());

  function adjustControlByStep(control, direction, multiplier = 1) {
    const instrumentId = control.dataset.instrumentId;
    const parameterId = control.dataset.parameterId;
    const definition = definitionFor(instrumentId, parameterId);
    const current = projectState.instruments[instrumentId].parameters[parameterId];
    if (!definition || !Number.isFinite(current)) return;
    const semanticDirection = definition.plain?.direction === 'clockwise-decreases'
      ? -direction
      : direction;
    setParameterValue(
      control,
      current + interactionStep(definition) * semanticDirection * multiplier
    );
  }

  function finishKnobDrag(event) {
    if (!activeKnobDrag || activeKnobDrag.pointerId !== event.pointerId) return;
    const { knob, control, startValue, startContextTime } = activeKnobDrag;
    activeKnobDrag = null;
    if (knob.hasPointerCapture?.(event.pointerId)) {
      knob.releasePointerCapture(event.pointerId);
    }
    hideKnobPopover();
    setStatus(controlValueMessage(control), 'success');
    recordControlChange(control, startValue, 'drag', startContextTime);
  }

  function scheduleAudioParameter(instrumentId, parameterId, value) {
    const node = audioInstrumentNodes[instrumentId];
    // While paused the project state is authoritative; replay its latest values on
    // resume instead of accumulating a worklet queue that cannot be consumed.
    if (!audioContext || audioContext.state !== 'running' || !node) return;
    const frame = Math.ceil(audioContext.currentTime * audioContext.sampleRate) +
      audioBlockSizes[instrumentId];
    node.port.postMessage({
      type: 'parameter',
      id: parameterId,
      value,
      frame
    });
  }

  function scheduleAudioTap(instrumentId, parameterId) {
    const node = audioInstrumentNodes[instrumentId];
    if (!audioContext || !node) return;
    const frame = Math.ceil(audioContext.currentTime * audioContext.sampleRate) +
      audioBlockSizes[instrumentId];
    node.port.postMessage({ type: 'parameter', id: parameterId, value: 1, frame });
    node.port.postMessage({ type: 'parameter', id: parameterId, value: 0, frame: frame + 1 });
  }

  function isKeyboardPad(control) {
    return control?.dataset.instrumentId === 'mother32' &&
      /^kb\.pad\[\d+\]$/.test(control.dataset.parameterId);
  }

  function holdKeyboardPad(action, token) {
    if (activeKeyboardPads.has(token)) return;
    const control = action.closest('.control[data-parameter-id]');
    activeKeyboardPads.set(token, { action, control });
    setParameterValue(control, 1);
    if (audioRecorder.recording) audioRecorder.note(padLogEvent(control, true));
    setStatus(audioContext?.state === 'running'
      ? `${controlValueMessage(control)} Release to stop the note.`
      : 'Start or resume Audio to hear the keyboard.', 'success');
  }

  function releaseKeyboardPad(token) {
    const active = activeKeyboardPads.get(token);
    if (!active) return;
    activeKeyboardPads.delete(token);
    if (![...activeKeyboardPads.values()].some(other => other.control === active.control)) {
      setParameterValue(active.control, 0);
      if (audioRecorder.recording) audioRecorder.note(padLogEvent(active.control, false));
    }
    if (token.startsWith('pointer:')) {
      const pointerId = Number(token.slice(8));
      if (active.action.hasPointerCapture?.(pointerId)) active.action.releasePointerCapture(pointerId);
    }
  }

  function releasePerformanceHolds() {
    for (const token of [...activeKeyboardPads.keys()]) releaseKeyboardPad(token);
    for (const pointerId of [...activeSubharmoniconHolds.keys()]) releaseSubharmoniconHold({ pointerId });
  }

  // Performance moves for a take's patch log. Coaching, hover, and UI-only actions are excluded.
  function patchLogEvent(action) {
    const instrumentName = id => appData.specs[id]?.name ?? id;
    const endpoint = point => ({ instrumentId: point.instrumentId, jackId: point.jackId });
    if (action.type === 'control-change') {
      const definition = definitionFor(action.instrumentId, action.targetId);
      if (!definition || !Number.isFinite(action.before) || !Number.isFinite(action.after)) return null;
      return {
        type: 'control', instrumentId: action.instrumentId, targetId: action.targetId,
        before: action.before, after: action.after,
        ...(Number.isFinite(action.gestureStartContextTime)
          ? { contextStartTime: action.gestureStartContextTime }
          : {}),
        stepGesture: definition.kind === 'continuous' ? action.gesture ?? null : null,
        text: `${instrumentName(action.instrumentId)} ${definition.name}: ` +
          `${displayParameterValue(definition, action.before)} → ${displayParameterValue(definition, action.after)}`
      };
    }
    if ((action.type === 'patch-created' || action.type === 'patch-removed') && action.patch) {
      const added = action.type === 'patch-created';
      return {
        type: added ? 'cable-added' : 'cable-removed',
        from: endpoint(action.patch.from), to: endpoint(action.patch.to),
        text: `${added ? 'Patched' : 'Removed'} ${endpointLabel(action.patch.from)} → ${endpointLabel(action.patch.to)}`
      };
    }
    if (action.type === 'transport' && action.state !== 'audio idle') {
      // Worklets report "stopped at step 1" when audio starts; log only real run/stop changes.
      if (action.targetId === 'sequencer-state' &&
        Boolean(action.previousRunning) === String(action.state).startsWith('running')) return null;
      return {
        type: 'transport', instrumentId: action.instrumentId, targetId: action.targetId, state: action.state,
        text: action.targetId === 'sequencer-state'
          ? `${action.instrumentName} sequencer ${action.state}`
          : `${action.instrumentName} ${action.targetName} ${action.state}`
      };
    }
    if (action.type === 'project') {
      // A whole-patch change: keep the resulting state so the log stays reconstructable.
      if (['Patch cleared', 'Project loaded', 'Project imported'].includes(action.title)) {
        return { type: 'project', text: action.title, state: stateForSave() };
      }
      // A restoration moves settings too, and the audio captures it. Log it with the
      // move it reversed and the state it left behind, so the log does not go quiet
      // while the recording changes.
      if (['Undo', 'Redo', 'Variation applied', 'Checkpoint returned', 'Marker settings recalled', 'Rack tools'].includes(action.title)) {
        return { type: 'project', text: action.message, state: stateForSave() };
      }
    }
    return null;
  }

  function padLogEvent(control, pressed) {
    const definition = definitionFor('mother32', control.dataset.parameterId);
    return {
      type: 'note', instrumentId: 'mother32', targetId: control.dataset.parameterId, pressed,
      text: `${appData.specs.mother32.name} ${definition?.name ?? control.dataset.parameterId} ${pressed ? 'pressed' : 'released'}`
    };
  }

  // Readable patch summary for the start and end of a patch log: cables, then every
  // control that differs from the default patch or is in `include` (changed in the take).
  function describeStateForLog(state, { include = new Set() } = {}) {
    const lines = state.patches.length
      ? state.patches.map(patch => `Cable: ${endpointLabel(patch.from)} → ${endpointLabel(patch.to)}`)
      : ['No cables.'];
    for (const instrumentId of instrumentOrder) {
      const defaults = appData.defaultState.instruments[instrumentId].parameters;
      for (const [parameterId, value] of Object.entries(state.instruments[instrumentId].parameters)) {
        if (/^kb\.pad\[\d+\]$/.test(parameterId)) continue;
        const atDefault = Math.abs(value - (defaults[parameterId] ?? value)) < 1e-6;
        if (atDefault && !include.has(`${instrumentId}:${parameterId}`)) continue;
        const definition = definitionFor(instrumentId, parameterId);
        if (definition) {
          lines.push(`${appData.specs[instrumentId].name} ${definition.name}: ${displayParameterValue(definition, value)}`);
        }
      }
    }
    lines.push('Controls not listed are at their default settings.');
    const bank = state.instruments.mother32.patternBank;
    if (bank) {
      const edited = Object.keys(bank.patterns ?? {}).length;
      lines.push(`MOTHER-32 pattern ${Number(bank.selected ?? 0) + 1} selected` +
        (edited ? `; ${edited} edited pattern${edited === 1 ? '' : 's'} (full steps in the JSON log)` : ''));
    }
    return lines;
  }

  function stateForSave() {
    const saved = clone(projectState);
    // A held key is a live gesture, not part of a patch or preset.
    for (const id of Object.keys(saved.instruments.mother32.parameters)) {
      if (/^kb\.pad\[\d+\]$/.test(id)) saved.instruments.mother32.parameters[id] = 0;
    }
    return saved;
  }

  function isSubharmoniconHoldTransport(instrumentId, parameterId) {
    return instrumentId === 'subharmonicon' && (
      parameterId === 'transport.reset' || parameterId === 'transport.trigger'
    );
  }

  function syncAudioParameters() {
    if (!audioContext) return;
    for (const instrumentId of liveInstrumentIds) {
      for (const [parameterId, value] of Object.entries(
        projectState.instruments[instrumentId].parameters
      )) {
        scheduleAudioParameter(instrumentId, parameterId, value);
      }
    }
    syncAudioPattern();
  }

  function syncAudioPattern(restart = false) {
    patternRestartPending ||= restart;
    const node = audioInstrumentNodes.mother32;
    if (!audioContext || audioContext.state !== 'running' || !node) return;
    const bank = projectState.instruments.mother32.patternBank;
    node.port.postMessage({
      type: 'pattern', pattern: mother32Patterns.activePattern(bank),
      restart: patternRestartPending,
      frame: Math.ceil(audioContext.currentTime * audioContext.sampleRate) + audioBlockSizes.mother32
    });
    patternRestartPending = false;
  }

  function clearAudioCrossConnections() {
    for (const connection of audioCrossConnections) {
      try {
        if (connection.delay) {
          connection.source.disconnect(connection.delay, connection.outputIndex, 0);
          connection.delay.disconnect(connection.destination, 0, connection.inputIndex);
        } else {
          connection.source.disconnect(
            connection.destination,
            connection.outputIndex,
            connection.inputIndex
          );
        }
      } catch {
        // A browser may already have removed an edge while rebuilding the graph.
      }
    }
    audioCrossConnections = [];
  }

  function graphHasPath(adjacency, from, to, visited = new Set()) {
    if (from === to) return true;
    if (visited.has(from)) return false;
    visited.add(from);
    for (const next of adjacency.get(from) ?? []) {
      if (graphHasPath(adjacency, next, to, visited)) return true;
    }
    return false;
  }

  function syncAudioPatches() {
    if (!audioContext) return;
    for (const instrumentId of liveInstrumentIds) {
      const node = audioInstrumentNodes[instrumentId];
      if (!node) continue;
      const routes = projectState.patches.filter(patch => (
        patch.from.instrumentId === instrumentId &&
        patch.to.instrumentId === instrumentId
      )).map(patch => ({
        fromJackId: patch.from.jackId,
        toJackId: patch.to.jackId
      }));
      node.port.postMessage({ type: 'patches', routes });
    }

    clearAudioCrossConnections();
    const adjacency = new Map(liveInstrumentIds.map(id => [id, new Set()]));
    for (const patch of projectState.patches) {
      const fromId = patch.from.instrumentId;
      const toId = patch.to.instrumentId;
      if (fromId === toId || !audioInstrumentNodes[fromId] || !audioInstrumentNodes[toId]) {
        continue;
      }
      const source = audioInstrumentNodes[fromId];
      const destination = audioInstrumentNodes[toId];
      const outputIndex = physicalJackIds(fromId, 'out').indexOf(patch.from.jackId);
      const inputIndex = physicalJackIds(toId, 'in').indexOf(patch.to.jackId);
      if (outputIndex < 0 || inputIndex < 0) continue;

      const closesCycle = graphHasPath(adjacency, toId, fromId);
      if (closesCycle) {
        const delay = audioContext.createDelay(1);
        delay.delayTime.value = 1 / audioContext.sampleRate;
        source.connect(delay, outputIndex, 0);
        delay.connect(destination, 0, inputIndex);
        audioCrossConnections.push({
          source, destination, delay, outputIndex, inputIndex
        });
      } else {
        source.connect(destination, outputIndex, inputIndex);
        audioCrossConnections.push({ source, destination, outputIndex, inputIndex });
        adjacency.get(fromId).add(toId);
      }
    }
    syncVoiceMixGains();
    updatePerformStrip();
  }

  function handleControlAction(action, keyboardTap = false) {
    const control = action.closest('.control[data-parameter-id]');
    if (!control) return;
    const instrumentId = control.dataset.instrumentId;
    const parameterId = control.dataset.parameterId;
    const definition = definitionFor(instrumentId, parameterId);
    const current = projectState.instruments[instrumentId].parameters[parameterId];
    if (!definition || !Number.isFinite(current)) return;
    if (instrumentId === 'mother32' && parameterId === 'seq.pattern-bank') {
      patternEditor.open();
      return;
    }

    const isMomentaryTransport = (
      instrumentId === 'mother32' && (
        parameterId === 'seq.run-stop-rec' || parameterId === 'seq.reset-accent'
      )
    ) || (
      instrumentId === 'dfam' && (
        parameterId === 'seq.run-stop' || parameterId === 'seq.advance' ||
        parameterId === 'seq.trigger'
      )
    ) || (
      instrumentId === 'subharmonicon' && (
        parameterId === 'transport.play' || parameterId === 'transport.reset' ||
        parameterId === 'transport.next' || parameterId === 'transport.trigger'
      )
    );
    if (isMomentaryTransport) {
      if (audioContext?.state !== 'running') {
        const next = `${audioContext ? 'Resume' : 'Start'} Audio, then press ${definition.name}.`;
        setStatus(next, 'warning');
        recordAction({
          type: 'transport', instrumentId, instrumentName: appData.specs[instrumentId].name,
          targetId: parameterId, targetName: definition.name, state: 'audio idle', next
        });
        return;
      }
      if (keyboardTap && isSubharmoniconHoldTransport(instrumentId, parameterId)) {
        scheduleAudioTap(instrumentId, parameterId);
      } else {
        scheduleAudioParameter(instrumentId, parameterId, 1);
      }
      projectState.instruments[instrumentId].parameters[parameterId] = 0;
      syncControlElement(control);
      setStatus(`${appData.specs[instrumentId].name} ${definition.name}: triggered.`, 'success');
      recordAction({
        type: 'transport',
        instrumentId,
        instrumentName: appData.specs[instrumentId].name,
        targetId: parameterId,
        targetName: definition.name,
        state: 'triggered'
      });
      return;
    }

    if (definition.kind === 'switch') {
      const positions = switchLabels(definition).length;
      const currentIndex = Math.round(current * Math.max(1, positions - 1));
      const nextIndex = (currentIndex + 1) % positions;
      setParameterValue(control, nextIndex / Math.max(1, positions - 1));
    } else {
      setParameterValue(control, current >= 0.5 ? 0 : 1);
    }
    const next = projectState.instruments[instrumentId].parameters[parameterId];
    setStatus(`${appData.specs[instrumentId].name} ${definition.name}: ${displayParameterValue(definition, next)}.`, 'success');
    recordControlChange(control, current, 'button');
  }

  function handleJackClick(button) {
    const endpoint = {
      instrumentId: button.dataset.instrumentId,
      jackId: button.dataset.jackId
    };
    const jack = jackFor(endpoint);
    const signalSummary = describeJack(appData.specs[endpoint.instrumentId], jack);
    if (jack.dir === 'out') {
      if (selectedInput) {
        const destination = selectedInput;
        clearPatchSelectionState();
        addPatch(endpoint, destination);
        refreshSelection();
        scheduleCableDraw();
        return;
      }
      if (endpointsMatch(selectedOutput, endpoint)) {
        cancelPatchSelection();
        return;
      }
      clearPatchSelectionState();
      selectedOutput = endpoint;
      refreshSelection();
      scheduleCableDraw();
      const alreadyPatched = projectState.patches.some(patch => endpointsMatch(patch.from, endpoint));
      setStatus(`Cable armed from ${endpointLabel(endpoint)}. Choose a glowing input; Escape cancels.` +
        (alreadyPatched
          ? ' This output already has a cable; on hardware, split it through a MULT or a stackable cable.'
          : ''), 'normal');
      recordAction({
        type: 'output-selected',
        instrumentId: endpoint.instrumentId,
        targetId: endpoint.jackId,
        targetName: jack.name,
        endpoint,
        signalSummary
      });
      return;
    }

    if (selectedOutput) {
      const source = selectedOutput;
      clearPatchSelectionState();
      addPatch(source, endpoint);
      refreshSelection();
      scheduleCableDraw();
      return;
    }
    if (endpointsMatch(selectedInput, endpoint)) {
      cancelPatchSelection();
      return;
    }
    // Input first is allowed: grade the outputs that could feed this input.
    selectedInput = endpoint;
    previewOutput = null;
    refreshSelection();
    scheduleCableDraw();
    setStatus(`${endpointLabel(endpoint)} chosen as the destination. Choose a glowing output; Escape cancels.`, 'normal');
    recordAction({
      type: 'input-selected',
      instrumentId: endpoint.instrumentId,
      targetId: endpoint.jackId,
      targetName: jack.name,
      endpoint,
      signalSummary
    });
  }

  function normalizeImportedState(candidate) {
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
      throw new Error('Project state must be a JSON object.');
    }
    if (candidate.formatVersion !== appData.defaultState.formatVersion ||
      candidate.schemaVersion !== appData.defaultState.schemaVersion) {
      throw new Error('This project uses an unsupported state or schema version.');
    }

    const next = clone(appData.defaultState);
    const warnings = [];
    // Reject a malformed bank before applying any part of the incoming project.
    next.instruments.mother32.patternBank = mother32Patterns.normalizeBank(
      candidate.instruments?.mother32?.patternBank);
    for (const instrumentId of instrumentOrder) {
      if (candidate.parameterTables?.[instrumentId] !==
        appData.manifests[instrumentId].parameterHash) {
        warnings.push(`${instrumentId} table changed; migrated by stable ID`);
      }
      const incoming = candidate.instruments?.[instrumentId];
      if (typeof incoming?.enabled === 'boolean') next.instruments[instrumentId].enabled = incoming.enabled;
      for (const parameter of appData.manifests[instrumentId].parameters) {
        if (instrumentId === 'mother32' && /^kb\.pad\[\d+\]$/.test(parameter.id)) continue;
        const value = incoming?.parameters?.[parameter.id];
        if (Number.isFinite(value) && value >= 0 && value <= 1) {
          next.instruments[instrumentId].parameters[parameter.id] = value;
        }
      }
    }

    const patchIds = new Set();
    const connections = new Set();
    for (const patch of Array.isArray(candidate.patches) ? candidate.patches : []) {
      const fromJack = jackFor(patch?.from);
      const toJack = jackFor(patch?.to);
      if (!fromJack || !toJack || fromJack.dir !== 'out' || toJack.dir !== 'in') {
        warnings.push('ignored an invalid cable');
        continue;
      }
      const connection = `${endpointKey(patch.from)}→${endpointKey(patch.to)}`;
      if (connections.has(connection)) {
        warnings.push('ignored a duplicate cable');
        continue;
      }
      connections.add(connection);
      const id = typeof patch.id === 'string' && patch.id && !patchIds.has(patch.id)
        ? patch.id
        : makePatchId();
      patchIds.add(id);
      next.patches.push({
        id,
        from: patch.from,
        to: patch.to,
        colorIndex: Number.isInteger(patch.colorIndex)
          ? Math.max(0, Math.min(cableColors.length - 1, patch.colorIndex))
          : next.patches.length % cableColors.length
      });
    }

    if (candidate.ui?.mode === 'practice' || candidate.ui?.mode === 'perform') {
      next.ui.mode = candidate.ui.mode;
    }
    if (Number.isFinite(candidate.ui?.zoom) && candidate.ui.zoom > 0) {
      next.ui.zoom = candidate.ui.zoom;
    }
    if (Array.isArray(candidate.ui?.collapsedInstruments)) {
      next.ui.collapsedInstruments = candidate.ui.collapsedInstruments.filter(
        id => instrumentOrder.includes(id)
      );
    }
    return { state: next, warnings };
  }

  function applyState(next, message, { clearHistory = true } = {}) {
    releasePerformanceHolds();
    // Callers choose whether a replacement starts a new history or participates in the
    // existing one as a whole-project transaction.
    if (clearHistory) {
      editHistory = historyApi.clear(editHistory);
      syncHistoryControls();
    }
    clearVariationOffer();
    projectState = next;
    patternRestartPending = true;
    patternEditor.refresh();
    clearPatchSelectionState();
    refreshSelection();
    syncControlSurface();
    syncAudioParameters();
    syncAudioPatches();
    updateSummary();
    drawCables();
    setStatus(message, 'success');
    hideCoachCue();
    if (projectState.patches.length === 0) showStarterHint();
    syncExperimentViewToProject();
  }

  function saveLocal() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(stateForSave()));
      setStatus('Saved locally in this browser.', 'success');
      recordAction({
        type: 'project', title: 'Project saved',
        message: 'This rack state is stored in the current browser.',
        next: 'Export JSON when you want a portable copy.'
      });
    } catch (error) {
      setStatus(`Local save failed: ${error.message}`, 'error');
    }
  }

  function loadLocal() {
    try {
      const stored = localStorage.getItem(storageKey);
      if (!stored) {
        setStatus('No local project has been saved yet.', 'warning');
        return;
      }
      const result = normalizeImportedState(JSON.parse(stored));
      const before = stateForSave();
      editHistory = historyApi.record(editHistory, {
        kind: 'project', label: 'Load local project', before, after: result.state,
        at: performance.now()
      });
      applyState(result.state, result.warnings.length
        ? `Loaded locally with ${result.warnings.length} migration warning(s).`
        : 'Loaded local project.', { clearHistory: false });
      syncHistoryControls();
      recordAction({
        type: 'project', title: 'Project loaded',
        message: `${result.state.patches.length} cable${result.state.patches.length === 1 ? '' : 's'} restored from local storage.`,
        next: result.warnings.length
          ? `${result.warnings.length} migration warning${result.warnings.length === 1 ? '' : 's'} were reported in Status.`
          : 'Review the panel before starting the transport.'
      });
    } catch (error) {
      setStatus(`Local load failed: ${error.message}`, 'error');
    }
  }

  function exportProject() {
    const blob = new Blob([`${JSON.stringify(stateForSave(), null, 2)}\n`], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'moog-rack-project.json';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setStatus('Exported project JSON.', 'success');
    recordAction({
      type: 'project', title: 'Project exported',
      message: 'A portable JSON copy was downloaded.',
      next: 'The file uses stable instrument, jack, and parameter IDs.'
    });
  }

  async function importProject(file) {
    try {
      const result = normalizeImportedState(JSON.parse(await file.text()));
      const before = stateForSave();
      editHistory = historyApi.record(editHistory, {
        kind: 'project', label: 'Import project', before, after: result.state,
        at: performance.now()
      });
      applyState(result.state, result.warnings.length
        ? `Imported with ${result.warnings.length} migration warning(s).`
        : 'Imported project JSON.', { clearHistory: false });
      syncHistoryControls();
      recordAction({
        type: 'project', title: 'Project imported',
        message: `${result.state.patches.length} cable${result.state.patches.length === 1 ? '' : 's'} loaded from JSON.`,
        next: 'Review the reconstructed patch before starting audio.'
      });
    } catch (error) {
      setStatus(`Import failed: ${error.message}`, 'error');
    } finally {
      importInput.value = '';
    }
  }

  function sendMother32PitchBend(octaves) {
    const node = audioInstrumentNodes.mother32;
    if (!audioContext || audioContext.state !== 'running' || !node) return;
    const frame = Math.ceil(audioContext.currentTime * audioContext.sampleRate) +
      audioBlockSizes.mother32;
    node.port.postMessage({ type: 'pitch-bend', octaves, frame });
  }

  function applyMidiTransport(kind) {
    if (audioContext?.state !== 'running') return;
    const target = midiTargetSelect?.value ?? 'both';
    const allowMother32 = target === 'both' || target === 'mother32';
    const allowSubharmonicon = target === 'both' || target === 'subharmonicon';
    if (kind === 'midi-start') {
      midiClockLastMs = null;
      midiClockIntervals = [];
      midiClockTickCount = 0;
      if (allowMother32) {
        scheduleAudioParameter('mother32', 'seq.reset-accent', 1);
        if (!coachTransport.mother32?.running) scheduleAudioParameter('mother32', 'seq.run-stop-rec', 1);
      }
      if (allowSubharmonicon) {
        scheduleAudioTap('subharmonicon', 'transport.reset');
        if (!coachTransport.subharmonicon?.running) scheduleAudioParameter('subharmonicon', 'transport.play', 1);
      }
      return;
    }
    if (kind === 'midi-continue') {
      if (allowMother32 && !coachTransport.mother32?.running) {
        scheduleAudioParameter('mother32', 'seq.run-stop-rec', 1);
      }
      if (allowSubharmonicon && !coachTransport.subharmonicon?.running) {
        scheduleAudioParameter('subharmonicon', 'transport.play', 1);
      }
      return;
    }
    if (kind === 'midi-stop') {
      midiClockLastMs = null;
      midiClockIntervals = [];
      midiClockTickCount = 0;
      if (allowMother32 && coachTransport.mother32?.running) {
        scheduleAudioParameter('mother32', 'seq.run-stop-rec', 1);
      }
      if (allowSubharmonicon && coachTransport.subharmonicon?.running) {
        scheduleAudioParameter('subharmonicon', 'transport.play', 1);
      }
    }
  }

  function applyMidiClockTick(timestampMs) {
    const now = Number.isFinite(timestampMs) ? timestampMs : performance.now();
    if (midiClockLastMs !== null) {
      const delta = now - midiClockLastMs;
      if (delta > 2 && delta < 250) {
        midiClockIntervals.push(delta);
        if (midiClockIntervals.length > 24) midiClockIntervals.shift();
      }
    }
    midiClockLastMs = now;
    midiClockTickCount += 1;
    if (midiClockTickCount % 6 !== 0) return;
    const bpm = rackToolsApi.midiClockBpm(midiClockIntervals);
    if (!bpm) return;
    const target = midiTargetSelect?.value ?? 'both';
    if (target === 'both' || target === 'mother32') {
      const def = definitionFor('mother32', 'seq.tempo-gate-length');
      const norm = def ? plainToNormalizedValue(def, bpm) : null;
      if (norm !== null) writeParameterById('mother32', 'seq.tempo-gate-length', norm);
    }
    if (target === 'both' || target === 'subharmonicon') {
      const def = definitionFor('subharmonicon', 'rhythm.tempo');
      const norm = def ? plainToNormalizedValue(def, bpm) : null;
      if (norm !== null) writeParameterById('subharmonicon', 'rhythm.tempo', norm);
    }
  }

  function handleMidiMessage(event) {
    const raw = event.data;
    if (raw && raw.length >= 3 && (raw[0] & 0xf0) === 0xb0) {
      const ch = raw[0] & 0x0f;
      const cc = raw[1];
      const norm = raw[2] / 127;
      const mapKey = `${ch}:${cc}`;
      if (midiLearnArmed && midiLearnTarget) {
        customMidiMap[mapKey] = { ...midiLearnTarget };
        try { window.localStorage?.setItem(MIDI_MAP_STORAGE_KEY, JSON.stringify(customMidiMap)); } catch {}
        const def = definitionFor(midiLearnTarget.instrumentId, midiLearnTarget.parameterId);
        const name = `${appData.specs[midiLearnTarget.instrumentId]?.name ?? midiLearnTarget.instrumentId} ${def?.name ?? midiLearnTarget.parameterId}`;
        midiLearnTarget = null;
        midiLearnArmed = false;
        if (midiLearnBtn) {
          midiLearnBtn.setAttribute('aria-pressed', 'false');
          midiLearnBtn.textContent = 'MIDI Learn';
        }
        setStatus(`Mapped MIDI Ch ${ch + 1} CC ${cc} → ${name}.`, 'success');
        writeParameterById(customMidiMap[mapKey].instrumentId, customMidiMap[mapKey].parameterId, norm);
        return;
      }
      if (customMidiMap[mapKey]) {
        writeParameterById(customMidiMap[mapKey].instrumentId, customMidiMap[mapKey].parameterId, norm);
        return;
      }
    }
    const mapped = rackToolsApi.mapMidiMessage(event.data, {
      lastPortamentoTime: lastMidiPortamentoTime,
      channel: midiChannelSelect?.value ?? 'all',
      target: midiTargetSelect?.value ?? 'both'
    });
    if (!mapped) return;
    if (mapped.type === 'midi-clock') {
      applyMidiClockTick(event.timeStamp);
      return;
    }
    if (mapped.type === 'midi-start' || mapped.type === 'midi-continue' || mapped.type === 'midi-stop') {
      applyMidiTransport(mapped.type);
      return;
    }
    if (mapped.type === 'pitch-bend' && mapped.instrumentId === 'mother32') {
      sendMother32PitchBend(mapped.octaves);
      return;
    }
    if (mapped.type === 'note-on') {
      const action = rack.querySelector(
        `.control[data-instrument-id="mother32"][data-parameter-id="${mapped.padId}"] .control__action`
      );
      if (action) holdKeyboardPad(action, `midi:${mapped.note}`);
      return;
    }
    if (mapped.type === 'note-off') {
      releaseKeyboardPad(`midi:${mapped.note}`);
      return;
    }
    if (mapped.type === 'parameter') {
      if (mapped.cc === 5 && mapped.value > 0) {
        lastMidiPortamentoTime = mapped.value;
      }
      writeParameterById(mapped.instrumentId, mapped.parameterId, mapped.value);
      return;
    }
    if (mapped.type === 'program-change' && mapped.instrumentId === 'mother32') {
      const bank = projectState.instruments.mother32.patternBank;
      if (!bank || bank.selected === mapped.patternIndex) return;
      bank.selected = mapped.patternIndex;
      patternEditor?.refresh();
      syncAudioPattern(true);
      setStatus(`MIDI Program Change selected Mother-32 pattern ${mapped.patternIndex + 1}.`, 'success');
    }
  }

  function attachMidiInputs() {
    if (!midiAccess) return;
    let count = 0;
    for (const input of midiAccess.inputs.values()) {
      input.onmidimessage = handleMidiMessage;
      count += 1;
    }
    if (midiButton) {
      midiButton.setAttribute('aria-pressed', 'true');
      midiButton.textContent = count > 0 ? `MIDI (${count})` : 'Disconnect MIDI';
    }
    if (midiLearnBtn) midiLearnBtn.hidden = false;
  }

  function disconnectMidi() {
    if (midiAccess) {
      for (const input of midiAccess.inputs.values()) input.onmidimessage = null;
      midiAccess.onstatechange = null;
    }
    for (const token of [...activeKeyboardPads.keys()]) {
      if (token.startsWith('midi:')) releaseKeyboardPad(token);
    }
    sendMother32PitchBend(0);
    midiClockLastMs = null;
    midiClockIntervals = [];
    midiClockTickCount = 0;
    midiConnected = false;
    midiLearnArmed = false;
    midiLearnTarget = null;
    if (midiTargetSelect) midiTargetSelect.hidden = true;
    if (midiChannelSelect) midiChannelSelect.hidden = true;
    if (midiLearnBtn) {
      midiLearnBtn.hidden = true;
      midiLearnBtn.setAttribute('aria-pressed', 'false');
      midiLearnBtn.textContent = 'MIDI Learn';
    }
    if (midiButton) {
      midiButton.setAttribute('aria-pressed', 'false');
      midiButton.textContent = 'Connect MIDI';
    }
    setStatus('MIDI input disconnected.', 'normal');
  }

  async function toggleMidi() {
    if (midiConnected) {
      disconnectMidi();
      return;
    }
    if (typeof navigator.requestMIDIAccess !== 'function') {
      setStatus('Web MIDI is not supported in this browser.', 'warning');
      return;
    }
    try {
      midiAccess = await navigator.requestMIDIAccess({ sysex: false });
      midiConnected = true;
      if (midiTargetSelect) midiTargetSelect.hidden = false;
      if (midiChannelSelect) midiChannelSelect.hidden = false;
      midiAccess.onstatechange = attachMidiInputs;
      attachMidiInputs();
      const count = midiAccess.inputs.size;
      setStatus(count > 0
        ? `MIDI connected (${count} input${count === 1 ? '' : 's'}): Mother-32 notes, Pitch Bend, CC 5/64/65/74, Program Change 1-64, Clock/Transport; Subharmonicon CC 4/23/24/28/29 and 103-106.`
        : 'MIDI connected with no active inputs detected yet. Plug in a controller to play Mother-32 or modulate Subharmonicon.', 'success');
    } catch (error) {
      setStatus(`MIDI access failed: ${error.message}`, 'error');
    }
  }

  async function toggleAudio() {
    if (audioTransitionPending) return;
    audioTransitionPending = true;
    startAudioButton.disabled = true;
    try {
      await changeAudioState();
    } catch (error) {
      setStatus(`Audio transition failed: ${error.message}`, 'error');
    } finally {
      audioTransitionPending = false;
      startAudioButton.disabled = false;
    }
  }

  async function changeAudioState() {
    if (audioContext) {
      if (audioContext.state === 'running') {
        await audioRecorder.stop('stopped');
        releasePerformanceHolds();
        await audioContext.suspend();
        audioStatus.textContent = 'Audio suspended';
        startAudioButton.textContent = 'Resume Audio';
        setPerformanceMeterIdle('Audio suspended');
        recordAction({
          type: 'audio', state: 'suspended',
          message: 'Audio is paused; the rack state and patch remain intact.'
        });
      } else {
        await audioContext.resume();
        syncAudioParameters();
        audioStatus.textContent = `Audio running · ${Math.round(audioContext.sampleRate / 1000)} kHz`;
        startAudioButton.textContent = 'Pause Audio';
        recordAction({
          type: 'audio', state: 'running',
          message: `Audio resumed at ${audioContext.sampleRate} Hz.`
        });
      }
      if (inspectorPanel?.dataset.activeTab === 'more') renderSessionRecap();
      return;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      setStatus('This browser does not support Web Audio.', 'error');
      return;
    }

    let context = null;
    try {
      context = new AudioContextClass({ latencyHint: 'interactive' });
      if (!context.audioWorklet || typeof AudioWorkletNode !== 'function') {
        await context.close();
        throw new Error('AudioWorklet is unavailable in this direct-file context.');
      }

      const moduleCandidates = [{
        kind: 'embedded data',
        url: `data:text/javascript;charset=utf-8,${encodeURIComponent(workletSource)}`
      }];
      if (location.protocol !== 'file:') {
        moduleCandidates.push({
          kind: 'Blob',
          url: URL.createObjectURL(new Blob([workletSource], {
            type: 'text/javascript'
          })),
          revoke: true
        });
      }

      let loadedModuleKind = null;
      let moduleError = null;
      for (const candidate of moduleCandidates) {
        try {
          await context.audioWorklet.addModule(candidate.url);
          loadedModuleKind = candidate.kind;
          break;
        } catch (error) {
          moduleError = error;
        } finally {
          if (candidate.revoke) URL.revokeObjectURL(candidate.url);
        }
      }
      if (!loadedModuleKind) {
        throw moduleError || new Error('Unable to load the embedded AudioWorklet module.');
      }

      const nodes = Object.create(null);
      const gains = Object.create(null);
      const processorNames = {
        dfam: 'moog-dfam',
        mother32: 'moog-mother32',
        subharmonicon: 'moog-subharmonicon'
      };
      const noiseSeeds = {
        dfam: 0x4446414d,
        mother32: 0x4d333220,
        subharmonicon: 0x53554248
      };
      for (const instrumentId of liveInstrumentIds) {
        const manifest = appData.manifests[instrumentId];
        const patchInputIds = physicalJackIds(instrumentId, 'in');
        const patchOutputIds = physicalJackIds(instrumentId, 'out');
        const audioRuntime = appData.audioRuntime[instrumentId];
        const node = new AudioWorkletNode(context, processorNames[instrumentId], {
          numberOfInputs: patchInputIds.length,
          numberOfOutputs: patchOutputIds.length,
          outputChannelCount: patchOutputIds.map(() => 1),
          processorOptions: {
            schemaVersion: manifest.schemaVersion,
            parameterHash: manifest.parameterHash,
            parameters: projectState.instruments[instrumentId].parameters,
            ...(instrumentId === 'mother32' ? {
              pattern: mother32Patterns.activePattern(projectState.instruments.mother32.patternBank)
            } : {}),
            noiseSeed: noiseSeeds[instrumentId]
          }
        });
        node.port.onmessage = event => {
          const name = appData.specs[instrumentId].name;
          if (event.data?.type === 'queue-overflow') {
            setStatus(
              `${name} audio event queue overflowed; the newest change was dropped.`,
              'error'
            );
            return;
          }
          if (event.data?.type === 'patch-error') {
            setStatus(`${name} patch routing failed: ${event.data.message}`, 'error');
            return;
          }
          if (event.data?.type === 'pattern-error') {
            setStatus(`Mother-32 pattern failed: ${event.data.message}`, 'error');
            return;
          }
          if (event.data?.type === 'sequencer-state') {
            const wasRunning = Boolean(coachTransport[instrumentId]?.running);
            coachTransport[instrumentId] = {
              running: Boolean(event.data.running),
              ...nextStepTiming(coachTransport[instrumentId], event.data)
            };
            if (instrumentId === 'subharmonicon') {
              const nowAudio = audioContext?.currentTime ?? 0;
              if (event.data.running && (!wasRunning || event.data.reason === 'reset')) {
                subharmoniconPhase.running = true;
                subharmoniconPhase.tickOffset = 0;
                subharmoniconPhase.anchorAudioTime = nowAudio;
              } else if (!event.data.running) {
                subharmoniconPhase.running = false;
              }
              updatePolyrhythmCursors();
            }
            updatePerformStrip();
            updateSequencerIndicator(instrumentId, event.data);
            if (event.data.reason === 'clock') return;
            const action = event.data.running ? 'running' : 'stopped';
            // A delayed transport report must not erase a newer actionable error.
            if (statusText.dataset.tone !== 'error') {
              setStatus(
                `${name} sequencer ${action} at step ${event.data.currentStep + 1}.`,
                'success'
              );
            }
            recordAction({
              type: 'transport',
              instrumentId,
              instrumentName: name,
              targetId: 'sequencer-state',
              targetName: 'Sequencer',
              state: `${action} at step ${event.data.currentStep + 1}`,
              previousRunning: wasRunning,
              next: event.data.running
                ? 'Change one step control and listen for it on the next cycle.'
                : 'Start it when the patch and monitoring level are ready.'
            });
            return;
          }
          if (event.data?.type !== 'ready') return;
          if (JSON.stringify(event.data.patchInputIds) !== JSON.stringify(patchInputIds) ||
            JSON.stringify(event.data.patchOutputIds) !== JSON.stringify(patchOutputIds)) {
            setStatus(`${name} patch-port handshake failed.`, 'error');
            return;
          }
          audioBlockSizes[instrumentId] = event.data.blockSize;
          audioReadyInstruments.add(instrumentId);
          audioStatus.textContent = audioReadyInstruments.size === liveInstrumentIds.length
            ? `Audio live · ${Math.round(event.data.sampleRate / 1000)} kHz`
            : `${name} live · loading…`;
          if (inspectorPanel?.dataset.activeTab === 'more') renderSessionRecap();
        };
        const destinationGain = context.createGain();
        destinationGain.gain.value = audioRuntime.browserOutputGain;
        node.connect(destinationGain, patchOutputIds.indexOf('vca-out'), 0);
        destinationGain.connect(context.destination);
        nodes[instrumentId] = node;
        gains[instrumentId] = destinationGain;
      }
      audioContext = context;
      audioInstrumentNodes = nodes;
      audioDestinationGains = gains;
      syncVoiceMixGains();
      audioAnalysisGraph = createAudioAnalysisGraph(context, gains);
      syncAudioAnalysisMode();
      audioReadyInstruments.clear();
      syncAudioPatches();
      await context.resume();
      syncAudioParameters();
      startAudioButton.textContent = 'Pause Audio';
      if (audioReadyInstruments.size < liveInstrumentIds.length) {
        audioStatus.textContent = `Audio loading · ${Math.round(context.sampleRate / 1000)} kHz`;
      }
      setStatus(`Local ${loadedModuleKind} three-instrument AudioWorklet rack started. All models remain provisional-unmeasured.`, 'success');
      recordAction({
        type: 'audio', state: 'running',
        message: `All three provisional instruments started at ${context.sampleRate} Hz.`
      });
    } catch (error) {
      if (context && context.state !== 'closed') {
        await context.close().catch(() => {});
      }
      audioContext = null;
      audioInstrumentNodes = Object.create(null);
      audioDestinationGains = Object.create(null);
      audioCrossConnections = [];
      audioAnalysisGraph = null;
      performanceCard.dataset.meterConnected = 'false';
      setPerformanceMeterIdle('Audio unavailable');
      audioReadyInstruments.clear();
      setStatus(`${error.message} Use a supported direct-file browser or the future standalone package.`, 'error');
      audioStatus.textContent = 'Audio unavailable';
      recordAction({
        type: 'audio', state: 'failed',
        message: `Audio could not start: ${error.message}`
      });
    }
  }

  rack.addEventListener('pointerdown', event => {
    const knob = event.target.closest('.control__knob');
    if (!knob || event.button !== 0) return;
    const control = knob.closest('.control[data-parameter-id]');
    const value = projectState.instruments[control.dataset.instrumentId]
      .parameters[control.dataset.parameterId];
    event.preventDefault();
    knob.focus({ preventScroll: true });
    // Double-click now opens typed entry, so the default reset moves to Alt-click and
    // to the word "default" in the entry field.
    if (event.altKey) {
      closeKnobEditor();
      const definition = definitionFor(
        control.dataset.instrumentId,
        control.dataset.parameterId
      );
      setParameterValue(control, definition.defaultNormalized ?? 0);
      showKnobPopover(control, event.clientX, event.clientY);
      setStatus(`${controlValueMessage(control)} Reset to default.`, 'success');
      recordControlChange(control, value, 'reset');
      return;
    }
    closeKnobEditor();
    knob.setPointerCapture?.(event.pointerId);
    activeKnobDrag = {
      pointerId: event.pointerId,
      knob,
      control,
      lastY: event.clientY,
      rawValue: value,
      startValue: value,
      precision: knobDragPrecision(knob, event.clientX, event.shiftKey),
      // A slow drag is audible long before release; the patch log keeps both times.
      startContextTime: audioContext?.currentTime ?? null
    };
    showKnobPopover(control, event.clientX, event.clientY, activeKnobDrag);
  });

  rack.addEventListener('pointermove', event => {
    const hoveredKnob = event.target.closest('.control__knob');
    if (!activeKnobDrag) {
      if (hoveredKnob) {
        showKnobPopover(
          hoveredKnob.closest('.control[data-parameter-id]'),
          event.clientX,
          event.clientY
        );
      }
      return;
    }
    if (activeKnobDrag.pointerId !== event.pointerId) return;
    event.preventDefault();
    const definition = definitionFor(
      activeKnobDrag.control.dataset.instrumentId,
      activeKnobDrag.control.dataset.parameterId
    );
    const travel = activeKnobDrag.lastY - event.clientY;
    activeKnobDrag.lastY = event.clientY;
    activeKnobDrag.precision = knobDragPrecision(
      activeKnobDrag.knob,
      event.clientX,
      event.shiftKey
    );
    activeKnobDrag.rawValue = Math.max(0, Math.min(
      1,
      activeKnobDrag.rawValue + travel / activeKnobDrag.precision.travelPx
    ));
    const center = bipolarCenter(definition);
    const value = center !== null && Math.abs(activeKnobDrag.rawValue - center) <= 0.0125
      ? center
      : activeKnobDrag.rawValue;
    setParameterValue(activeKnobDrag.control, value);
    showKnobPopover(
      activeKnobDrag.control,
      event.clientX,
      event.clientY,
      activeKnobDrag
    );
  });

  rack.addEventListener('pointerup', finishKnobDrag);
  rack.addEventListener('pointercancel', finishKnobDrag);

  rack.addEventListener('pointerout', event => {
    const knob = event.target.closest('.control__knob');
    if (!activeKnobDrag && knob && !knob.contains(event.relatedTarget)) {
      hideKnobPopover();
    }
    const jack = event.target.closest('.jack');
    const previewed = previewInput ?? previewOutput;
    if (jack && !jack.contains(event.relatedTarget) && previewed &&
      jack.dataset.instrumentId === previewed.instrumentId &&
      jack.dataset.jackId === previewed.jackId) {
      previewInput = null;
      previewOutput = null;
      refreshSelection();
      scheduleCableDraw();
    }
  });

  rack.addEventListener('focusin', event => {
    const knob = event.target.closest('.control__knob');
    if (knob) showKnobPopover(knob.closest('.control[data-parameter-id]'));
    const jack = event.target.closest('.jack');
    if (jack) {
      const endpoint = {
        instrumentId: jack.dataset.instrumentId,
        jackId: jack.dataset.jackId
      };
      if (traceMode && !endpointsMatch(hoveredTraceJack, endpoint)) {
        hoveredTraceJack = endpoint;
        scheduleCableDraw();
      }
      if (selectedOutput && jack.dataset.direction === 'in') {
        previewInput = endpoint;
        refreshSelection();
        scheduleCableDraw();
      } else if (selectedInput && jack.dataset.direction === 'out') {
        previewOutput = endpoint;
        refreshSelection();
        scheduleCableDraw();
      }
      showHintForJack(endpoint);
    }
  });

  rack.addEventListener('pointerover', event => {
    const jack = event.target.closest('.jack');
    if (!jack) return;
    const endpoint = {
      instrumentId: jack.dataset.instrumentId,
      jackId: jack.dataset.jackId
    };
    if (traceMode && !endpointsMatch(hoveredTraceJack, endpoint)) {
      hoveredTraceJack = endpoint;
      scheduleCableDraw();
    }
    if (selectedOutput && jack.dataset.direction === 'in' &&
      !endpointsMatch(previewInput, endpoint)) {
      previewInput = endpoint;
      refreshSelection();
      scheduleCableDraw();
    } else if (selectedInput && jack.dataset.direction === 'out' &&
      !endpointsMatch(previewOutput, endpoint)) {
      previewOutput = endpoint;
      refreshSelection();
      scheduleCableDraw();
    }
    showHintForJack(endpoint);
  });

  rack.addEventListener('pointerout', event => {
    if (!traceMode || !hoveredTraceJack) return;
    const jack = event.target.closest('.jack');
    const nextJack = event.relatedTarget?.closest?.('.jack');
    if (jack && nextJack !== jack) {
      hoveredTraceJack = null;
      scheduleCableDraw();
    }
  });

  rack.addEventListener('focusout', event => {
    if (event.target.matches('.control__knob') && !activeKnobDrag) hideKnobPopover();
    const jack = event.target.closest('.jack');
    if (traceMode && jack && !jack.contains(event.relatedTarget) && hoveredTraceJack &&
      jack.dataset.instrumentId === hoveredTraceJack.instrumentId &&
      jack.dataset.jackId === hoveredTraceJack.jackId) {
      hoveredTraceJack = null;
      scheduleCableDraw();
    }
    const previewed = previewInput ?? previewOutput;
    if (jack && !jack.contains(event.relatedTarget) && previewed &&
      jack.dataset.instrumentId === previewed.instrumentId &&
      jack.dataset.jackId === previewed.jackId) {
      previewInput = null;
      previewOutput = null;
      refreshSelection();
      scheduleCableDraw();
    }
  });

  rack.addEventListener('wheel', event => {
    const knob = event.target.closest('.control__knob');
    if (!knob || event.deltaY === 0 || !(event.altKey || event.shiftKey)) return;
    event.preventDefault();
    const control = knob.closest('.control[data-parameter-id]');
    const before = projectState.instruments[control.dataset.instrumentId]
      .parameters[control.dataset.parameterId];
    adjustControlByStep(control, event.deltaY < 0 ? 1 : -1);
    showKnobPopover(control, event.clientX, event.clientY);
    setStatus(controlValueMessage(control), 'success');
    recordControlChange(control, before, 'wheel');
  }, { passive: false });

  rack.addEventListener('dblclick', event => {
    const knob = event.target.closest('.control__knob');
    if (!knob) return;
    event.preventDefault();
    openKnobEditor(knob.closest('.control[data-parameter-id]'));
  });

  rack.addEventListener('keydown', event => {
    const knob = event.target.closest('.control__knob');
    if (!knob) return;
    const control = knob.closest('.control[data-parameter-id]');
    const before = projectState.instruments[control.dataset.instrumentId]
      .parameters[control.dataset.parameterId];
    const definition = definitionFor(
      control.dataset.instrumentId,
      control.dataset.parameterId
    );
    // Double-click is the pointer route into typed entry; Enter is the keyboard one, so
    // an exact value is not a pointer-only capability.
    if (event.key === 'Enter') {
      event.preventDefault();
      openKnobEditor(control);
      return;
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const reversed = definition.plain?.direction === 'clockwise-decreases';
      const selectsMinimum = event.key === 'Home';
      setParameterValue(control, selectsMinimum === reversed ? 1 : 0);
    } else {
      const direction = event.key === 'ArrowUp' || event.key === 'ArrowRight'
        ? 1
        : event.key === 'ArrowDown' || event.key === 'ArrowLeft'
          ? -1
          : 0;
      if (!direction) return;
      event.preventDefault();
      adjustControlByStep(control, direction, event.shiftKey ? 10 : 1);
    }
    showKnobPopover(control);
    setStatus(controlValueMessage(control), 'success');
    recordControlChange(control, before, 'keyboard');
  });

  rack.addEventListener('pointerdown', event => {
    const action = event.target.closest('.control__action');
    const control = action?.closest('.control[data-parameter-id]');
    if (isKeyboardPad(control)) {
      if (event.button !== 0) return;
      event.preventDefault();
      action.focus({ preventScroll: true });
      holdKeyboardPad(action, `pointer:${event.pointerId}`);
      action.setPointerCapture?.(event.pointerId);
      return;
    }
    if (!control || !isSubharmoniconHoldTransport(
      control.dataset.instrumentId,
      control.dataset.parameterId
    )) return;
    event.preventDefault();
    activeSubharmoniconHolds.set(event.pointerId, {
      action,
      instrumentId: control.dataset.instrumentId,
      parameterId: control.dataset.parameterId
    });
    action.setPointerCapture?.(event.pointerId);
    scheduleAudioParameter(control.dataset.instrumentId, control.dataset.parameterId, 1);
    setStatus(`${appData.specs.subharmonicon.name} ${definitionFor(
      control.dataset.instrumentId,
      control.dataset.parameterId
    ).name}: held.`, 'success');
    recordAction({
      type: 'transport',
      instrumentId: control.dataset.instrumentId,
      instrumentName: appData.specs[control.dataset.instrumentId].name,
      targetId: control.dataset.parameterId,
      targetName: definitionFor(
        control.dataset.instrumentId,
        control.dataset.parameterId
      ).name,
      state: 'held'
    });
  });

  function releaseSubharmoniconHold(event) {
    const active = activeSubharmoniconHolds.get(event.pointerId);
    if (!active) return;
    activeSubharmoniconHolds.delete(event.pointerId);
    scheduleAudioParameter(active.instrumentId, active.parameterId, 0);
    if (active.action.hasPointerCapture?.(event.pointerId)) {
      active.action.releasePointerCapture(event.pointerId);
    }
  }

  rack.addEventListener('pointerup', releaseSubharmoniconHold);
  rack.addEventListener('pointercancel', releaseSubharmoniconHold);
  rack.addEventListener('pointerup', event => releaseKeyboardPad(`pointer:${event.pointerId}`));
  rack.addEventListener('pointercancel', event => releaseKeyboardPad(`pointer:${event.pointerId}`));
  rack.addEventListener('lostpointercapture', event => {
    releaseKeyboardPad(`pointer:${event.pointerId}`);
    releaseSubharmoniconHold(event);
  });
  rack.addEventListener('keydown', event => {
    const action = event.target.closest('.control__action');
    if (!isKeyboardPad(action?.closest('.control')) || ![' ', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat) holdKeyboardPad(action, `key:${event.key}`);
  });
  document.addEventListener('keyup', event => {
    const token = `key:${event.key}`;
    if (!activeKeyboardPads.has(token)) return;
    event.preventDefault();
    releaseKeyboardPad(token);
  });
  window.addEventListener('blur', releasePerformanceHolds);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releasePerformanceHolds();
  });

  rack.addEventListener('click', event => {
    const action = event.target.closest('.control__action');
    if (action) {
      const control = action.closest('.control[data-parameter-id]');
      if (isKeyboardPad(control)) {
        // Pointer/keyboard gestures already supplied their own press and release.
        // Assistive activation without either gesture gets a short, non-latching note.
        if (event.detail === 0 && ![...activeKeyboardPads.values()].some(active => active.control === control)) {
          if (audioContext?.state !== 'running') {
            setStatus('Start Audio before playing a note.', 'warning');
            return;
          }
          const token = `activation:${control.dataset.parameterId}`;
          holdKeyboardPad(action, token);
          activeKeyboardPads.get(token).releaseAt = audioContext.currentTime + 0.12;
        }
        return;
      }
      const holdTransport = control && isSubharmoniconHoldTransport(
        control.dataset.instrumentId,
        control.dataset.parameterId
      );
      if (!holdTransport || event.detail === 0) {
        handleControlAction(action, holdTransport);
      }
      return;
    }
    const button = event.target.closest('.jack');
    if (button) handleJackClick(button);
  });

  traceBtn?.addEventListener('click', () => setTraceMode(!traceMode));

  inspectorTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => setInspectorTab(tab.dataset.inspectorTab));
    tab.addEventListener('keydown', event => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      const delta = event.key === 'ArrowRight' ? 1 : -1;
      const next = inspectorTabs[(index + delta + inspectorTabs.length) % inspectorTabs.length];
      next?.focus();
      if (next) setInspectorTab(next.dataset.inspectorTab);
    });
  });

  function handleStemPillClick(event) {
    const pill = event.target.closest('.status-stem[data-stem]');
    if (!pill) return;
    const id = pill.dataset.stem;
    if (event.altKey) {
      toggleSerialBypass(id);
      return;
    }
    if (event.shiftKey) {
      jumpToSection(id);
      selectAnalysisSourceById(id);
      return;
    }
    toggleVoiceMute(id);
  }
  statusStemPills?.addEventListener('click', handleStemPillClick);
  performMutes?.addEventListener('click', handleStemPillClick);
  syncResetBtn?.addEventListener('click', resetActiveSequencers);

  const playAccordions = ['#intentCard > details', '#randomizerCard > details', '#recipeCard > details']
    .map(selector => document.querySelector(selector))
    .filter(Boolean);
  for (const details of playAccordions) {
    details.addEventListener('toggle', () => {
      if (!details.open) return;
      for (const other of playAccordions) {
        if (other !== details && other.open) other.open = false;
      }
    });
  }

  refreshRecapBtn?.addEventListener('click', () => renderSessionRecap());
  copyRecapBtn?.addEventListener('click', async () => {
    const text = formatRecapNotes();
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied session recap notes to clipboard.', 'success');
    } catch {
      setStatus('Clipboard access blocked in this tab.', 'warning');
    }
  });
  snapshotForm?.addEventListener('submit', event => {
    event.preventDefault();
    saveCurrentSnapshot(snapshotNameInput?.value ?? '');
  });
  saveSnapshotMenuBtn?.addEventListener('click', () => {
    if (projectMenu) projectMenu.open = false;
    setInspectorTab('more');
    const snapDetails = document.querySelector('#snapshotCard > details');
    if (snapDetails) snapDetails.open = true;
    snapshotNameInput?.focus();
  });
  // --- Wave 3: Circuitous Connections constraints, Patch by Ear, and Live Recovery drills ---
  const CIRCUITOUS_CONSTRAINTS = [
    { tag: 'Routing mandate', text: 'Patch Mother-32 LFO TRI into a destination you have not modulated yet today, then sculpt the rate by ear.' },
    { tag: 'Destructive recovery', text: 'Pull one active patch cable mid-groove without pausing audio, then recover the momentum using only panel knobs.' },
    { tag: 'Polyrhythm first', text: 'Mute DFAM and Mother-32 (click their status pills), build a 2-rhythm Subharmonicon polyrhythm, then unmute the others on beat 1.' },
    { tag: 'Audio-rate edge', text: 'Drive DFAM VCO 1→2 FM or Mother-32 LFO into audio rate, then tame the harshness using only VCF Cutoff and Decay.' },
    { tag: 'Baroque 3-VCO hack', text: 'Stop DFAM’s sequencer and patch Mother-32 KB + GATE into DFAM VCO 1 CV + TRIGGER so DFAM tracks Mother-32 as extra oscillators.' },
    { tag: 'Percussive drone', text: 'Patch Subharmonicon VCA into DFAM EXT AUDIO, toggle DFAM dry/serial bypass (Alt+click SUB pill), and chop the chord with DFAM’s VCA envelope.' },
    { tag: 'Blind sequence', text: 'Mute Mother-32, edit 4 steps in its Pattern Editor without listening, then unmute on the downbeat and adapt DFAM to fit.' },
    { tag: 'Extreme contrast', text: 'Push one filter cutoff below 90 Hz and another above 4 kHz so each synth owns its own frequency lane.' },
    { tag: '8-bar tension drop', text: 'Hit Keep this sound (Shift+K), slowly sweep resonance and decay upward for 8 bars, then Shift+click Return for a smooth drop.' },
    { tag: 'Velocity sculpt', text: 'Leave DFAM pitches untouched and reshape the entire groove using only the 8 VELOCITY knobs and VCA DECAY.' },
    { tag: 'Broken normal study', text: 'Turn on Show wiring (Shift+W), intentionally break one active normal with a cable, and listen to what disappeared vs. what replaced it.' },
    { tag: 'One-knob evolution', text: 'For the next 90 seconds, touch only Subharmonicon RHYTHM 1–4 divisions—no pitch knobs allowed.' }
  ];
  let constraintIndex = -1;

  function drawConstraintCard() {
    if (!constraintCard || !constraintText || !constraintTag) return;
    constraintIndex = (constraintIndex + 1 + Math.floor(Math.random() * (CIRCUITOUS_CONSTRAINTS.length - 1))) % CIRCUITOUS_CONSTRAINTS.length;
    const card = CIRCUITOUS_CONSTRAINTS[constraintIndex];
    constraintTag.textContent = `Constraint · ${card.tag}`;
    constraintText.textContent = card.text;
    constraintCard.hidden = false;
    setStatus(`Constraint drawn: ${card.tag}.`, 'success');
  }

  const EAR_DRILLS = [
    {
      id: 'dfam-bite',
      title: 'DFAM Punchy Kick (Bite)',
      instrumentId: 'dfam',
      prompt: 'Dial CUTOFF, VCO DECAY, and VCA DECAY by ear to match the tight, punchy kick.',
      start: { 'vcf.cutoff': 0.78, 'vco.vco-decay': 0.72, 'vca.vca-decay': 0.80 },
      target: { 'vcf.cutoff': 0.34, 'vco.vco-decay': 0.22, 'vca.vca-decay': 0.28 }
    },
    {
      id: 'm32-dark-sub',
      title: 'Mother-32 Dark Sub Bass (Brightness)',
      instrumentId: 'mother32',
      prompt: 'Match the warm, round sub-bass using CUTOFF and RESONANCE.',
      start: { 'vcf.cutoff': 0.82, 'vcf.resonance': 0.55 },
      target: { 'vcf.cutoff': 0.28, 'vcf.resonance': 0.14 }
    },
    {
      id: 'm32-acid',
      title: 'Mother-32 Resonant Squelch (Brightness + Res)',
      instrumentId: 'mother32',
      prompt: 'Match the biting resonant filter sweep using CUTOFF, RESONANCE, and VCF MOD AMOUNT.',
      start: { 'vcf.cutoff': 0.75, 'vcf.resonance': 0.05, 'vcf.vcf-mod-amount': 0.05 },
      target: { 'vcf.cutoff': 0.36, 'vcf.resonance': 0.74, 'vcf.vcf-mod-amount': 0.72 }
    },
    {
      id: 'sub-swell',
      title: 'Subharmonicon Lush Swell (Attack / Decay)',
      instrumentId: 'subharmonicon',
      prompt: 'Match the slow blooming chord swell using CUTOFF, VCA ATTACK, and VCA DECAY.',
      start: { 'vcf.cutoff': 0.82, 'vca.vca-attack': 0.02, 'vca.vca-decay': 0.22 },
      target: { 'vcf.cutoff': 0.44, 'vca.vca-attack': 0.56, 'vca.vca-decay': 0.74 }
    },
    {
      id: 'm32-movement',
      title: 'Mother-32 LFO Movement (Spectral Flux)',
      instrumentId: 'mother32',
      prompt: 'Match the filter wobble speed and depth using LFO RATE, VCF MOD AMOUNT, and CUTOFF.',
      start: { 'lfo.lfo-rate': 0.82, 'vcf.vcf-mod-amount': 0.05, 'vcf.cutoff': 0.72 },
      target: { 'lfo.lfo-rate': 0.34, 'vcf.vcf-mod-amount': 0.64, 'vcf.cutoff': 0.42 }
    }
  ];

  let activeEarDrill = null;
  let earAuditionEndsAt = 0;

  function populateEarDrills() {
    if (!earDrillSelect) return;
    earDrillSelect.replaceChildren(...EAR_DRILLS.map(d => {
      const opt = document.createElement('option');
      opt.value = d.id;
      opt.textContent = d.title;
      return opt;
    }));
  }

  function syncEarDrillUi() {
    const running = Boolean(activeEarDrill);
    if (earStartBtn) earStartBtn.hidden = running;
    if (earTargetBtn) earTargetBtn.hidden = !running;
    if (earCheckBtn) earCheckBtn.hidden = !running;
    if (earExitBtn) earExitBtn.hidden = !running;
    if (earDrillSelect) earDrillSelect.disabled = running;
  }

  function startEarDrill() {
    const drill = EAR_DRILLS.find(d => d.id === earDrillSelect?.value) ?? EAR_DRILLS[0];
    if (!drill) return;
    activeEarDrill = {
      drill,
      baseline: clone(stateForSave()),
      auditioning: false,
      userSnapshot: null
    };
    for (const [paramId, val] of Object.entries(drill.start)) {
      writeParameterById(drill.instrumentId, paramId, val);
    }
    jumpToSection(drill.instrumentId);
    if (earFeedback) {
      earFeedback.hidden = false;
      earFeedback.textContent = `${drill.prompt} Press "Hear target (2.5 s)" to listen, then dial by ear and click Check match.`;
    }
    syncEarDrillUi();
    setStatus(`Started Patch by Ear: ${drill.title}.`, 'success');
  }

  function finishEarAudition() {
    if (!activeEarDrill || !activeEarDrill.auditioning) return;
    for (const [paramId, val] of Object.entries(activeEarDrill.userSnapshot ?? {})) {
      writeParameterById(activeEarDrill.drill.instrumentId, paramId, val);
    }
    activeEarDrill.auditioning = false;
    activeEarDrill.userSnapshot = null;
    earAuditionEndsAt = 0;
    if (earTargetBtn) {
      earTargetBtn.disabled = false;
      earTargetBtn.textContent = 'Hear target (2.5 s)';
    }
  }

  function auditionEarTarget() {
    if (!activeEarDrill || activeEarDrill.auditioning) return;
    const { drill } = activeEarDrill;
    activeEarDrill.auditioning = true;
    activeEarDrill.userSnapshot = {};
    for (const paramId of Object.keys(drill.target)) {
      activeEarDrill.userSnapshot[paramId] = projectState.instruments[drill.instrumentId].parameters[paramId];
      writeParameterById(drill.instrumentId, paramId, drill.target[paramId]);
    }
    if (earTargetBtn) {
      earTargetBtn.disabled = true;
      earTargetBtn.textContent = 'Listening to target…';
    }
    earAuditionEndsAt = performance.now() + 2500;
  }

  function checkEarDrill() {
    if (!activeEarDrill || activeEarDrill.auditioning) return;
    const { drill } = activeEarDrill;
    const entries = Object.entries(drill.target);
    let totalScore = 0;
    const clues = [];
    for (const [paramId, targetVal] of entries) {
      const cur = projectState.instruments[drill.instrumentId].parameters[paramId];
      const diff = cur - targetVal;
      const err = Math.abs(diff);
      totalScore += Math.max(0, 1 - err * 1.6);
      const def = definitionFor(drill.instrumentId, paramId);
      const name = def?.name ?? paramId;
      if (err <= 0.08) clues.push(`${name}: on target`);
      else clues.push(`${name}: try ${diff > 0 ? 'lower' : 'higher'}`);
    }
    const pct = Math.round((totalScore / entries.length) * 100);
    if (pct >= 82) {
      const progress = readPracticeProgress();
      const skills = new Set(progress.skills ?? []);
      skills.add('Ear training');
      progress.skills = [...skills];
      savePracticeProgress(progress);
      refreshMoreTabBadge();
      if (earFeedback) earFeedback.textContent = `Match: ${pct}% — Nailed it! (${clues.join(' · ')})`;
      setStatus(`Ear drill matched at ${pct}%!`, 'success');
    } else {
      if (earFeedback) earFeedback.textContent = `Match: ${pct}% — Keep dialing (${clues.join(' · ')})`;
    }
  }

  function exitEarDrill() {
    if (!activeEarDrill) return;
    earAuditionEndsAt = 0;
    applyState(activeEarDrill.baseline, 'Exited Patch by Ear and restored your patch.', { clearHistory: false });
    activeEarDrill = null;
    if (earTargetBtn) { earTargetBtn.disabled = false; earTargetBtn.textContent = 'Hear target (2.5 s)'; }
    if (earFeedback) earFeedback.hidden = true;
    syncEarDrillUi();
  }

  const RECOVERY_SNAGS = [
    {
      id: 'm32-self-osc',
      title: 'Runaway resonance on Mother-32',
      hint: 'Tame the piercing feedback on Mother-32 without pausing audio.',
      apply: () => {
        writeParameterById('mother32', 'vcf.resonance', 0.96);
        writeParameterById('mother32', 'vcf.cutoff', 0.78);
      },
      isFixed: () => (projectState.instruments.mother32.parameters['vcf.resonance'] ?? 1) < 0.65
    },
    {
      id: 'dfam-dark',
      title: 'DFAM filter slammed closed',
      hint: 'DFAM suddenly vanished under a dark filter—bring it back live.',
      apply: () => { writeParameterById('dfam', 'vcf.cutoff', 0.04); },
      isFixed: () => (projectState.instruments.dfam.parameters['vcf.cutoff'] ?? 0) > 0.25
    },
    {
      id: 'm32-ext-strand',
      title: 'Mother-32 MIX stranded on External',
      hint: 'Mother-32 oscillator disappeared from the mix—recover it without stopping.',
      apply: () => { writeParameterById('mother32', 'mixer.mix', 1.0); },
      isFixed: () => (projectState.instruments.mother32.parameters['mixer.mix'] ?? 1) < 0.72
    },
    {
      id: 'sub-eg-off',
      title: 'Subharmonicon EG switched off',
      hint: 'Subharmonicon steps stopped triggering envelopes—restore it live.',
      apply: () => { writeParameterById('subharmonicon', 'transport.eg', 0); },
      isFixed: () => (projectState.instruments.subharmonicon.parameters['transport.eg'] ?? 0) >= 0.45
    }
  ];
  let activeRecovery = null;

  function startLiveRecovery() {
    const snag = RECOVERY_SNAGS[Math.floor(Math.random() * RECOVERY_SNAGS.length)];
    activeRecovery = {
      snag,
      baseline: clone(stateForSave()),
      startedAt: performance.now()
    };
    snag.apply();
    if (recoveryStartBtn) recoveryStartBtn.hidden = true;
    if (recoveryAbortBtn) recoveryAbortBtn.hidden = false;
    if (recoveryFeedback) {
      recoveryFeedback.hidden = false;
      recoveryFeedback.textContent = `Stage snag injected! Listen and fix it without pausing audio. Hint: ${snag.hint}`;
    }
    setStatus('Stage snag injected — keep the groove alive and recover!', 'warning');
  }

  function checkLiveRecovery() {
    if (!activeRecovery) return;
    if (!activeRecovery.snag.isFixed()) return;
    const elapsedSec = ((performance.now() - activeRecovery.startedAt) / 1000).toFixed(1);
    const title = activeRecovery.snag.title;
    activeRecovery = null;
    if (recoveryStartBtn) recoveryStartBtn.hidden = false;
    if (recoveryAbortBtn) recoveryAbortBtn.hidden = true;
    if (recoveryFeedback) {
      recoveryFeedback.hidden = false;
      recoveryFeedback.textContent = `Recovered from "${title}" in ${elapsedSec} s without stopping!`;
    }
    const progress = readPracticeProgress();
    const skills = new Set(progress.skills ?? []);
    skills.add('Live recovery');
    progress.skills = [...skills];
    savePracticeProgress(progress);
    refreshMoreTabBadge();
    setStatus(`Live recovery complete in ${elapsedSec} s!`, 'success');
  }

  function abortLiveRecovery() {
    if (!activeRecovery) return;
    applyState(activeRecovery.baseline, 'Restored patch from stage snag.', { clearHistory: false });
    activeRecovery = null;
    if (recoveryStartBtn) recoveryStartBtn.hidden = false;
    if (recoveryAbortBtn) recoveryAbortBtn.hidden = true;
    if (recoveryFeedback) recoveryFeedback.hidden = true;
  }

  populateEarDrills();
  constraintDrawBtn?.addEventListener('click', drawConstraintCard);
  constraintNextBtn?.addEventListener('click', drawConstraintCard);
  constraintCloseBtn?.addEventListener('click', () => { if (constraintCard) constraintCard.hidden = true; });
  earStartBtn?.addEventListener('click', startEarDrill);
  earTargetBtn?.addEventListener('click', auditionEarTarget);
  earCheckBtn?.addEventListener('click', checkEarDrill);
  earExitBtn?.addEventListener('click', exitEarDrill);
  recoveryStartBtn?.addEventListener('click', startLiveRecovery);
  recoveryAbortBtn?.addEventListener('click', abortLiveRecovery);

  renderSessionRecap();
  renderSnapshots();

  document.addEventListener('pointerdown', event => {
    const details = document.querySelector('#audioRecorder [data-details]');
    if (details?.open && !event.target.closest('#audioRecorder')) {
      details.open = false;
    }
  });

  analysisStemMeters?.addEventListener('click', event => {
    const stemBtn = event.target.closest('.analysis-stem[data-stem]');
    if (!stemBtn) return;
    selectAnalysisSourceById(stemBtn.dataset.stem);
  });

  cableLayer.addEventListener('pointerover', event => {
    const patchId = event.target?.dataset?.patchId;
    if (!patchId || hoveredTracePatchId === patchId) return;
    hoveredTracePatchId = patchId;
    scheduleCableDraw();
  });

  cableLayer.addEventListener('pointerout', event => {
    if (!hoveredTracePatchId) return;
    const nextPatchId = event.relatedTarget?.dataset?.patchId;
    if (nextPatchId === hoveredTracePatchId) return;
    hoveredTracePatchId = null;
    scheduleCableDraw();
  });

  rackShell.addEventListener('pointerleave', () => {
    if (!hoveredTracePatchId && !hoveredTraceJack) return;
    hoveredTracePatchId = null;
    hoveredTraceJack = null;
    scheduleCableDraw();
  });

  cableLayer.addEventListener('click', event => {
    const patchId = event.target.dataset.patchId;
    if (!patchId) return;
    if (hoveredTracePatchId === patchId) hoveredTracePatchId = null;
    const removedPatch = projectState.patches.find(patch => patch.id === patchId);
    const cablesBefore = projectState.patches.map(patch => ({ ...patch }));
    projectState.patches = projectState.patches.filter(patch => patch.id !== patchId);
    recordCableChange('removing that cable', cablesBefore);
    syncAudioPatches();
    updateSummary();
    drawCables();
    setStatus('Cable removed.', 'success');
    if (removedPatch) {
      const fromJack = jackFor(removedPatch.from);
      const toJack = jackFor(removedPatch.to);
      recordAction({
        type: 'patch-removed',
        patch: removedPatch,
        fromName: fromJack.name,
        toName: toJack.name,
        restoredRouting: toJack.breaksNormal
          ? `Restored ${toJack.breaksNormal}.`
          : toJack.replaces
            ? `Restored ${toJack.replaces}.`
            : ''
      });
    }
  });

  document.querySelector('#saveBtn').addEventListener('click', saveLocal);
  document.querySelector('#loadBtn').addEventListener('click', loadLocal);
  document.querySelector('#exportBtn').addEventListener('click', exportProject);
  document.querySelector('#importBtn').addEventListener('click', () => importInput.click());
  dismissHintButton.addEventListener('click', () => {
    hideCoachCue('dismiss');
    (document.querySelector('#experimentCard summary') ?? document.querySelector('#guidanceSelect') ?? document.querySelector('#modeBtn'))?.focus({ preventScroll: true });
  });
  hintShowButton.addEventListener('click', () => {
    revealElements((activeCoachCue?.targets ?? []).map(coachTargetElement));
  });
  targetLocator.addEventListener('click', event => {
    const chip = event.target.closest('[data-locator]');
    if (chip) revealElements(locatorEntries[Number(chip.dataset.locator)]?.elements ?? []);
  });
  patchAssistSuggestions.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const separator = button.dataset.endpoint.indexOf('/');
    const endpoint = {
      instrumentId: button.dataset.endpoint.slice(0, separator),
      jackId: button.dataset.endpoint.slice(separator + 1)
    };
    const element = jackElement(endpoint);
    if (!element) return;
    if (button.dataset.action === 'connect') {
      handleJackClick(element);
      return;
    }
    const source = selectedOutput ?? selectedInput;
    if (selectedOutput) previewInput = endpoint;
    else if (selectedInput) previewOutput = endpoint;
    refreshSelection();
    scheduleCableDraw();
    revealElements([element, source && jackElement(source)]);
  });
  rack.addEventListener('animationend', event => {
    if (event.animationName === 'located-pulse') event.target.classList?.remove('is-located');
  });
  hintFeedback.addEventListener('click', event => {
    const verdict = event.target.closest('[data-verdict]')?.dataset.verdict;
    if (verdict) coachControl({ type: 'cue-feedback', verdict });
  });
  hintAlternates.addEventListener('click', event => {
    const cueId = event.target.closest('[data-cue-id]')?.dataset.cueId;
    if (cueId) coachControl({ type: 'promote-alternate', cueId });
  });
  guidanceSelect.addEventListener('change', () => {
    coachControl({ type: 'set-guidance', level: guidanceSelect.value });
  });
  scaffoldSelect?.addEventListener('change', () => {
    setScaffoldLevel(scaffoldSelect.value);
    setStatus(`Visual scaffolds set to ${scaffoldSelect.options[scaffoldSelect.selectedIndex]?.textContent ?? scaffoldLevel}.`, 'success');
  });
  resetCoachButton.addEventListener('click', () => {
    coachControl({ type: 'reset-progress' });
    setStatus('Coaching progress reset.', 'success');
  });
  recipeList.addEventListener('click', event => {
    const recipeId = event.target.closest('[data-recipe-id]')?.dataset.recipeId;
    if (recipeId) coachControl({ type: 'start-recipe', recipeId });
  });
  recipeSteps.addEventListener('click', event => {
    const button = event.target.closest('.recipe-step__show');
    if (!button) return;
    const step = activeRecipeSteps[Number(button.dataset.stepIndex)];
    if (!step) return;
    if (step.needsAudio) {
      revealElements([startAudioButton]);
      startAudioButton.focus({ preventScroll: true });
      return;
    }
    const elements = (step.targets ?? []).map(coachTargetElement).filter(Boolean);
    if (!elements.length) return;
    revealElements(elements);
    elements[0].querySelector('[role="slider"], button')?.focus({ preventScroll: true });
    if (elements[0].matches('.jack')) elements[0].focus({ preventScroll: true });
  });
  stopRecipeButton.addEventListener('click', () => {
    coachControl({ type: 'stop-recipe' });
    (recipeList.querySelector('button') ?? document.querySelector('#recipeCard summary'))?.focus({ preventScroll: true });
  });
  recipePathways.addEventListener('click', event => {
    const [recipeId, itemId] = event.target.closest('[data-build-on]')?.dataset.buildOn.split('|') ?? [];
    if (recipeId && itemId) coachControl({ type: 'show-build-on', recipeId, itemId });
  });
  cancelPatchButton.addEventListener('click', () => cancelPatchSelection());
  importInput.addEventListener('change', () => {
    if (importInput.files?.[0]) importProject(importInput.files[0]);
  });
  document.querySelector('#clearBtn').addEventListener('click', () => {
    const cablesBefore = projectState.patches.map(patch => ({ ...patch }));
    projectState.patches = [];
    recordCableChange('Clear Cables', cablesBefore);
    clearPatchSelectionState();
    refreshSelection();
    updateSummary();
    drawCables();
    syncAudioPatches();
    setStatus('All patch cables cleared.', 'success');
    hideCoachCue();
    recordAction({
      type: 'project', title: 'Patch cleared',
      message: 'All external cables are gone; each instrument is back on its internal normals.',
      next: 'Start with one output and one clearly audible destination.'
    });
    showStarterHint();
  });
  document.querySelector('#modeBtn').addEventListener('click', () => {
    projectState.ui.mode = projectState.ui.mode === 'practice' ? 'perform' : 'practice';
    updateSummary();
    setStatus(`Switched to ${projectState.ui.mode} mode.`, 'success');
    if (projectState.ui.mode === 'practice') {
      recordAction({ type: 'practice-mode' });
      if (!activeCoachCue) showStarterHint();
    } else {
      recordAction({ type: 'perform-mode' });
    }
  });
  analysisTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      selectedAnalysisSource = tab.dataset.analysisSource;
      for (const candidate of analysisTabs) {
        candidate.setAttribute('aria-selected', String(candidate === tab));
      }
      syncStemMeterSelection();
      clearAnalysisViews();
      const sourceName = selectedAnalysisSource === 'mix'
        ? 'rack mix'
        : appData.specs[selectedAnalysisSource].name;
      analysisReadout.value = audioContext
        ? `Inspecting ${sourceName}.`
        : `Start audio to inspect ${sourceName}.`;
      recordAction({ type: 'analysis-source', sourceName });
    });
    tab.addEventListener('keydown', event => {
      let nextIndex = null;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % analysisTabs.length;
      else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + analysisTabs.length) % analysisTabs.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = analysisTabs.length - 1;
      if (nextIndex === null) return;
      event.preventDefault();
      analysisTabs[nextIndex].focus();
      analysisTabs[nextIndex].click();
    });
  });
  analysisViewButtons.forEach(button => {
    button.addEventListener('click', () => {
      const view = button.dataset.analysisView || 'all';
      analysisCard.dataset.analysisView = view;
      if (view === 'auto' && !analysisCard.dataset.autoView) {
        analysisCard.dataset.autoView = 'spectrum';
      }
      for (const candidate of analysisViewButtons) {
        candidate.setAttribute('aria-pressed', String(candidate === button));
      }
      clearAnalysisViews();
    });
  });
  if (projectMenu) {
    projectMenu.addEventListener('click', event => {
      if (event.target.closest('button')) projectMenu.open = false;
    });
    document.addEventListener('pointerdown', event => {
      if (projectMenu.open && !projectMenu.contains(event.target)) {
        projectMenu.open = false;
      }
    });
  }
  startAudioButton.addEventListener('click', toggleAudio);
  midiButton?.addEventListener('click', toggleMidi);
  undoButton.addEventListener('click', () => stepHistory('undo'));
  redoButton.addEventListener('click', () => stepHistory('redo'));
  keepButton.addEventListener('click', keepCheckpoint);
  returnButton.addEventListener('click', event => returnToCheckpoint({ smooth: event.shiftKey }));
  experimentStartButton.addEventListener('click', beginExperiment);
  experimentShowButton.addEventListener('click', showExperimentTarget);
  experimentCompareButton.addEventListener('click', compareExperiment);
  experimentKeepButton.addEventListener('click', keepExperimentResult);
  experimentRestoreButton.addEventListener('click', restoreExperimentBaseline);
  experimentBlockers.addEventListener('click', event => {
    const button = event.target.closest('.experiment-blocker__show');
    if (!button) return;
    const entry = experimentSetupBlockers[Number(button.dataset.blockerIndex)];
    const targets = entry?.targets ?? [];
    if (!targets.length) return;
    if (targets.some(target => target.kind === 'audio')) {
      revealElements([startAudioButton]);
      startAudioButton.focus({ preventScroll: true });
      return;
    }
    const elements = targets.map(coachTargetElement).filter(Boolean);
    if (!elements.length) return;
    revealElements(elements);
    elements[0].querySelector('[role="slider"], button')?.focus({ preventScroll: true });
    if (elements[0].matches('.jack')) elements[0].focus({ preventScroll: true });
  });
  experimentSelect.addEventListener('change', () => {
    activeExperiment = null;
    experimentSetupBlockers = [];
    renderExperiment();
  });
  experimentPrediction.addEventListener('change', () => {
    if (!experimentIsActive() || !experimentPrediction.value) return;
    activeExperiment.session = experimentEngine.transition(activeExperiment.session, {
      type: 'predict', prediction: experimentPrediction.value
    });
    renderExperiment();
    recordAction({
      type: 'experiment-prediction',
      experimentId: activeExperiment.experiment.id,
      prediction: experimentPrediction.value
    });
  });
  intentButtons.addEventListener('click', event => {
    const intentId = event.target.closest('[data-intent-id]')?.dataset.intentId;
    if (intentId) offerVariations(intentId);
  });
  intentRefreshBtn?.addEventListener('click', () => {
    if (variationOffer?.intentId) offerVariations(variationOffer.intentId);
  });
  patchAssistNav?.addEventListener('click', event => {
    const jump = event.target.closest('[data-patch-jump]')?.dataset.patchJump;
    if (jump) {
      jumpToSection(jump);
      return;
    }
    if (event.target.closest('[data-patch-fit]')) toggleFitAll();
  });
  intentProposals.addEventListener('click', event => {
    const guideId = event.target.closest('[data-guide-proposal]')?.dataset.guideProposal;
    if (guideId) {
      toggleGuidedProposal(guideId);
      return;
    }
    const applyId = event.target.closest('[data-apply-proposal]')?.dataset.applyProposal;
    if (applyId) {
      applyVariation(applyId);
      return;
    }
    const showCableId = event.target.closest('[data-show-cable]')?.dataset.showCable;
    if (showCableId) {
      const proposal = variationOffer?.proposals.find(item => item.id === showCableId);
      if (!proposal?.cableSuggestion) return;
      const jacks = [
        jackElement(proposal.cableSuggestion.from),
        jackElement(proposal.cableSuggestion.to)
      ].filter(Boolean);
      if (jacks.length) {
        revealElements(jacks);
        jacks[0].focus({ preventScroll: true });
      }
      return;
    }
    const connectCableId = event.target.closest('[data-connect-cable]')?.dataset.connectCable;
    if (connectCableId) {
      const proposal = variationOffer?.proposals.find(item => item.id === connectCableId);
      if (!proposal?.cableSuggestion) return;
      addPatch(proposal.cableSuggestion.from, proposal.cableSuggestion.to);
      syncGuidedControls({ commit: true });
      renderVariationOffer();
      return;
    }
    const experimentId = event.target.closest('[data-launch-experiment]')?.dataset.launchExperiment;
    if (experimentId) {
      experimentSelect.value = experimentId;
      beginExperiment();
      document.querySelector('#experimentCard')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    const showId = event.target.closest('[data-show-proposal]')?.dataset.showProposal;
    if (!showId) return;
    const proposal = variationOffer?.proposals.find(item => item.id === showId);
    if (!proposal) return;
    const elements = proposal.changes.map(change => coachTargetElement({
      kind: 'control',
      instrumentId: change.instrumentId,
      targetId: change.parameterId
    })).filter(Boolean);
    if (!elements.length) return;
    revealElements(elements);
    elements[0].querySelector('[role="slider"], button')?.focus({ preventScroll: true });
  });
  intentProposals.addEventListener('pointerdown', event => {
    const button = event.target.closest('[data-audition-proposal]');
    if (!button || event.button !== 0) return;
    event.preventDefault();
    button.setPointerCapture?.(event.pointerId);
    startAudition(button.dataset.auditionProposal, button);
  });
  intentProposals.addEventListener('keydown', event => {
    const button = event.target.closest('[data-audition-proposal]');
    if (!button || event.repeat || (event.key !== ' ' && event.key !== 'Enter')) return;
    event.preventDefault();
    startAudition(button.dataset.auditionProposal, button);
  });
  intentProposals.addEventListener('keyup', event => {
    if (auditionState && (event.key === ' ' || event.key === 'Enter')) {
      event.preventDefault();
      stopAudition();
    }
  });
  window.addEventListener('pointerup', stopAudition);
  window.addEventListener('pointercancel', stopAudition);
  window.addEventListener('blur', stopAudition);
  // Changing the scope or a lock changes the question, so the answer on screen is no
  // longer the answer to it.
  intentScope.addEventListener('change', clearVariationOffer);
  intentLockFields.addEventListener('change', event => {
    const lockId = event.target.dataset.lockId;
    if (!lockId) return;
    if (event.target.checked) variationLocks.add(lockId);
    else variationLocks.delete(lockId);
    clearVariationOffer();
  });
  intentIncludeCable?.addEventListener('change', () => {
    if (variationOffer?.intentId) offerVariations(variationOffer.intentId);
    else clearVariationOffer();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (projectMenu?.open) {
      event.preventDefault();
      projectMenu.open = false;
      projectMenu.querySelector('summary')?.focus({ preventScroll: true });
      return;
    }
    if (!selectedOutput && !selectedInput) return;
    event.preventDefault();
    cancelPatchSelection();
  });
  document.addEventListener('keydown', event => {
    if (!audioRecorder.recording || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key.toLowerCase() !== 'm' || activeKnobEditor) return;
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement || target?.isContentEditable) return;
    event.preventDefault();
    const result = audioRecorder.mark();
    if (result?.ok) {
      setStatus(`Marked ${recorderApi.formatLogTime(result.marker.seconds)} (${result.marker.label}) in the active recording.`, 'success');
    } else if (result?.reason) {
      setStatus(result.reason, 'warning');
    }
  });
  document.addEventListener('keydown', event => {
    if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
    // Typed value entry and any other text field own their own undo stack.
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement ||
      target?.isContentEditable) return;
    const key = event.key.toLowerCase();
    const direction = key === 'z'
      ? (event.shiftKey ? 'redo' : 'undo')
      : (key === 'y' && !event.shiftKey ? 'redo' : null);
    if (!direction) return;
    event.preventDefault();
    stepHistory(direction);
  });
  const rackNavButtons = [...document.querySelectorAll('.rack-nav [data-nav-target]')];
  const fitAllButton = document.querySelector('#fitAllBtn');
  const toggleInspectorButton = document.querySelector('#toggleInspectorBtn');
  let navSpyFrame = 0;

  function setActiveNav(target) {
    for (const button of rackNavButtons) {
      button.dataset.active = String(button.dataset.navTarget === target);
    }
  }

  function updateActiveNav() {
    if (!rackNavButtons.length || document.body.dataset.rackView === 'fit') return;
    const view = visibleViewport();
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8;
    if (atBottom) {
      setActiveNav('subharmonicon');
      return;
    }
    let active = 'dfam';
    for (const instrumentId of instrumentOrder) {
      const panel = rack.querySelector(`.instrument[data-instrument-id="${instrumentId}"]`);
      if (!panel) continue;
      if (panel.getBoundingClientRect().top <= view.top + 80) active = instrumentId;
    }
    setActiveNav(active);
  }

  function scheduleNavSpy() {
    if (navSpyFrame) return;
    navSpyFrame = requestAnimationFrame(() => {
      navSpyFrame = 0;
      updateActiveNav();
    });
  }

  function jumpToSection(target) {
    const element = target === 'recorder'
      ? document.querySelector('#audioRecorder')
      : rack.querySelector(`.instrument[data-instrument-id="${target}"]`);
    if (!element) return;
    const view = visibleViewport();
    const top = element.getBoundingClientRect().top + window.scrollY - view.top - 10;
    window.scrollTo({
      top: Math.max(0, top),
      behavior: prefersReducedMotion() ? 'auto' : 'smooth'
    });
    setActiveNav(target);
    scheduleCableDraw();
  }

  function toggleFitAll() {
    const active = document.body.dataset.rackView !== 'fit';
    if (active) document.body.dataset.rackView = 'fit';
    else delete document.body.dataset.rackView;
    if (fitAllButton) {
      fitAllButton.setAttribute('aria-pressed', String(active));
      fitAllButton.textContent = active ? 'Full size' : 'Fit all 3';
    }
    syncPatchAssistNav(selectedOutput ?? selectedInput);
    jackNameFitWidth = -1;
    scheduleCableDraw();
    setStatus(active
      ? 'Rack scaled to fit all three instruments on one screen.'
      : 'Rack returned to full size.', 'success');
  }

  function toggleInspector() {
    const hidden = document.body.dataset.inspector !== 'hidden';
    if (hidden) document.body.dataset.inspector = 'hidden';
    else delete document.body.dataset.inspector;
    if (toggleInspectorButton) {
      toggleInspectorButton.setAttribute('aria-pressed', String(hidden));
      toggleInspectorButton.textContent = hidden ? 'Show panel' : 'Hide panel';
    }
    jackNameFitWidth = -1;
    scheduleCableDraw();
    setStatus(hidden
      ? 'Inspector panel hidden for a wider rack view.'
      : 'Inspector panel shown.', 'success');
  }

  for (const button of rackNavButtons) {
    button.addEventListener('click', () => jumpToSection(button.dataset.navTarget));
  }
  fitAllButton?.addEventListener('click', toggleFitAll);
  toggleInspectorButton?.addEventListener('click', toggleInspector);

  document.addEventListener('keydown', event => {
    if (event.repeat || event.metaKey || event.ctrlKey || activeKnobEditor) return;
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement || target?.isContentEditable) return;
    if (event.altKey && !event.shiftKey && event.key.toLowerCase() === 'r') {
      event.preventDefault();
      returnToCheckpoint({ smooth: true });
      return;
    }
    if (!event.shiftKey && !event.altKey && document.body.dataset.mode === 'perform') {
      if (event.code === 'Digit1') { event.preventDefault(); toggleVoiceMute('dfam'); return; }
      if (event.code === 'Digit2') { event.preventDefault(); toggleVoiceMute('mother32'); return; }
      if (event.code === 'Digit3') { event.preventDefault(); toggleVoiceMute('subharmonicon'); return; }
    }
    if (event.altKey || !event.shiftKey) return;
    if (event.code === 'Space') {
      event.preventDefault();
      toggleAudio();
      return;
    }
    if (event.code === 'Digit1') {
      event.preventDefault();
      jumpToSection('dfam');
      return;
    }
    if (event.code === 'Digit2') {
      event.preventDefault();
      jumpToSection('mother32');
      return;
    }
    if (event.code === 'Digit3') {
      event.preventDefault();
      jumpToSection('subharmonicon');
      return;
    }
    if (event.code === 'Digit0') {
      event.preventDefault();
      toggleFitAll();
      return;
    }
    const key = event.key.toLowerCase();
    if (key === 'k') {
      event.preventDefault();
      keepCheckpoint();
    } else if (key === 'r') {
      event.preventDefault();
      returnToCheckpoint();
    } else if (key === 'p') {
      event.preventDefault();
      document.querySelector('#modeBtn')?.click();
    } else if (key === 'w') {
      event.preventDefault();
      document.querySelector('#wiringBtn')?.click();
    } else if (key === 't') {
      event.preventDefault();
      traceBtn?.click();
    } else if (key === 'i') {
      event.preventDefault();
      toggleInspector();
    } else if (key === 'x') {
      event.preventDefault();
      resetActiveSequencers();
    }
  });
  window.addEventListener('resize', scheduleCableDraw);
  window.addEventListener('scroll', scheduleCableDraw, true);
  window.addEventListener('scroll', scheduleNavSpy, { passive: true });
  window.visualViewport?.addEventListener('resize', scheduleCableDraw);
  window.visualViewport?.addEventListener('scroll', scheduleCableDraw);
  if (typeof ResizeObserver === 'function') {
    cableResizeObserver = new ResizeObserver(scheduleCableDraw);
    cableResizeObserver.observe(rackShell);
    cableResizeObserver.observe(rack);
  }
  document.fonts?.ready.then(() => {
    // Loaded fonts change legend widths without resizing the rack.
    jackNameFitWidth = -1;
    scheduleCableDraw();
  });

  // Capture all non-rack UI interactions, drawer toggles, shortcuts, and runtime errors
  // into the active recording's patch-log activity timeline.
  const shortUiText = value => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
  document.addEventListener('click', event => {
    if (!audioRecorder.recording) return;
    const target = event.target?.closest?.('button, summary, [role="tab"]');
    if (!target) return;
    if (target.closest('.control[data-parameter-id], .jack, #cableLayer, #audioRecorder')) return;
    if (target.matches('[data-intent-id], [data-recipe-id], [data-build-on], [data-verdict], [data-cue-id], [data-guide-proposal], [data-audition-proposal], #intentRefreshBtn, #modeBtn, #startAudioBtn, #traceBtn, .analysis-tab, .analysis-stem, #dismissHintBtn, #stopRecipeBtn, #resetCoachBtn, #experimentStartBtn, #experimentCompareBtn, #experimentKeepBtn, #experimentRestoreBtn')) return;
    const label = shortUiText(target.getAttribute('aria-label') || target.textContent || target.id || target.tagName);
    const sectionId = target.closest('[id]')?.id || null;
    audioRecorder.noteActivity({
      kind: 'ui-click',
      id: target.id || null,
      sectionId,
      pressed: target.getAttribute('aria-pressed'),
      text: `Clicked ${label}${target.id ? ` (#${target.id})` : ''}`
    });
  });
  document.addEventListener('change', event => {
    if (!audioRecorder.recording) return;
    const target = event.target;
    if (!(target instanceof HTMLSelectElement || target instanceof HTMLInputElement)) return;
    if (target.closest('#audioRecorder')) return;
    const value = target.type === 'checkbox' ? String(target.checked) : shortUiText(target.value);
    const label = shortUiText(target.getAttribute('aria-label') || target.id || target.dataset?.lockId || target.name || target.tagName);
    audioRecorder.noteActivity({
      kind: 'ui-change',
      id: target.id || null,
      value,
      text: `Changed ${label} → ${value}`
    });
  });
  document.addEventListener('toggle', event => {
    if (!audioRecorder.recording) return;
    const details = event.target;
    if (!(details instanceof HTMLDetailsElement) || details.closest('#audioRecorder')) return;
    const label = shortUiText(details.querySelector('summary')?.textContent || details.id || 'drawer');
    audioRecorder.noteActivity({
      kind: 'ui-toggle',
      id: details.id || null,
      open: details.open,
      text: `${details.open ? 'Opened' : 'Closed'} ${label}`
    });
  }, true);
  window.addEventListener('error', event => {
    if (!audioRecorder.recording) return;
    audioRecorder.noteActivity({
      kind: 'error',
      text: shortUiText(`${event.message}${event.lineno ? ` (line ${event.lineno})` : ''}`)
    });
  });
  window.addEventListener('unhandledrejection', event => {
    if (!audioRecorder.recording) return;
    audioRecorder.noteActivity({
      kind: 'error',
      text: `Unhandled rejection: ${shortUiText(event.reason?.message || event.reason)}`
    });
  });

  function populateSmartRandomCombos() {
    if (!randomComboSelect || typeof rackToolsApi.smartRandomCombos !== 'function') return;
    const combos = rackToolsApi.smartRandomCombos();
    randomComboSelect.replaceChildren(
      (() => {
        const opt = document.createElement('option');
        opt.value = 'any';
        opt.textContent = 'Surprise combo (any)';
        return opt;
      })(),
      ...combos.map(c => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = c.name;
        return opt;
      })
    );
  }

  function syncRandomizerScopeUi() {
    if (!randomComboSelect || !randomScopeSelect) return;
    const isRack = randomScopeSelect.value === 'rack';
    randomComboSelect.disabled = !isRack;
    randomComboSelect.title = isRack
      ? 'Pick a 3-synth combo or let the rack pick one'
      : 'Single-synth scope rolls curated self-patches for that instrument';
  }

  function applySmartRandomRoll() {
    if (activeKnobDrag) {
      setStatus('Release the knob before rolling a smart patch.', 'warning');
      return;
    }
    if (typeof rackToolsApi.generateSmartRandomPatch !== 'function') return;
    const before = stateForSave();
    const roll = rackToolsApi.generateSmartRandomPatch(before, {
      comboId: randomComboSelect?.value === 'any' ? null : randomComboSelect?.value,
      scope: randomScopeSelect?.value ?? 'rack',
      mode: randomModeSelect?.value ?? 'both',
      intensity: randomIntensitySelect?.value ?? 'musical',
      lockPitch: Boolean(randomLockPitch?.checked),
      lockRhythm: Boolean(randomLockRhythm?.checked)
    });
    const next = clone(before);
    let knobCount = 0;
    for (const [instId, updates] of Object.entries(roll.parameterUpdates ?? {})) {
      for (const [paramId, val] of Object.entries(updates)) {
        if (Object.hasOwn(next.instruments[instId].parameters, paramId)) {
          next.instruments[instId].parameters[paramId] = val;
          knobCount += 1;
        }
      }
    }
    if (Array.isArray(roll.cables)) {
      next.patches = roll.cables;
    }
    let validated;
    try {
      validated = normalizeImportedState(next);
    } catch (error) {
      setStatus(`Smart randomizer error: ${error.message}`, 'error');
      return;
    }
    const label = `Smart randomizer: ${roll.archetype.name}`;
    editHistory = historyApi.record(editHistory, {
      kind: 'project', label, before, after: validated.state, at: performance.now()
    });
    const cableCount = validated.state.patches.length;
    applyState(
      validated.state,
      `Rolled "${roll.archetype.name}" (${knobCount} knob${knobCount === 1 ? '' : 's'}, ${cableCount} cable${cableCount === 1 ? '' : 's'}). Undo reverts in one step.`,
      { clearHistory: false }
    );
    syncHistoryControls();
    renderSessionRecap();
    if (randomResult && randomResultTitle && randomResultWhy && randomResultTip) {
      const bpmTag = roll.targetBpm ? ` · ≈${roll.targetBpm} BPM synced` : '';
      randomResultTitle.textContent = `${roll.archetype.name} · ${cableCount} cable${cableCount === 1 ? '' : 's'}${bpmTag} · ${roll.intensity}`;
      randomResultWhy.textContent = roll.archetype.why;
      randomResultTip.textContent = `Perform tip: ${roll.archetype.performTip}`;
      randomResult.hidden = false;
    }
    if (randomTraceBtn) randomTraceBtn.hidden = cableCount === 0;
    visualizerInstance?.notifyGesture?.({
      kind: 'random-roll',
      instrumentId: 'mother32',
      label: roll.archetype.name,
      count: cableCount,
      atMs: performance.now()
    });
    if (audioRecorder.recording) {
      audioRecorder.noteActivity({ kind: 'randomizer', text: `${label} (${roll.mode}, ${roll.intensity})` });
    }
  }

  populateSmartRandomCombos();
  syncRandomizerScopeUi();
  randomScopeSelect?.addEventListener('change', syncRandomizerScopeUi);
  randomRollBtn?.addEventListener('click', applySmartRandomRoll);
  randomTraceBtn?.addEventListener('click', () => {
    setTraceMode(true);
    scheduleCableDraw();
  });

  if (visualizerApi && visualizerCanvas) {
    function visualizerFrameData() {
      const dfamP = projectState.instruments.dfam.parameters;
      const m32P = projectState.instruments.mother32.parameters;
      const subP = projectState.instruments.subharmonicon.parameters;
      const graph = audioAnalysisGraph;
      const waveforms = { dfam: null, mother32: null, subharmonicon: null, mix: null };
      const levels = { dfam: 0, mother32: 0, subharmonicon: 0, mix: 0 };
      let spectrum = null;
      const bands = { bass: 0, mid: 0, treble: 0 };

      if (graph?.connected && audioContext?.state === 'running') {
        for (const id of ['dfam', 'mother32', 'subharmonicon', 'mix']) {
          const analyser = graph.analyzers[id];
          const buf = graph.buffers[id]?.time;
          if (!analyser || !buf) continue;
          analyser.getFloatTimeDomainData(buf);
          waveforms[id] = buf;
          let sumSq = 0;
          for (let i = 0; i < buf.length; i += 4) sumSq += buf[i] * buf[i];
          const rms = Math.sqrt(sumSq / (buf.length / 4));
          levels[id] = Math.min(1, rms * 14);
        }
        const mixAnalyser = graph.analyzers.mix;
        const freqBuf = graph.buffers.mix?.frequency;
        if (mixAnalyser && freqBuf) {
          mixAnalyser.getFloatFrequencyData(freqBuf);
          spectrum = freqBuf;
          const normDb = db => Math.max(0, Math.min(1, (db + 92) / 68));
          let bassSum = 0;
          let midSum = 0;
          let trebleSum = 0;
          for (let i = 1; i <= 10 && i < freqBuf.length; i += 1) bassSum += normDb(freqBuf[i]);
          for (let i = 11; i <= 56 && i < freqBuf.length; i += 1) midSum += normDb(freqBuf[i]);
          for (let i = 57; i <= 180 && i < freqBuf.length; i += 1) trebleSum += normDb(freqBuf[i]);
          bands.bass = bassSum / 10;
          bands.mid = midSum / 46;
          bands.treble = trebleSum / 124;
        }
      }

      const clock = computeClockHierarchy();
      const phaseInfo = currentSubharmoniconPhaseFraction();
      const rhythms = subharmoniconRhythms();
      return {
        masterBpm: clock.masterBpm,
        polyrhythmPhase: phaseInfo ? phaseInfo.fraction : null,
        horizonLabel: phaseInfo ? `Tick ${phaseInfo.currentTick}/${phaseInfo.horizonTicks}` : '',
        patches: projectState.patches ?? [],
        levels,
        waveforms,
        spectrum,
        bands,
        steps: {
          dfam: coachTransport.dfam?.lastStep ?? -1,
          mother32: coachTransport.mother32?.lastStep ?? -1,
          subharmonicon: coachTransport.subharmonicon?.lastStep ?? -1
        },
        knobs: {
          dfam: {
            cutoff: dfamP['vcf.cutoff'] ?? 0.5,
            resonance: dfamP['vcf.resonance'] ?? 0,
            fm: dfamP['vco.vco1-to-vco2-fm-amount'] ?? 0.5,
            hardSync: dfamP['vco.hard-sync'] ?? 0,
            vcaDecay: dfamP['vca.vca-decay'] ?? 0.5,
            vco1Freq: dfamP['vco.vco1-frequency'] ?? 0.5,
            vco2Freq: dfamP['vco.vco2-frequency'] ?? 0.5,
            velocities: rackToolsApi.DFAM_VELOCITY_IDS.map(id => dfamP[id] ?? 0.5)
          },
          mother32: {
            cutoff: m32P['vcf.cutoff'] ?? 0.5,
            resonance: m32P['vcf.resonance'] ?? 0,
            lfoRate: m32P['lfo.lfo-rate'] ?? 0.5,
            vcfMod: Math.abs((m32P['vcf.vcf-mod-amount'] ?? 0) - 0.5) * 2,
            decay: m32P['eg.decay'] ?? 0.5,
            pulseWidth: m32P['vco.pulse-width'] ?? 0.5,
            frequency: m32P['vco.frequency'] ?? 0.5,
            glide: m32P['vco.glide'] ?? 0
          },
          subharmonicon: {
            cutoff: subP['vcf.cutoff'] ?? 0.5,
            resonance: subP['vcf.resonance'] ?? 0,
            vcaDecay: subP['vca.vca-decay'] ?? 0.5,
            vco1Freq: subP['osc1.vco-1-freq'] ?? 0.5,
            vco2Freq: subP['osc2.vco-2-freq'] ?? 0.5,
            sub1Div: rackToolsApi.normToSubDivisor(subP['osc1.sub-1-freq-vco-1'] ?? 0),
            sub2Div: rackToolsApi.normToSubDivisor(subP['osc2.sub-1-freq-vco-2'] ?? 0),
            rhythms
          }
        }
      };
    }

    function ensureVisualizerAudioStream() {
      if (!audioContext || !audioAnalysisGraph?.mixBus) return null;
      if (!visualizerAudioDest || visualizerAudioDest.context !== audioContext) {
        visualizerAudioDest = audioContext.createMediaStreamDestination();
        audioAnalysisGraph.mixBus.connect(visualizerAudioDest);
      }
      return visualizerAudioDest.stream;
    }

    async function toggleVisualizerVideoRecording() {
      if (visualizerInstance.isRecordingVideo()) {
        visualizerInstance.stopVideoRecording();
        setStatus('Finalizing visualizer video export…', 'success');
        return;
      }
      if (!audioContext || audioContext.state !== 'running') {
        await toggleAudio();
      }
      // Make sure analysis mixBus is connected so live Moog audio feeds the video stream!
      connectAudioAnalysis();
      const res = visualizerInstance.startVideoRecording();
      if (!res.ok) setStatus(res.reason, 'warning');
      else setStatus('Recording 720p visualizer video with live Moog audio.', 'success');
    }

    visualizerInstance = visualizerApi.create({
      canvas: visualizerCanvas,
      getFrameData: visualizerFrameData,
      getAudioStream: ensureVisualizerAudioStream,
      onVideoStateChange: info => {
        if (!visualizerRecordBtn) return;
        visualizerRecordBtn.setAttribute('aria-pressed', String(Boolean(info.recording)));
        visualizerRecordBtn.textContent = info.recording ? 'Stop & Save Video' : 'Record Video';
        if (visualizerStatus) {
          visualizerStatus.textContent = info.recording
            ? 'Recording 60 fps HD video + live Moog audio…'
            : `Saved ${info.filename} (${(info.bytes / (1024 * 1024)).toFixed(2)} MB).`;
        }
      },
      onPopoutStateChange: info => {
        if (!visualizerPopoutBtn) return;
        visualizerPopoutBtn.setAttribute('aria-pressed', String(Boolean(info.open)));
        visualizerPopoutBtn.textContent = info.open ? 'Focus Tab' : 'New Tab';
        if (visualizerStatus) {
          visualizerStatus.textContent = info.open
            ? 'Live stage active in a separate tab — press F or click Fullscreen there while you play the rack here.'
            : (visualizerInstance.modes.find(item => item.id === visualizerInstance.getMode())?.desc || '');
        }
      },
      onControlSync: sync => {
        if (sync.mode && visualizerModeSelect) {
          visualizerModeSelect.value = sync.mode;
          const m = visualizerInstance.modes.find(item => item.id === sync.mode);
          if (visualizerStatus && m) visualizerStatus.textContent = m.desc;
        }
        if (Number.isFinite(sync.trailLevel) && visualizerTrails) {
          visualizerTrails.value = String(sync.trailLevel);
        }
        if (typeof sync.showOverlay === 'boolean' && visualizerOverlay) {
          visualizerOverlay.checked = sync.showOverlay;
        }
      },
      onRequestRecordToggle: () => {
        toggleVisualizerVideoRecording();
      }
    });
    visualizerInstance.resize(1280, 720);

    if (visualizerModeSelect) {
      visualizerModeSelect.replaceChildren(...visualizerInstance.modes.map(m => {
        const opt = document.createElement('option');
        opt.value = m.id;
        opt.textContent = m.name;
        return opt;
      }));
      const initialMode = visualizerInstance.modes[0];
      if (visualizerStatus && initialMode) visualizerStatus.textContent = initialMode.desc;
      visualizerModeSelect.addEventListener('change', () => {
        visualizerInstance.setMode(visualizerModeSelect.value);
        const m = visualizerInstance.modes.find(item => item.id === visualizerModeSelect.value);
        if (visualizerStatus && m) visualizerStatus.textContent = m.desc;
      });
    }
    visualizerTrails?.addEventListener('input', () => {
      visualizerInstance.setTrailLevel(Number(visualizerTrails.value));
    });
    visualizerOverlay?.addEventListener('change', () => {
      visualizerInstance.setShowOverlay(visualizerOverlay.checked);
    });
    visualizerPngBtn?.addEventListener('click', () => {
      visualizerInstance.savePngSnapshot();
      setStatus('Saved 1280×720 visualizer PNG frame.', 'success');
    });
    visualizerRecordBtn?.addEventListener('click', toggleVisualizerVideoRecording);
    visualizerPopoutBtn?.addEventListener('click', () => {
      if (audioContext?.state === 'running') connectAudioAnalysis();
      const res = visualizerInstance.openPopoutStage();
      if (!res.ok) {
        setStatus(res.reason, 'warning');
        if (visualizerStatus) visualizerStatus.textContent = res.reason;
      } else {
        setStatus(res.focused
          ? 'Focused the separate visualizer stage tab.'
          : 'Sent live visualizer to a new tab with independent Fullscreen (press F there).', 'success');
      }
    });
    function setVisualizerTheater(open) {
      if (!visualizerCard) return;
      const flag = Boolean(open);
      visualizerCard.dataset.theater = String(flag);
      document.body.dataset.visualizerTheater = String(flag);
      if (visualizerTheaterBtn) {
        visualizerTheaterBtn.setAttribute('aria-pressed', String(flag));
        visualizerTheaterBtn.textContent = flag ? 'Exit Theater' : 'Theater';
      }
      if (flag && visualizerDetails) visualizerDetails.open = true;
    }
    visualizerTheaterBtn?.addEventListener('click', () => {
      setVisualizerTheater(visualizerCard?.dataset.theater !== 'true');
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && visualizerCard?.dataset.theater === 'true') {
        setVisualizerTheater(false);
      }
    });
  }

  exportPatchSheetBtn?.addEventListener('click', exportPatchSheet);
  copyShareLinkBtn?.addEventListener('click', copyShareLink);
  roleColorsBtn?.addEventListener('click', () => {
    roleColoredCables = !roleColoredCables;
    try { window.localStorage?.setItem(ROLE_COLORS_STORAGE_KEY, String(roleColoredCables)); } catch {}
    syncRoleColorButton();
    scheduleCableDraw();
    setStatus(roleColoredCables ? 'Cables colored by signal role (Clock, Pitch, Audio, Mod).' : 'Restored standard cable palette.', 'success');
  });
  midiLearnBtn?.addEventListener('click', () => {
    midiLearnArmed = !midiLearnArmed;
    midiLearnTarget = null;
    midiLearnBtn.setAttribute('aria-pressed', String(midiLearnArmed));
    midiLearnBtn.textContent = midiLearnArmed ? 'MIDI Learn: click knob…' : 'MIDI Learn';
    setStatus(midiLearnArmed ? 'MIDI Learn armed: click any synth knob, then move a hardware CC knob.' : 'MIDI Learn cancelled.', 'normal');
  });
  rack.addEventListener('pointerdown', event => {
    if (!midiLearnArmed) return;
    const ctrl = event.target.closest('.control[data-instrument-id][data-parameter-id]');
    if (!ctrl) return;
    event.preventDefault();
    event.stopPropagation();
    midiLearnTarget = { instrumentId: ctrl.dataset.instrumentId, parameterId: ctrl.dataset.parameterId };
    const def = definitionFor(midiLearnTarget.instrumentId, midiLearnTarget.parameterId);
    const label = `${appData.specs[midiLearnTarget.instrumentId]?.name ?? midiLearnTarget.instrumentId} ${def?.name ?? midiLearnTarget.parameterId}`;
    if (midiLearnBtn) midiLearnBtn.textContent = `Move CC for ${def?.name ?? 'knob'}…`;
    setStatus(`Listening for hardware MIDI CC to bind to ${label}…`, 'success');
  }, true);
  syncRoleColorButton();

  try {
    assertRuntimeContract();
    setScaffoldLevel(scaffoldLevel);
    renderRack();
    tryLoadPatchFromUrlHash();
    updateSummary();
    syncHistoryControls();
    syncCheckpointControls();
    renderVariationOffer();
    renderExperiment();
    persistCoachProgress();
    showStarterHint();
    clearAnalysisViews();
    requestAnimationFrame(renderAnalysisFrame);
    const directFile = location.protocol === 'file:';
    const runtimeTag = directFile ? 'local file' : location.protocol.replace(/:$/, '');
    audioStatus.textContent = runtimeTag ? `Audio idle · ${runtimeTag}` : 'Audio idle';
    setStatus(`Runtime contract loaded: ${allParametersCount()} stable parameters. Select an output to begin patching.`);
  } catch (error) {
    setStatus(error.message, 'error');
    startAudioButton.disabled = true;
  }
})();
