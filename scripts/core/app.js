(function initApp(global) {
  const existing = global.FinTrackApp || {};

  existing.version = "1.0.0";
  existing.config = {
    storageKeys: {
      db: "fin-track:db:v1",
      session: "fin-track:session:v1",
      flash: "fin-track:flash:v1"
    },
    locale: "ru-RU",
    currency: "RUB",
    latency: {
      min: 140,
      max: 320
    },
    categoryPalette: [
      "#0F9E8B",
      "#1D4ED8",
      "#F59E0B",
      "#DC2626",
      "#0EA5E9",
      "#14B8A6",
      "#F97316",
      "#4F46E5",
      "#6B7280",
      "#0F766E"
    ]
  };

  existing.core = existing.core || {};
  existing.services = existing.services || {};
  existing.pages = existing.pages || {};
  existing.state = existing.state || {};

  global.FinTrackApp = existing;
})(window);
