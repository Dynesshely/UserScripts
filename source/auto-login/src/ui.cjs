"use strict";

const config = require("./config.cjs");
const selectors = require("./selectors.cjs");
const picker = require("./picker.cjs");

const STYLE_TEXT = [
  ":host { all: initial; }",
  ":host, :host * { box-sizing: border-box; }",
  ".al-fab {",
  "  position: fixed; right: 22px; bottom: 22px; width: 52px; height: 52px;",
  "  display: flex; align-items: center; justify-content: center;",
  "  border: 1px solid rgba(120, 120, 135, .28); border-radius: 50%;",
  "  background: #ffffff; color: #2563eb; cursor: pointer;",
  "  box-shadow: 0 10px 30px rgba(15, 23, 42, .18);",
  "  transition: transform .18s ease, box-shadow .18s ease; z-index: 2147483646;",
  "  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;",
  "}",
  ".al-fab:hover { transform: translateY(-2px) scale(1.03); box-shadow: 0 14px 34px rgba(15, 23, 42, .24); }",
  ".al-fab svg { width: 24px; height: 24px; }",
  ".al-layer { position: fixed; inset: 0; z-index: 2147483647; display: flex; align-items: center; justify-content: center; padding: 24px; }",
  ".al-layer[hidden] { display: none !important; }",
  ".al-mask { position: absolute; inset: 0; background: rgba(15, 23, 42, .45); backdrop-filter: blur(3px); animation: al-fade .18s ease; }",
  ".al-panel {",
  "  position: relative; width: min(520px, 100%); max-height: min(88vh, 760px); overflow: auto;",
  "  background: #ffffff; color: #0f172a; border-radius: 18px;",
  "  box-shadow: 0 30px 80px rgba(15, 23, 42, .35);",
  "  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif;",
  "  animation: al-pop .2s cubic-bezier(.2, .9, .3, 1.2);",
  "}",
  "@keyframes al-fade { from { opacity: 0; } to { opacity: 1; } }",
  "@keyframes al-pop { from { opacity: 0; transform: translateY(10px) scale(.98); } to { opacity: 1; transform: none; } }",
  ".al-head { display: flex; align-items: center; justify-content: space-between; padding: 22px 24px 10px; }",
  ".al-brand { display: flex; align-items: center; gap: 12px; }",
  ".al-title { font-size: 17px; font-weight: 700; line-height: 1.2; }",
  ".al-host { margin-top: 3px; font-size: 12px; color: #64748b; }",
  ".al-close {",
  "  width: 34px; height: 34px; border: none; border-radius: 10px; cursor: pointer;",
  "  background: transparent; color: #64748b; font-size: 22px; line-height: 1;",
  "  transition: background .15s ease, color .15s ease;",
  "}",
  ".al-close:hover { background: #f1f5f9; color: #0f172a; }",
  ".al-steps { display: flex; gap: 6px; padding: 6px 24px 0; margin: 0; list-style: none; }",
  ".al-step { display: flex; align-items: center; gap: 6px; flex: 1; min-width: 0; font-size: 12px; color: #94a3b8; }",
  ".al-step i {",
  "  width: 20px; height: 20px; border-radius: 50%; flex: none;",
  "  display: flex; align-items: center; justify-content: center;",
  "  border: 1px solid #cbd5e1; font-style: normal; font-size: 11px; font-weight: 600;",
  "  transition: all .18s ease;",
  "}",
  ".al-step span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }",
  ".al-step.is-active { color: #2563eb; font-weight: 600; }",
  ".al-step.is-active i { background: #2563eb; border-color: #2563eb; color: #fff; }",
  ".al-step.is-done { color: #16a34a; }",
  ".al-step.is-done i { background: #16a34a; border-color: #16a34a; color: #fff; }",
  ".al-form { padding: 16px 24px 22px; display: flex; flex-direction: column; gap: 14px; }",
  ".al-field { display: flex; flex-direction: column; gap: 6px; }",
  ".al-label { font-size: 12px; font-weight: 600; color: #475569; }",
  ".al-input {",
  "  width: 100%; height: 42px; padding: 0 12px; border-radius: 10px;",
  "  border: 1px solid #dbe2ea; background: #f8fafc; color: #0f172a;",
  "  font-size: 14px; outline: none; transition: border-color .15s ease, box-shadow .15s ease, background .15s ease;",
  "}",
  ".al-input:focus { border-color: #2563eb; background: #fff; box-shadow: 0 0 0 3px rgba(37, 99, 235, .16); }",
  ".al-field.is-guide .al-input { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37, 99, 235, .14); animation: al-pulse 1.6s ease-in-out infinite; }",
  "@keyframes al-pulse { 0%, 100% { box-shadow: 0 0 0 3px rgba(37, 99, 235, .12); } 50% { box-shadow: 0 0 0 6px rgba(37, 99, 235, .06); } }",
  ".al-field.is-invalid .al-input { border-color: #dc2626; box-shadow: 0 0 0 3px rgba(220, 38, 38, .12); }",
  ".al-pass { position: relative; display: block; }",
  ".al-pass .al-input { padding-right: 62px; }",
  ".al-eye {",
  "  position: absolute; top: 50%; right: 8px; transform: translateY(-50%);",
  "  height: 28px; padding: 0 10px; border: none; border-radius: 7px; cursor: pointer;",
  "  background: transparent; color: #2563eb; font-size: 12px; font-weight: 600;",
  "}",
  ".al-eye:hover { background: #eff6ff; }",
  ".al-row { display: flex; gap: 12px; }",
  ".al-field-half { flex: 1; min-width: 0; }",
  ".al-select-wrap { position: relative; display: block; }",
  ".al-select { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; height: 42px; padding: 0 36px 0 12px; border-radius: 10px; border: 1px solid #dbe2ea; background: #f8fafc; color: #0f172a; font-size: 14px; font-family: inherit; outline: none; cursor: pointer; user-select: none; transition: border-color .15s ease, box-shadow .15s ease, background .15s ease; }",
  ".al-select:focus, .al-select.is-open { border-color: #2563eb; background: #fff; box-shadow: 0 0 0 3px rgba(37, 99, 235, .16); }",
  ".al-select-value { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }",
  ".al-select-arrow { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); width: 16px; height: 16px; color: #64748b; pointer-events: none; transition: transform .15s ease; }",
  ".al-select.is-open .al-select-arrow { transform: translateY(-50%) rotate(180deg); }",
  ".al-select-menu { position: absolute; left: 0; right: 0; top: calc(100% + 6px); margin: 0; padding: 6px; list-style: none; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 16px 40px rgba(15, 23, 42, .18); z-index: 10; max-height: 240px; overflow: auto; }",
  ".al-select-menu[hidden] { display: none; }",
  ".al-select-option { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 9px 12px; border-radius: 8px; font-size: 14px; color: #334155; cursor: pointer; user-select: none; }",
  ".al-select-option:hover { background: #f1f5f9; color: #0f172a; }",
  ".al-select-option.is-selected { background: #eff6ff; color: #2563eb; font-weight: 600; }",
  ".al-select-option.is-selected::after { content: \"✓\"; font-size: 12px; }",
  ".al-switch { display: flex; align-items: center; gap: 10px; cursor: pointer; user-select: none; }",
  ".al-switch input { position: absolute; opacity: 0; pointer-events: none; }",
  ".al-switch-track { width: 40px; height: 24px; border-radius: 999px; background: #e2e8f0; position: relative; transition: background .18s ease; flex: none; }",
  ".al-switch-thumb { position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(15, 23, 42, .25); transition: transform .18s ease; }",
  ".al-switch input:checked + .al-switch-track { background: #2563eb; }",
  ".al-switch input:checked + .al-switch-track .al-switch-thumb { transform: translateX(16px); }",
  ".al-switch input:focus-visible + .al-switch-track { box-shadow: 0 0 0 3px rgba(37, 99, 235, .25); }",
  ".al-switch-text { font-size: 13px; color: #334155; }",
  ".al-terms { display: flex; gap: 10px; align-items: flex-start; padding: 12px; border-radius: 12px; background: #f8fafc; border: 1px solid #e2e8f0; cursor: pointer; }",
  ".al-terms input { width: 16px; height: 16px; margin: 2px 0 0; accent-color: #2563eb; flex: none; }",
  ".al-terms span { font-size: 12px; line-height: 1.6; color: #475569; }",
  ".al-terms.is-invalid { border-color: #dc2626; background: #fef2f2; }",
  ".al-actions { display: flex; gap: 10px; margin-top: 4px; flex-wrap: wrap; }",
  ".al-btn { height: 42px; padding: 0 18px; border-radius: 10px; border: 1px solid transparent; font-size: 14px; font-weight: 600; cursor: pointer; transition: transform .12s ease, background .15s ease, opacity .15s ease; }",
  ".al-btn:active { transform: scale(.98); }",
  ".al-btn-primary { flex: 1; background: #2563eb; color: #fff; }",
  ".al-btn-primary:hover { background: #1d4ed8; }",
  ".al-btn-ghost { background: transparent; color: #64748b; border-color: #dbe2ea; }",
  ".al-btn-ghost:hover { background: #f8fafc; color: #0f172a; }",
  ".al-hint { margin: 0; min-height: 18px; font-size: 12px; line-height: 1.5; color: #64748b; }",
  ".al-hint.is-error { color: #dc2626; }",
  ".al-hint.is-ok { color: #16a34a; }",
  ".al-btn-secondary { background: #eff6ff; color: #2563eb; border-color: #bfdbfe; }",
  ".al-btn-secondary:hover { background: #dbeafe; }",
  ".al-btn-block { width: 100%; margin-top: 2px; }",
  ".al-btn:disabled { opacity: .45; cursor: not-allowed; }",
  ".al-tour { position: fixed; inset: 0; pointer-events: none; z-index: 2147483647; }",
  ".al-tour-hole { position: fixed; display: none; border: 2px solid #2563eb; border-radius: 10px; box-shadow: 0 0 0 9999px rgba(15, 23, 42, .55); pointer-events: none; transition: left .15s ease, top .15s ease, width .15s ease, height .15s ease; }",
  ".al-tour-bubble { position: fixed; width: 360px; max-width: calc(100vw - 24px); background: #fff; color: #0f172a; border-radius: 14px; padding: 16px 18px; box-shadow: 0 20px 60px rgba(15, 23, 42, .4); pointer-events: auto; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }",
  ".al-tour-progress { font-size: 11px; font-weight: 700; letter-spacing: .08em; color: #2563eb; text-transform: uppercase; }",
  ".al-tour-title { margin-top: 6px; font-size: 15px; font-weight: 700; }",
  ".al-tour-text { margin-top: 6px; font-size: 13px; line-height: 1.6; color: #475569; }",
  ".al-tour-actions { display: flex; gap: 8px; margin-top: 14px; flex-wrap: wrap; }",
  ".al-tour-actions .al-btn { height: 34px; padding: 0 12px; font-size: 13px; }",
  ".al-tour-actions .al-btn-primary { flex: 1; }",
  ".al-picker { position: fixed; inset: 0; pointer-events: none; z-index: 2147483647; }",
  ".al-pick-hole { position: fixed; display: none; border: 2px solid #2563eb; border-radius: 8px; background: rgba(37, 99, 235, .08); pointer-events: none; }",
  ".al-pick-label { position: fixed; display: none; padding: 3px 8px; border-radius: 6px; background: #0f172a; color: #fff; font: 11px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; pointer-events: none; white-space: nowrap; }",
  ".al-pick-bar { position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%); width: min(560px, calc(100vw - 32px)); background: #fff; color: #0f172a; border-radius: 14px; box-shadow: 0 20px 60px rgba(15, 23, 42, .4); padding: 14px 18px; pointer-events: auto; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }",
  ".al-pick-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }",
  ".al-pick-badge { font-size: 11px; font-weight: 700; letter-spacing: .06em; color: #2563eb; }",
  ".al-pick-step { font-size: 11px; color: #64748b; }",
  ".al-pick-title { margin-top: 6px; font-size: 15px; font-weight: 700; }",
  ".al-pick-text { margin-top: 4px; font-size: 13px; line-height: 1.6; color: #475569; }",
  ".al-pick-actions { display: flex; gap: 8px; margin-top: 12px; flex-wrap: wrap; }",
  ".al-pick-actions .al-btn { height: 36px; padding: 0 14px; font-size: 13px; }",
  ".al-pick-steps { display: flex; flex-direction: column; gap: 6px; margin: 10px 0 0; padding: 0; list-style: none; max-height: 170px; overflow: auto; }",
  ".al-pick-steps-empty { padding: 10px 2px; font-size: 12px; color: #94a3b8; }",
  ".al-pick-step-item { display: flex; align-items: center; gap: 8px; padding: 7px 10px; border-radius: 8px; background: #f8fafc; border: 1px solid #e2e8f0; font-size: 13px; }",
  ".al-pick-step-check-wrap { display: flex; align-items: center; flex: none; }",
  ".al-pick-step-check { width: 14px; height: 14px; accent-color: #2563eb; cursor: pointer; }",
  ".al-pick-simulate { display: inline-flex; align-items: center; gap: 3px; flex: none; font-size: 11.5px; color: #64748b; cursor: pointer; }",
  ".al-pick-simulate input { width: 13px; height: 13px; accent-color: #2563eb; cursor: pointer; }",
  ".al-custom-box { margin-top: 12px; padding: 10px 12px; border: 1px dashed #cbd5e1; border-radius: 10px; background: #f8fafc; }",
  ".al-custom-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }",
  ".al-custom-hint { margin: 6px 0 0; font-size: 11.5px; line-height: 1.5; color: #94a3b8; }",
  ".al-custom-list { display: flex; flex-direction: column; gap: 6px; margin: 8px 0 0; padding: 0; list-style: none; }",
  ".al-custom-item { display: flex; align-items: center; gap: 6px; }",
  ".al-custom-item .al-custom-label { flex: 0 0 33%; }",
  ".al-custom-item .al-custom-value { flex: 1 1 auto; min-width: 0; }",
  ".al-custom-secret { display: inline-flex; align-items: center; gap: 3px; flex: none; font-size: 11.5px; color: #64748b; cursor: pointer; }",
  ".al-custom-secret input { width: 13px; height: 13px; accent-color: #2563eb; cursor: pointer; }",
  ".al-custom-remove { width: 24px; height: 24px; flex: none; border: none; border-radius: 6px; background: transparent; color: #94a3b8; font-size: 15px; line-height: 1; cursor: pointer; }",
  ".al-custom-remove:hover { background: #fee2e2; color: #dc2626; }",
  ".al-btn-mini { height: 26px; padding: 0 10px; font-size: 12px; }",
  ".al-pick-step-op.is-run { color: #2563eb; }",
  ".al-pick-step-no { display: flex; align-items: center; justify-content: center; width: 20px; height: 20px; border-radius: 50%; background: #e0e7ff; color: #2563eb; font-size: 11px; font-weight: 700; flex: none; }",
  ".al-pick-step-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #334155; }",
  ".al-pick-step-ops { display: flex; align-items: center; gap: 2px; flex: none; }",
  ".al-pick-step-op { width: 22px; height: 22px; border: none; border-radius: 6px; background: transparent; color: #64748b; font-size: 13px; line-height: 1; cursor: pointer; }",
  ".al-pick-step-op:hover { background: #e2e8f0; color: #0f172a; }",
  ".al-pick-step-op.is-danger:hover { background: #fee2e2; color: #dc2626; }",
  ".al-pick-wait-row { display: flex; align-items: center; gap: 8px; margin-top: 10px; font-size: 13px; color: #475569; }",
  ".al-pick-wait-row[hidden] { display: none; }",
  ".al-pick-press-row { display: flex; align-items: center; gap: 8px; margin-top: 10px; font-size: 13px; color: #475569; flex-wrap: wrap; }",
  ".al-pick-press-row[hidden] { display: none; }",
  ".al-pick-press-input { width: 150px; height: 34px; padding: 0 8px; border-radius: 8px; border: 1px solid #dbe2ea; background: #ffffff; color: #0f172a; font-size: 13px; outline: none; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }",
  ".al-pick-presets { display: inline-flex; gap: 4px; }",
  ".al-pick-preset { height: 26px; padding: 0 8px; border-radius: 6px; border: 1px solid #dbe2ea; background: #f8fafc; color: #475569; font-size: 12px; cursor: pointer; }",
  ".al-pick-preset:hover { background: #eef2f7; color: #0f172a; }",
  ".al-pick-wait-input { width: 92px; height: 34px; padding: 0 8px; border-radius: 8px; border: 1px solid #dbe2ea; background: #ffffff; color: #0f172a; font-size: 13px; outline: none; }",
  ".al-pick-text.is-error { color: #dc2626; }",
  ".al-toast {",
  "  position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%) translateY(8px);",
  "  padding: 10px 16px; border-radius: 10px; background: #0f172a; color: #fff;",
  "  font: 600 13px/1.4 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;",
  "  box-shadow: 0 10px 30px rgba(15, 23, 42, .3); opacity: 0; transition: opacity .18s ease, transform .18s ease;",
  "  z-index: 2147483647; pointer-events: none;",
  "}",
  ".al-toast.is-show { opacity: 1; transform: translateX(-50%) translateY(0); }",
  "@media (prefers-color-scheme: dark) {",
  "  .al-panel { background: #0f172a; color: #e2e8f0; }",
  "  .al-host, .al-label, .al-switch-text, .al-hint { color: #94a3b8; }",
  "  .al-input { background: #111c31; border-color: #24324a; color: #e2e8f0; }",
  "  .al-select { background: #111c31; border-color: #24324a; color: #e2e8f0; }",
  "  .al-select:focus, .al-select.is-open { background: #0b1526; }",
  "  .al-select-arrow { color: #94a3b8; }",
  "  .al-select-menu { background: #0f172a; border-color: #24324a; }",
  "  .al-select-option { color: #cbd5e1; }",
  "  .al-select-option:hover { background: #1e293b; color: #f1f5f9; }",
  "  .al-select-option.is-selected { background: #172554; color: #93c5fd; }",
  "  .al-input:focus { background: #0b1526; }",
  "  .al-close:hover { background: #1e293b; color: #e2e8f0; }",
  "  .al-switch-track { background: #334155; }",
  "  .al-terms { background: #111c31; border-color: #24324a; }",
  "  .al-terms span { color: #94a3b8; }",
  "  .al-terms.is-invalid { background: #2a1112; border-color: #7f1d1d; }",
  "  .al-btn-ghost { color: #94a3b8; border-color: #24324a; }",
  "  .al-btn-ghost:hover { background: #111c31; color: #e2e8f0; }",
  "  .al-step i { border-color: #334155; }",
  "  .al-eye:hover { background: #1e293b; }",
  "  .al-btn-secondary { background: #172554; color: #93c5fd; border-color: #1e3a8a; }",
  "  .al-btn-secondary:hover { background: #1e3a8a; }",
  "  .al-tour-bubble { background: #0f172a; color: #e2e8f0; }",
  "  .al-tour-text { color: #94a3b8; }",
  "  .al-pick-bar { background: #0f172a; color: #e2e8f0; }",
  "  .al-pick-text { color: #94a3b8; }",
  "  .al-pick-step-item { background: #111c31; border-color: #24324a; }",
  "  .al-pick-step-no { background: #172554; color: #93c5fd; }",
  "  .al-pick-step-text { color: #cbd5e1; }",
  "  .al-pick-step-op { color: #94a3b8; }",
  "  .al-pick-step-op:hover { background: #1e293b; color: #e2e8f0; }",
  "  .al-pick-wait-row { color: #94a3b8; }",
  "  .al-pick-wait-input { background: #111c31; border-color: #24324a; color: #e2e8f0; }",
  "  .al-pick-text.is-error { color: #f87171; }",
  "}",
].join("\n");

