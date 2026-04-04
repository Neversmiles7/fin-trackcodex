(function registerStorage(App) {
  const utils = App.core.utils;
  const keys = App.config.storageKeys;

  function defaultDb() {
    return {
      version: 1,
      users: [],
      categories: [],
      transactions: [],
      budgets: []
    };
  }

  function readJson(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) {
        return utils.clone(fallback);
      }

      const parsed = JSON.parse(raw);
      if (
        fallback == null ||
        parsed == null ||
        Array.isArray(fallback) ||
        Array.isArray(parsed) ||
        typeof fallback !== "object" ||
        typeof parsed !== "object"
      ) {
        return parsed;
      }

      return Object.assign(utils.clone(fallback), parsed);
    } catch (error) {
      return utils.clone(fallback);
    }
  }

  function writeJson(key, value) {
    window.localStorage.setItem(key, JSON.stringify(value));
  }

  function ensureDb() {
    const db = readDb();
    writeDb(db);
    return db;
  }

  function readDb() {
    const db = readJson(keys.db, defaultDb());
    db.users = Array.isArray(db.users) ? db.users : [];
    db.categories = Array.isArray(db.categories) ? db.categories : [];
    db.transactions = Array.isArray(db.transactions) ? db.transactions : [];
    db.budgets = Array.isArray(db.budgets) ? db.budgets : [];
    return db;
  }

  function writeDb(db) {
    writeJson(keys.db, db);
  }

  function updateDb(mutator) {
    const db = readDb();
    const nextDb = mutator(utils.clone(db)) || db;
    writeDb(nextDb);
    return nextDb;
  }

  function readSession() {
    return readJson(keys.session, {
      token: "",
      userId: "",
      createdAt: ""
    });
  }

  function writeSession(session) {
    writeJson(keys.session, session);
  }

  function clearSession() {
    window.localStorage.removeItem(keys.session);
  }

  function queueFlash(message) {
    writeJson(keys.flash, message);
  }

  function consumeFlash() {
    const flash = readJson(keys.flash, null);
    window.localStorage.removeItem(keys.flash);
    return flash;
  }

  App.core.storage = {
    ensureDb: ensureDb,
    readDb: readDb,
    writeDb: writeDb,
    updateDb: updateDb,
    readSession: readSession,
    writeSession: writeSession,
    clearSession: clearSession,
    queueFlash: queueFlash,
    consumeFlash: consumeFlash
  };
})(window.FinTrackApp);
