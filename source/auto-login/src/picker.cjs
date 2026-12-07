"use strict";

const config = require("./config.cjs");
const runner = require("./runner.cjs");

/**
 * 示教拾取器（动作序列编辑器）
 *
 * 用户通过组合以下操作来教脚本处理当前站点的登录流程：
 *   - 填入用户名（选择页面元素）
 *   - 填入密码（选择页面元素）
 *   - 点击控件（选择页面元素）
 *   - 等待一定时间（不需要元素）
 *
 * 每一步都会保存到自定义站点配置里，登录时按顺序回放。
 */

const ACTION_DEFS = {
  "fill:username": { label: "填入用户名", needsElement: true },
  "fill:password": { label: "填入密码", needsElement: true },
  click: { label: "点击控件", needsElement: true },
  wait: { label: "等待一定时间", needsElement: false },
  press: { label: "发送按键", needsElement: false },
};

const MODIFIER_ALIASES = {
  ctrl: "Ctrl",
  control: "Ctrl",
  alt: "Alt",
  option: "Alt",
  shift: "Shift",
  meta: "Meta",
  cmd: "Meta",
  command: "Meta",
  win: "Meta",
};

/**
 * 把用户输入的按键串规范化为 "Ctrl+Shift+Enter" 形式。
 * 支持单键（Enter / Tab / Escape / 字母）与组合键（Ctrl+Enter 等）。
 */
function normalizeKeyCombo(value) {
  const parts = String(value || "")
    .split("+")
    .map(function (part) {
      return part.trim();
    })
    .filter(Boolean);

  const modifiers = [];
  let key = "";

  for (let index = 0; index < parts.length; index++) {
    const part = parts[index];
    const alias = MODIFIER_ALIASES[part.toLowerCase()];
    if (alias) {
      if (modifiers.indexOf(alias) < 0) {
        modifiers.push(alias);
      }
    } else if (!key) {
      key = part;
    }
  }

  if (!key) {
    return "";
  }

  const normalizedKey =
    key.length === 1
      ? key.toUpperCase()
      : key.charAt(0).toUpperCase() + key.slice(1).toLowerCase();
  return modifiers.concat(normalizedKey).join("+");
}

let state = null;

function escapeIdent(value) {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(value);
  }
  return String(value).replace(/([^a-zA-Z0-9_-])/g, "\\$1");
}