const FAB_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' +
  '<circle cx="12" cy="8" r="3.2"></circle>' +
  '<path d="M5 20c.7-3.4 3.4-5.4 7-5.4s6.3 2 7 5.4" stroke-linecap="round"></path>' +
  "</svg>";

let hostEl = null;
let shadowRoot = null;
let fabEl = null;
let layerEl = null;
let toastTimer = null;


let currentHostname = "";
let onSavedCallback = null;
let selectedSiteType = "1Panel";
let siteTypeMenuOpen = false;

function ensureRoot() {
  if (hostEl && hostEl.isConnected) {
    return;
  }

  hostEl = document.createElement("div");
  hostEl.id = "auto-login-ui-host";
  hostEl.style.setProperty("all", "initial", "important");
  document.documentElement.appendChild(hostEl);

  shadowRoot = hostEl.attachShadow({ mode: "open" });

  const style = document.createElement("style");
  style.textContent = STYLE_TEXT;
  shadowRoot.appendChild(style);

  layerEl = document.createElement("div");
  layerEl.className = "al-layer";
  layerEl.hidden = true;
  shadowRoot.appendChild(layerEl);
}

function stepMarkup() {
  return [
    '<ol class="al-steps">',
    '<li class="al-step" data-step="1"><i>1</i><span>填写账号</span></li>',
    '<li class="al-step" data-step="2"><i>2</i><span>确认站点</span></li>',
    '<li class="al-step" data-step="3"><i>3</i><span>勾选协议</span></li>',
    '<li class="al-step" data-step="4"><i>4</i><span>保存</span></li>',
    "</ol>",
  ].join("");
}

