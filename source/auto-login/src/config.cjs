"use strict";

/**
 * Auto Login 配置模型与存储
 *
 * - 站点凭据：auto-login-config-<hostname>（与旧版 GM_config 键一致，兼容旧数据）
 * - 自定义站点（示教结果）：auto-login-custom-site-<hostname>
 */

const CUSTOM_SITE_TYPE = "__custom__";

const SITE_TYPES = [
  "1Panel",
  "JumpServer",
  "DataEase",
  "Portainer",
  "OMV",
  "TrueNAS",
];

const FIELD_DEFAULTS = {
  username: "USERNAME",
  password: "PASSWORD",
  site_type: "1Panel",
  site_enabled: false,
  site_entrance: "",
};

const MAX_CUSTOM_FIELDS = 20;

/**
 * 规范化自定义表单项：id 用于示教步骤引用，label 用于界面展示，value 为填充内容。
 */
function normalizeCustomFields(raw) {
  if (!Array.isArray(raw)) {
    return [];
  }

  const seen = Object.create(null);
  const fields = [];

  raw.forEach(function (item) {
    if (!item || typeof item !== "object") {
      return;
    }
    if (fields.length >= MAX_CUSTOM_FIELDS) {
      return;
    }

    let id = typeof item.id === "string" ? item.id.trim() : "";
    if (!/^[a-z0-9][a-z0-9_-]{0,31}$/.test(id)) {
      return;
    }
    if (seen[id]) {
      return;
    }

    const label =
      typeof item.label === "string" && item.label.trim() !== ""
        ? item.label.trim().slice(0, 40)
        : id;
    const value = typeof item.value === "string" ? item.value : "";

    seen[id] = true;
    fields.push({ id: id, label: label, value: value });
  });

  return fields;
}

const TERMS_TEXT =
  "我已知晓：账号密码仅保存在本机浏览器存储中，不会上传到任何服务器；" +
  "脚本会在匹配的登录页面自动填充并提交表单。";

const ACTIONS = {
  FILL_USERNAME: "fill:username",
  FILL_PASSWORD: "fill:password",
  CLICK: "click",
  PRESS: "press",
};

function storageKey(hostname) {
  return "auto-login-config-" + hostname;
}

function customSiteKey(hostname) {
  return "auto-login-custom-site-" + hostname;
}

function gmGet(key, fallback) {
  try {
    if (typeof GM_getValue === "function") {
      return GM_getValue(key, fallback);
    }
  } catch (error) {
    console.warn("[Auto Login] 读取配置失败", error);
  }

  return fallback;
}

function gmSet(key, value) {
  try {
    if (typeof GM_setValue === "function") {
      GM_setValue(key, value);
      return true;
    }
  } catch (error) {
    console.warn("[Auto Login] 保存配置失败", error);
  }

  return false;
}

function customFieldKey(id) {
  return "custom:" + id;
}

