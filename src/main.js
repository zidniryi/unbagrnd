import { findUpdate } from "./update.js";
import { matchShortcut, shortcutList } from "./shortcuts.js";
// This project has no bundler (see README / tauri.conf.json `app.withGlobalTauri`),
// so the Tauri JS APIs are read off the `window.__TAURI__` global injected at
// runtime rather than imported as ES modules (bare specifiers like
// "@tauri-apps/api/core" don't resolve without a bundler).
const { invoke } = window.__TAURI__.core;
const { listen } = window.__TAURI__.event;
const { getCurrentWebview } = window.__TAURI__.webview;
const { ask, open, save } = window.__TAURI__.dialog;
const { revealItemInDir } = window.__TAURI__.opener;
const { getVersion } = window.__TAURI__.app;
const { getCurrentWindow } = window.__TAURI__.window;

import {
  LANGUAGES,
  applyTranslations,
  bindText,
  hasKey,
  loadCatalogs,
  localizeError,
  resolveLanguage,
  setLanguage,
  t,
} from "./i18n.js";

const imageFilters = () => [
  { name: t("common.images"), extensions: ["png", "jpg", "jpeg", "webp", "bmp", "tiff", "tif", "gif"] },
];

// Models at or above this size get a confirmation dialog before downloading.
const LARGE_MODEL_THRESHOLD = 100 * 1024 * 1024;

// Android has no folder-picker: `tauri-plugin-dialog`'s `open({ directory:
// true })` always rejects there (`FolderPickerNotImplemented` - there's no
// Storage Access Framework tree-picker wired up), and scoped storage means
// an arbitrary chosen folder usually isn't even writable via a plain path
// anyway. Exports already auto-publish to the Gallery on Android
// regardless (see the Rust `publish_to_gallery` export path), so the
// custom-output-folder UI is simply hidden there instead of silently
// failing when tapped.
const IS_ANDROID = /Android/i.test(navigator.userAgent);
const IS_MAC = /Mac/i.test(navigator.platform || navigator.userAgent);

const $ = (id) => document.getElementById(id);

// ---- Shared elements ----
const statusLine = $("status-line");
const resourceUsageEl = $("resource-usage");
const outputDirDisplay = $("output-dir-display");
const clearOutputDirBtn = $("clear-output-dir-btn");

// ---- Model bar ----
const modelSelect = $("model-select");
const modelBadge = $("model-badge");
const modelDownloadBtn = $("model-download-btn");
const modelDownloadProgress = $("model-download-progress");
const modelProgressFill = $("model-progress-fill");
const modelProgressLabel = $("model-progress-label");
const modelDesc = $("model-desc");

// ---- Settings modal ----
const settingsBtn = $("settings-btn");
const settingsOverlay = $("settings-overlay");
const settingsCloseBtn = $("settings-close-btn");
const themeSelect = $("theme-select");
const languageSelect = $("language-select");
const exportFormatSelect = $("export-format-select");
const settingsModelList = $("settings-model-list");
const clearAllModelsBtn = $("clear-all-models-btn");

// ---- Tabs ----
const tabSingle = $("tab-single");
const tabBatch = $("tab-batch");
const panelSingle = $("panel-single");
const panelBatch = $("panel-batch");

// ---- Single mode ----
const singleDropzone = $("single-dropzone");
const singlePickBtn = $("single-pick-btn");
const singleLoading = $("single-loading");
const singleLoadingText = $("single-loading-text");
const singleProgressFill = $("single-progress-fill");
const singleProgressLabel = $("single-progress-label");
const singleResult = $("single-result");
const previewBefore = $("preview-before");
const previewAfter = $("preview-after");
const singleOutputPathEl = $("single-output-path");
const singleRevealBtn = $("single-reveal-btn");
const singleResetBtn = $("single-reset-btn");
const singleEditBgBtn = $("single-edit-bg-btn");
const singleRefineBtn = $("single-refine-btn");
const singleMaskBtn = $("single-mask-btn");
const upscaleBtn = $("upscale-btn");
const upscaleSource = $("upscale-source");
const upscaleScale = $("upscale-scale");
const upscaleProgress = $("upscale-progress");
const singleCopyBtn = $("single-copy-btn");
const singlePasteBtn = $("single-paste-btn");
const singlePasteHint = $("single-paste-hint");
const previewViewToggle = $("preview-view-toggle");
const previewGrid = $("preview-grid");
const previewCompare = $("preview-compare");
const compareFrame = $("compare-frame");
const compareBefore = $("compare-before");
const compareAfter = $("compare-after");
const compareRange = $("compare-range");

// ---- Refine editor ----
const refineOverlay = $("refine-editor-overlay");
const refineCanvas = $("refine-canvas");
const refineLoading = $("refine-loading");
const refineDoneBtn = $("refine-done-btn");
const refineDownloadBtn = $("refine-download-btn");
const refineUndoBtn = $("refine-undo-btn");
const refineRedoBtn = $("refine-redo-btn");
const refineModeRow = $("refine-mode-row");
const refineModeHint = $("refine-mode-hint");
const refineBrushSizeInput = $("refine-brush-size");
const refineBrushSizeLabel = $("refine-brush-size-label");
const refineRestoreToGroup = $("refine-restore-to-group");
const refineRestoreRow = $("refine-restore-row");
const refineRestoreOriginalThumb = $("refine-restore-original-thumb");
const refineRestoreStartThumb = $("refine-restore-start-thumb");
const refineClearBtn = $("refine-clear-btn");
const refineApplyBtn = $("refine-apply-btn");
const refineMaskBtn = $("refine-mask-btn");
const edgeHint = $("edge-hint");
const edgeShiftInput = $("edge-shift");
const edgeSmoothInput = $("edge-smooth");
const edgeFeatherInput = $("edge-feather");
const edgeShiftLabel = $("edge-shift-label");
const edgeSmoothLabel = $("edge-smooth-label");
const edgeFeatherLabel = $("edge-feather-label");
const edgeResetBtn = $("edge-reset-btn");
const edgeApplyBtn = $("edge-apply-btn");

// ---- Background editor ----
const bgEditorOverlay = $("background-editor-overlay");
const bgEditorPreview = $("bg-editor-preview");
const bgEditorLoading = $("bg-editor-loading");
const bgEditorDoneBtn = $("bg-editor-done-btn");
const bgEditorDownloadBtn = $("bg-editor-download-btn");
const bgEditorCopyBtn = $("bg-editor-copy-btn");
const bgSwatchesId = $("bg-swatches-id");
const bgSwatchesGradient = $("bg-swatches-gradient");
const bgPictureBtn = $("bg-picture-btn");
const bgGradientControls = $("bg-gradient-controls");
const bgGradientFromInput = $("bg-gradient-from");
const bgGradientToInput = $("bg-gradient-to");
const bgGradientAngleInput = $("bg-gradient-angle");
const bgGradientAngleLabel = $("bg-gradient-angle-label");
const bgSizeSelect = $("bg-size-select");
const bgSizeHint = $("bg-size-hint");
const bgCropEnable = $("bg-crop-enable");
const bgPaddingInput = $("bg-padding");
const bgPaddingLabel = $("bg-padding-label");
const bgSwatchesBasic = $("bg-swatches-basic");
const bgSwatchesPastel = $("bg-swatches-pastel");
const bgSwatchesNeutral = $("bg-swatches-neutral");
const bgSwatchesImageGroup = $("bg-swatches-image-group");
const bgSwatchesImage = $("bg-swatches-image");
const bgShadowEnable = $("bg-shadow-enable");
const bgShadowControls = $("bg-shadow-controls");
const bgShadowPresetsEl = $("bg-shadow-presets");
const bgShadowCustomControls = $("bg-shadow-custom-controls");
const bgShadowAngleInput = $("bg-shadow-angle");
const bgShadowDistanceInput = $("bg-shadow-distance");
const bgShadowOpacityInput = $("bg-shadow-opacity");
const bgShadowOpacityLabel = $("bg-shadow-opacity-label");

// ---- Batch mode ----
const batchOptionsEl = $("batch-options");
const batchSwatchesEl = $("batch-swatches");
const batchShadowEnable = $("batch-shadow-enable");
const batchShadowControls = $("batch-shadow-controls");
const batchShadowPresetsEl = $("batch-shadow-presets");
const batchShadowOpacityInput = $("batch-shadow-opacity");
const batchShadowOpacityLabel = $("batch-shadow-opacity-label");
const batchNameTemplateInput = $("batch-name-template");
const batchSizeSelect = $("batch-size-select");
const batchPaddingRow = $("batch-padding-row");
const batchPaddingInput = $("batch-padding");
const batchPaddingLabel = $("batch-padding-label");
const batchDropzone = $("batch-dropzone");
const batchPickFilesBtn = $("batch-pick-files-btn");
const batchPickFolderBtn = $("batch-pick-folder-btn");
const batchResult = $("batch-result");
const batchProgressFill = $("batch-progress-fill");
const batchProgressLabel = $("batch-progress-label");
const batchFileList = $("batch-file-list");
const batchRevealBtn = $("batch-reveal-btn");
const batchResetBtn = $("batch-reset-btn");
const batchCancelBtn = $("batch-cancel-btn");
const batchRetryBtn = $("batch-retry-btn");
const batchZipBtn = $("batch-zip-btn");
const batchSummaryEl = $("batch-summary");
const chooseOutputDirBtn = $("choose-output-dir-btn");

// ---- App state ----
let outputDir = null; // null = default: same folder as each source image
let models = []; // ModelInfo[] from the backend
let selectedModelKey = null;
let exportFormat = "png"; // "png" | "webp" | "svg"
const activeProgress = {}; // key -> { downloaded, total } for in-flight downloads
const downloadPromises = new Map(); // key -> in-flight download promise (dedupe)
let lastSingleOutputPath = null;
let lastBatchOutputDir = null;
let busy = false;

// Background editor state (single-image mode only).
let bgBackgroundHex = null; // null = transparent (or a gradient is set)
let bgUsePicture = false; // takes precedence over the color and gradient
let bgGradient = null; // { from, to, angleDeg } | null; takes precedence over bgBackgroundHex
let bgSizeKey = "original"; // key into SIZE_PRESETS
let bgCropToSubject = false;
let bgPaddingPct = 0; // 0-50, % of the subject's longer side
let bgShadowEnabled = false;
let bgShadowPreset = "natural"; // "natural" | "overhead" | "left" | "right" | "custom"
let bgShadowOpacity = 50;
let bgShadowAngle = 0;
let bgShadowDistance = 8;
let bgPreviewDebounceTimer = null;
let bgPreviewRequestId = 0;

// Pristine snapshots of the current single-image session, captured once
// right after processing and never overwritten by later edits — these are
// the refine panel's "Original" (raw source photo) and "Start" (the
// model's own cutout) restore targets.
let sessionOriginalDataUrl = null;
let sessionStartDataUrl = null;

// Refine editor state (single-image mode only).
let refineMode = "erase"; // "erase" | "restore"
let refineRestoreTo = "original"; // "original" | "start"
let refineBrushPercent = 10; // 1-40, % of the image's longer side
let refineStrokes = []; // uncommitted strokes since the last apply/clear
let refineStrokesUndone = []; // uncommitted strokes taken back by undo, for redo
let refineCurrentStroke = null; // in-progress stroke while the pointer is down
let refineUndoDepth = 0; // mirrors the backend's undo stack size
let refineRedoDepth = 0; // mirrors the backend's redo stack size
let refineBaseImg = null; // last committed/previewed result, backs the canvas
let refineOriginalImg = null; // preloaded "Original" source, for the local live-paint proxy
let refineStartImg = null; // preloaded "Start" source, for the local live-paint proxy
let refineSourceImg = null; // whichever of the above matches refineRestoreTo
let refinePointerDown = false;
let refineLastPoint = null;
let refinePreviewDebounceTimer = null;
let refinePreviewRequestId = 0;
let refineLocked = false; // true while an apply/undo/redo request is in flight
// Edge sliders, in the sliders' own integer units (each is 0.1% of the
// image's longer side - see `currentEdgeSpec`). Non-zero means an edge
// adjustment is previewed on the canvas but not yet applied.
let edgeShift = 0; // -20..20
let edgeSmooth = 0; // 0..10
let edgeFeather = 0; // 0..20
let edgePreviewDebounceTimer = null;
let edgePreviewRequestId = 0;

// Batch mode: what the results list currently on screen is showing.
// `entries[i]` is the i-th file of the batch (its position is also the
// `index` the backend reports progress with); `options` and `outputDir` are
// captured when the run starts so a retry produces consistent output.
let batch = null; // { entries, options, outputDir } | null
let batchBackgroundHex = null; // null = keep transparent
let batchGradient = null; // { from, to, angleDeg } | null
let batchShadowPreset = "natural";