function panelMarkup() {
  return [
    '<div class="al-mask"></div>',
    '<section class="al-panel" role="dialog" aria-modal="true" aria-label="Auto Login 配置">',
    '  <header class="al-head">',
    '    <div class="al-brand">',
    '      <div><div class="al-title">Auto Login</div><div class="al-host"></div></div>',
    "    </div>",
    '    <button class="al-close" type="button" aria-label="关闭">×</button>',
    "  </header>",
    stepMarkup(),
    '  <form class="al-form" novalidate>',
    '    <label class="al-field" data-field="username">',
    '      <span class="al-label">用户名</span>',
    '      <input class="al-input" id="al-username" type="text" autocomplete="off" spellcheck="false" placeholder="请输入用户名或邮箱" />',
    "    </label>",
    '    <label class="al-field" data-field="password">',
    '      <span class="al-label">密码</span>',
    '      <span class="al-pass">',
    '        <input class="al-input" id="al-password" type="password" autocomplete="off" placeholder="请输入密码" />',
    '        <button class="al-eye" type="button" aria-label="显示密码">显示</button>',
    "      </span>",
    "    </label>",
    '    <div class="al-custom-box" data-field="custom_fields">',
    '      <div class="al-custom-head">',
    '        <span class="al-label">自定义表单项</span>',
    '        <button class="al-btn al-btn-ghost al-btn-mini" id="al-custom-add" type="button">+ 添加表单项</button>',
    "      </div>",
    '      <p class="al-custom-hint">用于用户名/密码之外的输入项（如验证码、租户名、TOTP）。示教时可把它们绑定到页面输入框。</p>',
    '      <ul class="al-custom-list" id="al-custom-list"></ul>',
    "    </div>",
    '    <div class="al-row">',
    '      <label class="al-field al-field-half" data-field="site_type">',
    '        <span class="al-label">站点类型</span>',
    '        <span class="al-select-wrap">',
    '          <div class="al-select" id="al-site-type" role="combobox" tabindex="0" aria-haspopup="listbox" aria-expanded="false" data-value="1Panel"><span class="al-select-value"></span></div>',
    '          <svg class="al-select-arrow" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 6l4 4 4-4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    '          <ul class="al-select-menu" id="al-site-type-menu" role="listbox" hidden></ul>',
    '        </span>',
    "      </label>",
    '      <label class="al-field al-field-half" data-field="site_entrance">',
    '        <span class="al-label">入口路径（可选）</span>',
    '        <input class="al-input" id="al-entrance" type="text" placeholder="如 /login" />',
    "      </label>",
    "    </div>",
    '    <label class="al-switch">',
    '      <input id="al-enabled" type="checkbox" />',
    '      <span class="al-switch-track"><span class="al-switch-thumb"></span></span>',
    '      <span class="al-switch-text">启用该站点的自动登录</span>',
    "    </label>",
    '    <label class="al-terms" data-field="terms">',
    '      <input id="al-terms" type="checkbox" />',
    "      <span></span>",
    "    </label>",
    '    <div class="al-actions">',
    '      <button class="al-btn al-btn-primary" type="submit">保存配置</button>',
    '      <button class="al-btn al-btn-secondary" id="al-tour" type="button">示教模式</button>',
    "    </div>",
    '    <button class="al-btn al-btn-ghost al-btn-block" id="al-clear" type="button">清除该站点配置</button>',
    '    <p class="al-hint"></p>',
    "  </form>",
    "</section>",
  ].join("");
}

