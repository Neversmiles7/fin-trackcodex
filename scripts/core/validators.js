(function registerValidators(App) {
  const utils = App.core.utils;

  function validateLoginInput(payload) {
    const errors = {};
    const email = utils.normalizeEmail(payload.email);
    const password = String(payload.password || "");

    if (!email) {
      errors.email = "Укажите email.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Введите корректный email.";
    }

    if (!password) {
      errors.password = "Введите пароль.";
    }

    return errors;
  }

  function validateRegisterInput(payload) {
    const errors = {};
    const name = utils.normalizeText(payload.name);
    const email = utils.normalizeEmail(payload.email);
    const password = String(payload.password || "");
    const confirmPassword = String(payload.confirmPassword || "");

    if (!name) {
      errors.name = "Укажите имя.";
    } else if (name.length < 2) {
      errors.name = "Имя должно содержать минимум 2 символа.";
    }

    if (!email) {
      errors.email = "Укажите email.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Введите корректный email.";
    }

    if (!password) {
      errors.password = "Придумайте пароль.";
    } else if (password.length < 8) {
      errors.password = "Пароль должен быть не короче 8 символов.";
    } else if (!/[A-Za-zА-Яа-я]/.test(password) || !/\d/.test(password)) {
      errors.password = "Добавьте в пароль буквы и цифры.";
    }

    if (!confirmPassword) {
      errors.confirmPassword = "Подтвердите пароль.";
    } else if (confirmPassword !== password) {
      errors.confirmPassword = "Пароли не совпадают.";
    }

    return errors;
  }

  function validateCategoryInput(payload) {
    const errors = {};
    const name = utils.normalizeText(payload.name);
    const kind = payload.kind;
    const color = String(payload.color || "").trim();

    if (!name) {
      errors.name = "Укажите название категории.";
    } else if (name.length < 2) {
      errors.name = "Название должно содержать минимум 2 символа.";
    } else if (name.length > 40) {
      errors.name = "Название не должно превышать 40 символов.";
    }

    if (kind !== "income" && kind !== "expense") {
      errors.kind = "Выберите тип категории.";
    }

    if (!/^#[0-9a-f]{6}$/i.test(color)) {
      errors.color = "Выберите корректный цвет.";
    }

    return errors;
  }

  function validateTransactionInput(payload, options) {
    const errors = {};
    const categories = Array.isArray(options && options.categories) ? options.categories : [];
    const category = categories.find(function findCategory(item) {
      return item.id === payload.categoryId;
    });
    const amount = utils.parseAmount(payload.amount);
    const title = utils.normalizeText(payload.title);
    const description = utils.normalizeText(payload.description);

    if (payload.type !== "income" && payload.type !== "expense") {
      errors.type = "Выберите тип транзакции.";
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      errors.amount = "Введите сумму больше нуля.";
    }

    if (!title) {
      errors.title = "Укажите название транзакции.";
    } else if (title.length < 2) {
      errors.title = "Название должно содержать минимум 2 символа.";
    }

    if (!payload.categoryId) {
      errors.categoryId = "Выберите категорию.";
    } else if (!category) {
      errors.categoryId = "Категория не найдена.";
    } else if (category.kind !== payload.type) {
      errors.categoryId = "Категория не соответствует типу транзакции.";
    }

    if (!payload.date) {
      errors.date = "Укажите дату транзакции.";
    } else if (!utils.isValidDate(payload.date)) {
      errors.date = "Введите корректную дату.";
    }

    if (description.length > 240) {
      errors.description = "Описание не должно превышать 240 символов.";
    }

    return errors;
  }

  function validateBudgetInput(payload, options) {
    const errors = {};
    const categories = Array.isArray(options && options.categories) ? options.categories : [];
    const amountLimit = utils.parseAmount(payload.amountLimit);
    const category = categories.find(function findCategory(item) {
      return item.id === payload.categoryId;
    });

    if (!payload.month || !/^\d{4}-\d{2}$/.test(payload.month)) {
      errors.month = "Выберите месяц бюджета.";
    }

    if (!payload.categoryId) {
      errors.categoryId = "Выберите категорию.";
    } else if (!category) {
      errors.categoryId = "Категория не найдена.";
    } else if (category.kind !== "expense") {
      errors.categoryId = "Бюджет доступен только для расходных категорий.";
    }

    if (!Number.isFinite(amountLimit) || amountLimit <= 0) {
      errors.amountLimit = "Укажите лимит больше нуля.";
    }

    return errors;
  }

  App.core.validators = {
    validateLoginInput: validateLoginInput,
    validateRegisterInput: validateRegisterInput,
    validateCategoryInput: validateCategoryInput,
    validateTransactionInput: validateTransactionInput,
    validateBudgetInput: validateBudgetInput
  };
})(window.FinTrackApp);