/** Shows `key` (from the locale files) in the status line; it follows language changes. */
function setStatus(key, params = {}) {
  bindText(statusLine, () => t(key, params));
}

/** `key` with the backend error `err` as its `{error}` part. */
function setStatusError(key, err) {
  bindText(statusLine, () => t(key, { error: localizeError(err) }));
}

/** Reports a failure. */
function fail(err) {
  setStatusError("status.failed", err);
  // The status line sits at the bottom of the page - off-screen on a phone
  // and hidden under the editors - so a failure is also raised as a toast.
  showToast(statusLine.textContent, { kind: "error" });
}

// ---------------------------------------------------------------------
// Toasts
// ---------------------------------------------------------------------

const toastRegion = $("toast-region");
const TOAST_LIMIT = 3;
const TOAST_MS = { success: 4500, warning: 6500, error: 7000 };

function dismissToast(el) {
  clearTimeout(el._timer);
  if (el.classList.contains("is-leaving")) return;
  el.classList.add("is-leaving");
  setTimeout(() => el.remove(), 180);
}

function armToast(el, duration) {
  clearTimeout(el._timer);
  el._timer = setTimeout(() => dismissToast(el), duration);
}

/**
 * Shows a short-lived confirmation. `kind` is "success" | "warning" |
 * "error". With `actionLabel` + `onAction` a button is added (e.g. "Show").
 * An identical toast that's still up just has its timer refreshed, so a
 * burst of the same error doesn't stack up.
 */
function showToast(message, { kind = "success", actionLabel = null, onAction = null, duration = null } = {}) {
  if (!toastRegion) return;
  const ms = duration ?? TOAST_MS[kind] ?? TOAST_MS.success;

  for (const existing of toastRegion.children) {
    if (existing.dataset.message === message && existing.dataset.kind === kind) {
      existing.classList.remove("is-leaving");
      existing._ms = ms;
      armToast(existing, ms);
      return;
    }
  }

  const el = document.createElement("div");
  el.className = `toast toast--${kind}`;
  el.dataset.message = message;
  el.dataset.kind = kind;
  el.setAttribute("role", kind === "error" ? "alert" : "status");
  el._ms = ms;

  const text = document.createElement("span");
  text.className = "toast__text";
  text.textContent = message;
  el.appendChild(text);

  // `data-keep-enabled`: setBusy() disables every button while work runs,
  // but a toast's own controls should stay usable.
  if (actionLabel && onAction) {
    const action = document.createElement("button");
    action.type = "button";
    action.className = "toast__action";
    action.textContent = actionLabel;
    action.setAttribute("data-keep-enabled", "");
    action.addEventListener("click", () => {
      dismissToast(el);
      onAction();
    });
    el.appendChild(action);
  }

  const close = document.createElement("button");
  close.type = "button";
  close.className = "toast__close";
  close.textContent = "✕";
  close.setAttribute("aria-label", t("common.dismiss"));
  close.setAttribute("data-keep-enabled", "");
  close.addEventListener("click", () => dismissToast(el));
  el.appendChild(close);

  // Hovering pauses the countdown so there's time to reach the button.
  el.addEventListener("mouseenter", () => clearTimeout(el._timer));
  el.addEventListener("mouseleave", () => armToast(el, el._ms));

  toastRegion.appendChild(el);
  while (toastRegion.children.length > TOAST_LIMIT) {
    toastRegion.firstElementChild.remove();
  }
  armToast(el, ms);
}

/** Last path segment, for showing a file name instead of a long path. */
function baseName(path) {
  return String(path).split(/[/\\]/).pop() || String(path);
}

/** Reveals `path` in the file manager (or opens it in the Gallery on Android, where that's unsupported). */
function revealSavedFile(path) {
  if (!path) return;
  revealItemInDir(path).catch(() => {
    invoke("reveal_last_export_in_gallery").catch(fail);
  });
}

/** "Saved" toast with a Show action for a file the app just wrote. */
function toastSaved(label, path) {
  showToast(`${label} - ${baseName(path)}`, {
    actionLabel: t("common.show"),
    onAction: () => revealSavedFile(path),
  });
}

