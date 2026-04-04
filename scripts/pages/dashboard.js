(function registerDashboardPage(App) {
  const auth = App.services.auth;
  const categoriesService = App.services.categories;
  const transactionsService = App.services.transactions;
  const budgetsService = App.services.budgets;
  const analytics = App.services.analytics;
  const utils = App.core.utils;
  const ui = App.core.ui;
  const charts = App.core.charts;
  const renderers = App.pages.dashboardRenderers;
  const modals = App.pages.dashboardModals;
  const storage = App.core.storage;

  const state = {
    user: null,
    categories: [],
    transactions: [],
    budgets: [],
    filters: {
      month: utils.getCurrentMonthKey(),
      dateFrom: "",
      dateTo: "",
      search: ""
    },
    view: null
  };

  const nodes = {};

  function cacheNodes() {
    nodes.profileAvatar = document.getElementById("profile-avatar");
    nodes.profileName = document.getElementById("profile-name");
    nodes.profileEmail = document.getElementById("profile-email");
    nodes.logoutButton = document.getElementById("logout-button");
    nodes.summaryCards = document.getElementById("summary-cards");
    nodes.filtersForm = document.getElementById("filters-form");
    nodes.filterMonth = document.getElementById("filter-month");
    nodes.filterDateFrom = document.getElementById("filter-date-from");
    nodes.filterDateTo = document.getElementById("filter-date-to");
    nodes.filterSearch = document.getElementById("filter-search");
    nodes.resetFiltersButton = document.getElementById("reset-filters-button");
    nodes.spotlightContent = document.getElementById("spotlight-content");
    nodes.donutChartBox = document.getElementById("donut-chart-box");
    nodes.barChartBox = document.getElementById("bar-chart-box");
    nodes.lineChartBox = document.getElementById("line-chart-box");
    nodes.transactionsTable = document.getElementById("transactions-table");
    nodes.transactionsMobileList = document.getElementById("transactions-mobile-list");
    nodes.categoriesList = document.getElementById("categories-list");
    nodes.budgetsList = document.getElementById("budgets-list");
    nodes.addTransactionButton = document.getElementById("add-transaction-button");
    nodes.createTransactionSecondary = document.getElementById("create-transaction-secondary");
    nodes.addCategoryButton = document.getElementById("add-category-button");
    nodes.addBudgetButton = document.getElementById("add-budget-button");
  }

  function hydrateProfile() {
    nodes.profileAvatar.textContent = utils.initialsFromName(state.user.name);
    nodes.profileName.textContent = state.user.name;
    nodes.profileEmail.textContent = state.user.email;
  }

  function syncFilterInputs() {
    nodes.filterMonth.value = state.filters.month;
    nodes.filterDateFrom.value = state.filters.dateFrom;
    nodes.filterDateTo.value = state.filters.dateTo;
    nodes.filterSearch.value = state.filters.search;
  }

  function getBudgetMonth() {
    return state.filters.month || utils.getCurrentMonthKey();
  }

  function getPeriodLabel() {
    if (state.filters.month) {
      return utils.formatMonthLabel(state.filters.month);
    }

    if (state.filters.dateFrom || state.filters.dateTo) {
      const from = state.filters.dateFrom ? utils.formatDate(state.filters.dateFrom) : "начала";
      const to = state.filters.dateTo ? utils.formatDate(state.filters.dateTo) : "сегодня";
      return from + " — " + to;
    }

    return "Все даты";
  }

  function loadCollections() {
    state.categories = categoriesService.list(state.user.id);
    state.transactions = transactionsService.list(state.user.id);
    state.budgets = budgetsService.list(state.user.id);
  }

  function buildViewModel() {
    const categoriesById = utils.indexBy(state.categories, function pick(item) {
      return item.id;
    });
    const periodTransactions = analytics.applyPeriodFilters(state.transactions, state.filters);
    const visibleTransactions = analytics.applySearch(periodTransactions, categoriesById, state.filters.search);
    const summary = analytics.buildSummary(periodTransactions, state.budgets, getBudgetMonth());
    const categorySegments = analytics.buildCategorySegments(periodTransactions, categoriesById);
    const budgetUsage = analytics.buildBudgetUsage(state.budgets, state.transactions, categoriesById, getBudgetMonth());
    const spotlight = analytics.buildSpotlight(summary, categorySegments, budgetUsage, getBudgetMonth());
    const lineSeries = analytics.buildLineSeries(periodTransactions, {
      month: state.filters.month,
      dateFrom: state.filters.dateFrom,
      dateTo: state.filters.dateTo
    });

    return {
      categoriesById: categoriesById,
      filteredTransactions: periodTransactions,
      visibleTransactions: visibleTransactions,
      summary: summary,
      categorySegments: categorySegments,
      budgetUsage: budgetUsage,
      spotlight: spotlight,
      lineSeries: lineSeries,
      barMetrics: analytics.buildBarMetrics(summary),
      periodLabel: getPeriodLabel(),
      filteredCount: periodTransactions.length
    };
  }

  function renderDashboard() {
    state.view = buildViewModel();

    renderers.renderSummaryCards(nodes.summaryCards, state.view);
    renderers.renderSpotlight(nodes.spotlightContent, state.view.spotlight);
    renderers.renderTransactions(
      nodes.transactionsTable,
      nodes.transactionsMobileList,
      state.view.visibleTransactions,
      state.view.categoriesById
    );
    renderers.renderCategories(nodes.categoriesList, state.categories);
    renderers.renderBudgets(nodes.budgetsList, state.view.budgetUsage);

    charts.renderDonutChart(nodes.donutChartBox, {
      segments: state.view.categorySegments,
      total: utils.sumBy(state.view.categorySegments, function pick(item) {
        return item.value;
      }),
      centerLabel: "Расходы"
    });
    charts.renderBarChart(nodes.barChartBox, {
      bars: state.view.barMetrics
    });
    charts.renderLineChart(nodes.lineChartBox, {
      points: state.view.lineSeries
    });
  }

  async function refreshDashboard(options) {
    const settings = Object.assign({ initial: false }, options || {});
    if (settings.initial) {
      await utils.wait(180);
    }

    loadCollections();
    renderDashboard();
  }

  function validateDateRange(nextFilters) {
    if (nextFilters.dateFrom && nextFilters.dateTo && nextFilters.dateFrom > nextFilters.dateTo) {
      ui.showToast({
        type: "error",
        title: "Некорректный диапазон",
        message: "Дата начала не может быть позже даты окончания."
      });
      return false;
    }

    return true;
  }

  function readFiltersFromForm() {
    return {
      month: nodes.filterMonth.value,
      dateFrom: nodes.filterDateFrom.value,
      dateTo: nodes.filterDateTo.value,
      search: nodes.filterSearch.value
    };
  }

  async function handleCreateTransaction(initialData) {
    modals.openTransactionForm({
      title: initialData ? "Редактировать транзакцию" : "Новая транзакция",
      description: initialData
        ? "Обновите параметры записи. Изменения сразу повлияют на сводки и аналитику."
        : "Добавьте доход или расход с категорией, суммой и датой.",
      submitLabel: initialData ? "Сохранить изменения" : "Создать транзакцию",
      categories: state.categories,
      initialData: initialData || {
        type: "expense",
        amount: "",
        categoryId: "",
        title: "",
        description: "",
        date: new Date().toISOString().slice(0, 10)
      },
      onSubmit: async function submit(payload) {
        if (initialData) {
          await transactionsService.update(state.user.id, initialData.id, payload);
          ui.showToast({
            type: "success",
            title: "Транзакция обновлена",
            message: "Изменения сохранены."
          });
        } else {
          await transactionsService.create(state.user.id, payload);
          ui.showToast({
            type: "success",
            title: "Транзакция создана",
            message: "Новая запись добавлена в историю."
          });
        }

        await refreshDashboard();
      }
    });
  }

  function openDeleteTransaction(id) {
    const transaction = transactionsService.getById(state.user.id, id);
    if (!transaction) {
      return;
    }

    modals.openConfirm({
      title: "Удалить транзакцию",
      description: "Запись «" + transaction.title + "» будет удалена без возможности восстановления.",
      confirmLabel: "Удалить транзакцию",
      onConfirm: async function confirmDelete() {
        await transactionsService.remove(state.user.id, id);
        ui.showToast({
          type: "success",
          title: "Транзакция удалена",
          message: "Запись удалена из истории."
        });
        await refreshDashboard();
      }
    });
  }

  async function handleCreateCategory(initialData) {
    modals.openCategoryForm({
      title: initialData ? "Редактировать категорию" : "Новая категория",
      description: initialData
        ? "Обновите параметры категории. Учтите, что тип должен оставаться совместимым с уже связанными данными."
        : "Создайте категорию для доходов или расходов.",
      submitLabel: initialData ? "Сохранить категорию" : "Создать категорию",
      initialData: initialData || {
        name: "",
        kind: "expense",
        color: utils.getPaletteColor(state.categories.length)
      },
      onSubmit: async function submit(payload) {
        if (initialData) {
          await categoriesService.update(state.user.id, initialData.id, payload);
          ui.showToast({
            type: "success",
            title: "Категория обновлена",
            message: "Изменения применены."
          });
        } else {
          await categoriesService.create(state.user.id, payload);
          ui.showToast({
            type: "success",
            title: "Категория создана",
            message: "Категория готова к использованию."
          });
        }

        await refreshDashboard();
      }
    });
  }

  function openDeleteCategory(id) {
    const category = categoriesService.getById(state.user.id, id);
    if (!category) {
      return;
    }

    modals.openConfirm({
      title: "Удалить категорию",
      description: "Категория «" + category.name + "» будет удалена, если не используется в транзакциях и бюджетах.",
      confirmLabel: "Удалить категорию",
      onConfirm: async function confirmDelete() {
        await categoriesService.remove(state.user.id, id);
        ui.showToast({
          type: "success",
          title: "Категория удалена",
          message: "Категория удалена из вашего каталога."
        });
        await refreshDashboard();
      }
    });
  }

  async function handleCreateBudget(initialData) {
    const expenseCategories = categoriesService.listByKind(state.user.id, "expense");
    if (!expenseCategories.length) {
      ui.showToast({
        type: "error",
        title: "Нет расходных категорий",
        message: "Сначала создайте хотя бы одну расходную категорию."
      });
      return;
    }

    modals.openBudgetForm({
      title: initialData ? "Редактировать бюджет" : "Новый бюджет",
      description: initialData
        ? "Измените лимит или месяц. Используйте бюджеты для контроля расходных категорий."
        : "Установите лимит для категории на конкретный месяц.",
      submitLabel: initialData ? "Сохранить бюджет" : "Создать бюджет",
      categories: expenseCategories,
      initialData: initialData || {
        categoryId: "",
        amountLimit: "",
        month: getBudgetMonth()
      },
      onSubmit: async function submit(payload) {
        if (initialData) {
          await budgetsService.update(state.user.id, initialData.id, payload);
          ui.showToast({
            type: "success",
            title: "Бюджет обновлён",
            message: "Лимит сохранён."
          });
        } else {
          await budgetsService.create(state.user.id, payload);
          ui.showToast({
            type: "success",
            title: "Бюджет создан",
            message: "Лимит добавлен в кабинет."
          });
        }

        await refreshDashboard();
      }
    });
  }

  function openDeleteBudget(id) {
    const budget = budgetsService.getById(state.user.id, id);
    if (!budget) {
      return;
    }

    modals.openConfirm({
      title: "Удалить бюджет",
      description: "Лимит для этой категории и месяца будет удалён.",
      confirmLabel: "Удалить бюджет",
      onConfirm: async function confirmDelete() {
        await budgetsService.remove(state.user.id, id);
        ui.showToast({
          type: "success",
          title: "Бюджет удалён",
          message: "Лимит удалён."
        });
        await refreshDashboard();
      }
    });
  }

  function handleAction(action, id) {
    if (action === "create-transaction") {
      handleCreateTransaction();
      return;
    }

    if (action === "edit-transaction") {
      handleCreateTransaction(transactionsService.getById(state.user.id, id));
      return;
    }

    if (action === "delete-transaction") {
      openDeleteTransaction(id);
      return;
    }

    if (action === "create-category") {
      handleCreateCategory();
      return;
    }

    if (action === "edit-category") {
      handleCreateCategory(categoriesService.getById(state.user.id, id));
      return;
    }

    if (action === "delete-category") {
      openDeleteCategory(id);
      return;
    }

    if (action === "create-budget") {
      handleCreateBudget();
      return;
    }

    if (action === "edit-budget") {
      handleCreateBudget(budgetsService.getById(state.user.id, id));
      return;
    }

    if (action === "delete-budget") {
      openDeleteBudget(id);
    }
  }

  function bindEvents() {
    nodes.logoutButton.addEventListener("click", function onLogout() {
      auth.logout();
      storage.queueFlash({
        type: "info",
        title: "Вы вышли из аккаунта",
        message: "Сессия завершена."
      });
      window.location.replace("./login.html");
    });

    nodes.addTransactionButton.addEventListener("click", function onClick() {
      handleCreateTransaction();
    });
    nodes.createTransactionSecondary.addEventListener("click", function onClick() {
      handleCreateTransaction();
    });
    nodes.addCategoryButton.addEventListener("click", function onClick() {
      handleCreateCategory();
    });
    nodes.addBudgetButton.addEventListener("click", function onClick() {
      handleCreateBudget();
    });

    nodes.filtersForm.addEventListener("submit", async function onSubmit(event) {
      event.preventDefault();
      const nextFilters = readFiltersFromForm();
      if (!validateDateRange(nextFilters)) {
        return;
      }

      state.filters = nextFilters;
      await refreshDashboard();
    });

    nodes.filterSearch.addEventListener("input", function onSearch() {
      state.filters.search = nodes.filterSearch.value;
      renderDashboard();
    });

    nodes.resetFiltersButton.addEventListener("click", async function onReset() {
      state.filters = {
        month: utils.getCurrentMonthKey(),
        dateFrom: "",
        dateTo: "",
        search: ""
      };
      syncFilterInputs();
      await refreshDashboard();
    });

    document.addEventListener("click", function onDashboardAction(event) {
      const trigger = event.target.closest("[data-dashboard-action]");
      if (!trigger) {
        return;
      }

      handleAction(trigger.dataset.dashboardAction, trigger.dataset.id);
    });
  }

  document.addEventListener("DOMContentLoaded", async function onReady() {
    ui.showQueuedToast();
    state.user = auth.requireAuth();
    if (!state.user) {
      return;
    }

    cacheNodes();
    hydrateProfile();
    syncFilterInputs();
    bindEvents();
    await refreshDashboard({ initial: true });
  });
})(window.FinTrackApp);
