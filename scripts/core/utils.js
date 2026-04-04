(function registerUtils(App) {
  const locale = App.config.locale;
  const currency = App.config.currency;

  function randomInRange(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function wait(ms) {
    return new Promise(function resolveAfterDelay(resolve) {
      window.setTimeout(resolve, ms);
    });
  }

  async function withLatency(task) {
    await wait(randomInRange(App.config.latency.min, App.config.latency.max));
    return task();
  }

  function createId(prefix) {
    const nativeId = window.crypto && typeof window.crypto.randomUUID === "function"
      ? window.crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);

    return prefix ? prefix + "_" + nativeId : nativeId;
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function formatCurrency(value) {
    const amount = Number.isFinite(Number(value)) ? Number(value) : 0;
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currency,
      maximumFractionDigits: 0
    }).format(amount);
  }

  function formatDate(value) {
    if (!value) {
      return "Без даты";
    }

    return new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "long",
      year: "numeric"
    }).format(new Date(value));
  }

  function formatShortDate(value) {
    if (!value) {
      return "Без даты";
    }

    return new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "short"
    }).format(new Date(value));
  }

  function formatMonthLabel(monthKey) {
    if (!monthKey) {
      return "всех месяцев";
    }

    const parts = monthKey.split("-");
    if (parts.length !== 2) {
      return monthKey;
    }

    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
    return new Intl.DateTimeFormat(locale, {
      month: "long",
      year: "numeric"
    }).format(date);
  }

  function getCurrentMonthKey() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    return year + "-" + month;
  }

  function monthFromDate(dateString) {
    return typeof dateString === "string" ? dateString.slice(0, 7) : "";
  }

  function normalizeEmail(email) {
    return String(email || "").trim().toLowerCase();
  }

  function normalizeText(value) {
    return String(value || "").trim().replace(/\s+/g, " ");
  }

  function initialsFromName(name) {
    const parts = normalizeText(name).split(" ").filter(Boolean).slice(0, 2);
    if (!parts.length) {
      return "FT";
    }

    return parts.map(function getInitial(part) {
      return part.charAt(0).toUpperCase();
    }).join("");
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function createServiceError(message, fieldErrors, code) {
    const error = new Error(message);
    error.fieldErrors = fieldErrors || {};
    error.code = code || "SERVICE_ERROR";
    return error;
  }

  function parseAmount(value) {
    if (typeof value === "number") {
      return value;
    }

    const normalized = String(value || "").replace(/\s/g, "").replace(",", ".");
    return Number(normalized);
  }

  function isValidDate(dateString) {
    return Boolean(dateString) && !Number.isNaN(new Date(dateString).getTime());
  }

  function isSameMonth(dateString, monthKey) {
    if (!dateString || !monthKey) {
      return false;
    }

    return monthFromDate(dateString) === monthKey;
  }

  function getDaysBetween(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const items = [];

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
      return items;
    }

    const cursor = new Date(start);
    while (cursor <= end) {
      items.push(cursor.toISOString().slice(0, 10));
      cursor.setDate(cursor.getDate() + 1);
    }

    return items;
  }

  function getMonthBounds(monthKey) {
    const safeMonth = monthKey || getCurrentMonthKey();
    const parts = safeMonth.split("-");
    const year = Number(parts[0]);
    const monthIndex = Number(parts[1]) - 1;
    const firstDay = new Date(year, monthIndex, 1);
    const lastDay = new Date(year, monthIndex + 1, 0);
    return {
      start: firstDay.toISOString().slice(0, 10),
      end: lastDay.toISOString().slice(0, 10)
    };
  }

  function sumBy(items, selector) {
    return items.reduce(function accumulate(total, item) {
      return total + Number(selector(item) || 0);
    }, 0);
  }

  function groupBy(items, selector) {
    return items.reduce(function reducer(map, item) {
      const key = selector(item);
      if (!map[key]) {
        map[key] = [];
      }

      map[key].push(item);
      return map;
    }, {});
  }

  function indexBy(items, selector) {
    return items.reduce(function reducer(map, item) {
      map[selector(item)] = item;
      return map;
    }, {});
  }

  function sortByDateDesc(items, selector) {
    return clone(items).sort(function compare(left, right) {
      return new Date(selector(right)).getTime() - new Date(selector(left)).getTime();
    });
  }

  function cap(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function getPaletteColor(index) {
    return App.config.categoryPalette[index % App.config.categoryPalette.length];
  }

  App.core.utils = {
    wait: wait,
    withLatency: withLatency,
    createId: createId,
    clone: clone,
    formatCurrency: formatCurrency,
    formatDate: formatDate,
    formatShortDate: formatShortDate,
    formatMonthLabel: formatMonthLabel,
    getCurrentMonthKey: getCurrentMonthKey,
    monthFromDate: monthFromDate,
    normalizeEmail: normalizeEmail,
    normalizeText: normalizeText,
    initialsFromName: initialsFromName,
    escapeHtml: escapeHtml,
    createServiceError: createServiceError,
    parseAmount: parseAmount,
    isValidDate: isValidDate,
    isSameMonth: isSameMonth,
    getDaysBetween: getDaysBetween,
    getMonthBounds: getMonthBounds,
    sumBy: sumBy,
    groupBy: groupBy,
    indexBy: indexBy,
    sortByDateDesc: sortByDateDesc,
    cap: cap,
    getPaletteColor: getPaletteColor
  };
})(window.FinTrackApp);