function setBusy(isBusy) {
  busy = isBusy;
  for (const btn of document.querySelectorAll("button")) {
    // Controls that must stay usable while work is running (batch Cancel).
    if (btn.hasAttribute("data-keep-enabled")) continue;
    btn.disabled = isBusy;
  }
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return "";
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

function findModel(key) {
  return models.find((m) => m.key === key);
}

/** Translated model name/description, falling back to the backend's English. */
function modelName(m) {
  const key = `model.${m.key}.name`;
  return hasKey(key) ? t(key) : m.displayName;
}

function modelDescription(m) {
  const key = `model.${m.key}.description`;
  return hasKey(key) ? t(key) : m.description;
}

// ---------------------------------------------------------------------
// Models: list, select, download, clear
// ---------------------------------------------------------------------

async function refreshModelsList() {
  models = await invoke("list_models");
  populateModelSelect();
  renderModelBar();
  if (!settingsOverlay.hidden) renderSettingsModelList();
}

function populateModelSelect() {
  modelSelect.innerHTML = "";
  for (const m of models) {
    const opt = document.createElement("option");
    opt.value = m.key;
    opt.textContent = m.downloaded ? modelName(m) : `${modelName(m)} (${formatBytes(m.sizeBytes)})`;
    modelSelect.appendChild(opt);
  }
  if (selectedModelKey) modelSelect.value = selectedModelKey;
}

function renderModelBar() {
  const info = findModel(selectedModelKey);
  if (!info) return;
  modelDesc.textContent = modelDescription(info);

  const progress = activeProgress[selectedModelKey];
  if (progress) {
    modelDownloadBtn.hidden = true;
    modelDownloadProgress.hidden = false;
    const pct = progress.total > 0 ? Math.min(100, (progress.downloaded / progress.total) * 100) : 0;
    modelProgressFill.style.width = `${pct}%`;
    modelProgressLabel.textContent = `${formatBytes(progress.downloaded)} / ${formatBytes(progress.total)}`;
    modelBadge.textContent = t("model.downloading");
    modelBadge.className = "model-badge badge-warn";
    return;
  }

  modelDownloadProgress.hidden = true;
  if (info.downloaded) {
    modelDownloadBtn.hidden = true;
    modelBadge.textContent = t("model.ready");
    modelBadge.className = "model-badge badge-ready";
  } else {
    modelDownloadBtn.hidden = false;
    modelBadge.textContent = t("model.notDownloaded", { size: formatBytes(info.sizeBytes) });
    modelBadge.className = "model-badge badge-warn";
  }
}

function renderSettingsModelList() {
  settingsModelList.innerHTML = "";
  for (const m of models) {
    const li = document.createElement("li");
    li.className = "settings-model-row";
    const isSelected = m.key === selectedModelKey;
    const progress = activeProgress[m.key];

    const info = document.createElement("div");
    info.className = "settings-model-info";

    const nameEl = document.createElement("div");
    nameEl.className = "settings-model-name";
    nameEl.textContent = modelName(m);
    if (isSelected) {
      const badge = document.createElement("span");
      badge.className = "model-current-badge";
      badge.textContent = t("model.current");
      nameEl.appendChild(badge);
    }
    info.appendChild(nameEl);

    const descEl = document.createElement("div");
    descEl.className = "settings-model-desc";
    descEl.textContent = modelDescription(m);
    info.appendChild(descEl);

    const metaEl = document.createElement("div");
    metaEl.className = "settings-model-meta";
    metaEl.textContent = `${formatBytes(m.sizeBytes)}${m.downloaded ? ` · ${t("model.downloaded")}` : ""}`;
    info.appendChild(metaEl);

    li.appendChild(info);

    const actions = document.createElement("div");
    actions.className = "settings-model-actions";

    if (progress) {
      const pct = progress.total > 0 ? Math.min(100, (progress.downloaded / progress.total) * 100) : 0;
      const bar = document.createElement("div");
      bar.className = "settings-model-progress";
      const track = document.createElement("div");
      track.className = "progress-track";
      const fill = document.createElement("div");
      fill.className = "progress-fill";
      fill.style.width = `${pct}%`;
      track.appendChild(fill);
      const label = document.createElement("span");
      label.textContent = `${formatBytes(progress.downloaded)} / ${formatBytes(progress.total)}`;
      bar.append(track, label);
      actions.appendChild(bar);
    } else {
      if (!isSelected) {
        const useBtn = document.createElement("button");
        useBtn.className = "btn btn-secondary btn-sm";
        useBtn.type = "button";
        useBtn.textContent = t("model.use");
        useBtn.addEventListener("click", () => selectModel(m.key));
        actions.appendChild(useBtn);
      }
      if (m.downloaded) {
        const clearBtn = document.createElement("button");
        clearBtn.className = "btn btn-link";
        clearBtn.type = "button";
        clearBtn.textContent = t("common.clear");
        if (isSelected) {
          clearBtn.disabled = true;
          clearBtn.title = t("model.clearInUse");
        }
        clearBtn.addEventListener("click", () => clearOneModel(m.key));
        actions.appendChild(clearBtn);
      } else {
        const dlBtn = document.createElement("button");
        dlBtn.className = "btn btn-primary btn-sm";
        dlBtn.type = "button";
        dlBtn.textContent = t("common.download");
        dlBtn.addEventListener("click", () => downloadOneModel(m.key));
        actions.appendChild(dlBtn);
      }
    }

    li.appendChild(actions);
    settingsModelList.appendChild(li);
  }
}

/** Downloads `key`, deduping concurrent callers onto the same in-flight request. */
function downloadModelWithProgress(key) {
  if (downloadPromises.has(key)) return downloadPromises.get(key);
  const promise = (async () => {
    activeProgress[key] = { downloaded: 0, total: 0 };
    renderModelBar();
    renderSettingsModelList();
    try {
      const info = await invoke("download_model", { key });
      const idx = models.findIndex((m) => m.key === key);
      if (idx >= 0) models[idx] = info;
      showToast(t("model.downloadedToast", { name: modelName(info) }));
      return info;
    } finally {
      delete activeProgress[key];
      downloadPromises.delete(key);
      renderModelBar();
      renderSettingsModelList();
    }
  })();
  downloadPromises.set(key, promise);
  return promise;
}

/** Ensures `key` is downloaded, asking for confirmation first if it's large. */
async function ensureModelReady(key) {
  const info = findModel(key);
  if (info?.downloaded) return info;
  if (info && info.sizeBytes >= LARGE_MODEL_THRESHOLD) {
    const proceed = await ask(
      t("model.confirmMessage", { name: modelName(info), size: formatBytes(info.sizeBytes) }),
      { title: t("model.confirmTitle"), kind: "info", okLabel: t("settings.yes"), cancelLabel: t("settings.no") },
    );
    if (!proceed) throw new Error(t("model.downloadCancelled"));
  }
  return downloadModelWithProgress(key);
}

async function selectModel(key) {
  const previous = selectedModelKey;
  selectedModelKey = key;
  populateModelSelect();
  renderModelBar();
  renderSettingsModelList();
  try {
    await ensureModelReady(key);
    await invoke("set_selected_model", { key });
  } catch (err) {
    selectedModelKey = previous;
    populateModelSelect();
    renderModelBar();
    renderSettingsModelList();
    fail(err);
    return;
  }
  await refreshModelsList();
  setStatus("common.ready");
}

async function downloadOneModel(key) {
  try {
    await ensureModelReady(key);
    await refreshModelsList();
  } catch (err) {
    fail(err);
  }
}

async function clearOneModel(key) {
  try {
    await invoke("clear_model", { key });
    await refreshModelsList();
  } catch (err) {
    fail(err);
  }
}

modelSelect.addEventListener("change", () => {
  selectModel(modelSelect.value).catch(() => {});
});

modelDownloadBtn.addEventListener("click", async () => {
  try {
    await ensureModelReady(selectedModelKey);
    await refreshModelsList();
    setStatus("common.ready");
  } catch (err) {
    fail(err);
  }
});

clearAllModelsBtn.addEventListener("click", async () => {
  const proceed = await ask(
    t("settings.clearAllMessage"),
    { title: t("settings.clearAllTitle"), kind: "warning", okLabel: t("settings.yes"), cancelLabel: t("settings.no") },
  );
  if (!proceed) return;
  try {
    await invoke("clear_all_models");
    await refreshModelsList();
    setStatus("status.modelsCleared");
  } catch (err) {
    fail(err);
  }
});

// ---------------------------------------------------------------------
// Language
// ---------------------------------------------------------------------

let languagePreference = "auto"; // "auto" or a code from LANGUAGES

for (const { code, label } of LANGUAGES) {
  const option = document.createElement("option");
  option.value = code;
  option.textContent = label;
  languageSelect.appendChild(option);
}

/** Switches to `preference` and redraws everything on screen that has text. */
function applyLanguage(preference) {
  languagePreference = preference;
  languageSelect.value = preference;
  setLanguage(resolveLanguage(preference, navigator.languages ?? [navigator.language]));
  applyTranslations();
  refreshOutputDirDisplay();
  populateSizeSelect(bgSizeSelect);
  populateSizeSelect(batchSizeSelect);
  if (models.length > 0) {
    populateModelSelect();
    renderModelBar();
    renderSettingsModelList();
  }
  const title = t("app.windowTitle");
  document.title = title;
  if (!IS_ANDROID) getCurrentWindow().setTitle(title).catch(() => {});
}

languageSelect.addEventListener("change", async () => {
  const previous = languagePreference;
  applyLanguage(languageSelect.value);
  try {
    await invoke("set_language", { language: languagePreference });
  } catch (err) {
    applyLanguage(previous);
    fail(err);
  }
});

// "Auto" keeps following the system language while the app is open.
window.addEventListener("languagechange", () => {
  if (languagePreference === "auto") applyLanguage("auto");
});

// ---------------------------------------------------------------------
// Settings modal
// ---------------------------------------------------------------------

function applyTheme(theme) {
  if (theme === "system") {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = theme;
  }
}

settingsBtn.addEventListener("click", () => {
  renderSettingsModelList();
  settingsOverlay.hidden = false;
});

settingsCloseBtn.addEventListener("click", () => {
  settingsOverlay.hidden = true;
});

settingsOverlay.addEventListener("click", (event) => {
  if (event.target === settingsOverlay) settingsOverlay.hidden = true;
});

themeSelect.addEventListener("change", async () => {
  const theme = themeSelect.value;
  applyTheme(theme);
  try {
    await invoke("set_theme", { theme });
  } catch (err) {
    fail(err);
  }
});

exportFormatSelect.addEventListener("change", async () => {
  const previous = exportFormat;
  exportFormat = exportFormatSelect.value;
  try {
    await invoke("set_export_format", { format: exportFormat });
  } catch (err) {
    exportFormat = previous;
    exportFormatSelect.value = previous;
    fail(err);
  }
});

// ---------------------------------------------------------------------
// Tabs
// ---------------------------------------------------------------------

function activateTab(which) {
  const single = which === "single";
  tabSingle.classList.toggle("active", single);
  tabBatch.classList.toggle("active", !single);
  tabSingle.setAttribute("aria-selected", String(single));
  tabBatch.setAttribute("aria-selected", String(!single));
  panelSingle.hidden = !single;
  panelBatch.hidden = single;
}

tabSingle.addEventListener("click", () => activateTab("single"));
tabBatch.addEventListener("click", () => activateTab("batch"));

// ---------------------------------------------------------------------
// Output directory
// ---------------------------------------------------------------------

function refreshOutputDirDisplay() {
  outputDirDisplay.textContent = IS_ANDROID ? t("output.android") : (outputDir ?? t("output.sameFolder"));
  clearOutputDirBtn.hidden = outputDir === null;
}

if (IS_ANDROID) {
  chooseOutputDirBtn.hidden = true;
} else {
  chooseOutputDirBtn.addEventListener("click", async () => {
    try {
      const picked = await open({ multiple: false, directory: true });
      if (picked) {
        outputDir = picked;
        refreshOutputDirDisplay();
      }
    } catch (err) {
      fail(err);
    }
  });
}

clearOutputDirBtn.addEventListener("click", () => {
  outputDir = null;
  refreshOutputDirDisplay();
});

// ---------------------------------------------------------------------
// Single mode
// ---------------------------------------------------------------------

singlePickBtn.addEventListener("click", async () => {
  const picked = await open({ multiple: false, directory: false, filters: imageFilters() });
  if (picked) {
    await processSingle(picked);
  }
});

singleResetBtn.addEventListener("click", () => {
  singleResult.hidden = true;
  singleDropzone.hidden = false;
});

/** Writes the working image's alpha channel as a black-and-white mask file. */
async function exportMask() {
  if (busy) return;
  setBusy(true);
  try {
    setStatus("status.savingMask");
    const outputPath = await invoke("export_mask", { outputDir, exportFormat });
    setStatus("status.maskSavedTo", { path: outputPath });
    toastSaved(t("status.maskSaved"), outputPath);
  } catch (err) {
    fail(err);
  } finally {
    setBusy(false);
    if (!refineOverlay.hidden) updateRefineControls();
  }
}

singleMaskBtn.addEventListener("click", exportMask);
refineMaskBtn.addEventListener("click", async () => {
  if (await commitRefineEdits()) exportMask();
});

async function upscaleResult() {
  if (busy) return;
  setBusy(true);
  let unlisten = null;
  try {
    setStatus("status.upscaling", { percent: 0 });
    upscaleProgress.textContent = statusLine.textContent;
    unlisten = await listen("upscale-progress", ({ payload }) => {
      setStatus("status.upscaling", { percent: Math.round((100 * payload.done) / payload.total) });
      upscaleProgress.textContent = statusLine.textContent;
    });
    const result = await invoke("upscale_result", {
      source: upscaleSource.value,
      scale: Number(upscaleScale.value),
      outputDir,
      exportFormat,
    });
    lastSingleOutputPath = result.outputPath;
    setStatus("status.savedTo", { path: result.outputPath });
    toastSaved(t("status.upscaled", { width: result.width, height: result.height }), result.outputPath);
  } catch (err) {
    fail(err);
  } finally {
    unlisten?.();
    upscaleProgress.textContent = "";
    setBusy(false);
  }
}

upscaleBtn.addEventListener("click", upscaleResult);

singleRevealBtn.addEventListener("click", () => {
  // On Android this falls back to opening the exported photo in the
  // gallery app, since there's no "reveal in folder" there.
  revealSavedFile(lastSingleOutputPath);
});

/** Runs a clipboard copy command, with the usual busy/status/toast handling. */
async function copyToClipboard(command, args = {}) {
  if (busy) return;
  setBusy(true);
  try {
    setStatus("status.copying");
    await invoke(command, args);
    setStatus("status.copiedSentence");
    showToast(t("status.copied"));
  } catch (err) {
    setStatusError("status.copyFailed", err);
    showToast(statusLine.textContent, { kind: "error" });
  } finally {
    setBusy(false);
  }
}

singleCopyBtn.addEventListener("click", () => copyToClipboard("copy_result_to_clipboard"));

// ---- Paste (Cmd/Ctrl+V or the "Paste image" button) ----

/** File name for a pasted image, after the local time: `pasted-20261109-143005`. */
function pastedFileStem() {
  const d = new Date();
  const two = (n) => String(n).padStart(2, "0");
  return `pasted-${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;
}

function isEditableTarget(target) {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    Boolean(target?.isContentEditable)
  );
}

/** Pasting starts a new single-image run, so only while nothing else is open or running. */
function canAcceptPaste() {
  return !busy && settingsOverlay.hidden && bgEditorOverlay.hidden && refineOverlay.hidden;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error ?? new Error("could not read the pasted file"));
    reader.readAsDataURL(file);
  });
}

async function processPastedPath(path) {
  activateTab("single");
  await processSingle(path);
}

/** Reads the system clipboard through the backend (desktop only). */
async function pasteFromSystemClipboard() {
  if (!canAcceptPaste()) return;
  try {
    const path = await invoke("paste_clipboard_image", { fileStem: pastedFileStem() });
    await processPastedPath(path);
  } catch (err) {
    setStatusError("status.pasteFailed", err);
    showToast(t("status.nothingToPaste", { error: localizeError(err) }), { kind: "warning" });
  }
}

// Time of the last paste event this page handled. Cmd/Ctrl+V reaches the
// page as a DOM `paste` event on some platforms and not others (it depends
// on the webview and on whether an Edit menu routes it), so the keydown
// handler below falls back to reading the clipboard itself only if no
// paste event shows up shortly after the key press.
let lastPasteEventAt = 0;

document.addEventListener("paste", async (event) => {
  if (isEditableTarget(event.target)) return;
  lastPasteEventAt = Date.now();
  if (!canAcceptPaste()) return;
  event.preventDefault();

  const file = [...(event.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"));
  if (!file) {
    if (!IS_ANDROID) await pasteFromSystemClipboard();
    return;
  }
  try {
    const dataUrl = await readFileAsDataUrl(file);
    const path = await invoke("save_pasted_image", { dataUrl, fileStem: pastedFileStem() });
    await processPastedPath(path);
  } catch (err) {
    setStatusError("status.pasteFailed", err);
    showToast(statusLine.textContent, { kind: "error" });
  }
});

document.addEventListener("keydown", (event) => {
  const isPasteKey =
    (IS_MAC ? event.metaKey : event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "v";
  if (!isPasteKey || IS_ANDROID || isEditableTarget(event.target)) return;
  const pressedAt = Date.now();
  setTimeout(() => {
    if (lastPasteEventAt < pressedAt) pasteFromSystemClipboard();
  }, 250);
});

singlePasteBtn.addEventListener("click", pasteFromSystemClipboard);

if (IS_ANDROID) {
  // No backend clipboard on Android; a long-press "Paste" still arrives as a DOM paste event.
  singlePasteBtn.hidden = true;
  singlePasteHint.hidden = true;
  singleCopyBtn.hidden = true;
  bgEditorCopyBtn.hidden = true;
} else {
  $("paste-shortcut").textContent = IS_MAC ? "⌘V" : "Ctrl+V";
}

// ---- Before/after: side by side, or one image with a draggable divider ----

const PREVIEW_VIEW_KEY = "unbagrnd.previewView";

function setPreviewView(view) {
  const compare = view === "compare";
  previewGrid.hidden = compare;
  previewCompare.hidden = !compare;
  for (const btn of previewViewToggle.querySelectorAll(".bg-shadow-preset")) {
    btn.classList.toggle("active", btn.dataset.view === view);
  }
  try {
    localStorage.setItem(PREVIEW_VIEW_KEY, view);
  } catch {
    // Storage unavailable: the choice just isn't remembered.
  }
}

previewViewToggle.addEventListener("click", (event) => {
  const btn = event.target.closest(".bg-shadow-preset");
  if (btn) setPreviewView(btn.dataset.view);
});

compareRange.addEventListener("input", () => {
  compareFrame.style.setProperty("--pos", `${compareRange.value}%`);
});

// The compare view mirrors the side-by-side images, including every refine
// edit that updates the "after" preview.
previewBefore.addEventListener("load", () => {
  compareBefore.src = previewBefore.src;
});
previewAfter.addEventListener("load", () => {
  compareAfter.src = previewAfter.src;
});

try {
  setPreviewView(localStorage.getItem(PREVIEW_VIEW_KEY) === "compare" ? "compare" : "split");
} catch {
  setPreviewView("split");
}

/**
 * There's no real per-percent progress signal for a single inference call
 * (ONNX Runtime doesn't expose one), so this eases a fill toward 90% while
 * the request is in flight and snaps to 100% the moment it resolves — an
 * honest "still working" indicator rather than a claim of exact progress.
 */
function startFakeProgress(fillEl, labelEl) {
  let pct = 0;
  fillEl.style.width = "0%";
  labelEl.textContent = "0%";
  const timer = setInterval(() => {
    pct += (90 - pct) * 0.1 + 0.4;
    if (pct > 90) pct = 90;
    fillEl.style.width = `${pct}%`;
    labelEl.textContent = `${Math.round(pct)}%`;
  }, 150);
  return {
    finish() {
      clearInterval(timer);
      fillEl.style.width = "100%";
      labelEl.textContent = "100%";
    },
    stop() {
      clearInterval(timer);
    },
  };
}

async function processSingle(path) {
  if (busy) return;
  setBusy(true);
  singleDropzone.hidden = true;
  singleResult.hidden = true;
  bindText(singleLoadingText, () => t("common.preparing"));
  singleLoading.hidden = false;
  const progress = startFakeProgress(singleProgressFill, singleProgressLabel);
  try {
    setStatus("common.preparing");
    await ensureModelReady(selectedModelKey);

    setStatus("single.removing");
    bindText(singleLoadingText, () => t("single.removing"));
    const result = await invoke("remove_background_single", {
      inputPath: path,
      outputDir,
      modelKey: selectedModelKey,
      exportFormat,
    });

    progress.finish();
    previewBefore.src = result.beforeDataUrl;
    previewAfter.src = result.afterDataUrl;
    compareRange.value = "50";
    compareFrame.style.setProperty("--pos", "50%");
    sessionOriginalDataUrl = result.beforeDataUrl;
    sessionStartDataUrl = result.afterDataUrl;
    // The backend starts a new undo history with each processed image.
    refineUndoDepth = 0;
    refineRedoDepth = 0;
    singleOutputPathEl.textContent = result.outputPath;
    lastSingleOutputPath = result.outputPath;

    singleLoading.hidden = true;
    singleDropzone.hidden = true;
    singleResult.hidden = false;
    setStatus("status.done");
  } catch (err) {
    progress.stop();
    singleLoading.hidden = true;
    singleDropzone.hidden = false;
    fail(err);
  } finally {
    setBusy(false);
  }
}

// ---------------------------------------------------------------------
// Background editor (single-image mode only)
// ---------------------------------------------------------------------

const BASIC_COLORS = ["#ffffff", "#000000", "#ef4444", "#14b8a6"];
const PASTEL_COLORS = ["#fbe4ea", "#fbe8d3", "#fdf6e3", "#e3f7ea", "#dbeafe", "#e6e6fa"];
const NEUTRAL_COLORS = ["#d1d5db", "#9ca3af", "#6b7280", "#e7d9c9", "#c9a97e", "#7c5a3a"];
// The usual red and blue backdrops for Indonesian ID photos (pas foto).
const ID_PHOTO_COLORS = [
  { hex: "#d7262b", titleKey: "bg.idRed" },
  { hex: "#1e4fa3", titleKey: "bg.idBlue" },
];
const ID_PHOTO_RED = ID_PHOTO_COLORS[0].hex;
const GRADIENT_PRESETS = [
  { from: "#ffffff", to: "#e2e8f0", angleDeg: 180, titleKey: "bg.gradient.studioLight" },
  { from: "#a1c4fd", to: "#c2e9fb", angleDeg: 180, titleKey: "bg.gradient.sky" },
  { from: "#ffecd2", to: "#fcb69f", angleDeg: 135, titleKey: "bg.gradient.peach" },
  { from: "#fbc2eb", to: "#a6c1ee", angleDeg: 135, titleKey: "bg.gradient.candy" },
  { from: "#d4fc79", to: "#96e6a1", angleDeg: 135, titleKey: "bg.gradient.mint" },
  { from: "#4b5563", to: "#111827", angleDeg: 180, titleKey: "bg.gradient.studioDark" },
];

/**
 * Output size presets shared by the background editor and batch options.
 * `crop`/`padding` are the defaults applied when a preset is picked (the
 * editor lets you tweak them afterwards); `w`/`h` a fixed output size in
 * pixels; `align: "bottom"` sits the subject on the bottom edge (ID photos,
 * where the shoulders run off the frame). ID photo sizes are at 300 dpi.
 */
const SIZE_PRESETS = [
  { key: "original", labelKey: "bg.size.original", crop: false, padding: 0 },
  { key: "subject", labelKey: "bg.size.subject", crop: true, padding: 5 },
  { key: "square-1000", groupKey: "bg.group.marketplace", labelKey: "bg.size.square1000", w: 1000, h: 1000, crop: true, padding: 8 },
  { key: "square-2000", groupKey: "bg.group.marketplace", labelKey: "bg.size.square2000", w: 2000, h: 2000, crop: true, padding: 8 },
  { key: "id-2x3", groupKey: "bg.group.idPhoto", labelKey: "bg.size.id2x3", w: 236, h: 354, crop: true, padding: 8, align: "bottom", idPhoto: true },
  { key: "id-3x4", groupKey: "bg.group.idPhoto", labelKey: "bg.size.id3x4", w: 354, h: 472, crop: true, padding: 8, align: "bottom", idPhoto: true },
  { key: "id-4x6", groupKey: "bg.group.idPhoto", labelKey: "bg.size.id4x6", w: 472, h: 709, crop: true, padding: 8, align: "bottom", idPhoto: true },
  { key: "ig-square", groupKey: "bg.group.social", labelKey: "bg.size.igSquare", w: 1080, h: 1080, crop: true, padding: 8 },
  { key: "ig-portrait", groupKey: "bg.group.social", labelKey: "bg.size.igPortrait", w: 1080, h: 1350, crop: true, padding: 8 },
  { key: "ig-story", groupKey: "bg.group.social", labelKey: "bg.size.igStory", w: 1080, h: 1920, crop: true, padding: 10 },
  { key: "wa-sticker", groupKey: "bg.group.social", labelKey: "bg.size.waSticker", w: 512, h: 512, crop: true, padding: 4, sticker: true },
];

function findSizePreset(key) {
  return SIZE_PRESETS.find((p) => p.key === key) ?? SIZE_PRESETS[0];
}

/** Fills a <select> with SIZE_PRESETS, grouped by `group`. */
function populateSizeSelect(select) {
  const selected = select.value;
  select.innerHTML = "";
  const groups = new Map();
  for (const preset of SIZE_PRESETS) {
    const option = document.createElement("option");
    option.value = preset.key;
    option.textContent = t(preset.labelKey);
    if (!preset.groupKey) {
      select.appendChild(option);
      continue;
    }
    if (!groups.has(preset.groupKey)) {
      const optgroup = document.createElement("optgroup");
      optgroup.label = t(preset.groupKey);
      groups.set(preset.groupKey, optgroup);
      select.appendChild(optgroup);
    }
    groups.get(preset.groupKey).appendChild(option);
  }
  if (selected) select.value = selected;
}

/** The backend's FrameSpec for a preset plus crop/padding choices, or null for "leave the image as is". */
function frameSpecFor(preset, crop, paddingPct) {
  if (!crop && paddingPct <= 0 && !preset.w) return null;
  return {
    cropToSubject: crop,
    paddingPct,
    width: preset.w ?? null,
    height: preset.h ?? null,
    align: preset.align ?? null,
  };
}

/** A tooltip on a generated element that `applyTranslations` keeps up to date. */
function setTitleKey(el, key) {
  el.dataset.i18nTitle = key;
  el.title = t(key);
}

function cssGradient(g) {
  return `linear-gradient(${g.angleDeg}deg, ${g.from}, ${g.to})`;
}

function markSwatchSelected(btn) {
  for (const el of bgEditorOverlay.querySelectorAll(".swatch, .bg-picture-btn")) el.classList.remove("selected");
  btn.classList.add("selected");
}

function selectBackgroundSwatch(hex, btn) {
  bgBackgroundHex = hex; // null for transparent
  bgUsePicture = false;
  bgGradient = null;
  bgGradientControls.hidden = true;
  markSwatchSelected(btn);
  scheduleBgPreviewUpdate();
}

function selectBackgroundGradient(gradient, btn) {
  bgBackgroundHex = null;
  bgUsePicture = false;
  bgGradient = { from: gradient.from, to: gradient.to, angleDeg: gradient.angleDeg };
  bgGradientFromInput.value = gradient.from;
  bgGradientToInput.value = gradient.to;
  bgGradientAngleInput.value = String(gradient.angleDeg);
  bgGradientAngleLabel.textContent = `${gradient.angleDeg}°`;
  bgGradientControls.hidden = false;
  markSwatchSelected(btn);
  scheduleBgPreviewUpdate();
}

async function chooseBackgroundPicture() {
  const picked = await open({ multiple: false, directory: false, filters: imageFilters() });
  if (!picked) return;
  try {
    await invoke("set_background_image", { path: picked });
  } catch (err) {
    fail(err);
    return;
  }
  bgUsePicture = true;
  bgBackgroundHex = null;
  bgGradient = null;
  bgGradientControls.hidden = true;
  markSwatchSelected(bgPictureBtn);
  scheduleBgPreviewUpdate();
}

bgPictureBtn.addEventListener("click", chooseBackgroundPicture);

function buildGradientRow(container, onSelect) {
  container.innerHTML = "";
  for (const gradient of GRADIENT_PRESETS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch gradient-swatch";
    btn.style.background = cssGradient(gradient);
    setTitleKey(btn, gradient.titleKey);
    btn.addEventListener("click", () => onSelect(gradient, btn));
    container.appendChild(btn);
  }
}

/** Builds the ID-photo color row and returns its red swatch, for auto-selecting it. */
function buildIdPhotoRow() {
  bgSwatchesId.innerHTML = "";
  let red = null;
  for (const { hex, titleKey } of ID_PHOTO_COLORS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch";
    btn.style.background = hex;
    setTitleKey(btn, titleKey);
    btn.addEventListener("click", () => selectBackgroundSwatch(hex, btn));
    bgSwatchesId.appendChild(btn);
    if (hex === ID_PHOTO_RED) red = btn;
  }
  return red;
}

/** Live-edits the selected gradient from its from/to/angle controls. */
function onGradientControlInput() {
  if (!bgGradient) return;
  bgGradient = {
    from: bgGradientFromInput.value,
    to: bgGradientToInput.value,
    angleDeg: Number(bgGradientAngleInput.value),
  };
  bgGradientAngleLabel.textContent = `${bgGradient.angleDeg}°`;
  const selected = bgSwatchesGradient.querySelector(".swatch.selected");
  if (selected) selected.style.background = cssGradient(bgGradient);
  scheduleBgPreviewUpdate();
}

bgGradientFromInput.addEventListener("input", onGradientControlInput);
bgGradientToInput.addEventListener("input", onGradientControlInput);
bgGradientAngleInput.addEventListener("input", onGradientControlInput);

function currentFrameSpecOrNull() {
  return frameSpecFor(findSizePreset(bgSizeKey), bgCropToSubject, bgPaddingPct);
}

function renderBgSizeControls() {
  const preset = findSizePreset(bgSizeKey);
  bgSizeSelect.value = preset.key;
  bgCropEnable.checked = bgCropToSubject;
  bgPaddingInput.value = String(bgPaddingPct);
  bgPaddingLabel.textContent = `${bgPaddingPct}%`;
  let hint = "";
  if (preset.idPhoto) {
    hint = t("bg.hintIdPhoto");
  } else if (preset.sticker) {
    hint = t("bg.hintSticker");
  } else if (preset.w) {
    hint = t("bg.hintExact", { width: preset.w, height: preset.h });
  }
  bgSizeHint.textContent = hint;
}

bgSizeSelect.addEventListener("change", () => {
  const preset = findSizePreset(bgSizeSelect.value);
  bgSizeKey = preset.key;
  bgCropToSubject = preset.crop;
  bgPaddingPct = preset.padding;
  renderBgSizeControls();
  // An ID photo needs a backdrop; default to red if none is picked yet.
  if (preset.idPhoto && !bgUsePicture && bgBackgroundHex === null && bgGradient === null) {
    const red = bgSwatchesId.querySelector('[data-i18n-title="bg.idRed"]');
    if (red) {
      selectBackgroundSwatch(ID_PHOTO_RED, red);
      return;
    }
  }
  scheduleBgPreviewUpdate();
});

bgCropEnable.addEventListener("change", () => {
  bgCropToSubject = bgCropEnable.checked;
  scheduleBgPreviewUpdate();
});

bgPaddingInput.addEventListener("input", () => {
  bgPaddingPct = Number(bgPaddingInput.value);
  bgPaddingLabel.textContent = `${bgPaddingPct}%`;
  scheduleBgPreviewUpdate();
});

/** The background editor's current options, as the preview/export/copy commands take them. */
function currentBgEditArgs() {
  return {
    backgroundImage: bgUsePicture,
    backgroundHex: bgBackgroundHex,
    gradient: bgGradient,
    shadow: currentShadowSpecOrNull(),
    frame: currentFrameSpecOrNull(),
  };
}

function buildSwatchRow(container, colors) {
  container.innerHTML = "";
  for (const hex of colors) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch";
    btn.style.background = hex;
    btn.title = hex;
    btn.addEventListener("click", () => selectBackgroundSwatch(hex, btn));
    container.appendChild(btn);
  }
}

/** Builds the basic-colors row (transparent + fixed swatches + a custom color picker) and returns the transparent swatch button, so the caller can mark it selected by default. */
function buildBasicSwatchRow() {
  bgSwatchesBasic.innerHTML = "";

  const transparentBtn = document.createElement("button");
  transparentBtn.type = "button";
  transparentBtn.className = "swatch transparent-swatch";
  setTitleKey(transparentBtn, "common.transparent");
  transparentBtn.addEventListener("click", () => selectBackgroundSwatch(null, transparentBtn));
  bgSwatchesBasic.appendChild(transparentBtn);

  for (const hex of BASIC_COLORS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch";
    btn.style.background = hex;
    btn.title = hex;
    btn.addEventListener("click", () => selectBackgroundSwatch(hex, btn));
    bgSwatchesBasic.appendChild(btn);
  }

  const customInput = document.createElement("input");
  customInput.type = "color";
  customInput.className = "swatch custom-swatch";
  setTitleKey(customInput, "common.customColor");
  customInput.value = "#8855ee";
  customInput.addEventListener("input", () => selectBackgroundSwatch(customInput.value, customInput));
  bgSwatchesBasic.appendChild(customInput);

  return transparentBtn;
}

/**
 * Samples the (already capped-size) "after" preview image client-side to
 * pick two representative colors for the "From your image" swatch row: the
 * average color of the subject's visible pixels, and its most saturated
 * color. Everything here runs locally in a throwaway canvas — no backend
 * round trip needed for a couple of swatch colors.
 */
function extractImageColors(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const size = 40;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, size, size);

      let data;
      try {
        data = ctx.getImageData(0, 0, size, size).data;
      } catch {
        resolve([]);
        return;
      }

      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let n = 0;
      let vivid = null;
      let vividSat = -1;
      for (let i = 0; i < data.length; i += 4) {
        const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
        if (a < 32) continue;
        rSum += r;
        gSum += g;
        bSum += b;
        n++;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const sat = max === 0 ? 0 : (max - min) / max;
        if (sat > vividSat) {
          vividSat = sat;
          vivid = [r, g, b];
        }
      }
      if (n === 0) {
        resolve([]);
        return;
      }

      const toHex = ([r, g, b]) => `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
      const avgHex = toHex([Math.round(rSum / n), Math.round(gSum / n), Math.round(bSum / n)]);
      const colors = [avgHex];
      if (vivid && toHex(vivid) !== avgHex) colors.push(toHex(vivid));
      resolve(colors);
    };
    img.onerror = () => resolve([]);
    img.src = dataUrl;
  });
}