function escapeAttr(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function isUnique(selector, element) {
  try {
    const list = document.querySelectorAll(selector);
    return list.length === 1 && list[0] === element;
  } catch (error) {
    return false;
  }
}

function buildSelector(element) {
  if (!element || element.nodeType !== 1) {
    return null;
  }

  if (element.id) {
    const idSelector = "#" + escapeIdent(element.id);
    if (isUnique(idSelector, element)) {
      return idSelector;
    }
  }

  const attrs = [
    "name",
    "placeholder",
    "aria-label",
    "data-testid",
    "data-test",
    "type",
    "autocomplete",
  ];

  for (let index = 0; index < attrs.length; index++) {
    const attr = attrs[index];
    const value = element.getAttribute(attr);
    if (value) {
      const selector =
        element.tagName.toLowerCase() +
        "[" +
        attr +
        '="' +
        escapeAttr(value) +
        '"]';
      if (isUnique(selector, element)) {
        return selector;
      }
    }
  }

  const parts = [];
  let node = element;

  while (node && node.nodeType === 1) {
    let part = node.tagName.toLowerCase();

    if (node.id) {
      parts.unshift("#" + escapeIdent(node.id));
      break;
    }

    const parent = node.parentElement;
    if (parent) {
      const siblings = Array.prototype.filter.call(
        parent.children,
        function (child) {
          return child.tagName === node.tagName;
        }
      );
      if (siblings.length > 1) {
        part += ":nth-of-type(" + (siblings.indexOf(node) + 1) + ")";
      }
    }

    parts.unshift(part);

    const candidate = parts.join(" > ");
    if (isUnique(candidate, element)) {
      return candidate;
    }

    if (node === document.body) {
      break;
    }

    node = node.parentElement;
  }

  const fallback = parts.join(" > ");
  return isUnique(fallback, element) ? fallback : null;
}

function describeElement(element) {
  const tag = element.tagName.toLowerCase();
  const type = element.getAttribute("type");
  const placeholder = element.getAttribute("placeholder");
  const text = (element.textContent || "").trim().slice(0, 20);

  let label = tag;
  if (type) {
    label += '[type="' + type + '"]';
  }
  if (placeholder) {
    label += " · " + placeholder;
  } else if (text) {
    label += " · " + text;
  }
  return label;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isOwnUi(event) {
  const path = event.composedPath ? event.composedPath() : [];
  return path.indexOf(state.hostEl) >= 0;
}

function isPickable(element) {
  if (!element || element.nodeType !== 1) {
    return false;
  }
  if (element === document.documentElement || element === document.body) {
    return false;
  }
  if (element === state.hostEl) {
    return false;
  }
  return true;
}

function stepText(step) {
  if (step.action === "wait") {
    return "等待 " + (step.ms / 1000) + " 秒";
  }
  if (step.action === "press") {
    return "发送按键 · " + step.key;
  }
  let base = "点击控件";
  if (step.action === "fill") {
    if (step.field === "username") {
      base = "填入用户名";
    } else if (step.field === "password") {
      base = "填入密码";
    } else {
      const id = String(step.field || "").replace(/^custom:/, "");
      const field = (state && state.customFields ? state.customFields : []).find(
        function (item) {
          return item.id === id;
        }
      );
      base = "填入 " + (field && field.label ? field.label : id);
    }
  }
  const suffix = step.action === "fill" && step.simulate ? "（模拟输入）" : "";
  return (step.label ? base + " · " + step.label : base) + suffix;
}

function startPicker(options) {
  if (state) {
    return;
  }

  const initialSteps = Array.isArray(options.initialSteps) ? options.initialSteps : [];

  state = {
    hostEl: options.hostEl,
    shadowRoot: options.shadowRoot,
    hostname: options.hostname,
    onDone: options.onDone,
    onCancel: options.onCancel,
    mode: "edit",
    pickingAction: null,
    steps: initialSteps.map(function (step) {
      return Object.assign({}, step);
    }),
    selectedSteps: new Set(),
    credentials: options.credentials || {},
  customFields: Array.isArray(options.customFields) ? options.customFields : [],
    running: false,
    executingIndex: -1,
    waitSeconds: 1,
    root: null,
    hole: null,
    label: null,
    bar: null,
    raf: null,
    lastEvent: null,
    listeners: [],
  };

  buildUi();
  bindListeners();
  render();
}

function buildUi() {
  const root = document.createElement("div");
  root.className = "al-picker";
  root.innerHTML = [
    '<div class="al-pick-hole"></div>',
    '<div class="al-pick-label"></div>',
    '<div class="al-pick-bar"></div>',
  ].join("");

  state.shadowRoot.appendChild(root);
  state.root = root;
  state.hole = root.querySelector(".al-pick-hole");
  state.label = root.querySelector(".al-pick-label");
  state.bar = root.querySelector(".al-pick-bar");
}

function bindListeners() {
  const onMove = function (event) {
    if (state && state.mode === "picking") {
      scheduleHighlight(event);
    }
  };
  const onClick = function (event) {
    handleClick(event);
  };
  const onKey = function (event) {
    if (!state) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (state.mode === "picking") {
        state.mode = "edit";
        state.pickingAction = null;
        render();
      } else {
        cancel();
      }
      return;
    }

    // 拾取模式下用快捷键直接拾取当前悬停元素（不触发页面点击）
    if (
      state.mode === "picking" &&
      event.altKey &&
      event.shiftKey &&
      (event.code === "KeyP" || event.key === "P" || event.key === "p")
    ) {
      event.preventDefault();
      event.stopPropagation();
      const target = currentHoverTarget();
      if (target) {
        pickElement(target);
      } else {
        setStatus("请先把鼠标移到页面上的目标元素上，再按 Alt+Shift+P。", true);
      }
    }
  };

  // 拾取模式下拦截所有按下/抬起事件，避免控件在 mousedown / pointerdown 阶段就先触发动作
  const onBlock = function (event) {
    if (!state || state.mode !== "picking") {
      return;
    }
    if (isOwnUi(event)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
  };
  const onScroll = function () {
    if (state && state.mode === "picking") {
      scheduleHighlight(null);
    }
  };

  document.addEventListener("mousemove", onMove, true);
  document.addEventListener("mousedown", onBlock, true);
  document.addEventListener("mouseup", onBlock, true);
  document.addEventListener("pointerdown", onBlock, true);
  document.addEventListener("pointerup", onBlock, true);
  document.addEventListener("click", onClick, true);
  document.addEventListener("keydown", onKey, true);
  window.addEventListener("scroll", onScroll, true);
  window.addEventListener("resize", onScroll);

  state.listeners.push(
    function () {
      document.removeEventListener("mousemove", onMove, true);
    },
    function () {
      document.removeEventListener("mousedown", onBlock, true);
    },
    function () {
      document.removeEventListener("mouseup", onBlock, true);
    },
    function () {
      document.removeEventListener("pointerdown", onBlock, true);
    },
    function () {
      document.removeEventListener("pointerup", onBlock, true);
    },
    function () {
      document.removeEventListener("click", onClick, true);
    },
    function () {
      document.removeEventListener("keydown", onKey, true);
    },
    function () {
      window.removeEventListener("scroll", onScroll, true);
    },
    function () {
      window.removeEventListener("resize", onScroll);
    }
  );
}

function scheduleHighlight(event) {
  if (!state || state.mode !== "picking") {
    return;
  }
  state.lastEvent = event;
  if (state.raf) {
    return;
  }
  state.raf = requestAnimationFrame(function () {
    if (!state) {
      return;
    }
    state.raf = null;
    updateHighlight();
  });
}

function currentHoverTarget() {
  const event = state.lastEvent;
  if (event && event.target && isPickable(event.target) && !isOwnUi(event)) {
    return event.target;
  }
  return null;
}

function updateHighlight() {
  if (!state || !state.hole) {
    return;
  }

  const target = state.mode === "picking" ? currentHoverTarget() : null;
  if (!target) {
    state.hole.style.display = "none";
    state.label.style.display = "none";
    return;
  }

  const rect = target.getBoundingClientRect();
  state.hole.style.display = "block";
  state.hole.style.left = rect.left - 4 + "px";
  state.hole.style.top = rect.top - 4 + "px";
  state.hole.style.width = rect.width + 8 + "px";
  state.hole.style.height = rect.height + 8 + "px";

  state.label.style.display = "block";
  state.label.textContent = describeElement(target);
  state.label.style.left = Math.max(8, rect.left) + "px";
  state.label.style.top = Math.max(8, rect.top - 30) + "px";
}

function handleClick(event) {
  if (!state || state.mode !== "picking") {
    return;
  }
  if (isOwnUi(event)) {
    return;
  }

  const target = event.target;
  if (!isPickable(target)) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation();

  pickElement(target);
}

function pickElement(element) {
  const selector = buildSelector(element);
  if (!selector) {
    setStatus("无法为这个元素生成稳定的选择器，请换一个元素或换更具体的输入框 / 按钮。", true);
    return;
  }

  const actionKey = state.pickingAction;
  const label = describeElement(element);

  if (actionKey === "fill:username") {
    state.steps.push({
      action: "fill",
      field: "username",
      selector: selector,
      label: label,
      simulate: false,
    });
  } else if (actionKey === "fill:password") {
    state.steps.push({
      action: "fill",
      field: "password",
      selector: selector,
      label: label,
      simulate: false,
    });
  } else if (actionKey && actionKey.indexOf("fill:custom:") === 0) {
    state.steps.push({
      action: "fill",
      field: actionKey.slice("fill:".length),
      selector: selector,
      label: label,
      simulate: false,
    });
  } else {
    state.steps.push({ action: "click", selector: selector, label: label });
  }

  state.mode = "edit";
  state.pickingAction = null;
  render();
}

function setStatus(message, isError) {
  const text = state && state.bar ? state.bar.querySelector(".al-pick-text") : null;
  if (text) {
    text.textContent = message;
    text.className = "al-pick-text" + (isError ? " is-error" : "");
  }
}

function credentialError(steps) {
  const credentials = state.credentials || {};
  const missing = [];

  steps.forEach(function (step) {
    if (step.action !== "fill") {
      return;
    }
    const label = runner.resolveFieldLabel(step, credentials);
    const value = runner.resolveFieldValue(step.field, credentials);
    if (!value) {
      missing.push(label);
    }
  });

  if (!missing.length) {
    return "";
  }

  const unique = missing.filter(function (item, index) {
    return missing.indexOf(item) === index;
  });
  return "执行前请先在配置面板填写：" + unique.join("、") + "。";
}

function updateRunningStatus() {
  if (!state || !state.bar) {
    return;
  }
  const text = state.bar.querySelector(".al-pick-text");
  if (text) {
    const total = state.executingTotal || 0;
    const current = state.executingIndex + 1;
    text.textContent = "正在执行第 " + current + " / " + total + " 步…";
  }
}

function renderExecuting() {
  state.bar.innerHTML = [
    '<div class="al-pick-head">',
    '  <span class="al-pick-badge">示教模式</span>',
    '  <span class="al-pick-step">执行中</span>',
    "</div>",
    '<div class="al-pick-title">正在执行步骤…</div>',
    '<div class="al-pick-text">页面会按顺序执行你选择的步骤；执行完成后可以继续添加新的步骤。</div>',
  ].join("");
}

function executeSteps(list) {
  if (!state || state.running) {
    return;
  }
  if (!list.length) {
    setStatus("没有可执行的步骤。", true);
    return;
  }
  const errorText = credentialError(list);
  if (errorText) {
    setStatus(errorText, true);
    return;
  }

  state.running = true;
  state.mode = "executing";
  state.executingIndex = -1;
  state.executingTotal = list.length;
  render();

  runner
    .runSteps(list, state.credentials, {
      onStep: function (index) {
        if (!state) {
          return;
        }
        state.executingIndex = index;
        updateRunningStatus();
      },
    })
    .then(function () {
      if (!state) {
        return;
      }
      state.running = false;
      state.mode = "edit";
      render();
      setStatus("已执行 " + list.length + " 步，可以继续在页面上添加新的步骤。");
    })
    .catch(function (error) {
      if (!state) {
        return;
      }
      state.running = false;
      state.mode = "edit";
      render();
      setStatus(error && error.message ? error.message : "执行步骤时出错。", true);
    });
}

function render() {
  if (!state) {
    return;
  }
  if (state.mode === "picking") {
    renderPicking();
  } else if (state.mode === "executing") {
    renderExecuting();
  } else {
    renderEditor();
  }
  bindBarButtons();
}

function renderEditor() {
  const bar = state.bar;
  const stepItems = state.steps.map(function (step, index) {
    return [
      '<li class="al-pick-step-item">',
      '  <label class="al-pick-step-check-wrap" title="勾选后可执行这一步">',
      '    <input type="checkbox" class="al-pick-step-check" data-index="' + index + '"' + (state.selectedSteps.has(step) ? " checked" : "") + " />",
      "  </label>",
      '  <span class="al-pick-step-no">' + (index + 1) + "</span>",
      '  <span class="al-pick-step-text">' + escapeHtml(stepText(step)) + "</span>",
      step.action === "fill"
        ? '  <label class="al-pick-simulate" title="启用后先点击聚焦，再逐字符模拟键盘输入"><input type="checkbox" class="al-pick-simulate-check" data-index="' + index + '"' + (step.simulate ? " checked" : "") + " /> 模拟输入</label>"
        : "",
      '  <span class="al-pick-step-ops">',
      '    <button type="button" class="al-pick-step-op is-run" data-act="run-to" data-index="' + index + '" title="执行到此步">▶</button>',
      '    <button type="button" class="al-pick-step-op" data-act="up" data-index="' + index + '" title="上移">↑</button>',
      '    <button type="button" class="al-pick-step-op" data-act="down" data-index="' + index + '" title="下移">↓</button>',
      '    <button type="button" class="al-pick-step-op is-danger" data-act="del" data-index="' + index + '" title="删除">×</button>',
      "  </span>",
      "</li>",
    ].join("");
  });

  bar.innerHTML = [
    '<div class="al-pick-head">',
    '  <span class="al-pick-badge">示教模式</span>',
    '  <span class="al-pick-step">已添加 ' + state.steps.length + " 步</span>",
    "</div>",
    '<div class="al-pick-title">组合登录步骤</div>',
    '<div class="al-pick-text">按顺序添加操作。需要选择元素的步骤会先切换到页面拾取；「等待」用于密码框延迟出现等动态加载场景。勾选步骤可「执行选中步骤」，或点 ▶ 执行到该步，用于进入登录后的页面继续示教。「填入用户名 / 密码」步骤可勾选「模拟输入」：先点击聚焦，再逐字符模拟键盘输入，适合依赖真实 input / change 事件的站点。</div>',
    '<ul class="al-pick-steps">',
    stepItems.length
      ? stepItems.join("")
      : '<li class="al-pick-steps-empty">还没有添加步骤</li>',
    "</ul>",
    '<div class="al-pick-actions">',
    '  <button type="button" class="al-btn al-btn-secondary" data-act="pick-username">填入用户名</button>',
    '  <button type="button" class="al-btn al-btn-secondary" data-act="pick-password">填入密码</button>',
    state.customFields
      .map(function (field, index) {
        return (
          '  <button type="button" class="al-btn al-btn-secondary" data-act="pick-custom" data-custom-index="' +
          index +
          '">填入 ' +
          escapeHtml(field.label || field.id) +
          "</button>"
        );
      })
      .join(""),
    '  <button type="button" class="al-btn al-btn-secondary" data-act="pick-click">点击控件</button>',
    '  <button type="button" class="al-btn al-btn-secondary" data-act="press">发送按键</button>',
    '  <button type="button" class="al-btn al-btn-secondary" data-act="wait">等待</button>',
    "</div>",
    '<div class="al-pick-wait-row" hidden>',
    "  <span>等待</span>",
    '  <input type="number" class="al-pick-wait-input" min="0.1" max="30" step="0.1" value="' + state.waitSeconds + '" />',
    "  <span>秒</span>",
    '  <button type="button" class="al-btn al-btn-primary" data-act="add-wait">添加</button>',
    '  <button type="button" class="al-btn al-btn-ghost" data-act="cancel-wait">取消</button>',
    "</div>",
    '<div class="al-pick-press-row" hidden>',
    "  <span>按键</span>",
    '  <input type="text" class="al-pick-press-input" placeholder="Enter / Tab / Ctrl+Enter" maxlength="40" />',
    '  <span class="al-pick-presets">',
    '    <button type="button" class="al-pick-preset" data-key="Enter">Enter</button>',
    '    <button type="button" class="al-pick-preset" data-key="Tab">Tab</button>',
    '    <button type="button" class="al-pick-preset" data-key="Escape">Esc</button>',
    '    <button type="button" class="al-pick-preset" data-key="Ctrl+Enter">Ctrl+Enter</button>',
    "  </span>",
    '  <button type="button" class="al-btn al-btn-primary" data-act="add-press">添加</button>',
    '  <button type="button" class="al-btn al-btn-ghost" data-act="cancel-press">取消</button>',
    "</div>",
    '<div class="al-pick-actions">',
    '  <button type="button" class="al-btn al-btn-secondary" data-act="run-selected">执行选中步骤</button>',
    '  <button type="button" class="al-btn al-btn-secondary" data-act="run-all">执行全部</button>',
    "</div>",
    '<div class="al-pick-actions">',
    '  <button type="button" class="al-btn al-btn-primary" data-act="save">保存示教结果</button>',
    '  <button type="button" class="al-btn al-btn-ghost" data-act="restart">重来</button>',
    '  <button type="button" class="al-btn al-btn-ghost" data-act="exit">退出</button>',
    "</div>",
  ].join("");
}

function renderPicking() {
  const actionKey = state.pickingAction;
  let label = ACTION_DEFS[actionKey] ? ACTION_DEFS[actionKey].label : "选择元素";
  if (actionKey && actionKey.indexOf("fill:custom:") === 0) {
    const field = state.pickingCustomField;
    label = "填入 " + (field && field.label ? field.label : actionKey.slice(12));
  }

  state.bar.innerHTML = [
    '<div class="al-pick-head">',
    '  <span class="al-pick-badge">示教模式</span>',
    '  <span class="al-pick-step">拾取元素</span>',
    "</div>",
    '<div class="al-pick-title">' + escapeHtml(label) + "</div>",
    '<div class="al-pick-text">把鼠标移到页面上的目标元素上单击选中；也可以悬停后按 <b>Alt+Shift+P</b> 直接拾取。拾取时页面上的点击会被拦截，不会触发控件动作。</div>',
    '<div class="al-pick-actions">',
    '  <button type="button" class="al-btn al-btn-ghost" data-act="cancel-pick">取消拾取</button>',
    "</div>",
  ].join("");
}

function bindBarButtons() {
  if (!state || !state.bar) {
    return;
  }

  state.bar.querySelectorAll("button[data-act]").forEach(function (button) {
    button.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      handleAction(
        button.getAttribute("data-act"),
        Number(button.getAttribute("data-index")),
        button
      );
    });
  });

  state.bar.querySelectorAll(".al-pick-simulate-check").forEach(function (input) {
    input.addEventListener("change", function () {
      const index = Number(input.getAttribute("data-index"));
      const step = state.steps[index];
      if (!step || step.action !== "fill") {
        return;
      }
      step.simulate = input.checked;
      const texts = state.bar.querySelectorAll(".al-pick-step-text");
      if (texts[index]) {
        texts[index].textContent = stepText(step);
      }
    });
  });

  state.bar.querySelectorAll(".al-pick-step-check").forEach(function (input) {
    input.addEventListener("change", function () {
      const index = Number(input.getAttribute("data-index"));
      const step = state.steps[index];
      if (!step) {
        return;
      }
      if (input.checked) {
        state.selectedSteps.add(step);
      } else {
        state.selectedSteps.delete(step);
      }
    });
  });

  state.bar.querySelectorAll(".al-pick-preset").forEach(function (button) {
    button.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      const input = state.bar.querySelector(".al-pick-press-input");
      if (input) {
        input.value = button.getAttribute("data-key") || "";
        input.focus();
      }
    });
  });
}

