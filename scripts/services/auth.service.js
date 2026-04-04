(function registerAuthService(App) {
  const storage = App.core.storage;
  const utils = App.core.utils;
  const validators = App.core.validators || {};

  function hashPassword(password) {
    let hash = 2166136261;
    const value = String(password || "");

    for (let index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }

    return "mock_" + (hash >>> 0).toString(16);
  }

  function sanitizeUser(user) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt
    };
  }

  function findUserByEmail(db, email) {
    const normalizedEmail = utils.normalizeEmail(email);
    return db.users.find(function match(user) {
      return user.email === normalizedEmail;
    });
  }

  function createSession(userId) {
    const session = {
      token: utils.createId("session"),
      userId: userId,
      createdAt: new Date().toISOString()
    };

    storage.writeSession(session);
    return session;
  }

  function ensureUserDefaults(userId) {
    if (App.services.categories && typeof App.services.categories.seedDefaults === "function") {
      App.services.categories.seedDefaults(userId);
    }
  }

  async function register(payload) {
    const fieldErrors = validators.validateRegisterInput(payload);
    if (Object.keys(fieldErrors).length) {
      throw utils.createServiceError("Проверьте поля регистрации.", fieldErrors, "VALIDATION_ERROR");
    }

    return utils.withLatency(function registerWithPersistence() {
      const db = storage.readDb();
      const normalizedEmail = utils.normalizeEmail(payload.email);

      if (findUserByEmail(db, normalizedEmail)) {
        throw utils.createServiceError("Пользователь с таким email уже существует.", {
          email: "Этот email уже используется."
        }, "USER_EXISTS");
      }

      const user = {
        id: utils.createId("user"),
        name: utils.normalizeText(payload.name),
        email: normalizedEmail,
        passwordHash: hashPassword(payload.password),
        createdAt: new Date().toISOString()
      };

      db.users.push(user);
      storage.writeDb(db);
      ensureUserDefaults(user.id);
      createSession(user.id);
      return sanitizeUser(user);
    });
  }

  async function login(payload) {
    const fieldErrors = validators.validateLoginInput(payload);
    if (Object.keys(fieldErrors).length) {
      throw utils.createServiceError("Проверьте email и пароль.", fieldErrors, "VALIDATION_ERROR");
    }

    return utils.withLatency(function loginWithPersistence() {
      const db = storage.readDb();
      const user = findUserByEmail(db, payload.email);

      if (!user || user.passwordHash !== hashPassword(payload.password)) {
        throw utils.createServiceError("Не удалось выполнить вход.", {
          email: "Проверьте email или пароль.",
          password: "Проверьте email или пароль."
        }, "INVALID_CREDENTIALS");
      }

      ensureUserDefaults(user.id);
      createSession(user.id);
      return sanitizeUser(user);
    });
  }

  function logout() {
    storage.clearSession();
  }

  function getCurrentUser() {
    const session = storage.readSession();
    if (!session.userId) {
      return null;
    }

    const db = storage.readDb();
    const user = db.users.find(function match(item) {
      return item.id === session.userId;
    });

    if (!user) {
      storage.clearSession();
      return null;
    }

    ensureUserDefaults(user.id);
    return sanitizeUser(user);
  }

  function isAuthenticated() {
    return Boolean(getCurrentUser());
  }

  function requireAuth(options) {
    const settings = Object.assign({
      redirectTo: "./login.html",
      flash: {
        type: "info",
        title: "Требуется вход",
        message: "Войдите, чтобы открыть защищённый кабинет."
      }
    }, options || {});

    const user = getCurrentUser();
    if (!user) {
      storage.queueFlash(settings.flash);
      window.location.replace(settings.redirectTo);
      return null;
    }

    return user;
  }

  function redirectIfAuthenticated(targetPath) {
    if (isAuthenticated()) {
      window.location.replace(targetPath || "./dashboard.html");
      return true;
    }

    return false;
  }

  App.services.auth = {
    register: register,
    login: login,
    logout: logout,
    getCurrentUser: getCurrentUser,
    isAuthenticated: isAuthenticated,
    requireAuth: requireAuth,
    redirectIfAuthenticated: redirectIfAuthenticated
  };
})(window.FinTrackApp);