function currentShadowSpecOrNull() {
  if (!bgShadowEnabled) return null;
  return {
    preset: bgShadowPreset,
    opacity: bgShadowOpacity,
    angleDeg: bgShadowPreset === "custom" ? bgShadowAngle : null,
    distancePct: bgShadowPreset === "custom" ? bgShadowDistance : null,
  };
}

function scheduleBgPreviewUpdate() {
  // Shown immediately on interaction rather than after the debounce delay,
  // so picking a color or toggling the shadow always gives instant
  // feedback that something is happening, not just a frozen preview.
  bgEditorLoading.hidden = false;
  bgEditorPreview.classList.add("is-loading");
  clearTimeout(bgPreviewDebounceTimer);
  bgPreviewDebounceTimer = setTimeout(updateBgPreview, 90);
}

async function updateBgPreview() {
  const requestId = ++bgPreviewRequestId;
  try {
    const dataUrl = await invoke("preview_background", currentBgEditArgs());
    if (requestId !== bgPreviewRequestId) return; // superseded by a newer request
    bgEditorPreview.src = dataUrl;
  } catch (err) {
    fail(err);
  } finally {
    // Only the most recent request gets to clear the loading state — an
    // older, superseded request finishing later must not hide it while a
    // newer one is still in flight.
    if (requestId === bgPreviewRequestId) {
      bgEditorLoading.hidden = true;
      bgEditorPreview.classList.remove("is-loading");
    }
  }
}