function handleAction(action, index, button) {
  if (!state) {
    return;
  }

  if (action === "pick-username") {
    state.mode = "picking";
    state.pickingAction = "fill:username";
    render();
    return;
  }
  if (action === "pick-password") {
    state.mode = "picking";
    state.pickingAction = "fill:password";
    render();
    return;
  }
  if (action === "pick-custom") {
    const fieldIndex = Number(
      button ? button.getAttribute("data-custom-index") : NaN
    );
    const field = state.customFields[fieldIndex];
    if (!field) {
      setStatus("该自定义表单项不存在，请回到配置面板检查。", true);
      return;
    }
    state.pickingAction = "fill:custom:" + field.id;
    state.pickingCustomField = field;
    state.mode = "picking";
    render();
    return;
  }
  if (action === "pick-click") {
    state.mode = "picking";
    state.pickingAction = "click";
    render();
    return;
  }
  if (action === "wait") {
    const row = state.bar.querySelector(".al-pick-wait-row");
    if (row) {
      row.hidden = false;
      const input = row.querySelector(".al-pick-wait-input");
      if (input) {
        input.focus();
      }
    }
    return;
  }
  if (action === "press") {
    const row = state.bar.querySelector(".al-pick-press-row");
    if (row) {
      row.hidden = false;
      const input = row.querySelector(".al-pick-press-input");
      if (input) {
        input.focus();
        input.select();
      }
    }
    return;
  }
  if (action === "add-press") {
    const input = state.bar.querySelector(".al-pick-press-input");
    const key = normalizeKeyCombo(input ? input.value : "");
    if (!key) {
      setStatus("请输入要发送的按键，例如 Enter、Tab 或 Ctrl+Enter。", true);
      return;
    }
    state.steps.push({ action: "press", key: key });
    render();
    return;
  }
  if (action === "cancel-press") {
    const row = state.bar.querySelector(".al-pick-press-row");
    if (row) {
      row.hidden = true;
    }
    return;
  }
  if (action === "add-wait") {
    const input = state.bar.querySelector(".al-pick-wait-input");
    const seconds = input ? Number(input.value) : 1;
    const ms = Math.min(Math.max(Math.round((Number.isFinite(seconds) ? seconds : 1) * 1000), 100), 60000);
    state.waitSeconds = ms / 1000;
    state.steps.push({ action: "wait", ms: ms });
    render();
    return;
  }
  if (action === "cancel-wait") {
    const row = state.bar.querySelector(".al-pick-wait-row");
    if (row) {
      row.hidden = true;
    }
    return;
  }
  if (action === "del") {
    state.steps.splice(index, 1);
    render();
    return;
  }
  if (action === "up" && index > 0) {
    const item = state.steps[index];
    state.steps[index] = state.steps[index - 1];
    state.steps[index - 1] = item;
    render();
    return;
  }
  if (action === "down" && index < state.steps.length - 1) {
    const item = state.steps[index];
    state.steps[index] = state.steps[index + 1];
    state.steps[index + 1] = item;
    render();
    return;
  }
  if (action === "run-to") {
    if (index >= 0 && index < state.steps.length) {
      executeSteps(state.steps.slice(0, index + 1));
    }
    return;
  }
  if (action === "run-all") {
    executeSteps(state.steps.slice());
    return;
  }
  if (action === "run-selected") {
    const selected = state.steps.filter(function (step) {
      return state.selectedSteps.has(step);
    });
    if (!selected.length) {
      setStatus("请先勾选要执行的步骤。", true);
      return;
    }
    executeSteps(selected);
    return;
  }
  if (action === "cancel-pick") {
    state.mode = "edit";
    state.pickingAction = null;
    render();
    return;
  }
  if (action === "restart") {
    state.steps = [];
    render();
    return;
  }
  if (action === "save") {
    save();
    return;
  }
  if (action === "exit") {
    cancel();
  }
}

function save() {
  const store = config.saveCustomSite(state.hostname, {
    steps: state.steps,
    updatedAt: Date.now(),
  });

  if (!store) {
    setStatus(
      "步骤不完整：至少需要 1 个填写步骤（用户名或密码），以及「点击控件」或「发送按键」中的至少一个。",
      true
    );
    return;
  }

  const onDone = state.onDone;
  cleanup();
  if (typeof onDone === "function") {
    onDone(store);
  }
}

function cancel() {
  const onCancel = state.onCancel;
  cleanup();
  if (typeof onCancel === "function") {
    onCancel();
  }
}

function cleanup() {
  if (!state) {
    return;
  }

  state.listeners.forEach(function (off) {
    off();
  });

  if (state.raf) {
    cancelAnimationFrame(state.raf);
  }

  if (state.root) {
    state.root.remove();
  }

  state = null;
}

module.exports = {
  startPicker,
  buildSelector,
};
