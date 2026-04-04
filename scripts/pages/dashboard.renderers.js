(function registerDashboardRenderers(App) {
  const utils = App.core.utils;
  const ui = App.core.ui;

  function actionIcon(type) {
    return type === "edit" ? "&#9998;" : "&times;";
  }

  function transactionRowMarkup(transaction, category) {
    const amountClass = transaction.type === "income"
      ? "transaction-item__amount transaction-item__amount--income"
      : "transaction-item__amount transaction-item__amount--expense";
    const typeBadge = transaction.type === "income"
      ? '<span class="badge badge--success">Доход</span>'
      : '<span class="badge badge--danger">Расход</span>';

    return {
      desktop: [
        "<tr>",
        "  <td>",
        '    <div class="flow-space">',
        "      <strong>" + utils.escapeHtml(transaction.title) + "</strong>",
        transaction.description ? "      <p class=\"card__subtitle\">" + utils.escapeHtml(transaction.description) + "</p>" : "",
        "    </div>",
        "  </td>",
        "  <td>" + typeBadge + "</td>",
        "  <td>",
        '    <div class="inline-meta">',
        '      <span class="category-swatch" style="background:' + utils.escapeHtml(category ? category.color : "#6B7280") + '"></span>',
        "      <span>" + utils.escapeHtml(category ? category.name : "Без категории") + "</span>",
        "    </div>",
        "  </td>",
        '  <td class="' + amountClass + '">' + utils.escapeHtml(utils.formatCurrency(transaction.amount)) + "</td>",
        "  <td>" + utils.escapeHtml(utils.formatDate(transaction.date)) + "</td>",
        '  <td><div class="table-actions">',
        '    <button class="icon-button" type="button" data-dashboard-action="edit-transaction" data-id="' + transaction.id + '" aria-label="Редактировать">' + actionIcon("edit") + "</button>",
        '    <button class="icon-button" type="button" data-dashboard-action="delete-transaction" data-id="' + transaction.id + '" aria-label="Удалить">' + actionIcon("delete") + "</button>",
        "  </div></td>",
        "</tr>"
      ].join(""),
      mobile: [
        '<article class="transaction-item">',
        '  <div class="transaction-item__head">',
        '    <div class="transaction-item__title">',
        '      <span class="category-swatch" style="background:' + utils.escapeHtml(category ? category.color : "#6B7280") + '"></span>',
        '      <div class="flow-space">',
        "        <strong>" + utils.escapeHtml(transaction.title) + "</strong>",
        "        <span class=\"card__subtitle\">" + utils.escapeHtml(category ? category.name : "Без категории") + "</span>",
        "      </div>",
        "    </div>",
        '    <strong class="' + amountClass + '">' + utils.escapeHtml(utils.formatCurrency(transaction.amount)) + "</strong>",
        "  </div>",
        transaction.description ? '  <p class="transaction-item__description">' + utils.escapeHtml(transaction.description) + "</p>" : "",
        '  <div class="transaction-item__foot">',
        '    <div class="inline-meta">' + typeBadge + "<span>" + utils.escapeHtml(utils.formatDate(transaction.date)) + "</span></div>",
        '    <div class="stack-actions">',
        '      <button class="icon-button" type="button" data-dashboard-action="edit-transaction" data-id="' + transaction.id + '" aria-label="Редактировать">' + actionIcon("edit") + "</button>",
        '      <button class="icon-button" type="button" data-dashboard-action="delete-transaction" data-id="' + transaction.id + '" aria-label="Удалить">' + actionIcon("delete") + "</button>",
        "    </div>",
        "  </div>",
        "</article>"
      ].join("")
    };
  }

  function renderSummaryCards(container, view) {
    const budgetMeta = view.summary.activeBudgets
      ? view.summary.activeBudgets + " активных лимитов"
      : "Лимиты пока не созданы";

    container.innerHTML = [
      '<article class="card summary-card stat-card">',
      '  <span class="stat-card__eyebrow">Общий баланс</span>',
      '  <strong class="stat-card__value">' + utils.escapeHtml(utils.formatCurrency(view.summary.balance)) + "</strong>",
      '  <span class="summary-card__delta"><span class="badge badge--soft">' + utils.escapeHtml(view.periodLabel) + "</span><span>" + view.filteredCount + ' транзакций в анализе</span></span>',
      "</article>",
      '<article class="card summary-card stat-card">',
      '  <span class="stat-card__eyebrow">Доходы</span>',
      '  <strong class="stat-card__value">' + utils.escapeHtml(utils.formatCurrency(view.summary.income)) + "</strong>",
      '  <span class="summary-card__delta"><span class="badge badge--success">Поступления</span><span>Все доходные записи за период</span></span>',
      "</article>",
      '<article class="card summary-card stat-card">',
      '  <span class="stat-card__eyebrow">Расходы</span>',
      '  <strong class="stat-card__value">' + utils.escapeHtml(utils.formatCurrency(view.summary.expense)) + "</strong>",
      '  <span class="summary-card__delta"><span class="badge badge--danger">Расходный поток</span><span>Категоризация и контроль затрат</span></span>',
      "</article>",
      '<article class="card summary-card stat-card">',
      '  <span class="stat-card__eyebrow">Бюджеты</span>',
      '  <strong class="stat-card__value">' + utils.escapeHtml(String(view.summary.activeBudgets)) + "</strong>",
      '  <span class="summary-card__delta"><span class="badge badge--warning">Лимиты</span><span>' + utils.escapeHtml(budgetMeta) + '</span></span>',
      "</article>"
    ].join("");
  }

  function renderSpotlight(container, spotlight) {
    if (!spotlight) {
      container.innerHTML = ui.emptyStateMarkup(
        "FT",
        "Добавьте первые транзакции",
        "После первых записей здесь появятся ключевые выводы по структуре расходов и загрузке бюджетов."
      );
      return;
    }

    const toneClass = spotlight.tone === "danger"
      ? "badge badge--danger"
      : spotlight.tone === "warning"
        ? "badge badge--warning"
        : "badge badge--soft";

    container.innerHTML = [
      '<div class="flow-space">',
      '  <span class="' + toneClass + '">Инсайт периода</span>',
      '  <h3 class="card__title">' + utils.escapeHtml(spotlight.title) + "</h3>",
      '  <p class="section-text">' + utils.escapeHtml(spotlight.text) + "</p>",
      '  <div class="section-grid">',
      spotlight.metrics.map(function renderMetric(metric) {
        return [
          '<article class="card card--outline">',
          '  <div class="metric">',
          '    <span class="metric__label">' + utils.escapeHtml(metric.label) + "</span>",
          '    <strong class="metric__value">' + utils.escapeHtml(metric.value) + "</strong>",
          "  </div>",
          "</article>"
        ].join("");
      }).join(""),
      "  </div>",
      "</div>"
    ].join("");
  }

  function renderTransactions(tableContainer, mobileContainer, transactions, categoriesById) {
    if (!transactions.length) {
      const emptyMarkup = ui.emptyStateMarkup(
        "TX",
        "Нет транзакций",
        "Создайте первую запись, чтобы увидеть историю доходов и расходов.",
        '<button class="button-secondary" type="button" data-dashboard-action="create-transaction">Добавить транзакцию</button>'
      );
      tableContainer.innerHTML = emptyMarkup;
      mobileContainer.innerHTML = emptyMarkup;
      return;
    }

    const rows = transactions.map(function mapTransaction(transaction) {
      return transactionRowMarkup(transaction, categoriesById[transaction.categoryId]);
    });

    tableContainer.innerHTML = [
      '<table class="data-table">',
      "  <thead>",
      "    <tr>",
      "      <th>Транзакция</th>",
      "      <th>Тип</th>",
      "      <th>Категория</th>",
      "      <th>Сумма</th>",
      "      <th>Дата</th>",
      "      <th>Действия</th>",
      "    </tr>",
      "  </thead>",
      "  <tbody>",
      rows.map(function pick(row) { return row.desktop; }).join(""),
      "  </tbody>",
      "</table>"
    ].join("");

    mobileContainer.innerHTML = '<div class="transaction-list">' + rows.map(function pick(row) {
      return row.mobile;
    }).join("") + "</div>";
  }

  function renderCategories(container, categories) {
    if (!categories.length) {
      container.innerHTML = ui.emptyStateMarkup(
        "CT",
        "Категории отсутствуют",
        "Добавьте первую категорию, чтобы структурировать транзакции.",
        '<button class="button-secondary" type="button" data-dashboard-action="create-category">Добавить категорию</button>'
      );
      return;
    }

    container.innerHTML = categories.map(function renderCategory(category) {
      const typeBadge = category.kind === "income"
        ? '<span class="badge badge--success">Доход</span>'
        : '<span class="badge badge--danger">Расход</span>';
      const sourceBadge = category.isDefault
        ? '<span class="badge">Базовая</span>'
        : '<span class="badge badge--soft">Пользовательская</span>';

      return [
        '<article class="category-item">',
        '  <div class="category-item__meta">',
        '    <div class="category-item__name">',
        '      <span class="category-swatch" style="background:' + utils.escapeHtml(category.color) + '"></span>',
        '      <span>' + utils.escapeHtml(category.name) + "</span>",
        "    </div>",
        '    <div class="inline-meta">' + typeBadge + sourceBadge + "</div>",
        '    <p class="category-item__desc">Категория используется для точной аналитики, фильтрации и привязки бюджетов.</p>',
        "  </div>",
        '  <div class="stack-actions">',
        '    <button class="icon-button" type="button" data-dashboard-action="edit-category" data-id="' + category.id + '" aria-label="Редактировать">' + actionIcon("edit") + "</button>",
        '    <button class="icon-button" type="button" data-dashboard-action="delete-category" data-id="' + category.id + '" aria-label="Удалить">' + actionIcon("delete") + "</button>",
        "  </div>",
        "</article>"
      ].join("");
    }).join("");
  }

  function renderBudgets(container, items) {
    if (!items.length) {
      container.innerHTML = ui.emptyStateMarkup(
        "BG",
        "Бюджеты ещё не настроены",
        "Создайте лимит по категории, чтобы контролировать месячные траты.",
        '<button class="button-secondary" type="button" data-dashboard-action="create-budget">Добавить бюджет</button>'
      );
      return;
    }

    container.innerHTML = items.map(function renderBudget(item) {
      const progress = Math.round(utils.cap(item.progress, 0, 1.4) * 100);
      const statusBadge = item.isExceeded
        ? '<span class="badge badge--danger">Перерасход</span>'
        : progress >= 85
          ? '<span class="badge badge--warning">Почти лимит</span>'
          : '<span class="badge badge--success">В пределах</span>';

      return [
        '<article class="budget-item">',
        '  <div class="budget-item__meta">',
        '    <div class="budget-item__name">',
        '      <span class="category-swatch" style="background:' + utils.escapeHtml(item.categoryColor) + '"></span>',
        '      <span>' + utils.escapeHtml(item.categoryName) + "</span>",
        "    </div>",
        '    <div class="inline-meta"><span class="badge">' + utils.escapeHtml(utils.formatMonthLabel(item.month)) + "</span>" + statusBadge + "</div>",
        '    <p class="budget-item__desc">Лимит ' + utils.escapeHtml(utils.formatCurrency(item.amountLimit)) + " • Потрачено " + utils.escapeHtml(utils.formatCurrency(item.spent)) + "</p>",
        "  </div>",
        '  <div class="budget-item__stats">',
        '    <div class="progress"><div class="progress__bar" style="width:' + progress + '%"></div></div>',
        '    <div class="inline-meta"><span>Остаток: ' + utils.escapeHtml(utils.formatCurrency(item.remaining)) + "</span><span>" + progress + '% лимита</span></div>',
        "  </div>",
        '  <div class="stack-actions">',
        '    <button class="icon-button" type="button" data-dashboard-action="edit-budget" data-id="' + item.id + '" aria-label="Редактировать">' + actionIcon("edit") + "</button>",
        '    <button class="icon-button" type="button" data-dashboard-action="delete-budget" data-id="' + item.id + '" aria-label="Удалить">' + actionIcon("delete") + "</button>",
        "  </div>",
        "</article>"
      ].join("");
    }).join("");
  }

  App.pages.dashboardRenderers = {
    renderSummaryCards: renderSummaryCards,
    renderSpotlight: renderSpotlight,
    renderTransactions: renderTransactions,
    renderCategories: renderCategories,
    renderBudgets: renderBudgets
  };
})(window.FinTrackApp);
