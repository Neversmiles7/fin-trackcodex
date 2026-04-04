(function registerBudgetService(App) {
  const storage = App.core.storage;
  const utils = App.core.utils;
  const validators = App.core.validators;

  function list(userId) {
    const db = storage.readDb();
    return db.budgets
      .filter(function match(item) {
        return item.userId === userId;
      })
      .sort(function compare(left, right) {
        if (left.month !== right.month) {
          return right.month.localeCompare(left.month);
        }

        return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
      });
  }

  function listByMonth(userId, month) {
    return list(userId).filter(function match(item) {
      return item.month === month;
    });
  }

  function getById(userId, id) {
    return list(userId).find(function match(item) {
      return item.id === id;
    }) || null;
  }

  function ensureUniqueBudget(userId, payload, excludedId) {
    const duplicate = list(userId).find(function match(item) {
      return item.id !== excludedId && item.categoryId === payload.categoryId && item.month === payload.month;
    });

    if (duplicate) {
      throw utils.createServiceError("Бюджет для этой категории на выбранный месяц уже существует.", {
        categoryId: "Выберите другую категорию или измените существующий бюджет.",
        month: "На этот месяц бюджет уже создан."
      }, "BUDGET_EXISTS");
    }
  }

  function normalizeBudgetPayload(payload) {
    return {
      categoryId: payload.categoryId,
      amountLimit: Number(utils.parseAmount(payload.amountLimit).toFixed(2)),
      month: payload.month
    };
  }

  async function create(userId, payload) {
    const categories = App.services.categories.listByKind(userId, "expense");
    const fieldErrors = validators.validateBudgetInput(payload, { categories: categories });
    if (Object.keys(fieldErrors).length) {
      throw utils.createServiceError("Проверьте форму бюджета.", fieldErrors, "VALIDATION_ERROR");
    }

    return utils.withLatency(function createBudget() {
      ensureUniqueBudget(userId, payload);

      const budget = Object.assign({
        id: utils.createId("budget"),
        userId: userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }, normalizeBudgetPayload(payload));

      storage.updateDb(function updateDb(db) {
        db.budgets.push(budget);
        return db;
      });

      return budget;
    });
  }

  async function update(userId, id, payload) {
    const categories = App.services.categories.listByKind(userId, "expense");
    const fieldErrors = validators.validateBudgetInput(payload, { categories: categories });
    if (Object.keys(fieldErrors).length) {
      throw utils.createServiceError("Проверьте форму бюджета.", fieldErrors, "VALIDATION_ERROR");
    }

    return utils.withLatency(function updateBudget() {
      const current = getById(userId, id);
      if (!current) {
        throw utils.createServiceError("Бюджет не найден.", {}, "NOT_FOUND");
      }

      ensureUniqueBudget(userId, payload, id);

      storage.updateDb(function updateDb(db) {
        db.budgets = db.budgets.map(function map(item) {
          if (item.id !== id) {
            return item;
          }

          return Object.assign({}, item, normalizeBudgetPayload(payload), {
            updatedAt: new Date().toISOString()
          });
        });

        return db;
      });

      return getById(userId, id);
    });
  }

  async function remove(userId, id) {
    return utils.withLatency(function removeBudget() {
      const current = getById(userId, id);
      if (!current) {
        throw utils.createServiceError("Бюджет не найден.", {}, "NOT_FOUND");
      }

      storage.updateDb(function updateDb(db) {
        db.budgets = db.budgets.filter(function filter(item) {
          return item.id !== id;
        });
        return db;
      });

      return current;
    });
  }

  App.services.budgets = {
    list: list,
    listByMonth: listByMonth,
    getById: getById,
    create: create,
    update: update,
    remove: remove
  };
})(window.FinTrackApp);
