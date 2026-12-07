"use strict";

const selectors = require("./selectors.cjs");
const config = require("./config.cjs");
const runner = require("./runner.cjs");
const actions = require("./actions.cjs");
const ui = require("./ui.cjs");

const hostname = window.location.hostname;
const manifest = {
  selectors: selectors.selectors,
  fields: {
    username: config.FIELD_DEFAULTS.username,
    password: config.FIELD_DEFAULTS.password,
    site_type: config.FIELD_DEFAULTS.site_type,
    site_enabled: config.FIELD_DEFAULTS.site_enabled,
    site_entrance: config.FIELD_DEFAULTS.site_entrance,
  },
};

let current = config.loadConfig(hostname);

function debug(target) {
  console.log("[Auto Login] Debugging: " + target);
  switch (target) {
    case "manifest":
      console.log(manifest);
      break;
    case "current":
      console.log(current);
      break;
    default:
      console.log("Unknown target");
      break;
  }
}

function openSettings() {
  const cfg = config.loadConfig(hostname);
  ui.openPanel(hostname, cfg, function (next) {
    current = next;
    console.log("[Auto Login] 配置已更新", next.site_enabled);
  });
}

function registerMenus() {
  if (typeof GM_registerMenuCommand !== "function") {
    return;
  }

  GM_registerMenuCommand("Auto Login 设置", openSettings);

  GM_registerMenuCommand("Debug Manifest", function () {
    debug("manifest");
  });

  GM_registerMenuCommand("Debug Current", function () {
    debug("current");
  });
}

function fillInput(element, value) {
  element.value = value;
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
}

function clickElement(element) {
  const target =
    (element.closest && element.closest("button, [role='button'], a")) ||
    element;
  target.click();
}

const KEY_CODES = {
  Enter: 13,
  NumpadEnter: 13,
  Tab: 9,
  Escape: 27,
  Esc: 27,
  Space: 32,
  Backspace: 8,
  Delete: 46,
  ArrowUp: 38,
  ArrowDown: 40,
  ArrowLeft: 37,
  ArrowRight: 39,
  Home: 36,
  End: 35,
  PageUp: 33,
  PageDown: 34,
};

function parseKeyCombo(combo) {
  const parts = String(combo || "")
    .split("+")
    .map(function (part) {
      return part.trim();
    })
    .filter(Boolean);

  const init = { ctrlKey: false, altKey: false, shiftKey: false, metaKey: false };
  let key = "";

  parts.forEach(function (part) {
    const lower = part.toLowerCase();
    if (lower === "ctrl" || lower === "control") {
      init.ctrlKey = true;
    } else if (lower === "alt" || lower === "option") {
      init.altKey = true;
    } else if (lower === "shift") {
      init.shiftKey = true;
    } else if (
      lower === "meta" ||
      lower === "cmd" ||
      lower === "command" ||
      lower === "win"
    ) {
      init.metaKey = true;
    } else if (!key) {
      key = part;
    }
  });

  return { key: key, init: init };
}

/**
 * 在焦点元素上发送按键（可带修饰键组合）。
 * Enter 时额外尝试提交所在表单，兼容监听了 keydown / submit 的登录页。
 */
function sendKeyCombo(combo) {
  const parsed = parseKeyCombo(combo);
  if (!parsed.key) {
    return false;
  }

  const key = parsed.key;
  const keyCode = KEY_CODES[key] !== undefined ? KEY_CODES[key] : key.charCodeAt(0);
  const target = document.activeElement || document.body;
  const init = Object.assign({}, parsed.init, {
    key: key,
    code: key.length === 1 ? "Key" + key.toUpperCase() : key,
    keyCode: keyCode,
    which: keyCode,
    bubbles: true,
    cancelable: true,
    composed: true,
  });

  target.dispatchEvent(new KeyboardEvent("keydown", init));
  target.dispatchEvent(new KeyboardEvent("keyup", init));

  if (key === "Enter" || key === "NumpadEnter") {
    const form =
      (target.closest && target.closest("form")) ||
      document.querySelector("form");
    if (form) {
      if (typeof form.requestSubmit === "function") {
        form.requestSubmit();
      } else {
        const submit = form.querySelector(
          'button[type="submit"], input[type="submit"]'
        );
        if (submit) {
          submit.click();
        }
      }
    } else {
      document.dispatchEvent(new KeyboardEvent("keydown", init));
    }
  }

  return true;
}

/**
 * 回放示教得到的自定义登录流程
 * 支持“先填用户名，点击下一步，等密码框出现后再填密码”的两步式站点。
 */
function autoLoginCustom(cfg) {
  const customSite = config.loadCustomSite(hostname);

  if (!customSite || !customSite.steps || customSite.steps.length === 0) {
    console.warn("[Auto Login] 当前站点使用自定义类型，但还没有示教数据");
    return;
  }

  const POLL_INTERVAL = 300;
  const STEP_TIMEOUT = 15000;
  let index = 0;
  let stepStartedAt = Date.now();

  console.log(
    "[Auto Login] 开始执行示教流程，共 " + customSite.steps.length + " 步"
  );

  async function run() {
    if (index >= customSite.steps.length) {
      console.log("✅ 示教登录流程执行完毕");
      return;
    }

    if (Date.now() - stepStartedAt > STEP_TIMEOUT) {
      console.log("🔴 示教登录流程超时，未找到后续页面元素");
      return;
    }

    const step = customSite.steps[index];

    if (step.action === "press") {
      sendKeyCombo(step.key);
      console.log("⌨️ 已发送按键：" + step.key);
      index += 1;
      stepStartedAt = Date.now();
      setTimeout(run, 400);
      return;
    }

    if (step.action === "wait") {
      const waitMs = typeof step.ms === "number" ? step.ms : 1000;
      console.log("⏳ 等待 " + waitMs + " 毫秒");
      index += 1;
      stepStartedAt = Date.now();
      setTimeout(run, waitMs);
      return;
    }

    const element = document.querySelector(step.selector);

    if (!element) {
      setTimeout(run, POLL_INTERVAL);
      return;
    }

    if (step.action === "fill") {
      const value = runner.resolveFieldValue(step.field, cfg);
      const label = runner.resolveFieldLabel(step, cfg);
      if (step.simulate) {
        await runner.simulateType(element, value);
        console.log("✅ 已模拟输入" + label);
      } else {
        runner.fillElement(element, value);
        console.log("✅ 已填充" + label);
      }
    } else {
      clickElement(element);
      console.log("✅ 已点击：" + step.selector);
    }

    index += 1;
    stepStartedAt = Date.now();
    setTimeout(run, 400);
  }

  setTimeout(run, 200);
}

