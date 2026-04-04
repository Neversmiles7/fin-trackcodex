(function registerTransactionService(App) {
  const storage = App.core.storage;
  const utils = App.core.utils;
  const validators = App.core.validators;

  function list(userId) {
    const db = storage.readDb();
    return db.transactions
      .filter(function match(item) {
        return item.userId === userId;
      })
      .sort(function compare(left, right) {
        return new Date(right.date).getTime() - new Date(left.date).getTime();
      });
  }

  function getById(userId, id) {
    return list(userId).find(function match(item) {
      return item.id === id;
    }) || null;
  }

  function getCategoriesForUser(userId) {
    return App.services.categories.list(userId);
  }

  function normalizeTransactionPayload(payload) {
    return {
      type: payload.type,
      amount: Number(utils.parseAmount(payload.amount).toFixed(2)),
      categoryId: payload.categoryId,
      title: utils.normalizeText(payload.title),
      description: utils.normalizeText(payload.description),
      date: payload.date
    };
  }

  async function create(userId, payload) {
    const categories = getCategoriesForUser(userId);
    const fieldErrors = validators.validateTransactionInput(payload, { categories: categories });
    if (Object.keys(fieldErrors).length) {
      throw utils.createServiceError("Проверьте форму транзакции.", fieldErrors, "VALIDATION_ERROR");
    }

    return utils.withLatency(function createTransaction() {
      const transaction = Object.assign({
        id: utils.createId("transaction"),
        userId: userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }, normalizeTransactionPayload(payload));

      storage.updateDb(function updateDb(db) {
        db.transactions.push(transaction);
        return db;
      });

      return transaction;
    });
  }

  async function update(userId, id, payload) {
    const categories = getCategoriesForUser(userId);
    const fieldErrors = validators.validateTransactionInput(payload, { categories: categories });
    if (Object.keys(fieldErrors).length) {
      throw utils.createServiceError("Проверьте форму транзакции.", fieldErrors, "VALIDATION_ERROR");
    }

    return utils.withLatency(function updateTransaction() {
      const current = getById(userId, id);
      if (!current) {
        throw utils.createServiceError("Транзакция не найдена.", {}, "NOT_FOUND");
      }

      storage.updateDb(function updateDb(db) {
        db.transactions = db.transactions.map(function map(transaction) {
          if (transaction.id !== id) {
            return transaction;
          }

          return Object.assign({}, transaction, normalizeTransactionPayload(payload), {
            updatedAt: new Date().toISOString()
          });
        });

        return db;
      });

      return getById(userId, id);
    });
  }

  async function remove(userId, id) {
    return utils.withLatency(function removeTransaction() {
      const current = getById(userId, id);
      if (!current) {
        throw utils.createServiceError("Транзакция не найдена.", {}, "NOT_FOUND");
      }

      storage.updateDb(function updateDb(db) {
        db.transactions = db.transactions.filter(function filter(transaction) {
          return transaction.id !== id;
        });
        return db;
      });

      return current;
    });
  }

  App.services.transactions = {
    list: list,
    getById: getById,
    create: create,
    update: update,
    remove: remove
  };
})(window.FinTrackApp);
