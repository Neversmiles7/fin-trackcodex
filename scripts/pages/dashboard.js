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
    nodes.siteHeader = document.querySelector(".site-header");
    nodes.profileCard = document.getElementById("profile-card");
    nodes.profileAvatar = document.getElementById("profile-avatar");
    nodes.profileName = document.getElementById("profile-name");
    nodes.profileEmail = document.getElementById("profile-email");
    nodes.headerProfileSlot = document.getElementById("header-profile-slot");
    nodes.headerProfileAvatar = document.getElementById("header-profile-avatar");
    nodes.headerProfileName = document.getElementById("header-profile-name");
    nodes.headerProfileEmail = document.getElementById("header-profile-email");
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
    const initials = utils.initialsFromName(state.user.name);

    nodes.profileAvatar.textContent = initials;
    nodes.profileName.textContent = state.user.name;
    nodes.profileEmail.textContent = state.user.email;
    nodes.headerProfileAvatar.textContent = initials;
    nodes.headerProfileName.textContent = state.user.name;
    nodes.headerProfileEmail.textContent = state.user.email;
  }

  function updateStickyProfile() {
    if (!nodes.profileCard || !nodes.headerProfileSlot) {
      return;
    }

    const profileRect = nodes.profileCard.getBoundingClientRect();
    const headerHeight = nodes.siteHeader ? nodes.siteHeader.offsetHeight : 0;
    const hasScrolled = window.scrollY > Math.max(24, profileRect.height * 0.5);
    const profileHiddenAboveFold = profileRect.bottom <= headerHeight + 12;
    const shouldShowHeaderProfile = hasScrolled && profileHiddenAboveFold;

    nodes.headerProfileSlot.classList.toggle("is-active", shouldShowHeaderProfile);
    nodes.headerProfileSlot.setAttribute("aria-hidden", String(!shouldShowHeaderProfile));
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
      const from = state.filters.dateFrom ? utils.formatDate(state.filters.dateFrom) : "РЅР°С‡Р°Р»Р°";
      const to = state.filters.dateTo ? utils.formatDate(state.filters.dateTo) : "СЃРµРіРѕРґРЅСЏ";
      return from + " вЂ” " + to;
    }

    return "Р’СЃРµ РґР°С‚С‹";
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
      centerLabel: "Р Р°СЃС…РѕРґС‹"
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
    updateStickyProfile();
  }

  function validateDateRange(nextFilters) {
    if (nextFilters.dateFrom && nextFilters.dateTo && nextFilters.dateFrom > nextFilters.dateTo) {
      ui.showToast({
        type: "error",
        title: "РќРµРєРѕСЂСЂРµРєС‚РЅС‹Р№ РґРёР°РїР°Р·РѕРЅ",
        message: "Р”Р°С‚Р° РЅР°С‡Р°Р»Р° РЅРµ РјРѕР¶РµС‚ Р±С‹С‚СЊ РїРѕР·Р¶Рµ РґР°С‚С‹ РѕРєРѕРЅС‡Р°РЅРёСЏ."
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
      title: initialData ? "Р РµРґР°РєС‚РёСЂРѕРІР°С‚СЊ С‚СЂР°РЅР·Р°РєС†РёСЋ" : "РќРѕРІР°СЏ С‚СЂР°РЅР·Р°РєС†РёСЏ",
      description: initialData
        ? "РћР±РЅРѕРІРёС‚Рµ РїР°СЂР°РјРµС‚СЂС‹ Р·Р°РїРёСЃРё. РР·РјРµРЅРµРЅРёСЏ СЃСЂР°Р·Сѓ РїРѕРІР»РёСЏСЋС‚ РЅР° СЃРІРѕРґРєРё Рё Р°РЅР°Р»РёС‚РёРєСѓ."
        : "Р”РѕР±Р°РІСЊС‚Рµ РґРѕС…РѕРґ РёР»Рё СЂР°СЃС…РѕРґ СЃ РєР°С‚РµРіРѕСЂРёРµР№, СЃСѓРјРјРѕР№ Рё РґР°С‚РѕР№.",
      submitLabel: initialData ? "РЎРѕС…СЂР°РЅРёС‚СЊ РёР·РјРµРЅРµРЅРёСЏ" : "РЎРѕР·РґР°С‚СЊ С‚СЂР°РЅР·Р°РєС†РёСЋ",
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
            title: "РўСЂР°РЅР·Р°РєС†РёСЏ РѕР±РЅРѕРІР»РµРЅР°",
            message: "РР·РјРµРЅРµРЅРёСЏ СЃРѕС…СЂР°РЅРµРЅС‹."
          });
        } else {
          await transactionsService.create(state.user.id, payload);
          ui.showToast({
            type: "success",
            title: "РўСЂР°РЅР·Р°РєС†РёСЏ СЃРѕР·РґР°РЅР°",
            message: "РќРѕРІР°СЏ Р·Р°РїРёСЃСЊ РґРѕР±Р°РІР»РµРЅР° РІ РёСЃС‚РѕСЂРёСЋ."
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
      title: "РЈРґР°Р»РёС‚СЊ С‚СЂР°РЅР·Р°РєС†РёСЋ",
      description: "Р—Р°РїРёСЃСЊ В«" + transaction.title + "В» Р±СѓРґРµС‚ СѓРґР°Р»РµРЅР° Р±РµР· РІРѕР·РјРѕР¶РЅРѕСЃС‚Рё РІРѕСЃСЃС‚Р°РЅРѕРІР»РµРЅРёСЏ.",
      confirmLabel: "РЈРґР°Р»РёС‚СЊ С‚СЂР°РЅР·Р°РєС†РёСЋ",
      onConfirm: async function confirmDelete() {
        await transactionsService.remove(state.user.id, id);
        ui.showToast({
          type: "success",
          title: "РўСЂР°РЅР·Р°РєС†РёСЏ СѓРґР°Р»РµРЅР°",
          message: "Р—Р°РїРёСЃСЊ СѓРґР°Р»РµРЅР° РёР· РёСЃС‚РѕСЂРёРё."
        });
        await refreshDashboard();
      }
    });
  }

  async function handleCreateCategory(initialData) {
    modals.openCategoryForm({
      title: initialData ? "Р РµРґР°РєС‚РёСЂРѕРІР°С‚СЊ РєР°С‚РµРіРѕСЂРёСЋ" : "РќРѕРІР°СЏ РєР°С‚РµРіРѕСЂРёСЏ",
      description: initialData
        ? "РћР±РЅРѕРІРёС‚Рµ РїР°СЂР°РјРµС‚СЂС‹ РєР°С‚РµРіРѕСЂРёРё. РЈС‡С‚РёС‚Рµ, С‡С‚Рѕ С‚РёРї РґРѕР»Р¶РµРЅ РѕСЃС‚Р°РІР°С‚СЊСЃСЏ СЃРѕРІРјРµСЃС‚РёРјС‹Рј СЃ СѓР¶Рµ СЃРІСЏР·Р°РЅРЅС‹РјРё РґР°РЅРЅС‹РјРё."
        : "РЎРѕР·РґР°Р№С‚Рµ РєР°С‚РµРіРѕСЂРёСЋ РґР»СЏ РґРѕС…РѕРґРѕРІ РёР»Рё СЂР°СЃС…РѕРґРѕРІ.",
      submitLabel: initialData ? "РЎРѕС…СЂР°РЅРёС‚СЊ РєР°С‚РµРіРѕСЂРёСЋ" : "РЎРѕР·РґР°С‚СЊ РєР°С‚РµРіРѕСЂРёСЋ",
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
            title: "РљР°С‚РµРіРѕСЂРёСЏ РѕР±РЅРѕРІР»РµРЅР°",
            message: "РР·РјРµРЅРµРЅРёСЏ РїСЂРёРјРµРЅРµРЅС‹."
          });
        } else {
          await categoriesService.create(state.user.id, payload);
          ui.showToast({
            type: "success",
            title: "РљР°С‚РµРіРѕСЂРёСЏ СЃРѕР·РґР°РЅР°",
            message: "РљР°С‚РµРіРѕСЂРёСЏ РіРѕС‚РѕРІР° Рє РёСЃРїРѕР»СЊР·РѕРІР°РЅРёСЋ."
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
      title: "РЈРґР°Р»РёС‚СЊ РєР°С‚РµРіРѕСЂРёСЋ",
      description: "РљР°С‚РµРіРѕСЂРёСЏ В«" + category.name + "В» Р±СѓРґРµС‚ СѓРґР°Р»РµРЅР°, РµСЃР»Рё РЅРµ РёСЃРїРѕР»СЊР·СѓРµС‚СЃСЏ РІ С‚СЂР°РЅР·Р°РєС†РёСЏС… Рё Р±СЋРґР¶РµС‚Р°С….",
      confirmLabel: "РЈРґР°Р»РёС‚СЊ РєР°С‚РµРіРѕСЂРёСЋ",
      onConfirm: async function confirmDelete() {
        await categoriesService.remove(state.user.id, id);
        ui.showToast({
          type: "success",
          title: "РљР°С‚РµРіРѕСЂРёСЏ СѓРґР°Р»РµРЅР°",
          message: "РљР°С‚РµРіРѕСЂРёСЏ СѓРґР°Р»РµРЅР° РёР· РІР°С€РµРіРѕ РєР°С‚Р°Р»РѕРіР°."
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
        title: "РќРµС‚ СЂР°СЃС…РѕРґРЅС‹С… РєР°С‚РµРіРѕСЂРёР№",
        message: "РЎРЅР°С‡Р°Р»Р° СЃРѕР·РґР°Р№С‚Рµ С…РѕС‚СЏ Р±С‹ РѕРґРЅСѓ СЂР°СЃС…РѕРґРЅСѓСЋ РєР°С‚РµРіРѕСЂРёСЋ."
      });
      return;
    }

    modals.openBudgetForm({
      title: initialData ? "Р РµРґР°РєС‚РёСЂРѕРІР°С‚СЊ Р±СЋРґР¶РµС‚" : "РќРѕРІС‹Р№ Р±СЋРґР¶РµС‚",
      description: initialData
        ? "РР·РјРµРЅРёС‚Рµ Р»РёРјРёС‚ РёР»Рё РјРµСЃСЏС†. РСЃРїРѕР»СЊР·СѓР№С‚Рµ Р±СЋРґР¶РµС‚С‹ РґР»СЏ РєРѕРЅС‚СЂРѕР»СЏ СЂР°СЃС…РѕРґРЅС‹С… РєР°С‚РµРіРѕСЂРёР№."
        : "РЈСЃС‚Р°РЅРѕРІРёС‚Рµ Р»РёРјРёС‚ РґР»СЏ РєР°С‚РµРіРѕСЂРёРё РЅР° РєРѕРЅРєСЂРµС‚РЅС‹Р№ РјРµСЃСЏС†.",
      submitLabel: initialData ? "РЎРѕС…СЂР°РЅРёС‚СЊ Р±СЋРґР¶РµС‚" : "РЎРѕР·РґР°С‚СЊ Р±СЋРґР¶РµС‚",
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
            title: "Р‘СЋРґР¶РµС‚ РѕР±РЅРѕРІР»С‘РЅ",
            message: "Р›РёРјРёС‚ СЃРѕС…СЂР°РЅС‘РЅ."
          });
        } else {
          await budgetsService.create(state.user.id, payload);
          ui.showToast({
            type: "success",
            title: "Р‘СЋРґР¶РµС‚ СЃРѕР·РґР°РЅ",
            message: "Р›РёРјРёС‚ РґРѕР±Р°РІР»РµРЅ РІ РєР°Р±РёРЅРµС‚."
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
      title: "РЈРґР°Р»РёС‚СЊ Р±СЋРґР¶РµС‚",
      description: "Р›РёРјРёС‚ РґР»СЏ СЌС‚РѕР№ РєР°С‚РµРіРѕСЂРёРё Рё РјРµСЃСЏС†Р° Р±СѓРґРµС‚ СѓРґР°Р»С‘РЅ.",
      confirmLabel: "РЈРґР°Р»РёС‚СЊ Р±СЋРґР¶РµС‚",
      onConfirm: async function confirmDelete() {
        await budgetsService.remove(state.user.id, id);
        ui.showToast({
          type: "success",
          title: "Р‘СЋРґР¶РµС‚ СѓРґР°Р»С‘РЅ",
          message: "Р›РёРјРёС‚ СѓРґР°Р»С‘РЅ."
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
        title: "Р’С‹ РІС‹С€Р»Рё РёР· Р°РєРєР°СѓРЅС‚Р°",
        message: "РЎРµСЃСЃРёСЏ Р·Р°РІРµСЂС€РµРЅР°."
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
      updateStickyProfile();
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

    window.addEventListener("scroll", updateStickyProfile, { passive: true });
    window.addEventListener("resize", updateStickyProfile);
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
    updateStickyProfile();
  });
})(window.FinTrackApp);
