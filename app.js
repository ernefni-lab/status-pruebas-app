/* ============================================================================
   Status Pruebas · Mapa L1-L4 + HxH + Resumen por Línea
   100% client-side mobile PWA with optional sync to laptop server.py
   ============================================================================ */

const STORAGE_KEY = "status_pruebas_state_v1";

const LINE_CONFIG = [
  { id: "L1", maxStations: 9, defaultModel: "Ghostfish" },
  { id: "L2", maxStations: 11, defaultModel: "Sunfish" },
  { id: "L3", maxStations: 11, defaultModel: "Sunfish" },
  { id: "L4", maxStations: 4, defaultModel: "Stellaris Max" },
];

const SHIFTS = {
  T1: ["7:00 AM", "8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", "1:00 PM", "2:00 PM", "3:00 PM"],
  T2: ["3:00 PM", "4:00 PM", "5:00 PM", "6:00 PM", "7:00 PM", "8:00 PM", "9:00 PM", "10:00 PM"],
  T3: ["11:00 PM", "12:00 AM", "1:00 AM", "2:00 AM", "3:00 AM", "4:00 AM", "5:00 AM", "6:00 AM"],
};

const HXH_MODELS = [
  { id: "zf_bloom", name: "ZF SAMPLING BLOOM", mapName: "ZF Sampling", shortCode: "ZFB", pn: "", defaultPlan: 20 },
  { id: "zebrafish", name: "ZebraFish PVT", mapName: "ZebraFish PVT", shortCode: "ZF", pn: "TYEH-1265209_00-FG", defaultPlan: 0 },
  { id: "sunfish", name: "Sunfish", mapName: "SunFish", shortCode: "SF", pn: "TYEH-1255894_00-FG", defaultPlan: 48 },
  { id: "stellaris", name: "Stellaris Max", mapName: "Stellaris Max", shortCode: "SX", pn: "TYEH-1233811_00-FG", defaultPlan: 8 },
  { id: "ghostfish", name: "Ghostfish Lite", mapName: "Ghostfish Lite", shortCode: "GF", pn: "TYEH-1228748_00-FG-CR", defaultPlan: 20 },
  { id: "stng", name: "STNG GEN", mapName: "STNG GEN", shortCode: "STNG", pn: "TYEH-1262201_00-FG", defaultPlan: 11 },
  { id: "yossarian", name: "Yossarian", mapName: "Yossarian", shortCode: "YP", pn: "TYEH-1263957_00-FG", defaultPlan: 0 },
];

const PREFIX_MAP = {
  GFL: { id: "ghostfish", mapName: "Ghostfish Lite", summaryName: "Ghostfish", shortCode: "GF" },
  SZF: { id: "sunfish", mapName: "SunFish", summaryName: "Sunfish", shortCode: "SF" },
  SXT: { id: "stellaris", mapName: "Stellaris Max", summaryName: "Stellaris Max", shortCode: "SX" },
  SHV: { id: "stng", mapName: "STNG GEN", summaryName: "STNG GEN", shortCode: "STNG" },
  YPI: { id: "yossarian", mapName: "Yossarian", summaryName: "Yossarian", shortCode: "YP" },
  ZFB: { id: "zebrafish", mapName: "ZebraFish PVT", summaryName: "ZebraFish PVT", shortCode: "ZF" },
  TGR: { id: "zebrafish", mapName: "ZebraFish PVT", summaryName: "ZebraFish PVT", shortCode: "ZF" },
  SZT: { id: "zf_bloom", mapName: "ZF Sampling", summaryName: "ZF SAMPLING", shortCode: "ZFB" },
  ZFS: { id: "zf_bloom", mapName: "ZF Sampling", summaryName: "ZF SAMPLING", shortCode: "ZFB" },
  BLM: { id: "zf_bloom", mapName: "ZF Sampling", summaryName: "ZF SAMPLING", shortCode: "ZFB" },
};

const SHORT_MODEL_ALIASES = {
  GF: PREFIX_MAP.GFL,
  GFL: PREFIX_MAP.GFL,
  GHOSTFISH: PREFIX_MAP.GFL,
  SF: PREFIX_MAP.SZF,
  SZF: PREFIX_MAP.SZF,
  SUNFISH: PREFIX_MAP.SZF,
  ZF: PREFIX_MAP.SZF,
  SX: PREFIX_MAP.SXT,
  SXT: PREFIX_MAP.SXT,
  STELLARIS: PREFIX_MAP.SXT,
  SHV: PREFIX_MAP.SHV,
  STNG: PREFIX_MAP.SHV,
  YP: PREFIX_MAP.YPI,
  YPI: PREFIX_MAP.YPI,
  YOSSARIAN: PREFIX_MAP.YPI,
};

const SAMPLE_WHATSAPP = `Próximas salidas 
L1
GFLFLG260000101 falla Rx
GFLFLG260000102 1:30
GFLFLG260000103 en desconexión
SXTFLG260000401 PWTEST 

L2
SZFFLG260000201 Falla
GFLFLG260000104 1:50

L3
SZFFLG260000301 Falla
SZFFLG260000302 1:30
SZFFLG260000303 Falla
SZFFLG260000304 en desconexión 

L4
SXTFLG260000402 1:50
SXTFLG260000403 PWTEST SXTFLG260000404 en desconexión 
SXTFLG260000405 3:00`;

// ----------------------------------------------------------------------------
// State Management
// ----------------------------------------------------------------------------
function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function createEmptyStations() {
  const stations = {};
  for (const line of LINE_CONFIG) {
    stations[line.id] = [];
    for (let i = 1; i <= line.maxStations; i++) {
      stations[line.id].push({
        station: `E${i}`,
        model: "Disponible",
        status: "disponible",
        serial: "",
        note: "",
        pinned: false,
      });
    }
  }
  // Keep L1 E8 / E9 defaults visible as editable pinned slots (matching their floor map)
  stations.L1[7] = { station: "E8", model: "Ghostfish Pilot", status: "fija", serial: "", note: "Fija", pinned: true };
  stations.L1[8] = { station: "E9", model: "Golden", status: "fija", serial: "", note: "Fija", pinned: true };
  return stations;
}

function createEmptyHxH(shift = "T1") {
  const hours = SHIFTS[shift] || SHIFTS.T1;
  const rows = hours.map((label) => {
    const rec = {};
    const pass = {};
    for (const m of HXH_MODELS) {
      rec[m.id] = 0;
      pass[m.id] = 0;
    }
    return { label, rec, pass, comment: "" };
  });
  const plan = {};
  const yieldFails = {};
  for (const m of HXH_MODELS) {
    plan[m.id] = m.defaultPlan;
    yieldFails[m.id] = 0;
  }
  return { rows, plan, yieldFails };
}

function createEmptySummary() {
  return LINE_CONFIG.map((l) => ({
    line: l.id,
    model: l.defaultModel,
    enPruebas: 0,
    porConectar: 0,
    fallas: 0,
    desconectar: 0,
    observaciones: "",
  }));
}

function createDefaultState() {
  return {
    shift: "T1",
    date: todayISO(),
    rawText: "",
    activeHourIndex: 0,
    options: {
      keepPinned: true,
      pwtestRunning: true,
      mapDetails: false,
    },
    stations: createEmptyStations(),
    summary: createEmptySummary(),
    hcr: { asistencia: 10, retraso: 0, falta: 0 },
    hxh: createEmptyHxH("T1"),
    lastSnapshot: {}, // serial -> { status, modelId }
  };
}

let state = loadState();
let editingSlot = null;
let pendingDelta = null;

function syncShiftRows(hxh, shift) {
  const labels = SHIFTS[shift] || SHIFTS.T1;
  const rows = [];
  for (let i = 0; i < labels.length; i++) {
    const existing = hxh.rows && hxh.rows[i];
    if (existing) {
      rows.push({ ...existing, label: labels[i] });
    } else {
      const rec = {};
      const pass = {};
      for (const m of HXH_MODELS) {
        rec[m.id] = 0;
        pass[m.id] = 0;
      }
      rows.push({ label: labels[i], rec, pass, comment: "" });
    }
  }
  hxh.rows = rows;
  return hxh;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const base = createDefaultState();
    const shift = parsed.shift || base.shift;
    const hxh = syncShiftRows(parsed.hxh || base.hxh, shift);
    return {
      ...base,
      ...parsed,
      shift,
      activeHourIndex: Math.min(parsed.activeHourIndex || 0, hxh.rows.length - 1),
      options: { ...base.options, ...(parsed.options || {}) },
      hcr: { ...base.hcr, ...(parsed.hcr || {}) },
      stations: parsed.stations || base.stations,
      summary: parsed.summary || base.summary,
      hxh,
      lastSnapshot: parsed.lastSnapshot || {},
    };
  } catch {
    return createDefaultState();
  }
}

