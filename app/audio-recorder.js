'use strict';

(function exposeRecorder(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MOOG_AUDIO_RECORDER = api;
}(typeof globalThis === 'object' ? globalThis : this, () => {
  const CHANNELS = ['dfam', 'mother32', 'subharmonicon', 'mix'];
  const SESSION_BYTES = 384 * 1024 * 1024;
  const MAX_SECONDS = 600;
  // Unacknowledged 4096-frame chunks tolerated before capture stops: about 2.7 s of 48 kHz
  // audio, so a brief main-thread stall (GC, heavy drawing) does not end a jam.
  const BACKPRESSURE_CHUNKS = 32;
  const MAX_MARKERS = 40;
  const MAX_MARKER_LABEL = 80;
  const MAX_MARKER_NOTE = 280;
  const MAX_MARKER_BYTES = 2 * 1024 * 1024;
  const PATCH_LOG_SCHEMA_VERSION = 2;
  const SETTINGS_RECALL_NOTE = 'Settings recall restores controls, cables, and Mother-32 patterns via Undo; oscillator phase, envelopes, held notes, and delay memory are not reconstructed.';

  // Serialized into an embedded worklet module; keep this function self-contained.
  function registerCapture() {
    class RackCapture extends AudioWorkletProcessor {
      constructor() {
        super();
        this.active = false;
        this.pending = 0;
        this.port.onmessage = ({ data }) => {
          if (data.type === 'ack') this.pending = Math.max(0, this.pending - 1);
          if (data.type === 'start' && !this.active && this.pending === 0 &&
            Number.isInteger(data.maxFrames) && data.maxFrames > 0) {
            this.active = true;
            this.limit = data.maxFrames;
            this.maxPending = Number.isInteger(data.maxPending) && data.maxPending > 0 ? data.maxPending : 32;
            this.total = 0;
            this.offset = 0;
            this.startFrame = null;
            this.allocate();
          }
          if (data.type === 'stop' && this.active) this.finish(data.reason || 'stopped');
        };
      }
      allocate() { this.buffers = Array.from({ length: 4 }, () => new Float32Array(4096)); }
      flush() {
        if (!this.offset) return;
        const channels = this.buffers.map(buffer => buffer.slice(0, this.offset));
        this.port.postMessage({ type: 'chunk', offset: this.total - this.offset,
          channels }, channels.map(channel => channel.buffer));
        this.pending += 1;
        this.offset = 0;
      }
      finish(reason) {
        this.flush();
        this.active = false;
        this.buffers = null;
        this.port.postMessage({ type: 'finished', frames: this.total,
          startFrame: this.startFrame, reason });
      }
      process(inputs, outputs) {
        // Silent output keeps this capture branch rendering without doubling the mix.
        const output = outputs[0]?.[0];
        if (output) output.fill(0);
        if (!this.active) return true;
        if (this.startFrame === null) {
          this.startFrame = currentFrame;
          this.port.postMessage({ type: 'started', frame: currentFrame });
        }
        if (currentFrame !== this.startFrame + this.total) {
          this.finish('partial: discontinuous audio frames');
          return true;
        }
        const length = output?.length || inputs[0]?.[0]?.length || 0;
        for (let index = 0; index < length; index += 1) {
          let mix = 0;
          for (let channel = 0; channel < 3; channel += 1) {
            const value = inputs[channel]?.[0]?.[index] ?? 0;
            this.buffers[channel][this.offset] = value;
            mix += value;
          }
          this.buffers[3][this.offset] = mix;
          this.offset += 1;
          this.total += 1;
          if (this.total === this.limit) { this.finish('limit'); break; }
          if (this.offset === 4096) {
            this.flush();
            if (this.pending >= this.maxPending) { this.finish('backpressure'); break; }
            this.allocate();
          }
        }
        return true;
      }
    }
    registerProcessor('moog-rack-capture', RackCapture);
  }

  function encodePCM24(samples) {
    const bytes = new Uint8Array(samples.length * 3);
    let clipped = 0;
    let invalid = 0;
    for (let index = 0; index < samples.length; index += 1) {
      let value = samples[index];
      if (!Number.isFinite(value)) { invalid += 1; value = 0; }
      if (value < -1 || value > 1 - 1 / 8388608) clipped += 1;
      const integer = Math.max(-8388608, Math.min(8388607, Math.round(value * 8388608)));
      bytes[index * 3] = integer & 255;
      bytes[index * 3 + 1] = (integer >> 8) & 255;
      bytes[index * 3 + 2] = (integer >> 16) & 255;
    }
    return { bytes, clipped, invalid };
  }

  function wavHeader(frames, sampleRate) {
    if (!Number.isInteger(frames) || frames < 0 || frames * 3 > 0xffffffff - 37 ||
      !Number.isInteger(sampleRate) || sampleRate < 1 || sampleRate > 384000) {
      throw new Error('Invalid WAV dimensions.');
    }
    const bytes = new Uint8Array(44);
    const view = new DataView(bytes.buffer);
    const tag = (offset, value) => [...value].forEach((char, index) => { bytes[offset + index] = char.charCodeAt(0); });
    tag(0, 'RIFF'); view.setUint32(4, 36 + frames * 3 + (frames * 3 % 2), true);
    tag(8, 'WAVE'); tag(12, 'fmt '); view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 3, true);
    view.setUint16(32, 3, true); view.setUint16(34, 24, true);
    tag(36, 'data'); view.setUint32(40, frames * 3, true);
    return bytes;
  }

  function wavBlob(take, channel) {
    return new Blob([wavHeader(take.frames, take.sampleRate), ...take.parts[channel],
      ...(take.frames % 2 ? [new Uint8Array(1)] : [])], { type: 'audio/wav' });
  }

  // Patch log: the performance moves made during a take, timed against its audio.
  // Readable text for people, JSON (with start/end patch snapshots) for later replay work.
  function formatLogTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}:${(seconds - minutes * 60).toFixed(1).padStart(4, '0')}`;
  }

  function cloneValue(value) {
    if (value === null || value === undefined) return value;
    return typeof structuredClone === 'function'
      ? structuredClone(value)
      : JSON.parse(JSON.stringify(value));
  }

  function utf8ByteLength(text) {
    if (typeof TextEncoder === 'function') return new TextEncoder().encode(text).byteLength;
    return unescape(encodeURIComponent(text)).length;
  }

  function clampText(text, maxLength) {
    return String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, maxLength);
  }

  function appendMarker(markers, { id, seconds, label, note = '', state = null },
    { maxMarkers = MAX_MARKERS, maxBytes = MAX_MARKER_BYTES, validateSnapshot } = {}) {
    if (!Array.isArray(markers)) throw new Error('Markers list must be an array.');
    if (markers.length >= maxMarkers) {
      return { ok: false, reason: `Marker limit reached (${maxMarkers} per take).` };
    }
    const cleanSeconds = Number.isFinite(seconds) ? Math.max(0, Math.round(seconds * 1000) / 1000) : 0;
    const cleanLabel = clampText(label, MAX_MARKER_LABEL) || `Marker ${markers.length + 1}`;
    const cleanNote = clampText(note, MAX_MARKER_NOTE);
    let cleanState = null;
    if (state !== null && state !== undefined) {
      cleanState = cloneValue(typeof validateSnapshot === 'function' ? validateSnapshot(cloneValue(state)) : state);
    }
    const marker = {
      id: id ?? markers.length + 1,
      seconds: cleanSeconds,
      label: cleanLabel,
      note: cleanNote,
      state: cleanState
    };
    const nextBytes = utf8ByteLength(JSON.stringify([...markers, marker]));
    if (nextBytes > maxBytes) {
      return { ok: false, reason: 'Marker metadata limit reached for this take.' };
    }
    markers.push(marker);
    return { ok: true, marker, bytes: nextBytes };
  }

  function normalizePatchLog(parsed) {
    if (!parsed || typeof parsed !== 'object' || parsed.format !== 'moog-rack-patch-log') {
      throw new Error('Not a Moog rack patch log.');
    }
    if (parsed.schemaVersion !== 1 && parsed.schemaVersion !== PATCH_LOG_SCHEMA_VERSION) {
      throw new Error(`Unsupported patch log schema version: ${parsed.schemaVersion}.`);
    }
    const markers = Array.isArray(parsed.markers)
      ? parsed.markers.map((marker, index) => ({
        id: marker?.id ?? index + 1,
        seconds: Number.isFinite(marker?.seconds) ? Math.max(0, marker.seconds) : 0,
        label: clampText(marker?.label, MAX_MARKER_LABEL) || `Marker ${index + 1}`,
        note: clampText(marker?.note, MAX_MARKER_NOTE),
        state: marker?.state ?? null
      }))
      : [];
    return {
      ...parsed,
      events: Array.isArray(parsed.events) ? parsed.events : [],
      markers
    };
  }

  function patchLogText(take, describeState) {
    const duration = take.frames / take.sampleRate;
    const lines = [
      `Patch log · ${take.name}`,
      `Recorded ${take.recordedAt ?? 'at an unknown time'} · ${duration.toFixed(1)} s · ${take.sampleRate} Hz` +
        (take.reason && take.reason !== 'stopped' ? ` · ${take.reason}` : ''),
      'Times are relative to the start of the audio files and approximate (about ±20 ms). ' +
        'A knob drag shows when it started and when it was released.',
      ''
    ];
    const events = take.log ?? [];
    const markers = Array.isArray(take.markers) ? take.markers : [];
    // A control changed during the take is listed in the snapshots even at its default,
    // so every event's starting value can be read from the starting patch.
    const include = new Set(events
      .filter(event => event.type === 'control' && event.instrumentId && event.targetId)
      .map(event => `${event.instrumentId}:${event.targetId}`));
    const section = (title, state) => {
      if (!state || !describeState) return;
      lines.push(title, ...describeState(state, { include }).map(line => `  ${line}`), '');
    };
    section('Starting patch', take.initialState);
    const eventTime = event => (
      Number.isFinite(event.startSeconds) && event.seconds - event.startSeconds >= 0.05
        ? `${formatLogTime(event.startSeconds)}–${formatLogTime(event.seconds)}`
        : formatLogTime(event.seconds)
    );
    lines.push(`Events (${events.length})`);
    if (!events.length) lines.push('  No patching, knob, note, pattern, or transport changes.');
    for (const event of events) lines.push(`  ${eventTime(event)}  ${event.text}`);
    lines.push('');
    if (markers.length) {
      lines.push(`Markers (${markers.length})`);
      for (const marker of markers) {
        const noteText = marker.note ? ` · ${marker.note}` : '';
        lines.push(`  ${formatLogTime(marker.seconds)}  ${marker.label}${noteText}`);
      }
      lines.push(`  ${SETTINGS_RECALL_NOTE} Full marker settings snapshots are stored in the JSON patch log.`);
      lines.push('');
    }
    section('Ending patch', take.finalState);
    const activity = Array.isArray(take.activity) ? take.activity : [];
    if (activity.length) {
      lines.push(`App activity (${activity.length})`);
      for (const item of activity) {
        const detail = item.text || item.type || 'activity';
        lines.push(`  ${formatLogTime(item.seconds ?? 0)}  [${item.kind ?? item.type ?? 'ui'}] ${detail}`);
      }
      lines.push('');
    }
    return `${lines.join('\n').trimEnd()}\n`;
  }

  // Summarize monotonic wheel/key runs, retaining each numeric step for JSON export.
  // A reversal starts a new run: returning to the starting value is still a performance.
  const STEP_GESTURES = new Set(['wheel', 'keyboard']);
  const STEP_RUN_SECONDS = 0.75;
  const stepRuns = new WeakMap();
  const valueSplit = text => {
    const arrow = text.lastIndexOf(' → ');
    return arrow < 0 ? null : { head: text.slice(0, arrow), tail: text.slice(arrow) };
  };
  const numericChange = entry => entry?.type === 'control' &&
    Number.isFinite(entry.before) && Number.isFinite(entry.after);
  const logStep = entry => ({ seconds: entry.seconds, before: entry.before, after: entry.after });
  function appendLogEntry(log, entry, stepGesture = null) {
    // Display values are rounded. Only exact numeric equality proves a no-op.
    if (numericChange(entry) && entry.before === entry.after) return log;
    const last = log[log.length - 1];
    const split = entry.type === 'control' ? valueSplit(entry.text) : null;
    if (split && STEP_GESTURES.has(stepGesture) && numericChange(entry) && numericChange(last) &&
      stepRuns.get(last) === stepGesture &&
      last.instrumentId === entry.instrumentId && last.targetId === entry.targetId &&
      entry.seconds >= last.seconds && entry.seconds - last.seconds <= STEP_RUN_SECONDS &&
      Math.abs(last.after - entry.before) < 1e-9 &&
      Math.sign(last.after - last.before) === Math.sign(entry.after - entry.before) && valueSplit(last.text)) {
      last.steps ??= [logStep(last)];
      last.steps.push(logStep(entry));
      last.after = entry.after;
      last.startSeconds ??= last.seconds;
      last.seconds = entry.seconds;
      last.text = valueSplit(last.text).head + split.tail;
    } else {
      log.push(entry);
      if (split && STEP_GESTURES.has(stepGesture)) stepRuns.set(entry, stepGesture);
    }
    return log;
  }

  function patchLogJson(take) {
    const markers = Array.isArray(take.markers) ? take.markers : [];
    return {
      format: 'moog-rack-patch-log',
      schemaVersion: PATCH_LOG_SCHEMA_VERSION,
      take: { id: take.id, name: take.name, reason: take.reason ?? null },
      recordedAt: take.recordedAt ?? null,
      sampleRate: take.sampleRate,
      startFrame: Number.isInteger(take.startFrame) ? take.startFrame : null,
      durationSeconds: take.frames / take.sampleRate,
      timing: 'Event and marker seconds are measured on the main thread against the audio clock, relative to the first captured frame; approximate, not sample-accurate. ' +
        'Knob drags also carry startSeconds, when the drag began; their seconds is when it was released. ' +
        'Merged wheel/key runs retain their individual numeric changes and times in steps. ' +
        'Marker snapshots store validated rack settings (controls, cables, Mother-32 patterns) for settings recall, not live DSP phase or held notes.',
      initialState: take.initialState ?? null,
      events: take.log ?? [],
      markers: markers.map(marker => ({
        id: marker.id,
        seconds: marker.seconds,
        label: marker.label,
        note: marker.note ?? '',
        state: marker.state ?? null
      })),
      activity: Array.isArray(take.activity) ? take.activity : [],
      finalState: take.finalState ?? null
    };
  }

  function create({ element, ensureAudio, getAudio, getSnapshot, validateSnapshot, describeState,
    onRecallMarker, storageBytes = SESSION_BYTES, maxSeconds = MAX_SECONDS,
    maxMarkers = MAX_MARKERS, maxMarkerBytes = MAX_MARKER_BYTES }) {
    if (!Number.isInteger(storageBytes) || storageBytes < 12 || storageBytes > SESSION_BYTES ||
      !Number.isFinite(maxSeconds) || maxSeconds <= 0 || maxSeconds > MAX_SECONDS) {
      throw new Error('Invalid recorder limits.');
    }
    const record = element.querySelector('[data-record]');
    const stop = element.querySelector('[data-stop]');
    const markButton = element.querySelector('[data-mark]');
    const status = element.querySelector('[data-status]');
    const list = element.querySelector('[data-takes]');
    const details = element.querySelector('[data-details]');
    const takeCount = element.querySelector('[data-take-count]');
    const takes = [];
    let active = null;
    let node = null;
    let context = null;
    let busy = false;
    let nextId = 1;
    let usedBytes = 0;
    let finishWaiters = [];
    let stopDeadline = null;
    const loadedContexts = new WeakSet();
    let attachedGains = null;
    const urls = new Set();
    const duration = frames => (frames / (active?.sampleRate || context?.sampleRate || 48000)).toFixed(1);
    const takeSeconds = contextTime => (active && context && Number.isInteger(active.startFrame)
      ? Math.round(Math.max(0, (contextTime * active.sampleRate - active.startFrame) / active.sampleRate) * 1000) / 1000
      : 0);
    function setStatusMessage(text, { live = true } = {}) {
      status.setAttribute?.('aria-live', live ? 'polite' : 'off');
      status.textContent = text;
    }
    function controls() {
      record.disabled = busy || Boolean(active) || storageBytes - usedBytes < 12 * (context?.sampleRate || 48000);
      stop.disabled = !active || Boolean(active.stopping);
      if (markButton) markButton.disabled = !active || Boolean(active.stopping);
    }
    const fileStem = take => take.name.replace(/[^a-z0-9_-]+/gi, '-').replace(/^-|-$/g, '') || `take-${take.id}`;
    function saveBlob(blob, filename) {
      const url = URL.createObjectURL(blob);
      urls.add(url);
      const anchor = document.createElement('a');
      anchor.href = url; anchor.download = filename;
      document.body.append(anchor); anchor.click(); anchor.remove();
      // Allow the browser to consume the download before releasing its Blob reference.
      setTimeout(() => { URL.revokeObjectURL(url); urls.delete(url); }, 1000);
    }
    let exportRootDirHandle = null;
    const EXPORT_DIR_DB = 'moogs-recorder-prefs';
    const EXPORT_DIR_STORE = 'handles';
    const EXPORT_DIR_KEY = 'exportRootDir';
    function openPrefsDb() {
      if (typeof indexedDB === 'undefined') return Promise.resolve(null);
      return new Promise(resolve => {
        try {
          const req = indexedDB.open(EXPORT_DIR_DB, 1);
          req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(EXPORT_DIR_STORE)) req.result.createObjectStore(EXPORT_DIR_STORE); };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch { resolve(null); }
      });
    }
    async function loadSavedExportDir() {
      const db = await openPrefsDb();
      if (!db) return null;
      return new Promise(resolve => {
        try {
          const tx = db.transaction(EXPORT_DIR_STORE, 'readonly');
          const req = tx.objectStore(EXPORT_DIR_STORE).get(EXPORT_DIR_KEY);
          req.onsuccess = () => resolve(req.result ?? null);
          req.onerror = () => resolve(null);
        } catch { resolve(null); }
      });
    }
    async function saveExportDir(handle) {
      const db = await openPrefsDb();
      if (!db) return;
      await new Promise(resolve => {
        try {
          const tx = db.transaction(EXPORT_DIR_STORE, 'readwrite');
          tx.objectStore(EXPORT_DIR_STORE).put(handle, EXPORT_DIR_KEY);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch { resolve(); }
      });
    }
    if (typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function') {
      loadSavedExportDir().then(handle => {
        if (handle) {
          exportRootDirHandle = handle;
          if (takes.length) renderTakes();
        }
      }).catch(() => {});
    }
    const CRC32_TABLE = (() => {
      const table = new Uint32Array(256);
      for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        table[i] = c >>> 0;
      }
      return table;
    })();
    function crc32Bytes(bytes) {
      let crc = 0xffffffff;
      for (let i = 0; i < bytes.length; i++) crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
      return (crc ^ 0xffffffff) >>> 0;
    }
    function encodeZip(entries) {
      const encoder = new TextEncoder();
      const localParts = [];
      const centralParts = [];
      let offset = 0;
      for (const entry of entries) {
        const nameBytes = encoder.encode(entry.name);
        const data = entry.bytes;
        const crc = crc32Bytes(data);
        const localHeader = new ArrayBuffer(30);
        const lv = new DataView(localHeader);
        lv.setUint32(0, 0x04034b50, true);
        lv.setUint16(4, 20, true);
        lv.setUint16(6, 0x0800, true);
        lv.setUint16(8, 0, true);
        lv.setUint32(14, crc, true);
        lv.setUint32(18, data.length, true);
        lv.setUint32(22, data.length, true);
        lv.setUint16(26, nameBytes.length, true);
        localParts.push(new Uint8Array(localHeader), nameBytes, data);

        const centralHeader = new ArrayBuffer(46);
        const cv = new DataView(centralHeader);
        cv.setUint32(0, 0x02014b50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, 0x0800, true);
        cv.setUint16(10, 0, true);
        cv.setUint32(16, crc, true);
        cv.setUint32(20, data.length, true);
        cv.setUint32(24, data.length, true);
        cv.setUint16(28, nameBytes.length, true);
        cv.setUint32(42, offset, true);
        centralParts.push(new Uint8Array(centralHeader), nameBytes);
        offset += 30 + nameBytes.length + data.length;
      }
      let centralSize = 0;
      for (const part of centralParts) centralSize += part.length;
      const eocd = new ArrayBuffer(22);
      const ev = new DataView(eocd);
      ev.setUint32(0, 0x06054b50, true);
      ev.setUint16(8, entries.length, true);
      ev.setUint16(10, entries.length, true);
      ev.setUint32(12, centralSize, true);
      ev.setUint32(16, offset, true);
      return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], { type: 'application/zip' });
    }
    async function buildTakeExportEntries(take) {
      const stem = fileStem(take);
      const encoder = new TextEncoder();
      const entries = [];
      for (let channel = 0; channel < CHANNELS.length; channel++) {
        const blob = wavBlob(take, channel);
        const bytes = new Uint8Array(await blob.arrayBuffer());
        entries.push({ filename: `${stem}-${CHANNELS[channel]}.wav`, name: `${stem}/${stem}-${CHANNELS[channel]}.wav`, bytes });
      }
      entries.push({
        filename: `${stem}-patch-log.txt`,
        name: `${stem}/${stem}-patch-log.txt`,
        bytes: encoder.encode(patchLogText(take, describeState))
      });
      entries.push({
        filename: `${stem}-patch-log.json`,
        name: `${stem}/${stem}-patch-log.json`,
        bytes: encoder.encode(`${JSON.stringify(patchLogJson(take), null, 2)}\n`)
      });
      return { stem, entries };
    }
    function markAllExported(take, noteStatusElement) {
      for (let channel = 0; channel < CHANNELS.length; channel++) take.exported.add(channel);
      take.exported.add('log');
      take.exportedLogs.add('text');
      take.exportedLogs.add('json');
      take.logDirty = false;
      if (noteStatusElement) {
        noteStatusElement.textContent = '';
        noteStatusElement.hidden = true;
      }
    }
    async function pickExportRootDir() {
      const handle = await window.showDirectoryPicker({ id: '3moog-exports', mode: 'readwrite', startIn: 'documents' });
      exportRootDirHandle = handle;
      await saveExportDir(handle);
      return handle;
    }
    async function ensureExportRootDir() {
      if (!exportRootDirHandle) exportRootDirHandle = await loadSavedExportDir();
      if (exportRootDirHandle) {
        const query = await exportRootDirHandle.queryPermission?.({ mode: 'readwrite' });
        if (query === 'granted') return exportRootDirHandle;
        const granted = await exportRootDirHandle.requestPermission?.({ mode: 'readwrite' });
        if (granted === 'granted') return exportRootDirHandle;
      }
      return pickExportRootDir();
    }
    async function exportTakeBundle(take, button, noteStatusElement, forcePick = false) {
      const originalLabel = button.textContent;
      button.disabled = true;
      button.textContent = 'Exporting…';
      try {
        const { stem, entries } = await buildTakeExportEntries(take);
        if (typeof window.showDirectoryPicker === 'function') {
          const root = forcePick ? await pickExportRootDir() : await ensureExportRootDir();
          const alreadyNamed = Boolean(root.name) && root.name.toLowerCase() === stem.toLowerCase();
          const trackDir = alreadyNamed ? root : await root.getDirectoryHandle(stem, { create: true });
          for (const entry of entries) {
            const fileHandle = await trackDir.getFileHandle(entry.filename, { create: true });
            const writable = await fileHandle.createWritable();
            await writable.write(entry.bytes);
            await writable.close();
          }
          markAllExported(take, noteStatusElement);
          button.textContent = `${originalLabel.replace(/ ↓$/, '')} ↓`;
          renderTakes();
          setStatusMessage(alreadyNamed
            ? `Exported all 6 files directly into ${root.name}/.`
            : `Exported all 6 files into ${root.name}/${stem}/ (subfolder created automatically).`);
          return;
        }
        const zipBlob = encodeZip(entries);
        saveBlob(zipBlob, `${stem}.zip`);
        markAllExported(take, noteStatusElement);
        button.textContent = `${originalLabel.replace(/ ↓$/, '')} ↓`;
        setStatusMessage(`Download requested for ${stem}.zip (contains ${stem}/ with all 6 files). Save into Documents/3moog.`);
      } catch (error) {
        if (error?.name === 'AbortError') {
          setStatusMessage('Folder export cancelled.');
          button.textContent = originalLabel;
        } else {
          exportRootDirHandle = null;
          setStatusMessage(`Export failed: ${error.message}`);
          button.textContent = originalLabel;
        }
      } finally {
        button.disabled = false;
      }
    }
    function download(take, channel, button) {
      try {
        saveBlob(wavBlob(take, channel), `${fileStem(take)}-${CHANNELS[channel]}.wav`);
        take.exported.add(channel);
        button.textContent = `${CHANNELS[channel]} WAV ↓`;
        setStatusMessage('Download requested. Verify the file before closing this page.');
      } catch (error) { setStatusMessage(`Export failed: ${error.message}`); }
    }
    function downloadLog(take, kind, button, noteStatusElement) {
      try {
        const blob = kind === 'json'
          ? new Blob([`${JSON.stringify(patchLogJson(take), null, 2)}\n`], { type: 'application/json' })
          : new Blob([patchLogText(take, describeState)], { type: 'text/plain' });
        saveBlob(blob, `${fileStem(take)}-patch-log.${kind === 'json' ? 'json' : 'txt'}`);
        take.exported.add('log');
        take.exportedLogs.add(kind);
        take.logDirty = false;
        button.textContent = `${button.textContent.replace(/ ↓$/, '')} ↓`;
        if (noteStatusElement) {
          noteStatusElement.textContent = '';
          noteStatusElement.hidden = true;
        }
        setStatusMessage('Download requested. Verify the file before closing this page.');
      } catch (error) { setStatusMessage(`Export failed: ${error.message}`); }
    }
    function markLogMetadataDirty(take, logButtons, noteStatusElement) {
      if (!take.exported.has('log')) return;
      take.exported.delete('log');
      take.exportedLogs.clear();
      take.logDirty = true;
      for (const [button, baseLabel] of logButtons) button.textContent = baseLabel;
      if (noteStatusElement) {
        noteStatusElement.textContent = 'Notes or labels changed since export; re-export the patch log (WAV audio is unchanged).';
        noteStatusElement.hidden = false;
      }
      setStatusMessage('Patch-log notes or labels changed; re-export the patch log before closing (WAV audio is unchanged).');
    }
    // Called by the app for each performance move while a take is recording.
    // A gesture may pass `contextStartTime` (audio-clock seconds when it began); the log
    // stores it as `startSeconds`, clamped to the take.
    function note(event) {
      if (!active || active.stopping || !event || typeof event.text !== 'string') return;
      const { contextStartTime, stepGesture, ...logged } = event;
      const entry = { ...logged, seconds: takeSeconds(context?.currentTime ?? 0) };
      if (Number.isFinite(contextStartTime)) {
        entry.startSeconds = Math.min(entry.seconds, takeSeconds(contextStartTime));
      }
      appendLogEntry(active.log, entry, stepGesture);
    }
    function noteActivity(event) {
      if (!active || active.stopping || !event || active.activity.length >= 2000) return;
      active.activity.push({
        ...event,
        seconds: takeSeconds(context?.currentTime ?? 0),
        at: new Date().toISOString()
      });
    }
    function mark(label = '') {
      if (!active || active.stopping) {
        return { ok: false, reason: 'Start recording before marking a moment.' };
      }
      const seconds = takeSeconds(context?.currentTime ?? 0);
      let snapshot = null;
      try {
        snapshot = getSnapshot?.() ?? null;
      } catch (error) {
        setStatusMessage(`Could not capture marker snapshot: ${error.message}`);
        return { ok: false, reason: error.message };
      }
      const result = appendMarker(active.markers, {
        id: active.markers.length + 1,
        seconds,
        label,
        note: '',
        state: snapshot
      }, { maxMarkers, maxBytes: maxMarkerBytes, validateSnapshot });
      if (!result.ok) {
        setStatusMessage(result.reason);
        return result;
      }
      const count = active.markers.length;
      setStatusMessage(`Marked ${formatLogTime(result.marker.seconds)} (${result.marker.label}) · ${count} marker${count === 1 ? '' : 's'} in this take`);
      return result;
    }
    function renderTakes() {
      list.replaceChildren();
      if (takeCount) takeCount.textContent = takes.length ? `(${takes.length})` : '';
      for (const take of takes) {
        const item = document.createElement('li');
        const logButtons = [];
        const noteStatus = document.createElement('p');
        noteStatus.className = 'audio-recorder__dirty';
        noteStatus.setAttribute('data-log-dirty', '');
        noteStatus.textContent = take.logDirty
          ? 'Notes or labels changed since export; re-export the patch log (WAV audio is unchanged).'
          : '';
        noteStatus.hidden = !take.logDirty;

        const name = document.createElement('input');
        name.type = 'text'; name.value = take.name; name.maxLength = 80;
        name.setAttribute('aria-label', `Name for take ${take.id}`);
        name.addEventListener('change', () => {
          const nextName = clampText(name.value, 80) || `Take ${take.id}`;
          name.value = nextName;
          if (nextName === take.name) return;
          take.name = nextName;
          markLogMetadataDirty(take, logButtons, noteStatus);
        });
        const detail = document.createElement('p');
        const markerSummary = take.markers.length
          ? ` · ${take.markers.length} marker${take.markers.length === 1 ? '' : 's'}`
          : '';
        detail.textContent = `${(take.frames / take.sampleRate).toFixed(1)} s · ${take.sampleRate} Hz · mono · 24-bit · ${take.log.length} patch event${take.log.length === 1 ? '' : 's'}${markerSummary}${take.reason !== 'stopped' ? ` · ${take.reason}` : ''}`;
        const issues = take.clipped.map((count, channel) => count ? CHANNELS[channel] : '').filter(Boolean);
        if (issues.length) detail.textContent += ` · Clipping: ${issues.join(', ')}`;
        if (take.invalid) detail.textContent += ` · ${take.invalid} invalid samples replaced with silence`;
        detail.className = 'audio-recorder__take-meta';
        item.append(name, detail);
        CHANNELS.forEach((label, channel) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'audio-recorder__file-btn';
          button.textContent = take.exported.has(channel) ? `${label} WAV ↓` : `${label} WAV`;
          button.addEventListener('click', () => download(take, channel, button)); item.append(button);
        });
        for (const [kind, label] of [['text', 'Patch log (text)'], ['json', 'Patch log (JSON)']]) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'audio-recorder__file-btn';
          button.textContent = !take.logDirty && take.exportedLogs.has(kind) ? `${label} ↓` : label;
          logButtons.push([button, label]);
          button.addEventListener('click', () => downloadLog(take, kind, button, noteStatus)); item.append(button);
        }
        const canPickDir = typeof window.showDirectoryPicker === 'function';
        const exportAllBtn = document.createElement('button');
        exportAllBtn.type = 'button';
        exportAllBtn.className = 'audio-recorder__export-bundle';
        exportAllBtn.textContent = canPickDir
          ? (exportRootDirHandle ? `Export to ${exportRootDirHandle.name}/ (all 6)` : 'Export to folder (all 6)')
          : 'Export folder (.zip)';
        exportAllBtn.title = canPickDir
          ? 'Pick Documents/3moog once; each take automatically creates its own subfolder inside it.'
          : 'Download one .zip containing a subfolder named after this take with all 6 files (save into Documents/3moog).';
        exportAllBtn.addEventListener('click', () => exportTakeBundle(take, exportAllBtn, noteStatus, false));
        item.append(exportAllBtn);
        if (canPickDir && exportRootDirHandle) {
          const changeDirBtn = document.createElement('button');
          changeDirBtn.type = 'button';
          changeDirBtn.textContent = 'Change folder';
          changeDirBtn.addEventListener('click', () => exportTakeBundle(take, exportAllBtn, noteStatus, true));
          item.append(changeDirBtn);
        }
        const folderNote = document.createElement('p');
        folderNote.className = 'audio-recorder__folder-note';
        folderNote.textContent = canPickDir
          ? (exportRootDirHandle
            ? `Auto-creates ${exportRootDirHandle.name}/${fileStem(take)}/ with all 6 files.`
            : `Pick Documents/3moog once; auto-creates ${fileStem(take)}/ inside it (no need to make a subfolder).`)
          : `Bundles all 6 files inside a ${fileStem(take)}/ folder.`;
        item.append(folderNote, noteStatus);
        if (take.markers.length) {
          const markersBox = document.createElement('div');
          markersBox.className = 'audio-recorder__markers';
          markersBox.setAttribute('data-markers', '');
          const recallNote = document.createElement('p');
          recallNote.className = 'audio-recorder__recall-note';
          recallNote.textContent = SETTINGS_RECALL_NOTE;
          markersBox.append(recallNote);
          for (const marker of take.markers) {
            const row = document.createElement('div');
            row.className = 'audio-recorder__marker';
            row.setAttribute('data-marker-id', String(marker.id));
            const time = document.createElement('span');
            time.className = 'audio-recorder__marker-time';
            time.textContent = formatLogTime(marker.seconds);
            const labelInput = document.createElement('input');
            labelInput.type = 'text';
            labelInput.className = 'audio-recorder__marker-label';
            labelInput.value = marker.label;
            labelInput.maxLength = MAX_MARKER_LABEL;
            labelInput.setAttribute('data-marker-label', '');
            labelInput.setAttribute('aria-label', `Label for marker ${marker.id} at ${formatLogTime(marker.seconds)}`);
            labelInput.addEventListener('change', () => {
              const nextLabel = clampText(labelInput.value, MAX_MARKER_LABEL) || `Marker ${marker.id}`;
              labelInput.value = nextLabel;
              if (nextLabel === marker.label) return;
              marker.label = nextLabel;
              markLogMetadataDirty(take, logButtons, noteStatus);
            });
            const noteInput = document.createElement('input');
            noteInput.type = 'text';
            noteInput.className = 'audio-recorder__marker-note';
            noteInput.value = marker.note;
            noteInput.maxLength = MAX_MARKER_NOTE;
            noteInput.placeholder = 'Note (e.g. good bass movement, lost the pulse here)';
            noteInput.setAttribute('data-marker-note', '');
            noteInput.setAttribute('aria-label', `Note for marker ${marker.id} at ${formatLogTime(marker.seconds)}`);
            noteInput.addEventListener('change', () => {
              const nextNote = clampText(noteInput.value, MAX_MARKER_NOTE);
              noteInput.value = nextNote;
              if (nextNote === marker.note) return;
              marker.note = nextNote;
              markLogMetadataDirty(take, logButtons, noteStatus);
            });
            const recall = document.createElement('button');
            recall.type = 'button';
            recall.className = 'audio-recorder__marker-recall';
            recall.textContent = 'Try these settings';
            recall.title = SETTINGS_RECALL_NOTE;
            recall.disabled = !marker.state || typeof onRecallMarker !== 'function';
            recall.setAttribute('data-marker-recall', '');
            recall.setAttribute('aria-label', `Try settings from ${marker.label} at ${formatLogTime(marker.seconds)}`);
            recall.addEventListener('click', () => {
              if (!marker.state || typeof onRecallMarker !== 'function') return;
              onRecallMarker(marker, take);
            });
            // Keep a non-button trailing label so the take's Delete button stays `li button:last-child`.
            const recallTag = document.createElement('span');
            recallTag.className = 'audio-recorder__marker-tag';
            recallTag.textContent = 'settings recall';
            row.append(time, labelInput, noteInput, recall, recallTag);
            markersBox.append(row);
          }
          item.append(markersBox);
        }
        const remove = document.createElement('button');
        remove.type = 'button'; remove.textContent = 'Delete take';
        remove.addEventListener('click', () => {
          if (!window.confirm(`Delete “${take.name}” from this session? Export any WAVs you want to keep first.`)) return;
          takes.splice(takes.indexOf(take), 1); usedBytes -= take.frames * 12;
          take.parts = [[], [], [], []]; renderTakes(); controls();
          setStatusMessage(`Deleted “${take.name}” from this session.`);
          (list.querySelector?.('li input') ?? record).focus?.({ preventScroll: true });
        });
        const debriefText = summarizeTakeDebrief(take);
        if (debriefText) {
          const debrief = document.createElement('p');
          debrief.className = 'audio-recorder__debrief';
          debrief.textContent = debriefText;
          item.append(debrief);
        }
        item.append(remove); list.append(item);
      }
    }
    function summarizeTakeDebrief(take) {
      if (!take || !take.frames || !Array.isArray(take.sumSq)) return '';
      const labels = ['DFAM', 'M-32', 'SUB'];
      const ids = ['dfam', 'mother32', 'subharmonicon'];
      const dbs = [0, 1, 2].map(ch => {
        const rms = Math.sqrt(Math.max(0, take.sumSq[ch]) / Math.max(1, take.frames));
        return rms > 1e-5 ? Math.round(20 * Math.log10(rms)) : null;
      });
      const activeIdx = [0, 1, 2].filter(i => dbs[i] !== null && dbs[i] > -55);
      const balancePart = activeIdx.length >= 2
        ? (() => {
          const activeDbs = activeIdx.map(i => dbs[i]);
          const spread = Math.max(...activeDbs) - Math.min(...activeDbs);
          const listStr = activeIdx.map(i => `${labels[i]} ${dbs[i]} dB`).join(' · ');
          return `Balance: ${listStr} (~${spread} dB spread)`;
        })()
        : (activeIdx.length === 1
          ? `Audible: ${labels[activeIdx[0]]} (${dbs[activeIdx[0]]} dB)`
          : 'No strong audio captured');

      const edits = { dfam: 0, mother32: 0, subharmonicon: 0 };
      for (const entry of take.log ?? []) {
        if (entry.type === 'control' && Object.hasOwn(edits, entry.instrumentId)) {
          edits[entry.instrumentId] += 1;
        }
      }
      const touched = ids.filter(id => edits[id] > 0).map((id, idx) => `${labels[ids.indexOf(id)]} (${edits[id]})`);
      const untouched = ids.filter(id => edits[id] === 0).map(id => labels[ids.indexOf(id)]);
      const crossCables = (take.finalState?.patches ?? []).filter(p => p.from?.instrumentId !== p.to?.instrumentId).length;

      let nextFocus = 'Next take: try a 2-bar mute drop or Shift+click Return for a live transition.';
      if (activeIdx.length < 2) {
        const silentNames = [0, 1, 2].filter(i => !activeIdx.includes(i)).map(i => labels[i]).join('/');
        nextFocus = `Next take: bring in ${silentNames} to practice multi-synth balance.`;
      } else {
        const activeDbs = activeIdx.map(i => dbs[i]);
        const spread = Math.max(...activeDbs) - Math.min(...activeDbs);
        if (spread > 10) {
          const loudest = activeIdx.reduce((a, b) => (dbs[a] >= dbs[b] ? a : b));
          nextFocus = `Next take: tame ${labels[loudest]} by ~${Math.min(12, spread - 4)} dB or mute it briefly for contrast.`;
        } else if (crossCables === 0) {
          nextFocus = 'Next take: add one cross-synth modulation cable (e.g. M-32 LFO TRI → DFAM VCF MOD).';
        } else if (untouched.length) {
          nextFocus = `Next take: sculpt ${untouched[0]} live while keeping the rest steady.`;
        }
      }
      const movePart = touched.length ? `Edited: ${touched.join(', ')}.` : 'No knob moves logged.';
      return `Debrief — ${balancePart}. ${movePart} ${nextFocus}`;
    }

    function requestStop(reason = 'stopped') {
      if (!active) return Promise.resolve();
      const finished = new Promise(resolve => finishWaiters.push(resolve));
      if (active.stopping) return finished;
      active.stopping = true;
      node.port.postMessage({ type: 'stop', reason }); controls();
      // A suspended/failed rendering thread may not deliver its partial chunk.
      // Keep only verified chunks and label the take partial instead of hanging.
      stopDeadline = setTimeout(() => {
        if (!active) return;
        detach();
        receive({ data: { type: 'finished', frames: active.frames,
          reason: 'partial: capture stopped responding' } });
      }, 2000);
      return finished;
    }
    function receive({ data }) {
      if (data.type === 'chunk') {
        if (!active) { node.port.postMessage({ type: 'ack' }); return; }
        const length = data.channels?.[0]?.length;
        if (data.offset !== active.frames || !Array.isArray(data.channels) || data.channels.length !== 4 || !length ||
          data.channels.some(channel => channel.length !== length) || usedBytes + length * 12 > storageBytes) {
          active.fault = 'partial: capture data could not be retained';
          requestStop(active.fault);
        } else if (!active.fault) {
          data.channels.forEach((samples, channel) => {
            const result = encodePCM24(samples);
            active.parts[channel].push(result.bytes);
            active.clipped[channel] += result.clipped;
            active.invalid += result.invalid;
            if (active.sumSq) {
              let sq = 0;
              for (let i = 0; i < samples.length; i += 1) sq += samples[i] * samples[i];
              active.sumSq[channel] += sq;
            }
          });
          active.frames += length; usedBytes += length * 12;
          const remainingFrames = Math.max(0, active.maxFrames - active.frames);
          const remainingSec = remainingFrames / active.sampleRate;
          const lowTime = remainingSec <= 30;
          const announceLow = lowTime && !active.warnedLowTime;
          if (announceLow) active.warnedLowTime = true;
          const markerSuffix = active.markers.length
            ? ` · ${active.markers.length} marker${active.markers.length === 1 ? '' : 's'}`
            : '';
          const remLabel = lowTime ? `⚠ ${duration(remainingFrames)} s left` : `${duration(remainingFrames)} s remaining`;
          setStatusMessage(`Recording ${duration(active.frames)} s · ${remLabel} · ${active.log.length} patch event${active.log.length === 1 ? '' : 's'}${markerSuffix}`, { live: announceLow });
        }
        node.port.postMessage({ type: 'ack' });
      }
      if (data.type === 'started' && active) {
        active.startFrame = data.frame;
        setStatusMessage('Recording audio · the instrument transports remain under your control');
      }
      if (data.type === 'finished' && active) {
        clearTimeout(stopDeadline); stopDeadline = null;
        const take = active;
        take.reason = take.fault || (data.frames !== take.frames ? 'partial: missing audio' : ({
          stopped: 'stopped', limit: 'duration/storage limit reached',
          backpressure: 'partial: capture could not keep up', interrupted: 'partial: audio interrupted'
        }[data.reason] || data.reason));
        take.finalState = getSnapshot?.() ?? null;
        if (take.frames) takes.push(take);
        // Reveal the collapsed take list so the new take's downloads are visible.
        if (take.frames && details) details.open = true;
        active = null;
        setStatusMessage(take.frames ? `Take saved in this page only · ${take.reason}. Export WAVs before closing.` : 'No audio captured.');
        renderTakes(); controls();
        for (const resolve of finishWaiters) resolve();
        finishWaiters = [];
      }
    }
    function detach() {
      if (!node) return;
      for (const gain of Object.values(attachedGains || {})) {
        try { gain.disconnect(node); } catch { /* Already disconnected. */ }
      }
      node.disconnect(); node = null;
    }
    async function attach() {
      const audio = getAudio();
      if (node && context === audio.context) return;
      detach();
      context = audio.context;
      if (!loadedContexts.has(context)) {
        await context.audioWorklet.addModule(`data:text/javascript;charset=utf-8,${encodeURIComponent(`(${registerCapture.toString()})();`)}`);
        loadedContexts.add(context);
      }
      node = new AudioWorkletNode(context, 'moog-rack-capture', {
        numberOfInputs: 3, numberOfOutputs: 1, outputChannelCount: [1],
        channelCount: 1, channelCountMode: 'explicit'
      });
      CHANNELS.slice(0, 3).forEach((id, index) => audio.gains[id].connect(node, 0, index));
      attachedGains = audio.gains;
      node.connect(context.destination);
      const attachedNode = node;
      const attachedContext = context;
      node.port.onmessage = event => { if (node === attachedNode) receive(event); };
      node.onprocessorerror = () => {
        if (node !== attachedNode) return;
        detach();
        if (active) receive({ data: { type: 'finished', frames: active.frames, reason: 'partial: recorder processor failed' } });
      };
      context.addEventListener('statechange', () => {
        if (node === attachedNode && attachedContext.state !== 'running') requestStop('interrupted');
      });
    }
    record.addEventListener('click', async () => {
      if (busy || active) return;
      busy = true; controls();
      try {
        await ensureAudio();
        if (getAudio().context?.state !== 'running') throw new Error('Audio could not start.');
        await attach();
        if (context.state !== 'running') throw new Error('Audio was paused while preparing capture. Press Record to resume.');
        const maxFrames = Math.min(Math.floor(context.sampleRate * maxSeconds), Math.floor((storageBytes - usedBytes) / 12));
        if (maxFrames < context.sampleRate) throw new Error('Session storage is full. Export and delete a take first.');
        active = { id: nextId++, name: `Take ${nextId - 1}`, frames: 0,
          parts: [[], [], [], []], sumSq: [0, 0, 0, 0], sampleRate: context.sampleRate, maxFrames,
          clipped: [0, 0, 0, 0], invalid: 0, exported: new Set(), exportedLogs: new Set(),
          logDirty: false, log: [], markers: [], activity: [], recordedAt: new Date().toISOString(),
          initialState: getSnapshot?.() ?? null, finalState: null };
        node.port.postMessage({ type: 'start', maxFrames, maxPending: BACKPRESSURE_CHUNKS });
        setStatusMessage('Starting audio capture…');
      } catch (error) { setStatusMessage(`Recording failed: ${error.message}`); }
      finally { busy = false; controls(); }
    });
    stop.addEventListener('click', () => requestStop());
    if (markButton) markButton.addEventListener('click', () => mark());
    window.addEventListener('beforeunload', event => {
      // Warn only while recording or when a take still has unexported WAVs or patch log.
      if (!active && takes.every(take => CHANNELS.every((_, channel) => take.exported.has(channel)) &&
        take.exported.has('log'))) return;
      event.preventDefault(); event.returnValue = '';
    });
    controls();
    return { stop: requestStop, note, noteActivity, mark, get recording() { return Boolean(active); } };
  }
  return Object.freeze({
    CHANNELS, SESSION_BYTES, MAX_SECONDS, BACKPRESSURE_CHUNKS,
    MAX_MARKERS, MAX_MARKER_LABEL, MAX_MARKER_NOTE, MAX_MARKER_BYTES,
    PATCH_LOG_SCHEMA_VERSION, SETTINGS_RECALL_NOTE,
    registerCapture, formatLogTime, appendMarker, normalizePatchLog,
    patchLogText, patchLogJson, appendLogEntry, encodePCM24, wavHeader, wavBlob, create
  });
}));