function buildPanel() {
  ensureRoot();
  layerEl.innerHTML = panelMarkup();
  layerEl.querySelector(".al-host").textContent = currentHostname;
  layerEl.querySelector(".al-host").title = currentHostname;

  const termsText = layerEl.querySelector(".al-terms span");
  termsText.textContent = config.TERMS_TEXT;


  const typeMenu = layerEl.querySelector("#al-site-type-menu");
  const typeEntries = config.SITE_TYPES.map(function (type) {
    return { value: type, label: type };
  });
  typeEntries.push({ value: config.CUSTOM_SITE_TYPE, label: "自定义（本页示教）" });

  typeEntries.forEach(function (entry) {
    const option = document.createElement("li");
    option.className = "al-select-option";
    option.setAttribute("role", "option");
    option.setAttribute("data-value", entry.value);
    option.setAttribute("aria-selected", "false");
    option.textContent = entry.label;
    typeMenu.appendChild(option);
  });

  const toast = document.createElement("div");
  toast.className = "al-toast";
  layerEl.appendChild(toast);

  bindPanelEvents();
  return layerEl;
}

let customFieldsDraft = [];

function slugifyFieldId(text) {
  const base = String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base ? base.slice(0, 24) : "field";
}

function nextFieldId(existing, label) {
  const base = slugifyFieldId(label);
  const used = Object.create(null);
  existing.forEach(function (item) {
    used[item.id] = true;
  });
  if (!used[base]) {
    return base;
  }
  let index = 2;
  while (used[base + "-" + index]) {
    index++;
  }
  return base + "-" + index;
}