function autoLoginBody(cfg) {
  if (cfg.site_enabled === false) {
    console.log("🔴 当前站点未启用自动登录");
    return;
  }

  const AUTO_SUBMIT = true;
  const DEBOUNCE_TIME = 500;
  const OBSERVE_LIMIT = 15;

  var observedCount = 0;

  let debounceTimer;
  let observer;

  const selector = manifest.selectors.find(function (item) {
    return item.Name === cfg.site_type;
  });
  const usernameSelector = selector && selector.Selector ? selector.Selector.USERNAME : null;
  const passwordSelector = selector && selector.Selector ? selector.Selector.PASSWORD : null;

  if (!usernameSelector || !passwordSelector) {
    console.log("❌ 未找到站点类型「" + cfg.site_type + "」的登录选择器");
    return;
  }

  function triggerInputEvent(input) {
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function submitForm() {
    const login = selector.Login;
    const loginButtonSelector = login && login.Selector;
    const loginText = login && login.InnerText;

    if (!loginButtonSelector) {
      return;
    }

    const submitButton = document.querySelector(loginButtonSelector);
    var needsValidation = login.NeedsValidation;

    if (needsValidation) {
      try {
        const validator = login.Validator
          ? document.querySelector(login.Validator.Selector)
          : null;
        if (validator) {
          needsValidation = true;
          console.log("❌ 该站点要求验证，请用户手动验证后自行登录");
        }
      } catch (error) {
        needsValidation = false;
      }

      if (submitButton && !needsValidation) {
        submitButton.click();
        console.log("✅ 登录按钮点击成功");
      }

      return;
    }

    const spans = document.querySelectorAll(loginButtonSelector);
    const targetSpan = Array.from(spans).find(function (span) {
      return span.textContent.trim() === loginText;
    });

    if (targetSpan) {
      const button = targetSpan.closest("button");
      if (button) {
        button.click();
        console.log("✅ 登录按钮点击成功");
      }
      return;
    }

    if (submitButton) {
      submitButton.click();
      console.log("✅ 登录按钮点击成功");
    }
  }

  function stopObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
      console.log("🔴 已停止 DOM 观察");
    }
  }

  function fillInputs() {
    observedCount++;

    console.log("😎 正在尝试 (" + observedCount + "/" + OBSERVE_LIMIT + ")");

    if (observedCount >= OBSERVE_LIMIT) {
      console.log("🔴 观察已超时");
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
      stopObserver();
      return;
    }

    const usernameInput = document.querySelector(usernameSelector);
    const passwordInput = document.querySelector(passwordSelector);

    if (usernameInput) {
      usernameInput.value = cfg.username;
      triggerInputEvent(usernameInput);
      console.log("✅ 已填充用户名");
    } else {
      console.log("❌ 未找到用户名输入框");
    }

    if (passwordInput) {
      passwordInput.value = cfg.password;
      triggerInputEvent(passwordInput);
      console.log("✅ 已填充密码");
    } else {
      console.log("❌ 未找到密码输入框");
    }

    if (usernameInput && passwordInput) {
      if (AUTO_SUBMIT) {
        console.log("🚀 自动提交表单 ...");
        submitForm();
      }

      stopObserver();
      console.log("🔴 停止观察 DOM 变化");
    }
  }

  function debouncedFill() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(fillInputs, DEBOUNCE_TIME);
  }

  function initObserver() {
    observer = new MutationObserver(debouncedFill);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
    });
    console.log("👀 开始监听 DOM 变化 ...");
  }

  actions.prefix.forEach(function (action) {
    action(cfg);
  });

  fillInputs();

  if (
    !document.querySelector(usernameSelector) ||
    !document.querySelector(passwordSelector)
  ) {
    initObserver();
  }
}

function bootstrap() {
  console.log("🔵 Auto Login 脚本已加载 ...");
  registerMenus();

  if (current.site_enabled === false) {
    console.log("🔴 当前站点未启用自动登录");
    return;
  }

  if (!current.terms_accepted) {
    console.log("🟡 尚未同意使用说明");
    return;
  }

  const hasUsername =
    Boolean(current.username) &&
    current.username !== config.FIELD_DEFAULTS.username;
  const hasCustomValue = (current.custom_fields || []).some(function (item) {
    return item.value !== "";
  });
  if (!hasUsername && !current.password && !hasCustomValue) {
    console.log("🟡 尚未配置账号，点击页面右下角按钮或菜单项进行设置");
    return;
  }

  if (current.site_type === config.CUSTOM_SITE_TYPE) {
    autoLoginCustom(current);
    return;
  }

  autoLoginBody(current);
}

bootstrap();