let saveTimer = null;
function saveState(syncServer = false) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
  if (syncServer) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => pushStateToServer(false), 600);
  }
}

async function pushStateToServer(showFeedback = false) {
  if (!location.protocol.startsWith("http")) return;
  try {
    const res = await fetch("./api/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state),
    });
    if (res.ok && showFeedback) {
      showToast("Respaldo guardado en tu laptop");
    }
  } catch {
    if (showFeedback) showToast("Modo offline: guardado solo en tu celular");
  }
}

async function tryLoadFromServer() {
  if (!location.protocol.startsWith("http")) return;
  try {
    const res = await fetch("./api/health");
    if (res.ok) {
      const note = document.getElementById("server-sync-status");
      if (note) note.textContent = "Conectado a tu laptop (respaldo automático activo).";
    }
  } catch {
    // Standalone mode
  }
}

// ----------------------------------------------------------------------------
// WhatsApp Status Parser
// ----------------------------------------------------------------------------
function lookupModelBySerial(serial) {
  const upper = serial.toUpperCase();
  const prefix = upper.slice(0, 3);
  if (PREFIX_MAP[prefix]) return PREFIX_MAP[prefix];
  return {
    id: null,
    mapName: prefix || "Desconocido",
    summaryName: prefix || "Desconocido",
    shortCode: prefix || "?",
  };
}

function classifyStatus(noteText, pwtestRunning) {
  const t = noteText.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (/\b(falla\w*|fail\w*|abortad\w*|error|debug|rework|ng)\b/.test(t)) return "falla";
  if (/\b(desconex\w*|desconectar|pass|listo|terminad\w*|salio)\b/.test(t)) return "desconectar";
  if (/\b(por\s*conectar|sin\s*conectar|conectando|pendiente|parada|espera|en\s*espera|nuevo\w*)\b/.test(t)) return "por_conectar";
  if (/\b(pwtest|pwer\s*test|power\s*test)\b/.test(t)) return pwtestRunning ? "en_pruebas" : "por_conectar";
  return "en_pruebas";
}