function renderCustomFields() {
  const el = cachedElements();
  if (!el.customList) {
    return;
  }

  el.customList.innerHTML = customFieldsDraft
    .map(function (field, index) {
      return [
        '<li class="al-custom-item" data-index="' + index + '">',
        '  <input class="al-input al-custom-label" data-index="' + index + '" type="text" maxlength="40" placeholder="名称（如 验证码）" value="' + escapeAttr(field.label) + '" />',
        '  <input class="al-input al-custom-value" data-index="' + index + '" type="' + (field.secret ? "password" : "text") + '" autocomplete="off" spellcheck="false" placeholder="值" value="' + escapeAttr(field.value) + '" />',
        '  <label class="al-custom-secret" title="按密码形式输入"><input type="checkbox" class="al-custom-secret-check" data-index="' + index + '"' + (field.secret ? " checked" : "") + " /> 私密</label>",
        '  <button class="al-custom-remove" type="button" data-act="remove-field" data-index="' + index + '" title="删除">×</button>',
        "</li>",
      ].join("");
    })
    .join("");

  bindCustomFieldEvents();
}

function escapeAttr(value) {
  return String(value === null || value === undefined ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function bindCustomFieldEvents() {
  const el = cachedElements();
  if (!el.customList) {
    return;
  }

  el.customList.querySelectorAll(".al-custom-label").forEach(function (input) {
    input.addEventListener("input", function () {
      const index = Number(input.getAttribute("data-index"));
      const field = customFieldsDraft[index];
      if (!field) {
        return;
      }
      const previousId = field.id;
      field.label = input.value.slice(0, 40);
      // 同步 id（若用户尚未引用过该字段，仍可跟随名称变化）
      if (field.autoId !== false) {
        field.id = nextFieldId(
          customFieldsDraft.filter(function (item) {
            return item !== field;
          }),
          field.label || "field"
        );
      }
      if (field.id !== previousId) {
        rekeySteps(previousId, field.id);
      }
    });
  });

  el.customList.querySelectorAll(".al-custom-value").forEach(function (input) {
    input.addEventListener("input", function () {
      const index = Number(input.getAttribute("data-index"));
      const field = customFieldsDraft[index];
      if (field) {
        field.value = input.value;
      }
      refreshSteps();
    });
  });

  el.customList.querySelectorAll(".al-custom-secret-check").forEach(function (input) {
    input.addEventListener("change", function () {
      const index = Number(input.getAttribute("data-index"));
      const field = customFieldsDraft[index];
      const valueInput = el.customList.querySelector(
        '.al-custom-value[data-index="' + index + '"]'
      );
      if (field) {
        field.secret = input.checked;
      }
      if (valueInput) {
        valueInput.type = input.checked ? "password" : "text";
      }
    });
  });

  el.customList.querySelectorAll('button[data-act="remove-field"]').forEach(function (button) {
    button.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      const index = Number(button.getAttribute("data-index"));
      const field = customFieldsDraft[index];
      if (!field) {
        return;
      }
      customFieldsDraft.splice(index, 1);
      renderCustomFields();
      refreshSteps();
    });
  });
}