singleEditBgBtn.addEventListener("click", async () => {
  bgBackgroundHex = null;
  bgUsePicture = false;
  bgPictureBtn.classList.remove("selected");
  bgGradient = null;
  bgGradientControls.hidden = true;
  bgSizeKey = "original";
  bgCropToSubject = false;
  bgPaddingPct = 0;
  renderBgSizeControls();
  bgShadowEnabled = false;
  bgShadowPreset = "natural";
  bgShadowOpacity = 50;
  bgShadowAngle = 0;
  bgShadowDistance = 8;

  bgShadowEnable.checked = false;
  bgShadowControls.hidden = true;
  bgShadowOpacityInput.value = "50";
  bgShadowOpacityLabel.textContent = "50%";
  bgShadowAngleInput.value = "0";
  bgShadowDistanceInput.value = "8";
  bgShadowCustomControls.hidden = true;
  for (const btn of bgShadowPresetsEl.querySelectorAll(".bg-shadow-preset")) {
    btn.classList.toggle("active", btn.dataset.preset === "natural");
  }

  const transparentBtn = buildBasicSwatchRow();
  buildSwatchRow(bgSwatchesPastel, PASTEL_COLORS);
  buildSwatchRow(bgSwatchesNeutral, NEUTRAL_COLORS);
  buildIdPhotoRow();
  buildGradientRow(bgSwatchesGradient, selectBackgroundGradient);
  transparentBtn.classList.add("selected");

  bgEditorPreview.src = previewAfter.src;
  bgEditorPreview.classList.remove("is-loading");
  bgEditorLoading.hidden = true;
  bgEditorOverlay.hidden = false;

  const colors = await extractImageColors(previewAfter.src);
  if (colors.length > 0) {
    bgSwatchesImageGroup.hidden = false;
    buildSwatchRow(bgSwatchesImage, colors);
  } else {
    bgSwatchesImageGroup.hidden = true;
  }
});

bgEditorDoneBtn.addEventListener("click", () => {
  bgEditorOverlay.hidden = true;
});

bgEditorCopyBtn.addEventListener("click", () => copyToClipboard("copy_background_to_clipboard", currentBgEditArgs()));

bgShadowEnable.addEventListener("change", () => {
  bgShadowEnabled = bgShadowEnable.checked;
  bgShadowControls.hidden = !bgShadowEnabled;
  scheduleBgPreviewUpdate();
});

bgShadowPresetsEl.addEventListener("click", (event) => {
  const btn = event.target.closest(".bg-shadow-preset");
  if (!btn) return;
  bgShadowPreset = btn.dataset.preset;
  for (const el of bgShadowPresetsEl.querySelectorAll(".bg-shadow-preset")) {
    el.classList.toggle("active", el === btn);
  }
  bgShadowCustomControls.hidden = bgShadowPreset !== "custom";
  scheduleBgPreviewUpdate();
});

bgShadowAngleInput.addEventListener("input", () => {
  bgShadowAngle = Number(bgShadowAngleInput.value);
  scheduleBgPreviewUpdate();
});

bgShadowDistanceInput.addEventListener("input", () => {
  bgShadowDistance = Number(bgShadowDistanceInput.value);
  scheduleBgPreviewUpdate();
});

bgShadowOpacityInput.addEventListener("input", () => {
  bgShadowOpacity = Number(bgShadowOpacityInput.value);
  bgShadowOpacityLabel.textContent = `${bgShadowOpacity}%`;
  scheduleBgPreviewUpdate();
});

bgEditorDownloadBtn.addEventListener("click", async () => {
  if (busy) return;
  setBusy(true);
  try {
    setStatus("status.saving");
    const outputPath = await invoke("export_background", {
      outputDir,
      ...currentBgEditArgs(),
      exportFormat,
    });
    setStatus("status.savedTo", { path: outputPath });
    toastSaved(t("status.imageSaved"), outputPath);
  } catch (err) {
    fail(err);
  } finally {
    setBusy(false);
  }
});

// ---------------------------------------------------------------------
// Refine editor (single-image mode only)
// ---------------------------------------------------------------------

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function redrawRefineCanvasBase(img = refineBaseImg) {
  const ctx = refineCanvas.getContext("2d");
  ctx.clearRect(0, 0, refineCanvas.width, refineCanvas.height);
  if (img) ctx.drawImage(img, 0, 0, refineCanvas.width, refineCanvas.height);
}

/**
 * Paints one brush dab directly onto the canvas for instant visual
 * feedback while dragging — erase clears pixels to transparent, restore
 * reveals the chosen source image. This is a rough local approximation
 * (hard-edged, no feathering); the debounced `preview_refine` round trip
 * started in `endRefineStroke` replaces it with the backend's accurate,
 * feathered result once it lands.
 */
function paintLocalDab(x, y, radiusPx) {
  const ctx = refineCanvas.getContext("2d");
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radiusPx, 0, Math.PI * 2);
  ctx.clip();
  if (refineMode === "restore" && refineSourceImg) {
    ctx.drawImage(refineSourceImg, 0, 0, refineCanvas.width, refineCanvas.height);
  } else {
    ctx.clearRect(x - radiusPx, y - radiusPx, radiusPx * 2, radiusPx * 2);
  }
  ctx.restore();
}

/** Paints dabs along a segment so a fast drag paints a continuous line instead of leaving gaps. */
function paintSegmentLocally(x0, y0, x1, y1, radiusPx) {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const step = Math.max(radiusPx / 3, 1);
  const steps = Math.max(1, Math.ceil(dist / step));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    paintLocalDab(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, radiusPx);
  }
}

function refineBrushRadiusPx() {
  return (refineBrushPercent / 100) * Math.max(refineCanvas.width, refineCanvas.height);
}

