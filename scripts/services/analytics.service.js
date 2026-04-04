(function registerAnalyticsService(App) {
  const utils = App.core.utils;

  function applyPeriodFilters(transactions, filters) {
    const safeFilters = Object.assign({
      month: "",
      dateFrom: "",
      dateTo: ""
    }, filters || {});

    return transactions.filter(function match(transaction) {
      if (safeFilters.month && utils.monthFromDate(transaction.date) !== safeFilters.month) {
        return false;
      }

      if (safeFilters.dateFrom && transaction.date < safeFilters.dateFrom) {
        return false;
      }

      if (safeFilters.dateTo && transaction.date > safeFilters.dateTo) {
        return false;
      }

      return true;
    });
  }

  function applySearch(transactions, categoriesById, search) {
    const term = utils.normalizeText(search).toLowerCase();
    if (!term) {
      return transactions;
    }

    return transactions.filter(function match(transaction) {
      const category = categoriesById[transaction.categoryId];
      const bucket = [
        transaction.title,
        transaction.description,
        category ? category.name : ""
      ].join(" ").toLowerCase();

      return bucket.includes(term);
    });
  }

  function buildSummary(transactions, budgets, month) {
    const income = utils.sumBy(transactions.filter(function match(item) {
      return item.type === "income";
    }), function pick(item) {
      return item.amount;
    });
    const expense = utils.sumBy(transactions.filter(function match(item) {
      return item.type === "expense";
    }), function pick(item) {
      return item.amount;
    });
    const activeBudgets = budgets.filter(function match(item) {
      return !month || item.month === month;
    }).length;

    return {
      balance: income - expense,
      income: income,
      expense: expense,
      activeBudgets: activeBudgets
    };
  }

  function buildCategorySegments(transactions, categoriesById) {
    const expenses = transactions.filter(function match(item) {
      return item.type === "expense";
    });
    const grouped = utils.groupBy(expenses, function group(transaction) {
      return transaction.categoryId;
    });

    return Object.keys(grouped).map(function build(categoryId) {
      const category = categoriesById[categoryId];
      return {
        id: categoryId,
        label: category ? category.name : "Без категории",
        color: category ? category.color : "#6B7280",
        value: utils.sumBy(grouped[categoryId], function pick(item) {
          return item.amount;
        })
      };
    }).sort(function compare(left, right) {
      return right.value - left.value;
    });
  }

  function buildBarMetrics(summary) {
    return [
      {
        label: "Доход",
        value: summary.income,
        color: "#0F9E8B"
      },
      {
        label: "Расход",
        value: summary.expense,
        color: "#DC2626"
      }
    ];
  }

  function buildLineSeries(transactions, filters) {
    if (!transactions.length) {
      return [];
    }

    let rangeStart = filters.dateFrom;
    let rangeEnd = filters.dateTo;

    if (filters.month) {
      const bounds = utils.getMonthBounds(filters.month);
      rangeStart = rangeStart || bounds.start;
      rangeEnd = rangeEnd || bounds.end;
    } else {
      rangeStart = rangeStart || transactions[transactions.length - 1].date;
      rangeEnd = rangeEnd || transactions[0].date;
    }

    const days = utils.getDaysBetween(rangeStart, rangeEnd);
    const dailyNetMap = days.reduce(function reducer(map, day) {
      map[day] = 0;
      return map;
    }, {});

    transactions.forEach(function append(transaction) {
      if (dailyNetMap[transaction.date] == null) {
        dailyNetMap[transaction.date] = 0;
      }

      dailyNetMap[transaction.date] += transaction.type === "income"
        ? transaction.amount
        : -transaction.amount;
    });

    return Object.keys(dailyNetMap).sort().map(function map(day) {
      return {
        label: utils.formatShortDate(day),
        value: dailyNetMap[day]
      };
    });
  }

  function buildBudgetUsage(budgets, transactions, categoriesById, month) {
    const expenseTransactions = transactions.filter(function match(item) {
      return item.type === "expense";
    });
    const budgetsInMonth = budgets.filter(function match(item) {
      return !month || item.month === month;
    });

    return budgetsInMonth.map(function map(budget) {
      const spent = utils.sumBy(expenseTransactions.filter(function match(transaction) {
        return transaction.categoryId === budget.categoryId && utils.monthFromDate(transaction.date) === budget.month;
      }), function pick(transaction) {
        return transaction.amount;
      });
      const remaining = budget.amountLimit - spent;
      const progress = budget.amountLimit ? spent / budget.amountLimit : 0;
      return {
        id: budget.id,
        categoryId: budget.categoryId,
        categoryName: categoriesById[budget.categoryId] ? categoriesById[budget.categoryId].name : "Категория",
        categoryColor: categoriesById[budget.categoryId] ? categoriesById[budget.categoryId].color : "#6B7280",
        month: budget.month,
        amountLimit: budget.amountLimit,
        spent: spent,
        remaining: remaining,
        progress: progress,
        isExceeded: remaining < 0
      };
    }).sort(function compare(left, right) {
      return right.progress - left.progress;
    });
  }

  function buildSpotlight(summary, categorySegments, budgetUsage, month) {
    if (!summary.income && !summary.expense) {
      return null;
    }

    const topCategory = categorySegments[0];
    const exceededBudget = budgetUsage.find(function match(item) {
      return item.isExceeded;
    });

    const metrics = [
      {
        label: "Период",
        value: utils.formatMonthLabel(month)
      },
      {
        label: "Чистый результат",
        value: utils.formatCurrency(summary.balance)
      }
    ];

    let title = "Финансовый поток стабилен";
    let text = "Доходы и расходы собраны в едином контуре. Используйте категории и бюджеты, чтобы углубить контроль.";
    let tone = "soft";

    if (topCategory) {
      metrics.push({
        label: "Главная категория расхода",
        value: topCategory.label + " • " + utils.formatCurrency(topCategory.value)
      });
    }

    if (summary.expense > summary.income && summary.income > 0) {
      title = "Расходы превышают доходы";
      text = "В выбранном периоде расходный поток уже выше доходного. Проверьте главные категории и лимиты.";
      tone = "danger";
    } else if (topCategory) {
      title = "Наибольший расход сосредоточен в категории «" + topCategory.label + "»";
      text = "Это главный драйвер затрат за период. При необходимости скорректируйте бюджет или структуру расходов.";
      tone = "warning";
    }

    if (exceededBudget) {
      title = "Есть перерасход по бюджету";
      text = "Категория «" + exceededBudget.categoryName + "» уже вышла за лимит. Стоит скорректировать расходы или бюджет.";
      tone = "danger";
    }

    return {
      title: title,
      text: text,
      tone: tone,
      metrics: metrics
    };
  }

  App.services.analytics = {
    applyPeriodFilters: applyPeriodFilters,
    applySearch: applySearch,
    buildSummary: buildSummary,
    buildCategorySegments: buildCategorySegments,
    buildBarMetrics: buildBarMetrics,
    buildLineSeries: buildLineSeries,
    buildBudgetUsage: buildBudgetUsage,
    buildSpotlight: buildSpotlight
  };
})(window.FinTrackApp);