function addCustomField() {
  if (customFieldsDraft.length >= config.MAX_CUSTOM_FIELDS) {
    showToast("最多 " + config.MAX_CUSTOM_FIELDS + " 个自定义表单项");
    return;
  }
  const id = nextFieldId(customFieldsDraft, "field");
  customFieldsDraft.push({ id: id, label: "", value: "", secret: false, autoId: true });
  renderCustomFields();
  const el = cachedElements();
  const inputs = el.customList.querySelectorAll(".al-custom-label");
  const last = inputs[inputs.length - 1];
  if (last) {
    last.focus();
  }
}

/**
 * 自定义字段 id 变化时，同步更新已保存示教步骤里对它的引用。
 */
function rekeySteps(previousId, nextId) {
  if (!previousId || !nextId || previousId === nextId) {
    return;
  }
  const store = config.loadCustomSite(currentHostname);
  if (!store) {
    return;
  }
  const oldField = "custom:" + previousId;
  const newField = "custom:" + nextId;
  let changed = false;
  const steps = store.steps.map(function (step) {
    if (step.action === "fill" && step.field === oldField) {
      changed = true;
      return Object.assign({}, step, { field: newField });
    }
    return step;
  });
  if (changed) {
    config.saveCustomSite(currentHostname, { steps: steps, updatedAt: Date.now() });
  }
}

function syncCustomFieldIds() {
  customFieldsDraft.forEach(function (field, index) {
    const previousId = field.id;
    field.id = nextFieldId(
      customFieldsDraft.filter(function (item, itemIndex) {
        return itemIndex < index;
      }),
      field.label || "field"
    );
    if (field.id !== previousId) {
      rekeySteps(previousId, field.id);
    }
  });
}

function cachedElements() {
  return {
    layer: layerEl,
    panel: layerEl.querySelector(".al-panel"),
    username: layerEl.querySelector("#al-username"),
    password: layerEl.querySelector("#al-password"),
    siteType: layerEl.querySelector("#al-site-type"),
    siteTypeValue: layerEl.querySelector(".al-select-value"),
    siteTypeMenu: layerEl.querySelector("#al-site-type-menu"),
    siteTypeOptions: Array.from(
      layerEl.querySelectorAll("#al-site-type-menu .al-select-option")
    ),
    entrance: layerEl.querySelector("#al-entrance"),
    customList: layerEl.querySelector("#al-custom-list"),
    customAdd: layerEl.querySelector("#al-custom-add"),
    customBox: layerEl.querySelector('[data-field="custom_fields"]'),
    enabled: layerEl.querySelector("#al-enabled"),
    terms: layerEl.querySelector("#al-terms"),
    eye: layerEl.querySelector(".al-eye"),
    save: layerEl.querySelector(".al-btn-primary"),
    clear: layerEl.querySelector("#al-clear"),
    tour: layerEl.querySelector("#al-tour"),
    close: layerEl.querySelector(".al-close"),
    mask: layerEl.querySelector(".al-mask"),
    hint: layerEl.querySelector(".al-hint"),
    toast: layerEl.querySelector(".al-toast"),
    steps: Array.from(layerEl.querySelectorAll(".al-step")),
    fields: {
      username: layerEl.querySelector('[data-field="username"]'),
      password: layerEl.querySelector('[data-field="password"]'),
      terms: layerEl.querySelector('[data-field="terms"]'),
    },
  };
}

function setSiteType(value) {
  selectedSiteType = value;
  const el = cachedElements();
  let label = value;

  el.siteTypeOptions.forEach(function (option) {
    const selected = option.getAttribute("data-value") === value;
    option.classList.toggle("is-selected", selected);
    option.setAttribute("aria-selected", selected ? "true" : "false");
    if (selected) {
      label = option.textContent || value;
    }
  });

  el.siteType.setAttribute("data-value", value);
  if (el.siteTypeValue) {
    el.siteTypeValue.textContent = label;
  }
  refreshSteps();
}

function openSiteTypeMenu() {
  const el = cachedElements();
  if (!el.siteTypeMenu) {
    return;
  }
  el.siteTypeMenu.hidden = false;
  el.siteType.classList.add("is-open");
  el.siteType.setAttribute("aria-expanded", "true");
  siteTypeMenuOpen = true;
}

function closeSiteTypeMenu() {
  if (!layerEl) {
    siteTypeMenuOpen = false;
    return;
  }
  const el = cachedElements();
  if (el.siteTypeMenu) {
    el.siteTypeMenu.hidden = true;
  }
  if (el.siteType) {
    el.siteType.classList.remove("is-open");
    el.siteType.setAttribute("aria-expanded", "false");
  }
  siteTypeMenuOpen = false;
}

function toggleSiteTypeMenu() {
  if (siteTypeMenuOpen) {
    closeSiteTypeMenu();
  } else {
    openSiteTypeMenu();
  }
}

