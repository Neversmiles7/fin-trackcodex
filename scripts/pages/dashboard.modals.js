(function registerDashboardModals(App) {
  const ui = App.core.ui;
  const utils = App.core.utils;

  function submitButtonsMarkup(primaryLabel) {
    return [
      '<div class="modal-panel__actions">',
      '  <button class="button-ghost" type="button" data-modal-close="true">Отмена</button>',
      '  <button class="button" type="submit" id="modal-submit" data-default-label="' + utils.escapeHtml(primaryLabel) + '" data-loading-label="Сохраняем...">' + utils.escapeHtml(primaryLabel) + "</button>",
      "</div>"
    ].join("");
  }

  function wireAsyncForm(form, submitButton, handler) {
    form.addEventListener("submit", async function onSubmit(event) {
      event.preventDefault();
      ui.clearFormErrors(form);
      ui.setButtonLoading(submitButton, true);

      try {
        await handler();
        ui.closeModal();
      } catch (error) {
        if (error.fieldErrors) {
          ui.applyFormErrors(form, error.fieldErrors);
        } else {
          ui.showToast({
            type: "error",
            title: "Не удалось сохранить",
            message: error.message || "Повторите попытку."
          });
        }
      } finally {
        ui.setButtonLoading(submitButton, false);
      }
    });
  }

  function renderCategoryOptions(categories, selectedKind, selectedId) {
    const filtered = categories.filter(function match(category) {
      return category.kind === selectedKind;
    });

    const items = ['<option value="">Выберите категорию</option>'];
    filtered.forEach(function addCategory(category) {
      items.push(
        '<option value="' + category.id + '"' + (selectedId === category.id ? " selected" : "") + ">" +
        utils.escapeHtml(category.name) +
        "</option>"
      );
    });

    return items.join("");
  }

  function openTransactionForm(options) {
    const settings = Object.assign({
      title: "Новая транзакция",
      description: "Заполните данные дохода или расхода.",
      categories: [],
      initialData: {
        type: "expense",
        amount: "",
        categoryId: "",
        title: "",
        description: "",
        date: new Date().toISOString().slice(0, 10)
      }
    }, options || {});

    const content = [
      '<form id="transaction-form" class="form-grid" novalidate>',
      '  <div class="field-row">',
      '    <div class="field">',
      '      <label for="transaction-type">Тип</label>',
      '      <select class="select" id="transaction-type" name="type">',
      '        <option value="expense"' + (settings.initialData.type === "expense" ? " selected" : "") + ">Расход</option>",
      '        <option value="income"' + (settings.initialData.type === "income" ? " selected" : "") + ">Доход</option>",
      "      </select>",
      '      <p class="field__error" data-error-for="type"></p>',
      "    </div>",
      '    <div class="field">',
      '      <label for="transaction-amount">Сумма</label>',
      '      <input class="input" id="transaction-amount" name="amount" type="number" min="0" step="0.01" value="' + utils.escapeHtml(settings.initialData.amount || "") + '" placeholder="Например, 12500">',
      '      <p class="field__error" data-error-for="amount"></p>',
      "    </div>",
      "  </div>",
      '  <div class="field-row">',
      '    <div class="field">',
      '      <label for="transaction-category">Категория</label>',
      '      <select class="select" id="transaction-category" name="categoryId"></select>',
      '      <p class="field__error" data-error-for="categoryId"></p>',
      "    </div>",
      '    <div class="field">',
      '      <label for="transaction-date">Дата</label>',
      '      <input class="input" id="transaction-date" name="date" type="date" value="' + utils.escapeHtml(settings.initialData.date || "") + '">',
      '      <p class="field__error" data-error-for="date"></p>',
      "    </div>",
      "  </div>",
      '  <div class="field">',
      '    <label for="transaction-title">Название</label>',
      '    <input class="input" id="transaction-title" name="title" type="text" value="' + utils.escapeHtml(settings.initialData.title || "") + '" placeholder="Например, Ужин с командой">',
      '    <p class="field__error" data-error-for="title"></p>',
      "  </div>",
      '  <div class="field">',
      '    <label for="transaction-description">Описание</label>',
      '    <textarea class="textarea" id="transaction-description" name="description" placeholder="Дополнительные детали, комментарий или контекст">' + utils.escapeHtml(settings.initialData.description || "") + "</textarea>",
      '    <p class="field__error" data-error-for="description"></p>',
      "  </div>",
      submitButtonsMarkup(settings.submitLabel || "Сохранить транзакцию"),
      "</form>"
    ].join("");

    ui.openModal({
      title: settings.title,
      description: settings.description,
      content: content,
      onOpen: function bindModal(root) {
        const form = root.querySelector("#transaction-form");
        const submitButton = root.querySelector("#modal-submit");
        const typeSelect = root.querySelector("#transaction-type");
        const categorySelect = root.querySelector("#transaction-category");

        function syncCategories() {
          const selectedType = typeSelect.value;
          const currentValue = categorySelect.value || settings.initialData.categoryId;
          categorySelect.innerHTML = renderCategoryOptions(settings.categories, selectedType, currentValue);

          const validOption = Array.from(categorySelect.options).some(function match(option) {
            return option.value === currentValue;
          });

          if (!validOption) {
            categorySelect.value = "";
          }
        }

        typeSelect.addEventListener("change", function onTypeChange() {
          settings.initialData.categoryId = "";
          syncCategories();
        });

        syncCategories();

        wireAsyncForm(form, submitButton, function submitTransaction() {
          return settings.onSubmit({
            type: form.type.value,
            amount: form.amount.value,
            categoryId: form.categoryId.value,
            title: form.title.value,
            description: form.description.value,
            date: form.date.value
          });
        });
      }
    });
  }

  function openCategoryForm(options) {
    const settings = Object.assign({
      title: "Новая категория",
      description: "Создайте категорию для доходов или расходов.",
      initialData: {
        name: "",
        kind: "expense",
        color: "#0F9E8B"
      }
    }, options || {});

    const content = `
      <form id="category-form" class="form-grid" novalidate>
        <div class="field">
          <label for="category-name">Название</label>
          <input class="input" id="category-name" name="name" type="text" value="${utils.escapeHtml(settings.initialData.name || "")}" placeholder="Например, Подписки">
          <p class="field__error" data-error-for="name"></p>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="category-kind">Тип</label>
            <select class="select" id="category-kind" name="kind">
              <option value="expense"${settings.initialData.kind === "expense" ? " selected" : ""}>Расход</option>
              <option value="income"${settings.initialData.kind === "income" ? " selected" : ""}>Доход</option>
            </select>
            <p class="field__error" data-error-for="kind"></p>
          </div>
          <div class="field">
            <label for="category-color">Цвет</label>
            <input class="input" id="category-color" name="color" type="color" value="${utils.escapeHtml(settings.initialData.color || "#0F9E8B")}">
            <p class="field__error" data-error-for="color"></p>
          </div>
        </div>
        ${submitButtonsMarkup(settings.submitLabel || "Сохранить категорию")}
      </form>
    `;

    ui.openModal({
      title: settings.title,
      description: settings.description,
      content: content,
      narrow: true,
      onOpen: function bindModal(root) {
        const form = root.querySelector("#category-form");
        const submitButton = root.querySelector("#modal-submit");

        wireAsyncForm(form, submitButton, function submitCategory() {
          return settings.onSubmit({
            name: form.name.value,
            kind: form.kind.value,
            color: form.color.value
          });
        });
      }
    });
  }

  function openBudgetForm(options) {
    const settings = Object.assign({
      title: "Новый бюджет",
      description: "Установите лимит для расходной категории на выбранный месяц.",
      categories: [],
      initialData: {
        categoryId: "",
        amountLimit: "",
        month: utils.getCurrentMonthKey()
      }
    }, options || {});

    const categoryOptions = ['<option value="">Выберите категорию</option>'].concat(
      settings.categories.map(function map(category) {
        return '<option value="' + category.id + '"' + (settings.initialData.categoryId === category.id ? " selected" : "") + ">" + utils.escapeHtml(category.name) + "</option>";
      })
    ).join("");

    const content = [
      '<form id="budget-form" class="form-grid" novalidate>',
      '  <div class="field">',
      '    <label for="budget-category">Категория</label>',
      '    <select class="select" id="budget-category" name="categoryId">' + categoryOptions + "</select>",
      '    <p class="field__error" data-error-for="categoryId"></p>',
      "  </div>",
      '  <div class="field-row">',
      '    <div class="field">',
      '      <label for="budget-amount-limit">Лимит</label>',
      '      <input class="input" id="budget-amount-limit" name="amountLimit" type="number" min="0" step="0.01" value="' + utils.escapeHtml(settings.initialData.amountLimit || "") + '" placeholder="Например, 15000">',
      '      <p class="field__error" data-error-for="amountLimit"></p>',
      "    </div>",
      '    <div class="field">',
      '      <label for="budget-month">Месяц</label>',
      '      <input class="input" id="budget-month" name="month" type="month" value="' + utils.escapeHtml(settings.initialData.month || utils.getCurrentMonthKey()) + '">',
      '      <p class="field__error" data-error-for="month"></p>',
      "    </div>",
      "  </div>",
      submitButtonsMarkup(settings.submitLabel || "Сохранить бюджет"),
      "</form>"
    ].join("");

    ui.openModal({
      title: settings.title,
      description: settings.description,
      content: content,
      narrow: true,
      onOpen: function bindModal(root) {
        const form = root.querySelector("#budget-form");
        const submitButton = root.querySelector("#modal-submit");

        wireAsyncForm(form, submitButton, function submitBudget() {
          return settings.onSubmit({
            categoryId: form.categoryId.value,
            amountLimit: form.amountLimit.value,
            month: form.month.value
          });
        });
      }
    });
  }

  function openConfirm(options) {
    const settings = Object.assign({
      title: "Подтвердите действие",
      description: "Это действие нельзя отменить.",
      confirmLabel: "Удалить"
    }, options || {});

    const content = [
      '<div class="flow-space">',
      '  <div class="empty-state">',
      '    <div class="empty-state__icon">!</div>',
      '    <div class="flow-space">',
      '      <h3 class="empty-state__title">' + utils.escapeHtml(settings.title) + "</h3>",
      '      <p class="empty-state__text">' + utils.escapeHtml(settings.description) + "</p>",
      "    </div>",
      "  </div>",
      '  <div class="modal-panel__actions">',
      '    <button class="button-ghost" type="button" data-modal-close="true">Отмена</button>',
      '    <button class="button-danger" type="button" id="confirm-submit" data-default-label="' + utils.escapeHtml(settings.confirmLabel) + '" data-loading-label="Подождите...">' + utils.escapeHtml(settings.confirmLabel) + "</button>",
      "  </div>",
      "</div>"
    ].join("");

    ui.openModal({
      title: settings.title,
      description: settings.description,
      content: content,
      narrow: true,
      onOpen: function bindModal(root) {
        const button = root.querySelector("#confirm-submit");
        button.addEventListener("click", async function onConfirm() {
          ui.setButtonLoading(button, true);

          try {
            await settings.onConfirm();
            ui.closeModal();
          } catch (error) {
            ui.showToast({
              type: "error",
              title: "Не удалось выполнить действие",
              message: error.message || "Повторите попытку."
            });
          } finally {
            ui.setButtonLoading(button, false);
          }
        });
      }
    });
  }

  App.pages.dashboardModals = {
    openTransactionForm: openTransactionForm,
    openCategoryForm: openCategoryForm,
    openBudgetForm: openBudgetForm,
    openConfirm: openConfirm
  };
})(window.FinTrackApp);