function canvasPointFromEvent(event) {
  const rect = refineCanvas.getBoundingClientRect();
  const scaleX = refineCanvas.width / rect.width;
  const scaleY = refineCanvas.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function updateRefineStrokeButtons() {
  const hasPending = refineStrokes.length > 0;
  refineApplyBtn.disabled = !hasPending;
  refineClearBtn.disabled = !hasPending;
  updateEdgeControls();
}

/** Re-derives every refine control's enabled state; call after `setBusy(false)`, which enables all buttons. */
function updateRefineControls() {
  updateRefineStrokeButtons();
  updateRefineUndoRedoButtons();
}

/** Undo and redo cover pending brush strokes first, then applied edits. */
function updateRefineUndoRedoButtons() {
  refineUndoBtn.disabled = refineStrokes.length === 0 && refineUndoDepth <= 0;
  refineRedoBtn.disabled = refineStrokesUndone.length === 0 && refineRedoDepth <= 0;
}

refineCanvas.addEventListener("pointerdown", (event) => {
  // An un-applied edge adjustment owns the canvas until it's applied or reset.
  if (refineLocked || edgePending()) return;
  refinePointerDown = true;
  refineCanvas.setPointerCapture(event.pointerId);
  const p = canvasPointFromEvent(event);
  refineCurrentStroke = {
    points: [{ x: p.x / refineCanvas.width, y: p.y / refineCanvas.height }],
    radius: refineBrushPercent / 100,
  };
  paintLocalDab(p.x, p.y, refineBrushRadiusPx());
  refineLastPoint = p;
});

refineCanvas.addEventListener("pointermove", (event) => {
  if (!refinePointerDown || !refineCurrentStroke) return;
  const p = canvasPointFromEvent(event);
  paintSegmentLocally(refineLastPoint.x, refineLastPoint.y, p.x, p.y, refineBrushRadiusPx());
  refineCurrentStroke.points.push({ x: p.x / refineCanvas.width, y: p.y / refineCanvas.height });
  refineLastPoint = p;
});

function endRefineStroke() {
  if (!refinePointerDown) return;
  refinePointerDown = false;
  if (refineCurrentStroke) {
    refineStrokes.push(refineCurrentStroke);
    refineCurrentStroke = null;
    // A new stroke ends the redo history.
    refineStrokesUndone = [];
    refineRedoDepth = 0;
    updateRefineStrokeButtons();
    updateRefineUndoRedoButtons();
    scheduleRefinePreviewUpdate();
  }
}

refineCanvas.addEventListener("pointerup", endRefineStroke);
refineCanvas.addEventListener("pointercancel", endRefineStroke);

function scheduleRefinePreviewUpdate() {
  refineLoading.hidden = false;
  clearTimeout(refinePreviewDebounceTimer);
  refinePreviewDebounceTimer = setTimeout(updateRefinePreview, 150);
}

async function updateRefinePreview() {
  const requestId = ++refinePreviewRequestId;
  try {
    const dataUrl = await invoke("preview_refine", {
      strokes: refineStrokes,
      mode: refineMode,
      restoreTo: refineRestoreTo,
    });
    if (requestId !== refinePreviewRequestId) return; // superseded by a newer request
    refineBaseImg = await loadImage(dataUrl);
    redrawRefineCanvasBase();
  } catch (err) {
    fail(err);
  } finally {
    if (requestId === refinePreviewRequestId) refineLoading.hidden = true;
  }
}

refineModeRow.addEventListener("click", async (event) => {
  const btn = event.target.closest(".bg-shadow-preset");
  if (!btn || btn.disabled || btn.dataset.mode === refineMode) return;
  // Pending strokes were painted in the current mode and are applied with
  // it, so commit them before switching - otherwise they'd be re-interpreted
  // in the new mode.
  if (!(await applyPendingStrokes())) return;
  refineMode = btn.dataset.mode;
  for (const el of refineModeRow.querySelectorAll(".bg-shadow-preset")) {
    el.classList.toggle("active", el === btn);
  }
  const hintKey = refineMode === "erase" ? "refine.eraseHint" : "refine.restoreHint";
  bindText(refineModeHint, () => t(hintKey));
  refineRestoreToGroup.hidden = refineMode !== "restore";
});

refineRestoreRow.addEventListener("click", async (event) => {
  const btn = event.target.closest(".refine-restore-btn");
  if (!btn || btn.disabled || btn.dataset.restoreTo === refineRestoreTo) return;
  if (!(await applyPendingStrokes())) return;
  refineRestoreTo = btn.dataset.restoreTo;
  for (const el of refineRestoreRow.querySelectorAll(".refine-restore-btn")) {
    el.classList.toggle("active", el === btn);
  }
  refineSourceImg = refineRestoreTo === "original" ? refineOriginalImg : refineStartImg;
});

refineBrushSizeInput.addEventListener("input", () => {
  refineBrushPercent = Number(refineBrushSizeInput.value);
  refineBrushSizeLabel.textContent = `${refineBrushPercent}%`;
});

// ---- Edge adjustments (shift / smooth / feather) ----

/** Slider units are 0.1% of the image's longer side; the backend takes percentages. */
function currentEdgeSpec() {
  return { shiftPct: edgeShift / 10, smoothPct: edgeSmooth / 10, featherPct: edgeFeather / 10 };
}

function edgePending() {
  return edgeShift !== 0 || edgeSmooth !== 0 || edgeFeather !== 0;
}

function formatEdgeAmount(units, signed) {
  const sign = signed && units > 0 ? "+" : "";
  return `${sign}${(units / 10).toFixed(1)}%`;
}

function renderEdgeLabels() {
  edgeShiftLabel.textContent = formatEdgeAmount(edgeShift, true);
  edgeSmoothLabel.textContent = formatEdgeAmount(edgeSmooth, false);
  edgeFeatherLabel.textContent = formatEdgeAmount(edgeFeather, false);
}

/**
 * Edge sliders are unavailable while brush strokes are pending (both would
 * be competing previews of the same canvas) or a request is in flight, and
 * painting is in turn blocked while an edge adjustment is pending.
 */
function updateEdgeControls() {
  const hasStrokes = refineStrokes.length > 0;
  const disabled = hasStrokes || refineLocked;
  for (const el of [edgeShiftInput, edgeSmoothInput, edgeFeatherInput]) el.disabled = disabled;
  const pending = edgePending();
  edgeApplyBtn.disabled = disabled || !pending;
  edgeResetBtn.disabled = disabled || !pending;
  const hintKey = hasStrokes ? "refine.edgeHintStrokes" : pending ? "refine.edgeHintPending" : "refine.edgeHint";
  bindText(edgeHint, () => t(hintKey));
}

/** Zeroes the sliders and drops any in-flight preview, without touching the canvas. */
function resetEdgeValues() {
  clearTimeout(edgePreviewDebounceTimer);
  edgePreviewRequestId++; // invalidate any in-flight preview response
  edgeShift = 0;
  edgeSmooth = 0;
  edgeFeather = 0;
  edgeShiftInput.value = "0";
  edgeSmoothInput.value = "0";
  edgeFeatherInput.value = "0";
  renderEdgeLabels();
}

function scheduleEdgePreviewUpdate() {
  clearTimeout(edgePreviewDebounceTimer);
  if (!edgePending()) {
    edgePreviewRequestId++;
    refineLoading.hidden = true;
    redrawRefineCanvasBase();
    return;
  }
  refineLoading.hidden = false;
  edgePreviewDebounceTimer = setTimeout(updateEdgePreview, 120);
}

async function updateEdgePreview() {
  const requestId = ++edgePreviewRequestId;
  try {
    const dataUrl = await invoke("preview_edges", { edges: currentEdgeSpec() });
    if (requestId !== edgePreviewRequestId) return; // superseded by a newer request
    const img = await loadImage(dataUrl);
    if (requestId !== edgePreviewRequestId) return;
    redrawRefineCanvasBase(img);
  } catch (err) {
    fail(err);
  } finally {
    if (requestId === edgePreviewRequestId) refineLoading.hidden = true;
  }
}

function onEdgeSliderInput() {
  edgeShift = Number(edgeShiftInput.value);
  edgeSmooth = Number(edgeSmoothInput.value);
  edgeFeather = Number(edgeFeatherInput.value);
  renderEdgeLabels();
  updateEdgeControls();
  scheduleEdgePreviewUpdate();
}

edgeShiftInput.addEventListener("input", onEdgeSliderInput);
edgeSmoothInput.addEventListener("input", onEdgeSliderInput);
edgeFeatherInput.addEventListener("input", onEdgeSliderInput);

edgeResetBtn.addEventListener("click", () => {
  resetEdgeValues();
  refineLoading.hidden = true;
  redrawRefineCanvasBase();
  updateEdgeControls();
});

/** Commits the pending edge adjustment; same return contract as applyPendingStrokes. */
async function applyPendingEdges() {
  if (!edgePending()) return true;
  if (busy) return false;
  clearTimeout(edgePreviewDebounceTimer);
  edgePreviewRequestId++; // invalidate any in-flight preview response
  setBusy(true);
  refineLocked = true;
  updateEdgeControls();
  let ok = false;
  refineLoading.hidden = false;
  try {
    const dataUrl = await invoke("apply_edges", { edges: currentEdgeSpec() });
    refineUndoDepth = Math.min(refineUndoDepth + 1, 15);
    refineRedoDepth = 0;
    refineBaseImg = await loadImage(dataUrl);
    resetEdgeValues();
    redrawRefineCanvasBase();
    previewAfter.src = dataUrl;
    setStatus("status.edgeApplied");
    showToast(t("status.edgeAppliedToast"), { duration: 2200 });
    ok = true;
  } catch (err) {
    fail(err);
  } finally {
    refineLoading.hidden = true;
    refineLocked = false;
    setBusy(false);
    updateRefineControls();
  }
  return ok;
}

edgeApplyBtn.addEventListener("click", () => {
  applyPendingEdges();
});

/** Saving or leaving the editor keeps what is on the canvas, applied or not. */
async function commitRefineEdits() {
  return (await applyPendingStrokes()) && (await applyPendingEdges());
}

refineClearBtn.addEventListener("click", () => {
  clearTimeout(refinePreviewDebounceTimer);
  refinePreviewRequestId++; // invalidate any in-flight preview response
  // The invalidated request's `finally` only hides the spinner for the
  // *current* request id, and a Clear inside the debounce window never
  // starts one at all - so hide it here, or the overlay keeps covering the
  // canvas and the editor looks stuck.
  refineLoading.hidden = true;
  refineStrokes = [];
  refineStrokesUndone = [];
  refineCurrentStroke = null;
  updateRefineStrokeButtons();
  updateRefineUndoRedoButtons();
  // The canvas base is the last preview, strokes included: fetch it again.
  scheduleRefinePreviewUpdate();
});

/**
 * Commits the pending brush strokes to the working image. Resolves `true`
 * when there was nothing to apply or the apply succeeded, `false` if it
 * failed or the app was busy - callers that need the strokes committed
 * before doing something else (switching mode) must check this.
 */
async function applyPendingStrokes() {
  if (refineStrokes.length === 0) return true;
  if (busy) return false;
  clearTimeout(refinePreviewDebounceTimer);
  refinePreviewRequestId++; // invalidate any in-flight preview response
  setBusy(true);
  refineLocked = true;
  refineLoading.hidden = false;
  let ok = false;
  try {
    const dataUrl = await invoke("apply_refine", {
      strokes: refineStrokes,
      mode: refineMode,
      restoreTo: refineRestoreTo,
    });
    refineStrokes = [];
    refineStrokesUndone = [];
    refineUndoDepth = Math.min(refineUndoDepth + 1, 15);
    refineRedoDepth = 0;
    refineBaseImg = await loadImage(dataUrl);
    redrawRefineCanvasBase();
    previewAfter.src = dataUrl;
    updateRefineStrokeButtons();
    updateRefineUndoRedoButtons();
    setStatus("status.applied");
    showToast(t("status.brushApplied"), { duration: 2200 });
    ok = true;
  } catch (err) {
    fail(err);
  } finally {
    refineLoading.hidden = true;
    refineLocked = false;
    setBusy(false);
    // `setBusy(false)` enables every button; put the refine panel's own
    // enabled/disabled state back.
    updateRefineControls();
  }
  return ok;
}

refineApplyBtn.addEventListener("click", () => {
  applyPendingStrokes();
});

/** Moves one pending stroke between the two lists and redraws the preview. */
function moveRefineStroke(from, to) {
  to.push(from.pop());
  updateRefineStrokeButtons();
  updateRefineUndoRedoButtons();
  scheduleRefinePreviewUpdate();
}

refineUndoBtn.addEventListener("click", async () => {
  if (busy || refinePointerDown) return;
  if (refineStrokes.length > 0) {
    moveRefineStroke(refineStrokes, refineStrokesUndone);
    return;
  }
  if (refineUndoDepth <= 0) return;
  setBusy(true);
  refineLocked = true;
  refineLoading.hidden = false;
  try {
    const dataUrl = await invoke("undo_refine");
    refineUndoDepth -= 1;
    refineRedoDepth = Math.min(refineRedoDepth + 1, 15);
    resetEdgeValues();
    refineBaseImg = await loadImage(dataUrl);
    redrawRefineCanvasBase();
    previewAfter.src = dataUrl;
    updateRefineUndoRedoButtons();
  } catch (err) {
    fail(err);
  } finally {
    refineLoading.hidden = true;
    refineLocked = false;
    setBusy(false);
    // `setBusy(false)` enables every button; put the refine panel's own
    // enabled/disabled state back.
    updateRefineControls();
  }
});

refineRedoBtn.addEventListener("click", async () => {
  if (busy || refinePointerDown) return;
  // Applied edits were undone after the pending strokes, so they come back first.
  if (refineRedoDepth <= 0) {
    if (refineStrokesUndone.length > 0) moveRefineStroke(refineStrokesUndone, refineStrokes);
    return;
  }
  setBusy(true);
  refineLocked = true;
  refineLoading.hidden = false;
  try {
    const dataUrl = await invoke("redo_refine");
    refineRedoDepth -= 1;
    refineUndoDepth = Math.min(refineUndoDepth + 1, 15);
    resetEdgeValues();
    refineBaseImg = await loadImage(dataUrl);
    redrawRefineCanvasBase();
    previewAfter.src = dataUrl;
    updateRefineUndoRedoButtons();
  } catch (err) {
    fail(err);
  } finally {
    refineLoading.hidden = true;
    refineLocked = false;
    setBusy(false);
    // `setBusy(false)` enables every button; put the refine panel's own
    // enabled/disabled state back.
    updateRefineControls();
  }
});

refineDoneBtn.addEventListener("click", async () => {
  if (!(await commitRefineEdits())) return;
  refineOverlay.hidden = true;
});

refineDownloadBtn.addEventListener("click", async () => {
  if (busy || !(await commitRefineEdits())) return;
  setBusy(true);
  try {
    setStatus("status.saving");
    const outputPath = await invoke("export_refine", { outputDir, exportFormat });
    setStatus("status.savedTo", { path: outputPath });
    toastSaved(t("status.cutoutSaved"), outputPath);
  } catch (err) {
    fail(err);
  } finally {
    setBusy(false);
    updateRefineControls();
  }
});

singleRefineBtn.addEventListener("click", async () => {
  refineMode = "erase";
  refineRestoreTo = "original";
  refineBrushPercent = 10;
  refineStrokes = [];
  refineStrokesUndone = [];
  refineCurrentStroke = null;
  resetEdgeValues();

  refineBrushSizeInput.value = "10";
  refineBrushSizeLabel.textContent = "10%";
  bindText(refineModeHint, () => t("refine.eraseHint"));
  refineRestoreToGroup.hidden = true;
  for (const el of refineModeRow.querySelectorAll(".bg-shadow-preset")) {
    el.classList.toggle("active", el.dataset.mode === "erase");
    el.disabled = false;
  }
  for (const el of refineRestoreRow.querySelectorAll(".refine-restore-btn")) {
    el.classList.toggle("active", el.dataset.restoreTo === "original");
    el.disabled = false;
  }
  updateRefineStrokeButtons();
  updateRefineUndoRedoButtons();

  refineRestoreOriginalThumb.src = sessionOriginalDataUrl;
  refineRestoreStartThumb.src = sessionStartDataUrl;

  refineLoading.hidden = false;
  refineOverlay.hidden = false;
  try {
    const [baseImg, originalImg, startImg] = await Promise.all([
      loadImage(previewAfter.src),
      loadImage(sessionOriginalDataUrl),
      loadImage(sessionStartDataUrl),
    ]);
    refineBaseImg = baseImg;
    refineOriginalImg = originalImg;
    refineStartImg = startImg;
    refineSourceImg = refineOriginalImg;

    refineCanvas.width = baseImg.naturalWidth;
    refineCanvas.height = baseImg.naturalHeight;
    redrawRefineCanvasBase();
  } catch (err) {
    fail(err);
    refineOverlay.hidden = true;
  } finally {
    refineLoading.hidden = true;
  }
});

// ---------------------------------------------------------------------
// Batch mode
// ---------------------------------------------------------------------

batchPickFilesBtn.addEventListener("click", async () => {
  const picked = await open({ multiple: true, directory: false, filters: imageFilters() });
  if (picked && picked.length > 0) {
    await processBatch(picked);
  }
});

batchPickFolderBtn.addEventListener("click", async () => {
  const picked = await open({ multiple: false, directory: true });
  if (picked) {
    await processBatch([picked]);
  }
});

batchResetBtn.addEventListener("click", () => {
  batch = null;
  batchResult.hidden = true;
  setBatchSetupVisible(true);
  batchFileList.innerHTML = "";
});

batchRevealBtn.addEventListener("click", () => {
  // On Android this falls back to opening the last exported photo in the
  // gallery app instead of its (inaccessible) folder.
  revealSavedFile(lastBatchOutputDir);
});

// ---- Batch options (background, shadow, file name) ----

/** The options card and drop zone are shown together, and hidden once a run starts. */
function setBatchSetupVisible(visible) {
  batchDropzone.hidden = !visible;
  batchOptionsEl.hidden = !visible;
}

/** The default file name changes from `-nobg` to `-bg` once a background or shadow is applied. */
function updateBatchNamePlaceholder() {
  const compositing =
    batchBackgroundHex !== null || batchGradient !== null || batchShadowEnable.checked || batchFrameSpecOrNull() !== null;
  batchNameTemplateInput.placeholder = compositing ? "{name}-bg" : "{name}-nobg";
}

function buildBatchSwatches() {
  batchSwatchesEl.innerHTML = "";
  const select = (hex, el, gradient = null) => {
    batchBackgroundHex = gradient ? null : hex;
    batchGradient = gradient ? { from: gradient.from, to: gradient.to, angleDeg: gradient.angleDeg } : null;
    for (const swatch of batchSwatchesEl.querySelectorAll(".swatch")) swatch.classList.remove("selected");
    el.classList.add("selected");
    updateBatchNamePlaceholder();
  };

  const transparentBtn = document.createElement("button");
  transparentBtn.type = "button";
  transparentBtn.className = "swatch transparent-swatch selected";
  setTitleKey(transparentBtn, "common.transparent");
  transparentBtn.addEventListener("click", () => select(null, transparentBtn));
  batchSwatchesEl.appendChild(transparentBtn);

  for (const hex of [...BASIC_COLORS, ...PASTEL_COLORS]) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch";
    btn.style.background = hex;
    btn.title = hex;
    btn.addEventListener("click", () => select(hex, btn));
    batchSwatchesEl.appendChild(btn);
  }

  const customInput = document.createElement("input");
  customInput.type = "color";
  customInput.className = "swatch custom-swatch";
  setTitleKey(customInput, "common.customColor");
  customInput.value = "#8855ee";
  customInput.addEventListener("input", () => select(customInput.value, customInput));
  batchSwatchesEl.appendChild(customInput);

  for (const { hex, titleKey } of ID_PHOTO_COLORS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch";
    btn.style.background = hex;
    setTitleKey(btn, titleKey);
    btn.addEventListener("click", () => select(hex, btn));
    batchSwatchesEl.appendChild(btn);
  }

  for (const gradient of GRADIENT_PRESETS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch gradient-swatch";
    btn.style.background = cssGradient(gradient);
    setTitleKey(btn, gradient.titleKey);
    btn.addEventListener("click", () => select(null, btn, gradient));
    batchSwatchesEl.appendChild(btn);
  }
}