function normalizeHeaderText(str) {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

function parseWhatsAppStatus(text, options = {}) {
  const pwtestRunning = options.pwtestRunning !== false;
  const entries = [];
  const rawLines = text.split(/\r?\n/);

  let currentLine = null;
  let lineModelFallback = null;

  for (let raw of rawLines) {
    let line = raw.trim();
    if (!line) continue;

    // Strip WhatsApp export prefix like "[18/12, 5:27 p.m.] E. F.: "
    line = line.replace(/^\[[^\]]+\]\s*[^:]+:\s*/, "").trim();
    if (!line) continue;

    // Strip mentions like "@Maneloco Ing" or comment lines "# Actualizado..."
    if (/^[@#]/.test(line)) continue;
    line = line.replace(/@\S+(?:\s+Ing\b)?/gi, "").trim();
    if (!line) continue;

    // Ignore headings
    if (/^(proximas\s+salidas|salidas\s+proximas|salidas|team\b|enfoque\b)/i.test(normalizeHeaderText(line))) {
      // Check if serial is inline after "Salidas próximas SZFFLG..."
      const inlineMatch = line.match(/(?:pr[oó]ximas\s+salidas|salidas\s+pr[oó]ximas)\s+(.+)$/i);
      if (inlineMatch && /[A-Z]{3}[A-Z0-9]{2,4}\d{5,}/i.test(inlineMatch[1])) {
        line = inlineMatch[1].trim();
      } else {
        continue;
      }
    }

    // Detect line header in all common variants:
    // "L1", "L1:", "Status L1:", "Línea 2", "LINEA 4:", "L2 SF"
    const normLine = normalizeHeaderText(line);
    const lineHeader = normLine.match(/^(?:status\s+)?(?:linea\s*|l)\s*([1-4])\s*[:\-]?\s*([A-Za-z]+)?$/i);
    if (lineHeader) {
      currentLine = `L${lineHeader[1]}`;
      lineModelFallback = lineHeader[2] ? SHORT_MODEL_ALIASES[lineHeader[2].toUpperCase()] || null : null;
      continue;
    }

    // Detect standalone model shorthand right under L1..L4 (e.g. "GF", "ZF", "SX", "SF")
    const standaloneAlias = SHORT_MODEL_ALIASES[normLine.toUpperCase()];
    if (standaloneAlias && currentLine) {
      lineModelFallback = standaloneAlias;
      continue;
    }

    // Detect HCR line if user ever writes "HCR 10 1 1"
    const hcrMatch = normLine.match(/^HCR\s*[:\-]?\s*(\d+)\s+(\d+)\s+(\d+)/i);
    if (hcrMatch) {
      state.hcr = {
        asistencia: parseInt(hcrMatch[1], 10),
        retraso: parseInt(hcrMatch[2], 10),
        falta: parseInt(hcrMatch[3], 10),
      };
      continue;
    }

    // Split multiple serial entries accidentally concatenated on the same line:
    // e.g. "SXTFLG265100937 PWTEST SXTFLG265100842 en desconexión"
    // Only split when 2+ serials exist so "E1: SERIAL..." is never detached from "E1:"
    const serialHits = line.match(/[A-Z]{3}[A-Z0-9]{2,4}\d{6,}\b/gi) || [];
    const segments =
      serialHits.length > 1
        ? line
            .split(/\s+(?=(?:E\d{1,2}\s*[:\-]?\s*)?[A-Z]{3}[A-Z0-9]{2,4}\d{6,}\b)/i)
            .map((s) => s.trim())
            .filter(Boolean)
        : [line];

    for (const seg of segments) {
      // Optional explicit line prefix on the segment itself ("L2 E3 SZF...")
      let targetLine = currentLine;
      let body = seg;
      const inlineLine = body.match(/^(?:l[ií]nea\s*|l)\s*([1-4])\s+(.+)$/i);
      if (inlineLine) {
        targetLine = `L${inlineLine[1]}`;
        body = inlineLine[2].trim();
      }

      // Optional explicit station ("E1:", "E04", "E11 -")
      let explicitStation = null;
      const stMatch = body.match(/^E0?(\d{1,2})\s*[:\-]?\s+(.+)$/i);
      if (stMatch) {
        explicitStation = parseInt(stMatch[1], 10);
        body = stMatch[2].trim();
      }

      // Special explicit station labels (e.g. "E3: Disponible", "E7: Sin conexion", "E1: Nuevo conectando", "E6: Rack cliente")
      if (explicitStation && targetLine) {
        const normBody = normalizeHeaderText(body).toLowerCase();
        if (/^(disponible|libre|vacia|vacio|sin\s*conexion|offline|-|na|n\/a)$/.test(normBody)) {
          entries.push({
            line: targetLine,
            stationNum: explicitStation,
            serial: "",
            modelInfo: { id: null, mapName: "Disponible", summaryName: "Disponible", shortCode: "" },
            status: "disponible",
            note: normBody.includes("conexion") || normBody === "offline" ? "Sin conexión" : "",
          });
          continue;
        }
        if (/^(ghostfish\s*pilot|golden|rack\s*cliente|cliente)$/.test(normBody)) {
          const prettyName = normBody.includes("golden")
            ? "Golden"
            : normBody.includes("pilot")
            ? "Ghostfish Pilot"
            : "Rack cliente";
          entries.push({
            line: targetLine,
            stationNum: explicitStation,
            serial: "",
            modelInfo: { id: null, mapName: prettyName, summaryName: prettyName, shortCode: "" },
            status: "fija",
            note: prettyName === "Rack cliente" ? "Cliente" : "Fija",
          });
          continue;
        }
        // Manual shorthand without serial yet: "E1: Nuevo conectando", "E2: Por conectar", "E4: PWTEST (~1:40)"
        if (!/[A-Z]{3}[A-Z0-9]{2,4}\d{5,}/i.test(body) && !/^\d{3,4}\b/.test(body)) {
          if (/\b(nuevo|conectando|por\s*conectar|sin\s*conectar|pwtest|pwer\s*test)\b/.test(normBody)) {
            const fallback =
              lineModelFallback ||
              (targetLine === "L1"
                ? PREFIX_MAP.GFL
                : targetLine === "L4"
                ? PREFIX_MAP.SXT
                : PREFIX_MAP.SZF);
            entries.push({
              line: targetLine,
              stationNum: explicitStation,
              serial: "",
              modelInfo: fallback,
              status: classifyStatus(body, pwtestRunning),
              note: body,
            });
            continue;
          }
        }
      }

      // Full serial pattern (e.g. GFLFLG265100996, SZFFLG265100902, SXTFLG265100841)
      const fullSerialMatch = body.match(/^([A-Z]{3}[A-Z0-9]{2,4}\d{5,})\b\s*(.*)$/i);
      if (fullSerialMatch) {
        const serial = fullSerialMatch[1].toUpperCase();
        const note = fullSerialMatch[2].trim();
        const modelInfo = lookupModelBySerial(serial);
        const status = classifyStatus(note, pwtestRunning);
        // If no L1-L4 header was pasted at all, assign default line by model
        const resolvedLine =
          targetLine ||
          (modelInfo.id === "ghostfish"
            ? "L1"
            : modelInfo.id === "stellaris"
            ? "L4"
            : "L2");
        entries.push({
          line: resolvedLine,
          stationNum: explicitStation,
          serial,
          modelInfo,
          status,
          note,
        });
        continue;
      }

      // Short serial pattern when a line + model alias is active (e.g. "706 1:45", "400 Falla")
      const shortSerialMatch = body.match(/^(\d{3,4})\b\s*(.*)$/);
      if (shortSerialMatch && targetLine) {
        const serial = shortSerialMatch[1];
        const note = shortSerialMatch[2].trim();
        const modelInfo =
          lineModelFallback ||
          (targetLine === "L1"
            ? PREFIX_MAP.GFL
            : targetLine === "L4"
            ? PREFIX_MAP.SXT
            : PREFIX_MAP.SZF);
        const status = classifyStatus(note, pwtestRunning);
        entries.push({
          line: targetLine,
          stationNum: explicitStation,
          serial,
          modelInfo,
          status,
          note,
        });
      }
    }
  }

  return entries;
}

function applyParsedEntries(entries) {
  const keepPinned = state.options.keepPinned;

  // 1. Reset non-pinned stations (or all stations if keepPinned is false)
  for (const line of LINE_CONFIG) {
    state.stations[line.id] = state.stations[line.id].map((slot) => {
      if (keepPinned && slot.pinned) return { ...slot };
      return {
        station: slot.station,
        model: "Disponible",
        status: "disponible",
        serial: "",
        note: "",
        pinned: false,
      };
    });
  }

  // 2. Place explicit station entries first
  const unplaced = [];
  for (const entry of entries) {
    const lineSlots = state.stations[entry.line];
    if (!lineSlots) continue;
    if (entry.stationNum && entry.stationNum >= 1 && entry.stationNum <= lineSlots.length) {
      const idx = entry.stationNum - 1;
      lineSlots[idx] = {
        station: `E${entry.stationNum}`,
        model: entry.modelInfo.mapName,
        status: entry.status,
        serial: entry.serial,
        note: entry.note,
        pinned: entry.status === "fija",
      };
    } else {
      unplaced.push(entry);
    }
  }

  // 3. Fill remaining entries sequentially into available slots per line
  const overflow = [];
  for (const entry of unplaced) {
    const lineSlots = state.stations[entry.line];
    if (!lineSlots) continue;
    const freeIdx = lineSlots.findIndex((s) => s.status === "disponible" && !s.pinned);
    if (freeIdx !== -1) {
      lineSlots[freeIdx] = {
        station: lineSlots[freeIdx].station,
        model: entry.modelInfo.mapName,
        status: entry.status,
        serial: entry.serial,
        note: entry.note,
        pinned: false,
      };
    } else {
      overflow.push(entry);
    }
  }

  // 4. Compute dynamic Summary by Line (adapts automatically when L2/L3/L4 change models!)
  recomputeSummaryFromStations(overflow);

  // 5. Compute smart delta vs previous snapshot for optional HxH assist
  const prev = state.lastSnapshot || {};
  const nextSnapshot = {};
  const delta = { newRec: {}, newPass: {}, newFail: {}, totalChanges: 0 };

  for (const entry of entries) {
    if (!entry.serial || !entry.modelInfo.id) continue;
    const mId = entry.modelInfo.id;
    nextSnapshot[entry.serial] = { status: entry.status, modelId: mId };

    if (!prev[entry.serial]) {
      delta.newRec[mId] = (delta.newRec[mId] || 0) + 1;
      delta.totalChanges++;
      if (entry.status === "desconectar") {
        delta.newPass[mId] = (delta.newPass[mId] || 0) + 1;
      }
      if (entry.status === "falla") {
        delta.newFail[mId] = (delta.newFail[mId] || 0) + 1;
      }
    } else {
      if (prev[entry.serial].status !== "desconectar" && entry.status === "desconectar") {
        delta.newPass[mId] = (delta.newPass[mId] || 0) + 1;
        delta.totalChanges++;
      }
      if (prev[entry.serial].status !== "falla" && entry.status === "falla") {
        delta.newFail[mId] = (delta.newFail[mId] || 0) + 1;
        delta.totalChanges++;
      }
    }
  }

  const hadPrevious = Object.keys(prev).length > 0;
  pendingDelta = hadPrevious && delta.totalChanges > 0 ? delta : null;
  state.lastSnapshot = nextSnapshot;

  return { placed: entries.length - overflow.length, overflow };
}

function getShortCodeForMapName(mapName) {
  const m = HXH_MODELS.find((x) => x.mapName.toLowerCase() === mapName.toLowerCase() || x.name.toLowerCase() === mapName.toLowerCase());
  return m ? m.shortCode : mapName;
}

function recomputeSummaryFromStations(extraEntries = []) {
  state.summary = LINE_CONFIG.map((cfg) => {
    const slots = state.stations[cfg.id] || [];
    const activeUnits = slots.filter(
      (s) => s.status !== "disponible" && s.status !== "fija" && s.model !== "Disponible"
    );
    const extraForLine = extraEntries
      .filter((e) => e.line === cfg.id)
      .map((e) => ({ model: e.modelInfo.mapName, status: e.status }));
    const allUnits = [...activeUnits, ...extraForLine];

    let enPruebas = 0;
    let porConectar = 0;
    let fallas = 0;
    let desconectar = 0;
    const modelCounts = {};

    for (const u of allUnits) {
      if (u.status === "en_pruebas") enPruebas++;
      else if (u.status === "por_conectar") porConectar++;
      else if (u.status === "falla") fallas++;
      else if (u.status === "desconectar") desconectar++;

      modelCounts[u.model] = (modelCounts[u.model] || 0) + 1;
    }

    // Dominant model on this line (dynamic for L2, L3, L4!)
    const sortedModels = Object.entries(modelCounts).sort((a, b) => b[1] - a[1]);
    const dominantModel = sortedModels.length > 0 ? sortedModels[0][0] : cfg.defaultModel;

    // Auto-build Observaciones for mixed models on the same line (e.g. "1 GF en prueba")
    const obsParts = [];
    for (let i = 1; i < sortedModels.length; i++) {
      const [mName, count] = sortedModels[i];
      const code = getShortCodeForMapName(mName);
      obsParts.push(`${count} ${code}`);
    }
    const observaciones = obsParts.length > 0 ? `${obsParts.join(", ")} en línea` : "";

    return {
      line: cfg.id,
      model: dominantModel === "Ghostfish Lite" ? "Ghostfish" : dominantModel,
      enPruebas,
      porConectar,
      fallas,
      desconectar,
      observaciones,
    };
  });
}

// ----------------------------------------------------------------------------
// UI Rendering
// ----------------------------------------------------------------------------
function renderAll() {
  document.getElementById("shift-select").value = state.shift;
  document.getElementById("header-meta").textContent = `Turno ${state.shift} · ${formatShortDate(state.date)}`;
  document.getElementById("hxh-title").textContent = `HxH Pruebas ${state.shift}`;
  document.getElementById("wa-input").value = state.rawText || "";
  document.getElementById("opt-keep-pinned").checked = state.options.keepPinned;
  document.getElementById("opt-pwtest-running").checked = state.options.pwtestRunning;
  document.getElementById("opt-map-details").checked = state.options.mapDetails;
  document.getElementById("hcr-asistencia").value = state.hcr.asistencia;
  document.getElementById("hcr-retraso").value = state.hcr.retraso;
  document.getElementById("hcr-falta").value = state.hcr.falta;
  document.getElementById("dlg-date").value = state.date;

  renderSummaryTable();
  renderStationGrid();
  renderHxH();
  renderAllCanvases();
}

function renderSummaryTable() {
  const tbody = document.getElementById("summary-tbody");
  const tfoot = document.getElementById("summary-tfoot");
  tbody.innerHTML = "";

  let totPruebas = 0;
  let totPorCon = 0;
  let totFallas = 0;
  let totDesc = 0;

  state.summary.forEach((row, idx) => {
    totPruebas += Number(row.enPruebas) || 0;
    totPorCon += Number(row.porConectar) || 0;
    totFallas += Number(row.fallas) || 0;
    totDesc += Number(row.desconectar) || 0;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${row.line}</strong></td>
      <td><input type="text" class="model-input" data-idx="${idx}" data-field="model" value="${escapeAttr(row.model)}" aria-label="Modelo ${row.line}"></td>
      <td><input type="number" min="0" inputmode="numeric" data-idx="${idx}" data-field="enPruebas" value="${row.enPruebas}" aria-label="En pruebas ${row.line}"></td>
      <td><input type="number" min="0" inputmode="numeric" data-idx="${idx}" data-field="porConectar" value="${row.porConectar}" aria-label="Por conectar ${row.line}"></td>
      <td><input type="number" min="0" inputmode="numeric" data-idx="${idx}" data-field="fallas" value="${row.fallas}" aria-label="Fallas ${row.line}"></td>
      <td><input type="number" min="0" inputmode="numeric" data-idx="${idx}" data-field="desconectar" value="${row.desconectar}" aria-label="Desconectar ${row.line}"></td>
      <td><input type="text" class="obs-input" data-idx="${idx}" data-field="observaciones" value="${escapeAttr(row.observaciones)}" placeholder="Ej. 1 GF en prueba" aria-label="Observaciones ${row.line}"></td>
    `;
    tbody.appendChild(tr);
  });

  const grandTotal = totPruebas + totPorCon + totFallas + totDesc;
  tfoot.innerHTML = `
    <tr>
      <td colspan="2">Totales</td>
      <td>${totPruebas}</td>
      <td>${totPorCon}</td>
      <td>${totFallas}</td>
      <td>${totDesc}</td>
      <td>Total: ${grandTotal}</td>
    </tr>
  `;
  document.getElementById("total-units-badge").textContent = `${grandTotal} unidades`;

  tbody.querySelectorAll("input").forEach((inp) => {
    inp.addEventListener("input", () => {
      const i = Number(inp.dataset.idx);
      const field = inp.dataset.field;
      state.summary[i][field] = inp.type === "number" ? Math.max(0, parseInt(inp.value || "0", 10)) : inp.value;
      updateSummaryTotalsOnly();
      saveState(true);
      renderSummaryCanvas(document.getElementById("canvas-summary"));
    });
  });
}

function updateSummaryTotalsOnly() {
  const tfoot = document.getElementById("summary-tfoot");
  const totPruebas = state.summary.reduce((s, r) => s + (Number(r.enPruebas) || 0), 0);
  const totPorCon = state.summary.reduce((s, r) => s + (Number(r.porConectar) || 0), 0);
  const totFallas = state.summary.reduce((s, r) => s + (Number(r.fallas) || 0), 0);
  const totDesc = state.summary.reduce((s, r) => s + (Number(r.desconectar) || 0), 0);
  const grandTotal = totPruebas + totPorCon + totFallas + totDesc;
  tfoot.innerHTML = `
    <tr>
      <td colspan="2">Totales</td>
      <td>${totPruebas}</td>
      <td>${totPorCon}</td>
      <td>${totFallas}</td>
      <td>${totDesc}</td>
      <td>Total: ${grandTotal}</td>
    </tr>
  `;
  document.getElementById("total-units-badge").textContent = `${grandTotal} unidades`;
}

function renderStationGrid() {
  const tbody = document.getElementById("station-grid-body");
  tbody.innerHTML = "";
  const maxRows = 11;

  for (let r = 0; r < maxRows; r++) {
    const tr = document.createElement("tr");
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = `E${r + 1}`;
    tr.appendChild(th);

    for (const cfg of LINE_CONFIG) {
      const td = document.createElement("td");
      if (r >= cfg.maxStations) {
        td.className = "inactive-slot";
        tr.appendChild(td);
        continue;
      }

      const slot = state.stations[cfg.id][r];
      const btn = document.createElement("button");
      btn.type = "button";
      const isFree = slot.model === "Disponible" || slot.status === "disponible";
      let cls = isFree ? "is-free" : "is-occupied";
      if (!isFree && slot.status === "falla") cls = "is-falla";
      else if (!isFree && slot.status === "desconectar") cls = "is-desconectar";
      else if (!isFree && slot.status === "por_conectar") cls = "is-por-conectar";

      btn.className = `slot-btn ${cls}`;
      const shortSerial = slot.serial ? slot.serial.slice(-3) : "";
      const metaText = [slot.pinned ? "📌" : "", shortSerial, slot.note].filter(Boolean).join(" · ");

      btn.innerHTML = `
        <span class="slot-model">${escapeHtml(slot.model)}</span>
        ${metaText ? `<span class="slot-meta">${escapeHtml(metaText)}</span>` : ""}
      `;
      btn.addEventListener("click", () => openStationDialog(cfg.id, r));
      td.appendChild(btn);
      tr.appendChild(td);
    }

    tbody.appendChild(tr);
  }
}

function computeHxHTotals() {
  const recTotals = {};
  const passTotals = {};
  let grandRec = 0;
  let grandPass = 0;
  let grandPlan = 0;
  let grandFails = 0;

  for (const m of HXH_MODELS) {
    recTotals[m.id] = 0;
    passTotals[m.id] = 0;
    grandPlan += Number(state.hxh.plan[m.id]) || 0;
    grandFails += Number(state.hxh.yieldFails[m.id]) || 0;
  }

  for (const row of state.hxh.rows) {
    for (const m of HXH_MODELS) {
      const r = Number(row.rec[m.id]) || 0;
      const p = Number(row.pass[m.id]) || 0;
      recTotals[m.id] += r;
      passTotals[m.id] += p;
      grandRec += r;
      grandPass += p;
    }
  }

  const yieldDenom = grandPass + grandFails;
  const yieldPct = yieldDenom > 0 ? (grandPass / yieldDenom) * 100 : 100;
  const compliancePct = grandPlan > 0 ? (grandPass / grandPlan) * 100 : null;

  return { recTotals, passTotals, grandRec, grandPass, grandPlan, grandFails, yieldPct, compliancePct };
}

function renderHxH() {
  const totals = computeHxHTotals();
  document.getElementById("kpi-rec").textContent = `Rec: ${totals.grandRec}`;
  document.getElementById("kpi-pass").textContent = `Pass: ${totals.grandPass}`;
  const kpiY = document.getElementById("kpi-yield");
  kpiY.textContent = `Yield: ${totals.yieldPct.toFixed(2)}%`;
  kpiY.className = `kpi-pill kpi-yield ${totals.yieldPct >= 90 ? "good" : "bad"}`;

  // Hour selector pills
  const strip = document.getElementById("hour-strip");
  strip.innerHTML = "";
  state.hxh.rows.forEach((row, idx) => {
    const rowSum = HXH_MODELS.reduce((s, m) => s + (row.rec[m.id] || 0) + (row.pass[m.id] || 0), 0);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `hour-pill ${idx === state.activeHourIndex ? "active" : ""} ${rowSum > 0 ? "has-data" : ""}`;
    btn.textContent = row.label;
    btn.addEventListener("click", () => {
      state.activeHourIndex = idx;
      saveState();
      renderHxH();
    });
    strip.appendChild(btn);
  });

  // Active hour editor
  const activeRow = state.hxh.rows[state.activeHourIndex] || state.hxh.rows[0];
  document.getElementById("active-hour-label").textContent = `Hora: ${activeRow.label}`;
  const hrRec = HXH_MODELS.reduce((s, m) => s + (activeRow.rec[m.id] || 0), 0);
  const hrPass = HXH_MODELS.reduce((s, m) => s + (activeRow.pass[m.id] || 0), 0);
  document.getElementById("active-hour-totals").textContent = `Rec: ${hrRec} · Pass: ${hrPass}`;

  const countersWrap = document.getElementById("model-counters");
  countersWrap.innerHTML = "";

  for (const m of HXH_MODELS) {
    const card = document.createElement("div");
    card.className = "model-card";
    card.innerHTML = `
      <div class="model-card-title">
        <strong>${escapeHtml(m.name)}</strong>
        <span>${escapeHtml(m.pn || m.shortCode)}</span>
      </div>
      <div class="counter-row">
        <span class="counter-label">Recibido</span>
        <div class="stepper">
          <button type="button" data-kind="rec" data-model="${m.id}" data-delta="-1" aria-label="Restar recibido ${m.name}">−</button>
          <span class="step-val">${activeRow.rec[m.id] || 0}</span>
          <button type="button" data-kind="rec" data-model="${m.id}" data-delta="1" aria-label="Sumar recibido ${m.name}">+</button>
        </div>
      </div>
      <div class="counter-row">
        <span class="counter-label">Pass</span>
        <div class="stepper">
          <button type="button" data-kind="pass" data-model="${m.id}" data-delta="-1" aria-label="Restar pass ${m.name}">−</button>
          <span class="step-val">${activeRow.pass[m.id] || 0}</span>
          <button type="button" data-kind="pass" data-model="${m.id}" data-delta="1" aria-label="Sumar pass ${m.name}">+</button>
        </div>
      </div>
    `;
    countersWrap.appendChild(card);
  }

  countersWrap.querySelectorAll(".stepper button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const kind = btn.dataset.kind;
      const mId = btn.dataset.model;
      const delta = Number(btn.dataset.delta);
      const curr = Number(activeRow[kind][mId]) || 0;
      activeRow[kind][mId] = Math.max(0, curr + delta);
      saveState(true);
      renderHxH();
      renderHxHCanvas(document.getElementById("canvas-hxh"));
    });
  });

  const commentInput = document.getElementById("hour-comment");
  commentInput.value = activeRow.comment || "";

  // Plan & Fallas Yield table
  const pyBody = document.getElementById("plan-yield-tbody");
  pyBody.innerHTML = "";
  for (const m of HXH_MODELS) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td style="text-align:left"><strong>${escapeHtml(m.name)}</strong></td>
      <td>${totals.recTotals[m.id]}</td>
      <td>${totals.passTotals[m.id]}</td>
      <td><input type="number" min="0" inputmode="numeric" data-py="plan" data-model="${m.id}" value="${state.hxh.plan[m.id] || 0}" aria-label="Plan ${m.name}"></td>
      <td><input type="number" min="0" inputmode="numeric" data-py="yieldFails" data-model="${m.id}" value="${state.hxh.yieldFails[m.id] || 0}" aria-label="Fallas Yield ${m.name}"></td>
    `;
    pyBody.appendChild(tr);
  }

  pyBody.querySelectorAll("input").forEach((inp) => {
    inp.addEventListener("input", () => {
      const field = inp.dataset.py;
      const mId = inp.dataset.model;
      state.hxh[field][mId] = Math.max(0, parseInt(inp.value || "0", 10));
      saveState(true);
      const t = computeHxHTotals();
      const ky = document.getElementById("kpi-yield");
      ky.textContent = `Yield: ${t.yieldPct.toFixed(2)}%`;
      ky.className = `kpi-pill kpi-yield ${t.yieldPct >= 90 ? "good" : "bad"}`;
      renderHxHCanvas(document.getElementById("canvas-hxh"));
    });
  });
}

// ----------------------------------------------------------------------------
// High-DPI Canvas PNG Generators (Excel-faithful styling)
// ----------------------------------------------------------------------------
function renderAllCanvases() {
  renderMapCanvas(document.getElementById("canvas-map"));
  renderHxHCanvas(document.getElementById("canvas-hxh"));
  renderSummaryCanvas(document.getElementById("canvas-summary"));
}

function drawCell(ctx, x, y, w, h, { fill, stroke = "#000000", lineWidth = 1, text = "", font = "14px Calibri, Arial, sans-serif", color = "#000000", align = "center", paddingX = 8 } = {}) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  }
  if (text !== "" && text !== null && text !== undefined) {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textBaseline = "middle";
    ctx.textAlign = align;
    const tx = align === "left" ? x + paddingX : align === "right" ? x + w - paddingX : x + w / 2;
    ctx.fillText(String(text), tx, y + h / 2 + 1, w - paddingX * 1.6);
  }
}

function renderMapCanvas(canvas) {
  const scale = 2;
  const rowHeaderW = 92;
  const colW = 225;
  const headerH = 44;
  const rowH = 38;
  const maxRows = 11;

  const logicalW = rowHeaderW + colW * 4;
  const logicalH = headerH + rowH * maxRows;

  canvas.width = logicalW * scale;
  canvas.height = logicalH * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  // White background for inactive bottom corners
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, logicalW, logicalH);

  // Top-left blue corner + L1..L4 headers
  ctx.fillStyle = "#0070C0";
  ctx.fillRect(0, 0, logicalW, headerH);
  ctx.fillRect(0, 0, rowHeaderW, logicalH);

  LINE_CONFIG.forEach((cfg, cIdx) => {
    drawCell(ctx, rowHeaderW + cIdx * colW, 0, colW, headerH, {
      fill: "#0070C0",
      stroke: null,
      text: cfg.id,
      font: "bold 20px Calibri, Arial, sans-serif",
      color: "#000000",
      align: "center",
    });
  });

  const showDetails = state.options.mapDetails;

  for (let r = 0; r < maxRows; r++) {
    const y = headerH + r * rowH;
    drawCell(ctx, 0, y, rowHeaderW, rowH, {
      fill: "#0070C0",
      stroke: null,
      text: `E${r + 1}`,
      font: "bold 19px Calibri, Arial, sans-serif",
      color: "#000000",
      align: "center",
    });

    LINE_CONFIG.forEach((cfg, cIdx) => {
      if (r >= cfg.maxStations) return;
      const x = rowHeaderW + cIdx * colW;
      const slot = state.stations[cfg.id][r];
      const isFree = slot.model === "Disponible" || slot.status === "disponible";
      const fill = isFree ? "#9BC2E6" : "#FFFF00";

      let label = isFree ? "Disponible" : slot.model;
      if (!isFree && showDetails) {
        const suffix = [slot.serial ? slot.serial.slice(-3) : "", slot.note].filter(Boolean).join(" ");
        if (suffix) label = `${label} (${suffix})`;
      }

      drawCell(ctx, x, y, colW, rowH, {
        fill,
        stroke: "#000000",
        lineWidth: 1.4,
        text: label,
        font: "19px Calibri, Arial, sans-serif",
        color: "#000000",
        align: "left",
        paddingX: 10,
      });
    });
  }
}

