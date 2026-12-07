"use strict";

/**
 * 示教步骤执行器（供拾取器「执行选中步骤」使用）
 *
 * 与 index.cjs 的登录回放逻辑类似，但独立实现：
 *   - fill：填充用户名 / 密码并触发 input / change，然后聚焦
 *   - click：点击目标元素
 *   - press：向当前焦点发送按键 / 组合键
 *   - wait：等待指定毫秒
 */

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

function sleep(ms) {
  return new Promise(function (resolve) {
    setTimeout(resolve, ms);
  });
}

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

function setNativeValue(element, value) {
  try {
    const prototype = Object.getPrototypeOf(element);
    const descriptor = Object.getOwnPropertyDescriptor(prototype, "value");
    if (descriptor && typeof descriptor.set === "function") {
      descriptor.set.call(element, value);
      return;
    }
  } catch (error) {
    /* 回退到直接赋值 */
  }
  element.value = value;
}

function dispatchInputEvent(element, text) {
  try {
    element.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        cancelable: false,
        inputType: "insertText",
        data: text,
      })
    );
  } catch (error) {
    element.dispatchEvent(new Event("input", { bubbles: true }));
  }
}

function fillElement(element, value) {
  setNativeValue(element, value);
  dispatchInputEvent(element, value);
  element.dispatchEvent(new Event("change", { bubbles: true }));
  try {
    if (typeof element.focus === "function") {
      element.focus({ preventScroll: true });
    }
  } catch (error) {
    /* focus 失败不影响填充 */
  }
}

/**
 * 模拟真实键盘输入：先点击聚焦，再逐字符发送键盘事件并更新内容，
 * 让依赖 input / change / keydown 的站点（React、Vue 等）能感知到输入。
 */
async function simulateType(element, value) {
  const text = String(value === null || value === undefined ? "" : value);

  try {
    if (typeof element.click === "function") {
      element.click();
    }
  } catch (error) {
    /* 点击失败不影响后续输入 */
  }

  try {
    if (typeof element.focus === "function") {
      element.focus({ preventScroll: true });
    }
  } catch (error) {
    /* focus 失败不影响后续输入 */
  }

  setNativeValue(element, "");
  dispatchInputEvent(element, "");

  let current = "";
  const chars = Array.from(text);

  for (let index = 0; index < chars.length; index++) {
    const char = chars[index];
    current += char;

    try {
      element.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: char,
          bubbles: true,
          cancelable: true,
        })
      );
    } catch (error) {
      /* 键盘事件失败不影响赋值 */
    }

    setNativeValue(element, current);
    dispatchInputEvent(element, char);

    try {
      element.dispatchEvent(
        new KeyboardEvent("keyup", {
          key: char,
          bubbles: true,
          cancelable: true,
        })
      );
    } catch (error) {
      /* 键盘事件失败不影响赋值 */
    }

    await sleep(15);
  }

  element.dispatchEvent(new Event("change", { bubbles: true }));
}

function clickElement(element) {
  const target =
    (element.closest && element.closest("button, [role='button'], a")) ||
    element;
  target.click();
}

function waitForElement(selector, timeoutMs) {
  return new Promise(function (resolve) {
    const startedAt = Date.now();
    function poll() {
      const element = document.querySelector(selector);
      if (element) {
        resolve(element);
        return;
      }
      if (Date.now() - startedAt >= timeoutMs) {
        resolve(null);
        return;
      }
      setTimeout(poll, 300);
    }
    poll();
  });
}

/**
 * 依据字段名取出填充值：username / password / custom:<id>
 */
function resolveFieldValue(field, credentials) {
  const source = credentials || {};
  if (field === "username") {
    return source.username || "";
  }
  if (field === "password") {
    return source.password || "";
  }
  const fields = Array.isArray(source.custom_fields) ? source.custom_fields : [];
  const target = fields.find(function (item) {
    return item && item.id === field.replace(/^custom:/, "");
  });
  return target && typeof target.value === "string" ? target.value : "";
}

/**
 * 字段的可读名称，用于提示与日志
 */
function resolveFieldLabel(step, credentials) {
  const field = step && typeof step.field === "string" ? step.field : "";
  if (field === "username") {
    return "用户名";
  }
  if (field === "password") {
    return "密码";
  }
  const id = field.replace(/^custom:/, "");
  const fields =
    credentials && Array.isArray(credentials.custom_fields)
      ? credentials.custom_fields
      : [];
  const target = fields.find(function (item) {
    return item && item.id === id;
  });
  return target && target.label ? target.label : id || "自定义字段";
}

/**
 * 按顺序执行步骤。
 * @param {Array} steps 动作序列
 * @param {{username: string, password: string, custom_fields: Array}} credentials 填充用的账号密码与自定义字段
 * @param {{onStep?: function(number, object), onError?: function(number, object, Error), stepTimeout?: number}} handlers
 */
async function runSteps(steps, credentials, handlers) {
  const options = handlers || {};
  const stepTimeout = options.stepTimeout || 15000;

  for (let index = 0; index < steps.length; index++) {
    const step = steps[index];
    if (options.onStep) {
      options.onStep(index, step);
    }

    if (step.action === "wait") {
      await sleep(typeof step.ms === "number" ? step.ms : 1000);
      continue;
    }

    if (step.action === "press") {
      sendKeyCombo(step.key);
      await sleep(400);
      continue;
    }

    const element = await waitForElement(step.selector, stepTimeout);
    if (!element) {
      const error = new Error("未找到元素：" + step.selector);
      if (options.onError) {
        options.onError(index, step, error);
      }
      throw error;
    }

    if (step.action === "fill") {
      const value = resolveFieldValue(step.field, credentials);
      if (step.simulate) {
        await simulateType(element, value);
      } else {
        fillElement(element, value);
      }
    } else if (step.action === "click") {
      clickElement(element);
    }

    await sleep(400);
  }

  return true;
}

module.exports = {
  runSteps,
  parseKeyCombo,
  sendKeyCombo,
  fillElement,
  simulateType,
  resolveFieldValue,
  resolveFieldLabel,
};