function batchFrameSpecOrNull() {
  const preset = findSizePreset(batchSizeSelect.value);
  return frameSpecFor(preset, preset.crop, preset.key === "original" ? 0 : Number(batchPaddingInput.value));
}

batchSizeSelect.addEventListener("change", () => {
  const preset = findSizePreset(batchSizeSelect.value);
  batchPaddingRow.hidden = preset.key === "original";
  batchPaddingInput.value = String(preset.padding);
  batchPaddingLabel.textContent = `${preset.padding}%`;
  updateBatchNamePlaceholder();
});

batchPaddingInput.addEventListener("input", () => {
  batchPaddingLabel.textContent = `${batchPaddingInput.value}%`;
});

batchShadowEnable.addEventListener("change", () => {
  batchShadowControls.hidden = !batchShadowEnable.checked;
  updateBatchNamePlaceholder();
});

batchShadowPresetsEl.addEventListener("click", (event) => {
  const btn = event.target.closest(".bg-shadow-preset");
  if (!btn) return;
  batchShadowPreset = btn.dataset.preset;
  for (const el of batchShadowPresetsEl.querySelectorAll(".bg-shadow-preset")) {
    el.classList.toggle("active", el === btn);
  }
});

batchShadowOpacityInput.addEventListener("input", () => {
  batchShadowOpacityLabel.textContent = `${batchShadowOpacityInput.value}%`;
});

function readBatchOptions() {
  return {
    backgroundHex: batchBackgroundHex,
    gradient: batchGradient,
    frame: batchFrameSpecOrNull(),
    shadow: batchShadowEnable.checked
      ? {
          preset: batchShadowPreset,
          opacity: Number(batchShadowOpacityInput.value),
          angleDeg: null,
          distancePct: null,
        }
      : null,
    nameTemplate: batchNameTemplateInput.value.trim() || null,
  };
}

// ---- Batch run ----

function renderBatchRow(fileName) {
  const li = document.createElement("li");
  li.className = "file-card";
  li.dataset.file = fileName;
  li.title = fileName;
  const thumbEl = document.createElement("div");
  thumbEl.className = "file-thumb";
  thumbEl.innerHTML = '<span class="file-thumb-spinner"></span>';
  const nameEl = document.createElement("span");
  nameEl.className = "file-name";
  nameEl.textContent = fileName;
  const statusEl = document.createElement("span");
  statusEl.className = "file-status pending";
  bindText(statusEl, () => t("batch.waiting"));
  li.append(thumbEl, nameEl, statusEl);
  batchFileList.appendChild(li);
  return { thumbEl, statusEl };
}

/**
 * Shows the original image in `thumbEl` right away (with a spinner overlaid
 * on top, since it's still just the "before" picture), so the row isn't
 * blank while the real background-removal pass — which is much slower — is
 * still running. Swapped out for the real result once that pass finishes.
 */
async function showBeforeThumb(thumbEl, path) {
  try {
    const dataUrl = await invoke("preview_image", { path });
    if (thumbEl.dataset.settled) return; // already got the real result while this was loading
    thumbEl.innerHTML = '<div class="file-thumb-overlay"><span class="file-thumb-spinner"></span></div>';
    const img = document.createElement("img");
    img.src = dataUrl;
    img.alt = "";
    thumbEl.prepend(img);
  } catch {
    // Non-critical: the row just keeps showing a spinner until the real result arrives.
  }
}

/** Entry states: "pending" (waiting/running), "done", "error", "cancelled" (never ran). */
function batchCounts() {
  const counts = { pending: 0, done: 0, error: 0, cancelled: 0, total: 0 };
  for (const entry of batch?.entries ?? []) {
    counts[entry.status] += 1;
    counts.total += 1;
  }
  return counts;
}

function refreshBatchProgress() {
  const { done, error, total } = batchCounts();
  const finished = done + error;
  batchProgressFill.style.width = `${total > 0 ? (finished / total) * 100 : 0}%`;
  batchProgressLabel.textContent = `${finished} / ${total}`;
}

/** "3 done", "1 failed", ... for the non-zero counts. */
function batchCountParts({ done, error, cancelled }) {
  const parts = [];
  if (done > 0) parts.push(t("batch.countDone", { count: done }));
  if (error > 0) parts.push(t("batch.countFailed", { count: error }));
  if (cancelled > 0) parts.push(t("batch.countNotProcessed", { count: cancelled }));
  return parts;
}

/** Updates the summary line and the Retry / ZIP buttons from the entries' states. */
function updateBatchButtons() {
  const counts = batchCounts();
  const retryable = counts.error + counts.cancelled;

  bindText(batchSummaryEl, () => batchCountParts(counts).join(" · "));

  batchRetryBtn.hidden = busy || retryable === 0;
  const retryKey = counts.cancelled === 0 ? "batch.retryFailed" : "batch.processRemaining";
  bindText(batchRetryBtn, () => t(retryKey, { count: retryable }));
  // Android has no save-file dialog (see IS_ANDROID); outputs are already
  // published to the Gallery there.
  batchZipBtn.hidden = IS_ANDROID || busy || counts.done === 0;
}

function showEntryDone(entry, outputPath, afterDataUrl) {
  const { thumbEl, statusEl } = entry.row;
  entry.status = "done";
  entry.outputPath = outputPath;
  entry.message = null;
  lastBatchOutputDir = parentDir(outputPath);
  thumbEl.dataset.settled = "1";
  bindText(statusEl, () => t("common.done"));
  statusEl.className = "file-status done";
  statusEl.title = "";
  thumbEl.innerHTML = "";
  thumbEl.classList.add("checkerboard");
  const img = document.createElement("img");
  img.src = afterDataUrl;
  img.alt = "";
  thumbEl.appendChild(img);
}

function showEntryError(entry, message) {
  const { thumbEl, statusEl } = entry.row;
  entry.status = "error";
  entry.outputPath = null;
  entry.message = message ?? null;
  thumbEl.dataset.settled = "1";
  thumbEl.classList.remove("checkerboard");
  const text = () => (message ? localizeError(message) : t("batch.failed"));
  bindText(statusEl, () => {
    statusEl.title = text();
    return text();
  });
  statusEl.className = "file-status error";
  thumbEl.innerHTML = '<span class="file-thumb-error">!</span>';
}

function showEntryCancelled(entry, textKey) {
  const { thumbEl, statusEl } = entry.row;
  entry.status = "cancelled";
  thumbEl.dataset.settled = "1";
  bindText(statusEl, () => t(textKey));
  statusEl.className = "file-status pending";
  // Keep the "before" picture, but stop implying it's still being worked on.
  for (const el of thumbEl.querySelectorAll(".file-thumb-overlay, .file-thumb-spinner")) el.remove();
}

/** Puts a row back to "Waiting…" with its original image, ready to be re-run. */
function resetEntryForRetry(entry) {
  const { thumbEl, statusEl } = entry.row;
  entry.status = "pending";
  entry.message = null;
  delete thumbEl.dataset.settled;
  thumbEl.classList.remove("checkerboard");
  thumbEl.innerHTML = '<span class="file-thumb-spinner"></span>';
  bindText(statusEl, () => t("batch.waiting"));
  statusEl.className = "file-status pending";
  statusEl.title = "";
  showBeforeThumb(thumbEl, entry.path);
}

/**
 * Runs the backend batch for the entries at `indices` (positions in
 * `batch.entries`), updating rows as `batch-progress` events arrive.
 * Entries that never got a result - the user cancelled, or the run failed
 * outright - end up "cancelled" so they can be retried.
 */
async function runBatch(indices) {
  const { entries, options, outputDir: runOutputDir } = batch;

  const unlisten = await listen("batch-progress", (event) => {
    const { index, status, outputPath, afterDataUrl, message } = event.payload;
    const entry = entries[index];
    if (!entry) return;
    if (status === "done") {
      showEntryDone(entry, outputPath, afterDataUrl);
    } else {
      showEntryError(entry, message);
    }
    refreshBatchProgress();
  });

  let notRunKey = "batch.notProcessed";
  batchCancelBtn.disabled = false;
  batchCancelBtn.hidden = false;
  try {
    setStatus("status.removingMany");
    const summary = await invoke("remove_background_batch", {
      inputPaths: indices.map((i) => entries[i].path),
      positions: indices,
      total: entries.length,
      reservedOutputs: entries.filter((e) => e.status === "done").map((e) => e.outputPath),
      outputDir: runOutputDir,
      modelKey: selectedModelKey,
      exportFormat,
      options,
    });
    if (summary.cancelled) notRunKey = "batch.cancelled";
    setStatus(summary.cancelled ? "status.batchCancelled" : "status.batchComplete");
  } finally {
    unlisten();
    batchCancelBtn.hidden = true;
    for (const i of indices) {
      if (entries[i].status === "pending") showEntryCancelled(entries[i], notRunKey);
    }
  }
}

async function processBatch(paths) {
  if (busy) return;
  setBusy(true);
  let completed = false;
  batch = null;
  batchFileList.innerHTML = "";
  batchProgressFill.style.width = "0%";
  batchProgressLabel.textContent = "";
  bindText(batchSummaryEl, () => "");
  batchRetryBtn.hidden = true;
  batchZipBtn.hidden = true;

  setBatchSetupVisible(false);
  batchResult.hidden = false;

  try {
    setStatus("common.preparing");
    const expandedPaths = await invoke("expand_batch_paths", { paths });
    const entries = expandedPaths.map((path) => {
      const name = path.split(/[/\\]/).pop() ?? path;
      const row = renderBatchRow(name);
      showBeforeThumb(row.thumbEl, path);
      return { path, name, row, status: "pending", outputPath: null, message: null };
    });
    batch = { entries, options: readBatchOptions(), outputDir };
    batchProgressLabel.textContent = `0 / ${entries.length}`;

    await ensureModelReady(selectedModelKey);
    await runBatch(entries.map((_, i) => i));
    completed = true;
  } catch (err) {
    fail(err);
  } finally {
    setBusy(false);
    updateBatchButtons();
    if (completed) toastBatchOutcome();
  }
}