function renderHxHCanvas(canvas) {
  const scale = 2;
  const colHourW = 92;
  const colTypeW = 86;
  const colModelW = 136;
  const colTotalW = 72;
  const colCommW = 340;

  const titleH = 34;
  const pnH = 22;
  const modelH = 24;
  const subRowH = 23;
  const footerRowH = 25;

  const numHours = state.hxh.rows.length;
  const logicalW = colHourW + colTypeW + colModelW * HXH_MODELS.length + colTotalW + colCommW;
  const logicalH = titleH + pnH + modelH + numHours * subRowH * 2 + footerRowH * 6;

  canvas.width = logicalW * scale;
  canvas.height = logicalH * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, logicalW, logicalH);

  // Title bar
  drawCell(ctx, 0, 0, logicalW, titleH, {
    fill: "#2F5597",
    stroke: "#000000",
    text: `HxH Pruebas ${state.shift}`,
    font: "bold 18px Calibri, Arial, sans-serif",
    color: "#ffffff",
    align: "left",
    paddingX: 10,
  });

  // Top-left header cells (Asistencia / Modelo)
  const hdrY = titleH;
  drawCell(ctx, 0, hdrY, colHourW, pnH + modelH, { fill: "#ffffff", stroke: "#000000" });
  drawCell(ctx, colHourW, hdrY, colTypeW / 2, pnH, {
    fill: "#ffffff",
    stroke: "#000000",
    text: "Asist.",
    font: "bold 11px Calibri, Arial, sans-serif",
  });
  drawCell(ctx, colHourW + colTypeW / 2, hdrY, colTypeW / 2, pnH + modelH, {
    fill: "#ffffff",
    stroke: "#000000",
    text: "Modelo",
    font: "bold 11px Calibri, Arial, sans-serif",
  });
  drawCell(ctx, colHourW, hdrY + pnH, colTypeW / 2, modelH, {
    fill: "#ffffff",
    stroke: "#000000",
    text: String(state.hcr.asistencia || ""),
    font: "bold 12px Calibri, Arial, sans-serif",
  });

  // Model headers (Part Number + Model Name)
  let x = colHourW + colTypeW;
  for (const m of HXH_MODELS) {
    drawCell(ctx, x, hdrY, colModelW, pnH, {
      fill: "#9BC2E6",
      stroke: "#000000",
      text: m.pn,
      font: "bold 11px Calibri, Arial, sans-serif",
    });
    drawCell(ctx, x, hdrY + pnH, colModelW, modelH, {
      fill: "#DDEBF7",
      stroke: "#000000",
      text: m.name,
      font: "bold 12px Calibri, Arial, sans-serif",
    });
    x += colModelW;
  }

  // Total & Comentarios headers
  drawCell(ctx, x, hdrY, colTotalW, pnH + modelH, {
    fill: "#9BC2E6",
    stroke: "#000000",
    text: "Total",
    font: "bold 13px Calibri, Arial, sans-serif",
  });
  drawCell(ctx, x + colTotalW, hdrY, colCommW, pnH + modelH, {
    fill: "#9BC2E6",
    stroke: "#000000",
    text: "Comentarios (Fallas / TM)",
    font: "bold 13px Calibri, Arial, sans-serif",
  });

  // Hour rows
  let y = hdrY + pnH + modelH;
  for (const row of state.hxh.rows) {
    const blockH = subRowH * 2;
    drawCell(ctx, 0, y, colHourW, blockH, {
      fill: "#4472C4",
      stroke: "#000000",
      text: row.label,
      font: "bold 12px Calibri, Arial, sans-serif",
      color: "#ffffff",
    });

    drawCell(ctx, colHourW, y, colTypeW, subRowH, {
      fill: "#4472C4",
      stroke: "#000000",
      text: "Recibido",
      font: "bold 11px Calibri, Arial, sans-serif",
      color: "#ffffff",
      align: "left",
      paddingX: 6,
    });
    drawCell(ctx, colHourW, y + subRowH, colTypeW, subRowH, {
      fill: "#4472C4",
      stroke: "#000000",
      text: "Pass",
      font: "bold 11px Calibri, Arial, sans-serif",
      color: "#ffffff",
      align: "left",
      paddingX: 6,
    });

    let mx = colHourW + colTypeW;
    let hrRec = 0;
    let hrPass = 0;
    for (const m of HXH_MODELS) {
      const rv = Number(row.rec[m.id]) || 0;
      const pv = Number(row.pass[m.id]) || 0;
      hrRec += rv;
      hrPass += pv;

      drawCell(ctx, mx, y, colModelW, subRowH, {
        fill: "#DDEBF7",
        stroke: "#000000",
        text: rv > 0 ? rv : "",
        font: "12px Calibri, Arial, sans-serif",
      });
      drawCell(ctx, mx, y + subRowH, colModelW, subRowH, {
        fill: "#FFFFFF",
        stroke: "#000000",
        text: pv > 0 ? pv : "",
        font: "12px Calibri, Arial, sans-serif",
      });
      mx += colModelW;
    }

    drawCell(ctx, mx, y, colTotalW, subRowH, {
      fill: "#9BC2E6",
      stroke: "#000000",
      text: hrRec,
      font: "bold 12px Calibri, Arial, sans-serif",
    });
    drawCell(ctx, mx, y + subRowH, colTotalW, subRowH, {
      fill: "#9BC2E6",
      stroke: "#000000",
      text: hrPass,
      font: "bold 12px Calibri, Arial, sans-serif",
    });

    drawCell(ctx, mx + colTotalW, y, colCommW, blockH, {
      fill: "#FFFFFF",
      stroke: "#000000",
      text: row.comment || "",
      font: "12px Calibri, Arial, sans-serif",
      align: "center",
    });

    y += blockH;
  }

  // Footer Summary Rows
  const t = computeHxHTotals();
  const labelW = colHourW + colTypeW;
  const totalX = labelW + colModelW * HXH_MODELS.length;

  const drawFooterRow = (label, valuesFn, totalVal, { fill = "#FFFFFF", totalFill = "#9BC2E6", textColor = "#000000", bold = true } = {}) => {
    drawCell(ctx, 0, y, labelW, footerRowH, {
      fill: "#4472C4",
      stroke: "#000000",
      text: label,
      font: "bold 12px Calibri, Arial, sans-serif",
      color: "#ffffff",
      align: "left",
      paddingX: 8,
    });
    let fx = labelW;
    for (const m of HXH_MODELS) {
      const cellSpec = valuesFn(m);
      drawCell(ctx, fx, y, colModelW, footerRowH, {
        fill: cellSpec.fill || fill,
        stroke: "#000000",
        text: cellSpec.text,
        font: `${bold ? "bold " : ""}12px Calibri, Arial, sans-serif`,
        color: cellSpec.color || textColor,
      });
      fx += colModelW;
    }
    drawCell(ctx, totalX, y, colTotalW, footerRowH, {
      fill: totalFill,
      stroke: "#000000",
      text: totalVal,
      font: "bold 13px Calibri, Arial, sans-serif",
      color: "#000000",
    });
    drawCell(ctx, totalX + colTotalW, y, colCommW, footerRowH, {
      fill: "#FFFFFF",
      stroke: "#D9D9D9",
    });
    y += footerRowH;
  };

  drawFooterRow("Recibido", (m) => ({ text: t.recTotals[m.id] }), t.grandRec, { fill: "#FFFFFF" });
  drawFooterRow("Pass", (m) => ({ text: t.passTotals[m.id] }), t.grandPass, { fill: "#FFFFFF" });
  drawFooterRow("Plan", (m) => ({ text: state.hxh.plan[m.id] > 0 ? state.hxh.plan[m.id] : "" }), t.grandPlan || "", { fill: "#FFFFFF" });

  drawFooterRow(
    "% Cumplimiento",
    (m) => {
      const pl = Number(state.hxh.plan[m.id]) || 0;
      const pct = pl > 0 ? `${((t.passTotals[m.id] / pl) * 100).toFixed(0)}%` : "NA";
      return { text: pct, fill: "#70AD47" };
    },
    t.compliancePct !== null ? `${t.compliancePct.toFixed(1)}%` : "NA",
    { fill: "#70AD47", totalFill: "#70AD47" }
  );

  drawFooterRow(
    "Qty. Fallas en YIELD",
    (m) => {
      const f = Number(state.hxh.yieldFails[m.id]) || 0;
      return { text: f > 0 ? f : "", color: "#C00000", fill: "#DDEBF7" };
    },
    t.grandFails,
    { fill: "#DDEBF7", totalFill: "#9BC2E6" }
  );

  drawFooterRow(
    "Yield",
    (m) => {
      const p = t.passTotals[m.id];
      const f = Number(state.hxh.yieldFails[m.id]) || 0;
      const den = p + f;
      if (den === 0) return { text: "", fill: "#70AD47" };
      const yp = (p / den) * 100;
      return {
        text: `${yp.toFixed(2)}%`,
        fill: yp >= 90 ? "#70AD47" : "#FF6B6B",
      };
    },
    `${t.yieldPct.toFixed(2)}%`,
    {
      fill: "#70AD47",
      totalFill: t.yieldPct >= 90 ? "#70AD47" : "#FF6B6B",
    }
  );
}