function parseStored(raw) {
  if (raw === null || raw === undefined || raw === "") {
    return null;
  }

  if (typeof raw === "object") {
    return raw;
  }

  try {
    const parsed = JSON.parse(String(raw));
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (error) {
    return null;
  }
}

function normalize(stored) {
  const source = stored && typeof stored === "object" ? stored : {};

  const username =
    typeof source.username === "string" ? source.username.trim() : "";
  const password =
    typeof source.password === "string" ? source.password : "";

  const allowedType =
    source.site_type === CUSTOM_SITE_TYPE ||
    SITE_TYPES.includes(source.site_type);
  const siteType = allowedType ? source.site_type : FIELD_DEFAULTS.site_type;

  const entrance =
    typeof source.site_entrance === "string" ? source.site_entrance : "";

  const customFields = normalizeCustomFields(source.custom_fields);

  const hasUsername = username !== "" && username !== FIELD_DEFAULTS.username;
  const configured =
    hasUsername ||
    password !== "" ||
    customFields.some(function (item) {
      return item.value !== "";
    });
  const enabled =
    typeof source.site_enabled === "boolean"
      ? source.site_enabled
      : configured;

  // GM_config 时期的旧配置没有 terms_accepted 字段：已有凭据即视为已同意
  const legacy =
    stored && !Object.prototype.hasOwnProperty.call(stored, "terms_accepted");
  const termsAccepted =
    typeof source.terms_accepted === "boolean"
      ? source.terms_accepted
      : Boolean(legacy && configured);

  return {
    username,
    password,
    custom_fields: customFields,
    site_type: siteType,
    site_enabled: enabled,
    site_entrance: entrance,
    terms_accepted: termsAccepted,
  };
}

function loadConfig(hostname) {
  return normalize(parseStored(gmGet(storageKey(hostname), null)));
}

function saveConfig(hostname, values) {
  const payload = normalize(values);
  gmSet(storageKey(hostname), JSON.stringify(payload));
  return payload;
}

function clearConfig(hostname) {
  const empty = normalize({});
  empty.terms_accepted = false;
  empty.site_enabled = false;
  gmSet(storageKey(hostname), JSON.stringify(empty));
  return empty;
}

/**
 * 校验示教得到的动作序列
 * 至少需要 1 个填写步骤（用户名或密码，二者不必同时存在），
 * 以及“点击控件”或“发送按键”中的至少一个提交动作。
 */
function normalizeCustomSite(store) {
  const source = store && typeof store === "object" ? store : {};
  const rawSteps = Array.isArray(source.steps) ? source.steps : [];
  const steps = [];

  rawSteps.forEach(function (item) {
    if (!item || typeof item !== "object") {
      return;
    }

    if (item.action === "wait") {
      const ms = Number(item.ms);
      if (Number.isFinite(ms) && ms > 0) {
        steps.push({
          action: "wait",
          ms: Math.min(Math.round(ms), 60000),
        });
      }
      return;
    }

    if (item.action === "press") {
      const key = typeof item.key === "string" ? item.key.trim().slice(0, 60) : "";
      if (key) {
        steps.push({ action: "press", key: key });
      }
      return;
    }

    const selector = typeof item.selector === "string" ? item.selector : "";
    if (!selector) {
      return;
    }

    const label = typeof item.label === "string" ? item.label.slice(0, 120) : "";
    const field = typeof item.field === "string" ? item.field : "";
    const validField =
      field === "username" ||
      field === "password" ||
      /^custom:[a-z0-9][a-z0-9_-]{0,31}$/.test(field);

    if (item.action === "fill" && validField) {
      steps.push({
        action: "fill",
        field: field,
        selector: selector,
        label: label,
        simulate: item.simulate === true,
      });
    } else if (item.action === "click") {
      steps.push({ action: "click", selector: selector, label: label });
    }
  });

  const hasFill = steps.some(function (item) {
    return item.action === "fill";
  });
  const hasSubmit = steps.some(function (item) {
    return item.action === "click" || item.action === "press";
  });

  if (!hasFill || !hasSubmit) {
    return null;
  }

  return {
    steps: steps,
    updatedAt: typeof source.updatedAt === "number" ? source.updatedAt : Date.now(),
  };
}

function loadCustomSite(hostname) {
  return normalizeCustomSite(parseStored(gmGet(customSiteKey(hostname), null)));
}

function saveCustomSite(hostname, store) {
  const normalized = normalizeCustomSite(store);
  if (!normalized) {
    return null;
  }
  gmSet(customSiteKey(hostname), JSON.stringify(normalized));
  return normalized;
}

function clearCustomSite(hostname) {
  gmSet(customSiteKey(hostname), "");
}

module.exports = {
  CUSTOM_SITE_TYPE,
  SITE_TYPES,
  FIELD_DEFAULTS,
  TERMS_TEXT,
  ACTIONS,
  storageKey,
  customSiteKey,
  MAX_CUSTOM_FIELDS,
  normalize,
  normalizeCustomFields,
  customFieldKey,
  loadConfig,
  saveConfig,
  clearConfig,
  normalizeCustomSite,
  loadCustomSite,
  saveCustomSite,
  clearCustomSite,
};