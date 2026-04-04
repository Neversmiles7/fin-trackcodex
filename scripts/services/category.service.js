(function registerCategoryService(App) {
  const storage = App.core.storage;
  const utils = App.core.utils;
  const validators = App.core.validators;

  const DEFAULT_CATEGORIES = [
    { name: "Еда", kind: "expense", color: "#F59E0B" },
    { name: "Транспорт / Такси", kind: "expense", color: "#3B82F6" },
    { name: "Бензин", kind: "expense", color: "#0F766E" },
    { name: "Аптека", kind: "expense", color: "#DC2626" },
    { name: "Зарплата", kind: "income", color: "#10B981" },
    { name: "Другой доход", kind: "income", color: "#14B8A6" },
    { name: "Другой расход", kind: "expense", color: "#64748B" }
  ];

  function list(userId) {
    const db = storage.readDb();
    return db.categories
      .filter(function match(item) {
        return item.userId === userId;
      })
      .sort(function compare(left, right) {
        if (left.isDefault !== right.isDefault) {
          return left.isDefault ? -1 : 1;
        }

        return left.name.localeCompare(right.name, App.config.locale);
      });
  }

  function listByKind(userId, kind) {
    return list(userId).filter(function match(item) {
      return item.kind === kind;
    });
  }

  function getById(userId, id) {
    return list(userId).find(function match(item) {
      return item.id === id;
    }) || null;
  }

  function ensureUniqueName(userId, name, excludedId) {
    const normalizedName = utils.normalizeText(name).toLowerCase();
    const existing = list(userId).find(function match(item) {
      return item.id !== excludedId && item.name.toLowerCase() === normalizedName;
    });

    if (existing) {
      throw utils.createServiceError("Категория с таким названием уже существует.", {
        name: "Используйте уникальное название категории."
      }, "CATEGORY_EXISTS");
    }
  }

  function seedDefaults(userId) {
    const db = storage.readDb();
    const hasAnyCategory = db.categories.some(function match(item) {
      return item.userId === userId;
    });

    if (hasAnyCategory) {
      return list(userId);
    }

    DEFAULT_CATEGORIES.forEach(function createCategory(category) {
      db.categories.push({
        id: utils.createId("category"),
        userId: userId,
        name: category.name,
        kind: category.kind,
        color: category.color,
        isDefault: true,
        createdAt: new Date().toISOString()
      });
    });

    storage.writeDb(db);
    return list(userId);
  }

  async function create(userId, payload) {
    const fieldErrors = validators.validateCategoryInput(payload);
    if (Object.keys(fieldErrors).length) {
      throw utils.createServiceError("Проверьте форму категории.", fieldErrors, "VALIDATION_ERROR");
    }

    return utils.withLatency(function createCategory() {
      ensureUniqueName(userId, payload.name);

      const category = {
        id: utils.createId("category"),
        userId: userId,
        name: utils.normalizeText(payload.name),
        kind: payload.kind,
        color: payload.color,
        isDefault: false,
        createdAt: new Date().toISOString()
      };

      storage.updateDb(function update(db) {
        db.categories.push(category);
        return db;
      });

      return category;
    });
  }

  async function update(userId, id, payload) {
    const fieldErrors = validators.validateCategoryInput(payload);
    if (Object.keys(fieldErrors).length) {
      throw utils.createServiceError("Проверьте форму категории.", fieldErrors, "VALIDATION_ERROR");
    }

    return utils.withLatency(function updateCategory() {
      const current = getById(userId, id);
      if (!current) {
        throw utils.createServiceError("Категория не найдена.", {}, "NOT_FOUND");
      }

      ensureUniqueName(userId, payload.name, id);

      const db = storage.readDb();
      const hasLinkedTransactions = db.transactions.some(function match(transaction) {
        return transaction.userId === userId && transaction.categoryId === id && transaction.type !== payload.kind;
      });
      const hasLinkedBudgets = db.budgets.some(function match(budget) {
        return budget.userId === userId && budget.categoryId === id && payload.kind !== "expense";
      });

      if (hasLinkedTransactions || hasLinkedBudgets) {
        throw utils.createServiceError("Нельзя изменить тип категории, пока к ней привязаны несовместимые записи.", {
          kind: "Сначала обновите связанные транзакции или бюджеты."
        }, "CATEGORY_CONFLICT");
      }

      storage.updateDb(function updateDb(db) {
        db.categories = db.categories.map(function map(category) {
          if (category.id !== id) {
            return category;
          }

          return Object.assign({}, category, {
            name: utils.normalizeText(payload.name),
            kind: payload.kind,
            color: payload.color
          });
        });

        return db;
      });

      return getById(userId, id);
    });
  }

  async function remove(userId, id) {
    return utils.withLatency(function removeCategory() {
      const db = storage.readDb();
      const current = db.categories.find(function match(category) {
        return category.id === id && category.userId === userId;
      });

      if (!current) {
        throw utils.createServiceError("Категория не найдена.", {}, "NOT_FOUND");
      }

      const hasTransactions = db.transactions.some(function match(transaction) {
        return transaction.userId === userId && transaction.categoryId === id;
      });
      const hasBudgets = db.budgets.some(function match(budget) {
        return budget.userId === userId && budget.categoryId === id;
      });

      if (hasTransactions || hasBudgets) {
        throw utils.createServiceError("Нельзя удалить категорию, пока она используется в транзакциях или бюджетах.", {}, "CATEGORY_IN_USE");
      }

      storage.updateDb(function updateDb(nextDb) {
        nextDb.categories = nextDb.categories.filter(function filter(category) {
          return category.id !== id;
        });
        return nextDb;
      });

      return current;
    });
  }

  App.services.categories = {
    DEFAULT_CATEGORIES: DEFAULT_CATEGORIES,
    seedDefaults: seedDefaults,
    list: list,
    listByKind: listByKind,
    getById: getById,
    create: create,
    update: update,
    remove: remove
  };
})(window.FinTrackApp);