function bindPanelEvents() {
  const el = cachedElements();

  el.mask.addEventListener("click", closePanel);
  el.close.addEventListener("click", closePanel);

  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && layerEl && !layerEl.hidden) {
        if (siteTypeMenuOpen) {
          closeSiteTypeMenu();
          return;
        }
        closePanel();
      }
    },
    true
  );

  el.eye.addEventListener("click", () => {
    const show = el.password.type === "password";
    el.password.type = show ? "text" : "password";
    el.eye.textContent = show ? "隐藏" : "显示";
    el.eye.setAttribute("aria-label", show ? "隐藏密码" : "显示密码");
  });

  const refresh = () => refreshSteps();
  el.username.addEventListener("input", refresh);
  el.password.addEventListener("input", refresh);
  el.terms.addEventListener("change", refresh);
  el.enabled.addEventListener("change", refresh);
  el.entrance.addEventListener("input", refresh);

  el.siteType.addEventListener("click", function (event) {
    event.stopPropagation();
    toggleSiteTypeMenu();
  });

  el.siteType.addEventListener("keydown", function (event) {
    if (
      event.key === "Enter" ||
      event.key === " " ||
      event.key === "ArrowDown"
    ) {
      event.preventDefault();
      event.stopPropagation();
      openSiteTypeMenu();
    } else if (event.key === "Escape") {
      event.stopPropagation();
      closeSiteTypeMenu();
    }
  });

  el.siteTypeOptions.forEach(function (option) {
    option.addEventListener("click", function (event) {
      event.stopPropagation();
      setSiteType(option.getAttribute("data-value"));
      closeSiteTypeMenu();
    });
  });

  document.addEventListener(
    "click",
    function (event) {
      if (!siteTypeMenuOpen) {
        return;
      }
      const path = event.composedPath ? event.composedPath() : [];
      const inside = path.some(function (node) {
        return node === el.siteType || node === el.siteTypeMenu;
      });
      if (!inside) {
        closeSiteTypeMenu();
      }
    },
    true
  );

  layerEl.querySelector("form").addEventListener("submit", (event) => {
    event.preventDefault();
    savePanel();
  });

  el.tour.addEventListener("click", startInstruct);

  if (el.customAdd) {
    el.customAdd.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      addCustomField();
    });
  }

  el.clear.addEventListener("click", () => {
    const next = config.clearConfig(currentHostname);
    showToast("已清除该站点的配置");
    if (typeof onSavedCallback === "function") {
      onSavedCallback(next);
    }
    closePanel();
  });
}

function setInvalid(fieldName, invalid) {
  const el = cachedElements();
  const target = el.fields[fieldName];
  if (!target) {
    return;
  }
  target.classList.toggle("is-invalid", Boolean(invalid));
}

function currentDraft() {
  const el = cachedElements();
  syncCustomFieldIds();
  return {
    username: el.username.value.trim(),
    password: el.password.value,
    custom_fields: customFieldsDraft.map(function (field) {
      return {
        id: field.id,
        label: field.label || field.id,
        value: field.value,
      };
    }),
    site_type: el.siteType.getAttribute("data-value") || selectedSiteType,
    site_enabled: el.enabled.checked,
    site_entrance: el.entrance.value.trim(),
    terms_accepted: el.terms.checked,
  };
}

function refreshSteps() {
  const el = cachedElements();
  const draft = currentDraft();

  const hasUsername =
    draft.username !== "" && draft.username !== config.FIELD_DEFAULTS.username;
  const hasCustomValue = (customFieldsDraft || []).some(function (field) {
    return field.value !== "";
  });
  const done = [
    hasUsername || draft.password !== "" || hasCustomValue,
    draft.site_type !== "",
    draft.terms_accepted,
    false,
  ];

  const activeIndex = done.findIndex((value) => !value);
  const steps = el.steps;

  steps.forEach((step, index) => {
    step.classList.toggle("is-done", done[index]);
    step.classList.toggle("is-active", index === activeIndex);
  });

  const guiding =
    activeIndex === 0
      ? "username"
      : activeIndex === 1
      ? "site_type"
      : activeIndex === 2
      ? "terms"
      : null;

  Object.entries(el.fields).forEach(([name, field]) => {
    field.classList.toggle(
      "is-guide",
      name === guiding || (name === "terms" && guiding === "terms")
    );
  });

  const hints = [
    "第 1 步：填写该站点的用户名和/或密码，也可以只填自定义表单项；保存后都会保存在本机。",
    "第 2 步：确认站点类型，脚本会按对应站点的登录表单选择器自动填充。",
    "第 3 步：勾选同意说明，账号密码只会保存在本机浏览器存储中。",
    "第 4 步：点击「保存配置」，配置完成后即可自动登录。",
  ];

  if (activeIndex >= 0) {
    el.hint.textContent = hints[activeIndex] || "";
    el.hint.className = "al-hint";
  } else {
    el.hint.textContent = "配置完整，点击「保存配置」生效。";
    el.hint.className = "al-hint is-ok";
  }

  setInvalid("username", false);
  setInvalid("password", false);
  setInvalid("terms", false);
}

function showToast(message) {
  const el = cachedElements();
  if (!el.toast) {
    return;
  }
  el.toast.textContent = message;
  el.toast.classList.add("is-show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.classList.remove("is-show");
  }, 2200);
}