/** One summary toast once a batch run (or a retry) has settled. */
function toastBatchOutcome() {
  const counts = batchCounts();
  const { done, error, cancelled } = counts;
  const parts = batchCountParts(counts);
  if (parts.length === 0) return;

  const clean = error === 0 && cancelled === 0;
  const title = t(clean ? "batch.complete" : cancelled > 0 ? "batch.stopped" : "batch.finishedWithErrors");
  showToast(`${title} - ${parts.join(t("common.listSeparator"))}`, {
    kind: clean ? "success" : "warning",
    actionLabel: done > 0 && lastBatchOutputDir ? t("common.show") : null,
    onAction: () => revealSavedFile(lastBatchOutputDir),
  });
}

batchCancelBtn.addEventListener("click", async () => {
  batchCancelBtn.disabled = true;
  setStatus("status.cancelling");
  try {
    await invoke("cancel_batch");
  } catch (err) {
    fail(err);
  }
});

batchRetryBtn.addEventListener("click", async () => {
  if (busy || !batch) return;
  const indices = batch.entries
    .map((entry, i) => (entry.status === "error" || entry.status === "cancelled" ? i : -1))
    .filter((i) => i >= 0);
  if (indices.length === 0) return;

  setBusy(true);
  batchRetryBtn.hidden = true;
  batchZipBtn.hidden = true;
  for (const i of indices) resetEntryForRetry(batch.entries[i]);
  refreshBatchProgress();
  let completed = false;
  try {
    await ensureModelReady(selectedModelKey);
    await runBatch(indices);
    completed = true;
  } catch (err) {
    fail(err);
  } finally {
    setBusy(false);
    updateBatchButtons();
    if (completed) toastBatchOutcome();
  }
});

batchZipBtn.addEventListener("click", async () => {
  if (busy || !batch) return;
  const files = batch.entries.filter((e) => e.status === "done").map((e) => e.outputPath);
  if (files.length === 0) return;

  try {
    const dir = lastBatchOutputDir ?? batch.outputDir;
    const sep = dir && dir.includes("\\") && !dir.includes("/") ? "\\" : "/";
    const picked = await save({
      defaultPath: dir ? `${dir}${sep}unbagrnd-batch.zip` : "unbagrnd-batch.zip",
      filters: [{ name: t("batch.zipFilter"), extensions: ["zip"] }],
    });
    if (!picked) return;

    setBusy(true);
    setStatus("status.creatingZip");
    const zipPath = await invoke("export_batch_zip", { files, zipPath: picked });
    setStatus("status.zipSavedTo", { path: zipPath });
    toastSaved(t("status.zipSaved"), zipPath);
  } catch (err) {
    fail(err);
  } finally {
    setBusy(false);
    updateBatchButtons();
  }
});

function parentDir(path) {
  if (!path) return null;
  const sep = path.lastIndexOf("/") >= 0 ? "/" : "\\";
  const idx = path.lastIndexOf(sep);
  return idx >= 0 ? path.slice(0, idx) : path;
}

// ---------------------------------------------------------------------
// Drag & drop (real filesystem paths, via the Tauri webview)
// ---------------------------------------------------------------------

function setupDropzone(panel, el, onPaths) {
  const highlight = (on) => el.classList.toggle("drag-over", on);
  return { panel, el, onPaths, highlight };
}

const dropzones = [
  setupDropzone(panelSingle, singleDropzone, async (paths) => {
    if (paths.length > 0) await processSingle(paths[0]);
  }),
  setupDropzone(panelBatch, batchDropzone, async (paths) => {
    if (paths.length > 0) await processBatch(paths);
  }),
];

function activeDropzone() {
  // Only one mode is visible at a time, so route the native file drop to that
  // mode directly. Native backends do not report positions in consistent
  // coordinate units (notably Cocoa points on macOS), making hit-testing here
  // unreliable on Retina displays. A drop also replaces a finished result, but
  // not while a dialog or editor is on top.
  if (topOverlay()) return null;
  return dropzones.find((zone) => !zone.panel.hidden) ?? null;
}

async function setupDragAndDrop() {
  const webview = getCurrentWebview();
  await webview.onDragDropEvent((event) => {
    const payload = event.payload;
    if (payload.type === "enter" || payload.type === "over") {
      const zone = activeDropzone();
      for (const z of dropzones) z.highlight(z === zone);
    } else if (payload.type === "drop") {
      for (const z of dropzones) z.highlight(false);
      const zone = activeDropzone();
      if (zone && !busy) {
        zone.onPaths(payload.paths);
      }
    } else {
      for (const z of dropzones) z.highlight(false);
    }
  });
}

// ---------------------------------------------------------------------
// Resource usage (footer)
// ---------------------------------------------------------------------

async function pollResourceUsage() {
  try {
    const { cpuPercent, ramPercent } = await invoke("get_system_usage");
    bindText(resourceUsageEl, () => t("app.resources", { cpu: Math.round(cpuPercent), ram: Math.round(ramPercent) }));
  } catch {
    // Non-critical; leave the last known reading in place.
  }
}

// ---------------------------------------------------------------------
// Startup
// ---------------------------------------------------------------------

// ---------------------------------------------------------------------
// Keyboard shortcuts (desktop)
// ---------------------------------------------------------------------

const shortcutsOverlay = $("shortcuts-overlay");
const shortcutsBtn = $("shortcuts-btn");

function topOverlay() {
  if (!shortcutsOverlay.hidden) return "help";
  if (!settingsOverlay.hidden) return "settings";
  if (!refineOverlay.hidden) return "refine";
  if (!bgEditorOverlay.hidden) return "background";
  return null;
}

function toggleShortcutHelp() {
  if (!shortcutsOverlay.hidden) {
    shortcutsOverlay.hidden = true;
    return;
  }
  const list = $("shortcuts-list");
  list.innerHTML = "";
  for (const [keys, labelKey] of shortcutList(IS_MAC)) {
    const term = document.createElement("dt");
    const kbd = document.createElement("kbd");
    kbd.textContent = keys;
    term.appendChild(kbd);
    const label = document.createElement("dd");
    bindText(label, () => t(labelKey));
    list.append(term, label);
  }
  shortcutsOverlay.hidden = false;
}

shortcutsBtn.addEventListener("click", toggleShortcutHelp);
$("shortcuts-close-btn").addEventListener("click", toggleShortcutHelp);
shortcutsOverlay.addEventListener("click", (event) => {
  if (event.target === shortcutsOverlay) shortcutsOverlay.hidden = true;
});

function nudgeBrush(step) {
  const { min, max } = refineBrushSizeInput;
  const next = Math.min(Number(max), Math.max(Number(min), refineBrushPercent + step));
  refineBrushSizeInput.value = String(next);
  refineBrushSizeInput.dispatchEvent(new Event("input"));
}

/** Buttons are clicked rather than their handlers called, so a disabled one does nothing. */
function runShortcut(action) {
  const single = !panelSingle.hidden;
  const hasResult = single && !singleResult.hidden;
  const overlay = topOverlay();
  switch (action) {
    case "close":
      if (overlay === "help") shortcutsOverlay.hidden = true;
      else if (overlay === "settings") settingsCloseBtn.click();
      else if (overlay === "refine") refineDoneBtn.click();
      else bgEditorDoneBtn.click();
      break;
    case "help": toggleShortcutHelp(); break;
    case "settings":
      if (overlay === "settings") settingsCloseBtn.click();
      else settingsBtn.click();
      break;
    case "tabSingle": tabSingle.click(); break;
    case "tabBatch": tabBatch.click(); break;
    case "open":
      if (!busy) (single ? singlePickBtn : batchPickFilesBtn).click();
      break;
    case "openFolder":
      if (!busy) {
        activateTab("batch");
        batchPickFolderBtn.click();
      }
      break;
    case "save":
      if (overlay === "refine") refineDownloadBtn.click();
      else if (overlay === "background") bgEditorDownloadBtn.click();
      // A single result is written as soon as it is processed: point to it.
      else if (hasResult) toastSaved(t("status.imageSaved"), lastSingleOutputPath);
      else if (!single && !batchZipBtn.hidden) batchZipBtn.click();
      break;
    case "copy":
      if (overlay === "background") bgEditorCopyBtn.click();
      else if (hasResult) singleCopyBtn.click();
      break;
    case "another":
      if (busy) break;
      if (hasResult) singleResetBtn.click();
      else if (!single && !batchResult.hidden) batchResetBtn.click();
      break;
    case "refine":
      if (hasResult) singleRefineBtn.click();
      break;
    case "background":
      if (hasResult) singleEditBgBtn.click();
      break;
    case "undo": refineUndoBtn.click(); break;
    case "redo": refineRedoBtn.click(); break;
    case "erase":
    case "restore":
      refineModeRow.querySelector(`[data-mode="${action}"]`).click();
      break;
    case "brushSmaller": nudgeBrush(-2); break;
    case "brushLarger": nudgeBrush(2); break;
  }
}

/** A focused slider or checkbox should not swallow the single-letter shortcuts. */
function isTypingTarget(target) {
  if (target instanceof HTMLInputElement) return !["range", "checkbox", "color", "radio", "button"].includes(target.type);
  return isEditableTarget(target);
}

if (IS_ANDROID) {
  shortcutsBtn.hidden = true;
} else {
  document.addEventListener("keydown", (event) => {
    const action = matchShortcut(event, { overlay: topOverlay(), typing: isTypingTarget(event.target) }, IS_MAC);
    if (!action) return;
    // Selected text keeps the normal copy.
    if (action === "copy" && String(window.getSelection())) return;
    event.preventDefault();
    if (!event.repeat || ["undo", "redo", "brushSmaller", "brushLarger"].includes(action)) runShortcut(action);
  });
}

async function init() {
  // Read straight from the running build (tauri.conf.json's `version` at
  // build time) rather than a hardcoded string in index.html, which was
  // left stale through several releases before this.
  getVersion()
    .then((version) => {
      $("app-version").textContent = version;
    })
    .catch(() => {});

  // Load the text first so nothing below renders as a raw key. Settings can
  // override the language; until they arrive, follow the system.
  await loadCatalogs();
  activateTab("single");
  buildBatchSwatches();
  applyLanguage("auto");
  setStatus("common.ready");
  await setupDragAndDrop();

  pollResourceUsage();
  setInterval(pollResourceUsage, 2000);

  await listen("model-download-progress", (event) => {
    const { key, downloadedBytes, totalBytes } = event.payload;
    activeProgress[key] = { downloaded: downloadedBytes, total: totalBytes };
    renderModelBar();
    if (!settingsOverlay.hidden) renderSettingsModelList();
  });

  try {
    const [modelList, settings] = await Promise.all([invoke("list_models"), invoke("get_settings")]);
    models = modelList;
    selectedModelKey = settings.selectedModel;
    applyLanguage(settings.language);
    applyTheme(settings.theme);
    themeSelect.value = settings.theme;
    exportFormat = settings.exportFormat;
    exportFormatSelect.value = settings.exportFormat;
    populateModelSelect();
    renderModelBar();
    setStatus("common.ready");
  } catch (err) {
    setStatusError("status.loadFailed", err);
  }
}

/** Ads and the update prompt. Neither may ever get in the way of the app. */
async function startServices() {
  if (/Android/i.test(navigator.userAgent)) {
    invoke("check_play_update").catch(() => {});
    invoke("start_ads").catch(() => {});
    return;
  }
  const update = await findUpdate(await getVersion());
  if (!update) return;
  $("update-banner-text").textContent = t("update.available", { version: update.version });
  $("update-banner-get").onclick = () => window.__TAURI__.opener.openUrl(update.url).catch(fail);
  $("update-banner-close").onclick = () => ($("update-banner").hidden = true);
  $("update-banner").hidden = false;
}

/** The user finished one job and is starting another. */
function adBreak() {
  invoke("ad_break").catch(() => {});
}

singleResetBtn.addEventListener("click", adBreak);
batchResetBtn.addEventListener("click", adBreak);

const adPrivacyBtn = $("ad-privacy-btn");
adPrivacyBtn.addEventListener("click", () => invoke("ad_privacy_options").catch(fail));
$("settings-btn").addEventListener("click", () => {
  invoke("ad_privacy_required")
    .then((required) => ($("ad-privacy-section").hidden = !required))
    .catch(() => {});
});

init().then(startServices);