function renderSummaryCanvas(canvas) {
  const scale = 2;
  const cols = [
    { label: "Linea", w: 72 },
    { label: "Modelo", w: 145 },
    { label: "En pruebas", w: 112 },
    { label: "Por conectar", w: 112 },
    { label: "Fallas", w: 80 },
    { label: "Desconectar", w: 112 },
    { label: "Observaciones", w: 195 },
  ];
  const pad = 12;
  const rowH = 30;
  const tableW = cols.reduce((s, c) => s + c.w, 0);
  const logicalW = tableW + pad * 2;
  const logicalH = pad * 2 + rowH * 12;

  canvas.width = logicalW * scale;
  canvas.height = logicalH * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, logicalW, logicalH);

  // Subtle Excel gridlines
  ctx.strokeStyle = "#E5E7EB";
  ctx.lineWidth = 1;
  for (let gx = pad; gx <= logicalW; gx += 80) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, logicalH);
    ctx.stroke();
  }
  for (let gy = pad; gy <= logicalH; gy += rowH) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(logicalW, gy);
    ctx.stroke();
  }

  // Header row
  let x = pad;
  let y = pad;
  for (const c of cols) {
    drawCell(ctx, x, y, c.w, rowH, {
      fill: "#9BC2E6",
      stroke: "#000000",
      text: c.label,
      font: "bold 15px Calibri, Arial, sans-serif",
      align: "left",
      paddingX: 8,
    });
    x += c.w;
  }

  // Data rows L1-L4
  let totP = 0, totPC = 0, totF = 0, totD = 0;
  y += rowH;
  for (const row of state.summary) {
    totP += Number(row.enPruebas) || 0;
    totPC += Number(row.porConectar) || 0;
    totF += Number(row.fallas) || 0;
    totD += Number(row.desconectar) || 0;

    const vals = [row.line, row.model, row.enPruebas, row.porConectar, row.fallas, row.desconectar, row.observaciones];
    x = pad;
    vals.forEach((v, idx) => {
      const isNum = idx >= 2 && idx <= 5;
      drawCell(ctx, x, y, cols[idx].w, rowH, {
        fill: "#ffffff",
        stroke: "#000000",
        text: v,
        font: "15px Calibri, Arial, sans-serif",
        align: isNum ? "right" : "left",
        paddingX: 8,
      });
      x += cols[idx].w;
    });
    y += rowH;
  }

  // Blank spacer row + Totales row
  y += rowH;
  const grandTotal = totP + totPC + totF + totD;
  const colX = (i) => pad + cols.slice(0, i).reduce((s, c) => s + c.w, 0);

  drawCell(ctx, colX(1), y, cols[1].w, rowH, { fill: "#ffffff", stroke: "#000000", text: "Totales", font: "bold 15px Calibri, Arial, sans-serif", align: "left", paddingX: 8 });
  drawCell(ctx, colX(2), y, cols[2].w, rowH, { fill: "#ffffff", stroke: "#000000", text: totP, font: "15px Calibri, Arial, sans-serif", align: "right", paddingX: 8 });
  drawCell(ctx, colX(3), y, cols[3].w, rowH, { fill: "#ffffff", stroke: "#000000", text: totPC, font: "15px Calibri, Arial, sans-serif", align: "right", paddingX: 8 });
  drawCell(ctx, colX(4), y, cols[4].w, rowH, { fill: "#ffffff", stroke: "#000000", text: totF, font: "15px Calibri, Arial, sans-serif", align: "right", paddingX: 8 });
  drawCell(ctx, colX(5), y, cols[5].w, rowH, { fill: "#ffffff", stroke: "#000000", text: totD, font: "15px Calibri, Arial, sans-serif", align: "right", paddingX: 8 });

  // Grand Total box under Desconectar
  y += rowH;
  drawCell(ctx, colX(5), y, cols[5].w, rowH, { fill: "#ffffff", stroke: "#000000", text: grandTotal, font: "bold 15px Calibri, Arial, sans-serif", align: "right", paddingX: 8 });

  // Date box (bold bordered)
  drawCell(ctx, colX(1), y + 4, cols[1].w + cols[2].w, rowH + 2, {
    fill: "#ffffff",
    stroke: "#000000",
    lineWidth: 2,
    text: formatLongSpanishDate(state.date),
    font: "bold 15px Calibri, Arial, sans-serif",
    align: "center",
  });

  // HCR block
  y += rowH * 2;
  drawCell(ctx, colX(1), y, cols[1].w, rowH, { fill: "#ffffff", stroke: "#000000", text: "HCR", font: "bold 15px Calibri, Arial, sans-serif", align: "left", paddingX: 8 });
  drawCell(ctx, colX(2), y, cols[2].w, rowH, { fill: "#ffffff", stroke: "#000000", text: "Asistencia", font: "15px Calibri, Arial, sans-serif", align: "left", paddingX: 8 });
  drawCell(ctx, colX(3), y, cols[3].w, rowH, { fill: "#ffffff", stroke: "#000000", text: "Retraso", font: "15px Calibri, Arial, sans-serif", align: "left", paddingX: 8 });
  drawCell(ctx, colX(4), y, cols[4].w, rowH, { fill: "#ffffff", stroke: "#000000", text: "Falta", font: "15px Calibri, Arial, sans-serif", align: "left", paddingX: 8 });

  y += rowH;
  drawCell(ctx, colX(1), y, cols[1].w, rowH, { fill: "#ffffff", stroke: "#000000" });
  drawCell(ctx, colX(2), y, cols[2].w, rowH, { fill: "#ffffff", stroke: "#000000", text: state.hcr.asistencia, font: "15px Calibri, Arial, sans-serif", align: "right", paddingX: 8 });
  drawCell(ctx, colX(3), y, cols[3].w, rowH, { fill: "#ffffff", stroke: "#000000", text: state.hcr.retraso, font: "15px Calibri, Arial, sans-serif", align: "right", paddingX: 8 });
  drawCell(ctx, colX(4), y, cols[4].w, rowH, { fill: "#ffffff", stroke: "#000000", text: state.hcr.falta, font: "15px Calibri, Arial, sans-serif", align: "right", paddingX: 8 });
}