function savePanel() {
  const el = cachedElements();
  const draft = currentDraft();
  let hasError = false;

  const hasUsername =
    draft.username !== "" && draft.username !== config.FIELD_DEFAULTS.username;
  const hasPassword = draft.password !== "";

  syncCustomFieldIds();
  const hasCustomValue = customFieldsDraft.some(function (field) {
    return field.value !== "";
  });

  setInvalid("username", !hasUsername);
  setInvalid("password", !hasPassword);

  if (!hasUsername && !hasPassword && !hasCustomValue) {
    hasError = true;
  }

  if (!draft.terms_accepted) {
    setInvalid("terms", true);
    hasError = true;
  }

  if (hasError) {
    el.hint.textContent = "用户名和密码至少填写一项，并勾选使用说明。";
    el.hint.className = "al-hint is-error";
    showToast("还有必填项未完成");
    return;
  }

  const next = config.saveConfig(currentHostname, {
    ...draft,
    site_enabled: el.enabled.checked,
  });

  if (typeof onSavedCallback === "function") {
    onSavedCallback(next);
  }

  el.hint.textContent = "配置已保存。刷新页面或重新进入登录页即可自动填充。";
  el.hint.className = "al-hint is-ok";
  el.save.textContent = "已保存";
  showToast("配置已保存");

  const steps = el.steps;
  steps.forEach((step) => {
    step.classList.remove("is-active");
    step.classList.add("is-done");
  });
  Object.values(el.fields).forEach((field) => {
    field.classList.remove("is-guide", "is-invalid");
  });

  updateFabVisibility(next);
}

function applyConfigToPanel(cfg) {
  const el = cachedElements();
  el.username.value = cfg.username === config.FIELD_DEFAULTS.username ? "" : cfg.username;
  el.password.value = cfg.password === config.FIELD_DEFAULTS.password ? "" : cfg.password;
  setSiteType(cfg.site_type);
  el.entrance.value = cfg.site_entrance || "";

  const configured = Boolean(
    (cfg.username && cfg.username !== config.FIELD_DEFAULTS.username) ||
      cfg.password ||
      (cfg.custom_fields || []).some(function (field) {
        return field.value !== "";
      })
  );
  // 首次配置时默认勾选启用，避免用户填完账号却忘记打开开关
  el.enabled.checked = Boolean(cfg.site_enabled) || !configured;
  el.terms.checked = Boolean(cfg.terms_accepted);
  el.password.type = "password";
  el.eye.textContent = "显示";
  el.save.textContent = "保存配置";

  customFieldsDraft = (cfg.custom_fields || []).map(function (field) {
    return {
      id: field.id,
      label: field.label === field.id ? "" : field.label,
      value: field.value,
      secret: false,
      autoId: false,
    };
  });
  renderCustomFields();

  refreshSteps();
}

function openPanel(hostname, cfg, onSaved) {
  ensureRoot();
  currentHostname = hostname;
  onSavedCallback = onSaved;

  if (!layerEl.querySelector(".al-panel")) {
    buildPanel();
  }

  layerEl.querySelector(".al-host").textContent = hostname;
  layerEl.querySelector(".al-host").title = hostname;

  applyConfigToPanel(cfg);
  layerEl.hidden = false;

  const el = cachedElements();
  setTimeout(() => {
    if (layerEl.hidden) {
      return;
    }
    if (!el.username.value) {
      el.username.focus();
    } else if (!el.password.value) {
      el.password.focus();
    } else if (!el.terms.checked) {
      el.terms.focus();
    } else {
      el.save.focus();
    }
  }, 60);
}

function closePanel() {
  if (!layerEl) {
    return;
  }
  if (siteTypeMenuOpen) {
    closeSiteTypeMenu();
  }
  layerEl.hidden = true;
}

function updateFabVisibility(cfg) {
  const hasUsername =
    Boolean(cfg.username) && cfg.username !== config.FIELD_DEFAULTS.username;
  const hasCustomValue = (cfg.custom_fields || []).some(function (field) {
    return field.value !== "";
  });
  const incomplete =
    !cfg.terms_accepted || (!hasUsername && !cfg.password && !hasCustomValue);

  if (!incomplete) {
    if (fabEl) {
      fabEl.remove();
      fabEl = null;
    }
    return;
  }

  if (fabEl) {
    return;
  }

  ensureRoot();
  fabEl = document.createElement("button");
  fabEl.type = "button";
  fabEl.className = "al-fab";
  fabEl.title = "配置 Auto Login";
  fabEl.setAttribute("aria-label", "配置 Auto Login");
  fabEl.innerHTML = FAB_SVG;
  fabEl.addEventListener("click", () => {
    if (typeof fabEl.__open === "function") {
      fabEl.__open();
    }
  });
  shadowRoot.appendChild(fabEl);
}

function mountSetupFab(hostname, cfg, onOpen) {
  updateFabVisibility(cfg);
  if (fabEl) {
    fabEl.__open = () => onOpen(hostname);
  }
}

/* ---------- 示教：教脚本识别本页登录表单 ---------- */

function startInstruct() {
  if (layerEl) {
    layerEl.hidden = true;
  }

  const saved = config.loadCustomSite(currentHostname);
  const el = cachedElements();

  picker.startPicker({
    hostEl: hostEl,
    shadowRoot: shadowRoot,
    hostname: currentHostname,
    initialSteps: saved ? saved.steps : [],
    credentials: {
      username: el.username ? el.username.value.trim() : "",
      password: el.password ? el.password.value : "",
      custom_fields: customFieldsDraft.map(function (field) {
        return { id: field.id, label: field.label || field.id, value: field.value };
      }),
    },
    customFields: customFieldsDraft.map(function (field) {
      return { id: field.id, label: field.label || field.id };
    }),
    onDone: function () {
      if (layerEl) {
        layerEl.hidden = false;
      }
      const el = cachedElements();
      setSiteType(config.CUSTOM_SITE_TYPE);
      el.hint.textContent =
        "示教完成：已记录本站点的登录步骤，站点类型已切换为「自定义（本页示教）」。填写账号后保存即可。";
      el.hint.className = "al-hint is-ok";
      showToast("示教完成");
      refreshSteps();
    },
    onCancel: function () {
      if (layerEl) {
        layerEl.hidden = false;
      }
    },
  });
}

module.exports = {
  openPanel,
  closePanel,
  mountSetupFab,
  updateFabVisibility,
};