// ----------------------------------------------------------------------------
// Sharing & Downloading PNGs
// ----------------------------------------------------------------------------
function canvasToFile(canvas, filename) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      resolve(new File([blob], filename, { type: "image/png" }));
    }, "image/png");
  });
}

function getCanvasMeta(key) {
  const stamp = `${state.date}_${state.shift}`;
  if (key === "map") return { canvas: document.getElementById("canvas-map"), name: `Mapa_L1_L4_${stamp}.png` };
  if (key === "hxh") return { canvas: document.getElementById("canvas-hxh"), name: `HxH_Pruebas_${stamp}.png` };
  return { canvas: document.getElementById("canvas-summary"), name: `Resumen_Lineas_${stamp}.png` };
}

async function downloadImage(key) {
  renderAllCanvases();
  const { canvas, name } = getCanvasMeta(key);
  const url = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  showToast(`Descargada: ${name}`);
}

async function shareImages(keys) {
  renderAllCanvases();
  const files = [];
  for (const k of keys) {
    const { canvas, name } = getCanvasMeta(k);
    files.push(await canvasToFile(canvas, name));
  }

  if (navigator.canShare && navigator.canShare({ files })) {
    try {
      await navigator.share({
        title: `Status Pruebas ${state.shift}`,
        text: `Status Pruebas ${state.shift} (${state.date})`,
        files,
      });
      return;
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
  }

  // Fallback: download each PNG
  for (const k of keys) {
    await downloadImage(k);
  }
  showToast("Imágenes descargadas (ábrelas desde WhatsApp)");
}

// ----------------------------------------------------------------------------
// Dialogs & Interactions
// ----------------------------------------------------------------------------
function openStationDialog(lineId, slotIdx) {
  editingSlot = { lineId, slotIdx };
  const slot = state.stations[lineId][slotIdx];
  const dlg = document.getElementById("station-dialog");
  document.getElementById("station-dialog-title").textContent = `Estación ${lineId} – ${slot.station}`;
  document.getElementById("dlg-model").value = slot.model;
  document.getElementById("dlg-status").value = slot.status;
  document.getElementById("dlg-serial").value = slot.serial || "";
  document.getElementById("dlg-note").value = slot.note || "";
  document.getElementById("dlg-pinned").checked = Boolean(slot.pinned);
  dlg.showModal();
}

function selectTab(tabId) {
  const tabs = document.querySelectorAll('[role="tab"]');
  tabs.forEach((t) => {
    const active = t.id === tabId;
    t.setAttribute("aria-selected", String(active));
    const panel = document.getElementById(t.dataset.panel);
    if (panel) panel.hidden = !active;
    if (active) {
      t.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  });
  if (tabId === "tab-exportar") {
    renderAllCanvases();
  }
}

function showDeltaBanner() {
  const box = document.getElementById("delta-banner");
  if (!pendingDelta) {
    box.hidden = true;
    return;
  }
  const sumVals = (obj) => Object.values(obj).reduce((a, b) => a + b, 0);
  const nRec = sumVals(pendingDelta.newRec);
  const nPass = sumVals(pendingDelta.newPass);
  const nFail = sumVals(pendingDelta.newFail);

  box.hidden = false;
  box.innerHTML = `
    <div><strong>Cambios detectados vs. lectura anterior:</strong> +${nRec} nuevos, +${nPass} a desconexión, +${nFail} fallas.</div>
    <button type="button" class="btn-chip" id="btn-apply-delta">Sumar a hora actual de HxH (${state.hxh.rows[state.activeHourIndex].label})</button>
  `;
  document.getElementById("btn-apply-delta").addEventListener("click", () => {
    const row = state.hxh.rows[state.activeHourIndex];
    for (const [mId, c] of Object.entries(pendingDelta.newRec)) {
      row.rec[mId] = (row.rec[mId] || 0) + c;
    }
    for (const [mId, c] of Object.entries(pendingDelta.newPass)) {
      row.pass[mId] = (row.pass[mId] || 0) + c;
    }
    for (const [mId, c] of Object.entries(pendingDelta.newFail)) {
      state.hxh.yieldFails[mId] = (state.hxh.yieldFails[mId] || 0) + c;
    }
    pendingDelta = null;
    box.hidden = true;
    saveState(true);
    renderHxH();
    renderAllCanvases();
    showToast(`Sumado a ${row.label} en HxH`);
  });
}

function handleParse(goToImages) {
  const text = document.getElementById("wa-input").value;
  state.rawText = text;
  const entries = parseWhatsAppStatus(text, state.options);
  const fb = document.getElementById("parse-feedback");

  if (entries.length === 0) {
    fb.hidden = false;
    fb.textContent = "No encontré seriales reconocidos. Revisa que el mensaje incluya L1–L4 y los seriales (ej. GFLFLG..., SZFFLG..., SXTFLG...).";
    return;
  }

  const { placed, overflow } = applyParsedEntries(entries);
  const occupiedCount = entries.filter((e) => e.status !== "disponible").length;
  saveState(true);
  renderAll();

  fb.hidden = false;
  fb.textContent =
    overflow.length > 0
      ? `Listo: ${occupiedCount} unidades leídas (${placed} estaciones actualizadas, ${overflow.length} extra sumadas al Resumen).`
      : `Listo: ${occupiedCount} unidades procesadas y acomodadas en Mapa L1–L4 + Resumen.`;

  showDeltaBanner();
  showToast(`${occupiedCount} unidades actualizadas`);

  if (goToImages) {
    selectTab("tab-exportar");
  }
}

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------
function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(s) {
  return escapeHtml(s).replace(/'/g, "&#39;");
}

function formatShortDate(iso) {
  const [y, m, d] = (iso || todayISO()).split("-");
  return `${d}/${m}/${y}`;
}

function formatLongSpanishDate(iso) {
  const [y, m, d] = (iso || todayISO()).split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const days = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  return `${days[dt.getDay()]} ${d} de ${months[m - 1]} de ${y}`;
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2400);
}

// Safari light-dismiss fallback for <dialog closedby="any">
function setupDialogLightDismissFallback() {
  if ("closedBy" in HTMLDialogElement.prototype) return;
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener("pointerdown", (e) => {
      pressedOutside = outside(e, dialog);
    });
    dialog.addEventListener("pointerup", (e) => {
      if (pressedOutside && outside(e, dialog)) dialog.close();
    });
  }
}

// ----------------------------------------------------------------------------
// Event Wiring & Bootstrap
// ----------------------------------------------------------------------------
function init() {
  setupDialogLightDismissFallback();

  // Tabs
  document.querySelectorAll('[role="tab"]').forEach((tab) => {
    tab.addEventListener("click", () => selectTab(tab.id));
  });

  // Shift switcher
  document.getElementById("shift-select").addEventListener("change", (e) => {
    const newShift = e.target.value;
    state.shift = newShift;
    syncShiftRows(state.hxh, newShift);
    state.activeHourIndex = Math.min(state.activeHourIndex, state.hxh.rows.length - 1);
    saveState(true);
    renderAll();
    showToast(`Cambiado a turno ${newShift}`);
  });

  // Paste & Parse buttons
  document.getElementById("btn-paste-clipboard").addEventListener("click", async () => {
    try {
      const txt = await navigator.clipboard.readText();
      if (txt) {
        document.getElementById("wa-input").value = txt;
        state.rawText = txt;
        showToast("Mensaje pegado");
      }
    } catch {
      document.getElementById("wa-input").focus();
      showToast("Mantén presionado el cuadro y elige Pegar");
    }
  });

  document.getElementById("btn-load-sample").addEventListener("click", () => {
    document.getElementById("wa-input").value = SAMPLE_WHATSAPP;
    state.rawText = SAMPLE_WHATSAPP;
    showToast("Ejemplo cargado");
  });

  document.getElementById("btn-clear-input").addEventListener("click", () => {
    document.getElementById("wa-input").value = "";
    state.rawText = "";
    saveState();
  });

  document.getElementById("btn-parse-go").addEventListener("click", () => handleParse(true));
  document.getElementById("btn-parse-only").addEventListener("click", () => handleParse(false));

  // Options
  document.getElementById("opt-keep-pinned").addEventListener("change", (e) => {
    state.options.keepPinned = e.target.checked;
    saveState();
  });
  document.getElementById("opt-pwtest-running").addEventListener("change", (e) => {
    state.options.pwtestRunning = e.target.checked;
    saveState();
  });
  document.getElementById("opt-map-details").addEventListener("change", (e) => {
    state.options.mapDetails = e.target.checked;
    saveState();
    renderMapCanvas(document.getElementById("canvas-map"));
  });

  // HCR inputs
  ["asistencia", "retraso", "falta"].forEach((k) => {
    document.getElementById(`hcr-${k}`).addEventListener("input", (e) => {
      state.hcr[k] = Math.max(0, parseInt(e.target.value || "0", 10));
      saveState(true);
      renderSummaryCanvas(document.getElementById("canvas-summary"));
      renderHxHCanvas(document.getElementById("canvas-hxh"));
    });
  });

  // Map clear button
  document.getElementById("btn-map-clear").addEventListener("click", () => {
    state.stations = createEmptyStations();
    recomputeSummaryFromStations();
    saveState(true);
    renderAll();
    showToast("Mapa reiniciado");
  });

  // Station dialog close/save
  const stationDlg = document.getElementById("station-dialog");
  document.getElementById("dlg-model").addEventListener("change", (e) => {
    const val = e.target.value;
    const stSelect = document.getElementById("dlg-status");
    if (val === "Disponible") stSelect.value = "disponible";
    else if (val === "Golden" || val === "Ghostfish Pilot") {
      stSelect.value = "fija";
      document.getElementById("dlg-pinned").checked = true;
    } else if (stSelect.value === "disponible") {
      stSelect.value = "en_pruebas";
    }
  });

  stationDlg.addEventListener("close", () => {
    const action = stationDlg.returnValue;
    stationDlg.returnValue = "";
    if (action !== "save" || !editingSlot) return;

    const { lineId, slotIdx } = editingSlot;
    const model = document.getElementById("dlg-model").value;
    const status = model === "Disponible" ? "disponible" : document.getElementById("dlg-status").value;
    state.stations[lineId][slotIdx] = {
      station: `E${slotIdx + 1}`,
      model,
      status,
      serial: model === "Disponible" ? "" : document.getElementById("dlg-serial").value.trim(),
      note: model === "Disponible" ? "" : document.getElementById("dlg-note").value.trim(),
      pinned: model === "Disponible" ? false : document.getElementById("dlg-pinned").checked,
    };

    recomputeSummaryFromStations();
    saveState(true);
    renderAll();
    showToast(`${lineId}–E${slotIdx + 1} actualizada`);
  });

  // HxH comment & quick chips
  document.getElementById("hour-comment").addEventListener("input", (e) => {
    state.hxh.rows[state.activeHourIndex].comment = e.target.value;
    saveState(true);
    renderHxHCanvas(document.getElementById("canvas-hxh"));
  });

  document.querySelectorAll(".quick-comments button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const txt = btn.dataset.comment;
      document.getElementById("hour-comment").value = txt;
      state.hxh.rows[state.activeHourIndex].comment = txt;
      saveState(true);
      renderHxHCanvas(document.getElementById("canvas-hxh"));
    });
  });

  // Export & Share buttons
  document.getElementById("btn-refresh-images").addEventListener("click", () => {
    renderAllCanvases();
    showToast("Imágenes actualizadas");
  });

  document.getElementById("btn-share-all").addEventListener("click", () => shareImages(["map", "hxh"]));
  document.getElementById("btn-share-three").addEventListener("click", () => shareImages(["map", "hxh", "summary"]));

  document.querySelectorAll(".btn-share-one").forEach((b) => {
    b.addEventListener("click", () => shareImages([b.dataset.img]));
  });
  document.querySelectorAll(".btn-dl-one").forEach((b) => {
    b.addEventListener("click", () => downloadImage(b.dataset.img));
  });

  const shareNote = document.getElementById("share-support-note");
  shareNote.textContent = navigator.canShare
    ? "En tu celular, 'Compartir' abre directo el menú para enviar a WhatsApp."
    : "Tu navegador descargará los PNG directamente a tu galería/descargas.";

  // Settings dialog
  const settingsDlg = document.getElementById("settings-dialog");
  document.getElementById("btn-reset-menu").addEventListener("click", () => settingsDlg.showModal());

  document.getElementById("dlg-date").addEventListener("change", (e) => {
    if (e.target.value) {
      state.date = e.target.value;
      saveState(true);
      renderAll();
    }
  });

  document.getElementById("btn-backup-server").addEventListener("click", () => pushStateToServer(true));

  document.getElementById("btn-export-json").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `respaldo_status_${state.date}_${state.shift}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById("btn-reset-hxh").addEventListener("click", () => {
    state.hxh = createEmptyHxH(state.shift);
    state.activeHourIndex = 0;
    state.lastSnapshot = {};
    saveState(true);
    renderAll();
    settingsDlg.close();
    showToast("HxH reiniciado para nuevo turno");
  });

  document.getElementById("btn-reset-all").addEventListener("click", () => {
    state = createDefaultState();
    saveState(true);
    renderAll();
    settingsDlg.close();
    showToast("Todo reiniciado");
  });

  renderAll();
  tryLoadFromServer();
}

document.addEventListener("DOMContentLoaded", init);
