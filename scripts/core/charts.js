(function registerCharts(App) {
  const utils = App.core.utils;
  const ui = App.core.ui;

  function renderEmpty(container, title, text) {
    container.innerHTML = ui.emptyStateMarkup("∿", title, text);
  }

  function renderDonutChart(container, options) {
    const settings = Object.assign({
      segments: [],
      total: 0,
      centerLabel: "Расходы"
    }, options || {});

    if (!settings.segments.length || settings.total <= 0) {
      renderEmpty(container, "Пока нет данных", "Добавьте расходные транзакции, чтобы увидеть структуру расходов.");
      return;
    }

    const radius = 74;
    const circumference = 2 * Math.PI * radius;
    let progress = 0;

    const circles = settings.segments.map(function mapSegment(segment) {
      const ratio = segment.value / settings.total;
      const dash = circumference * ratio;
      const offset = -progress;
      progress += dash;

      return '<circle cx="100" cy="100" r="' + radius + '" fill="none" stroke="' + utils.escapeHtml(segment.color) + '" stroke-width="20" stroke-dasharray="' + dash.toFixed(2) + " " + circumference.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '" stroke-linecap="round" transform="rotate(-90 100 100)"></circle>';
    }).join("");

    const legend = settings.segments.map(function renderLegend(segment) {
      return [
        '<div class="chart-legend__row">',
        '  <div class="chart-legend__left">',
        '    <span class="category-swatch" style="background:' + utils.escapeHtml(segment.color) + '"></span>',
        '    <span class="chart-legend__label">' + utils.escapeHtml(segment.label) + "</span>",
        "  </div>",
        "  <strong>" + utils.formatCurrency(segment.value) + "</strong>",
        "</div>"
      ].join("");
    }).join("");

    container.innerHTML = [
      '<div class="donut-chart-wrap">',
      '  <div class="chart-box">',
      '    <svg class="donut-chart-svg" viewBox="0 0 200 200" role="img" aria-label="Диаграмма расходов по категориям">',
      '      <circle cx="100" cy="100" r="' + radius + '" fill="none" stroke="rgba(15, 24, 40, 0.08)" stroke-width="20"></circle>',
      circles,
      "    </svg>",
      '    <div class="donut-chart__center">',
      '      <strong class="donut-chart__value">' + utils.formatCurrency(settings.total) + "</strong>",
      '      <span class="donut-chart__label">' + utils.escapeHtml(settings.centerLabel) + "</span>",
      "    </div>",
      "  </div>",
      '  <div class="chart-legend">' + legend + "</div>",
      "</div>"
    ].join("");
  }

  function renderBarChart(container, options) {
    const settings = Object.assign({ bars: [] }, options || {});
    if (!settings.bars.length) {
      renderEmpty(container, "Недостаточно данных", "Добавьте доходы и расходы, чтобы увидеть сравнение потоков.");
      return;
    }

    const max = Math.max.apply(null, settings.bars.map(function getValue(bar) {
      return bar.value;
    })) || 1;
    const width = 320;
    const height = 200;
    const barWidth = 88;
    const gap = 44;
    const startX = 42;
    const barsMarkup = settings.bars.map(function renderBar(bar, index) {
      const safeValue = bar.value || 0;
      const barHeight = (safeValue / max) * 118;
      const x = startX + index * (barWidth + gap);
      const y = 150 - barHeight;

      return [
        '<rect x="' + x + '" y="' + y.toFixed(2) + '" width="' + barWidth + '" height="' + barHeight.toFixed(2) + '" rx="24" fill="' + utils.escapeHtml(bar.color) + '"></rect>',
        '<text x="' + (x + barWidth / 2) + '" y="176" text-anchor="middle" fill="#75839B" font-size="14" font-family="Manrope">' + utils.escapeHtml(bar.label) + "</text>",
        '<text x="' + (x + barWidth / 2) + '" y="' + (y - 12).toFixed(2) + '" text-anchor="middle" fill="#101828" font-size="13" font-weight="700" font-family="Manrope">' + utils.escapeHtml(utils.formatCurrency(safeValue)) + "</text>"
      ].join("");
    }).join("");

    container.innerHTML = [
      '<svg class="bar-chart-svg" viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="Сравнение доходов и расходов">',
      '  <line x1="28" y1="150" x2="300" y2="150" stroke="rgba(15, 24, 40, 0.14)" stroke-width="1"></line>',
      barsMarkup,
      "</svg>",
      '<p class="chart-meta">Суммарное сравнение доходов и расходов в активном периоде.</p>'
    ].join("");
  }

  function renderLineChart(container, options) {
    const settings = Object.assign({ points: [] }, options || {});
    if (!settings.points.length) {
      renderEmpty(container, "Нет линии для построения", "Добавьте несколько транзакций в разные даты, чтобы увидеть динамику.");
      return;
    }

    const values = settings.points.map(function getValue(point) {
      return point.value;
    });
    const min = Math.min.apply(null, values);
    const max = Math.max.apply(null, values);
    const width = 340;
    const height = 220;
    const left = 18;
    const right = width - 18;
    const top = 18;
    const bottom = 162;
    const usableWidth = right - left;
    const usableHeight = bottom - top;
    const span = Math.max(max - min, 1);

    const coords = settings.points.map(function mapPoint(point, index) {
      const x = settings.points.length === 1
        ? left + usableWidth / 2
        : left + (usableWidth / (settings.points.length - 1)) * index;
      const ratio = (point.value - min) / span;
      const y = bottom - ratio * usableHeight;
      return {
        x: x,
        y: y,
        label: point.label,
        value: point.value
      };
    });

    const linePath = coords.map(function build(point, index) {
      return (index === 0 ? "M" : "L") + point.x.toFixed(2) + " " + point.y.toFixed(2);
    }).join(" ");

    const areaPath = linePath + " L " + right + " " + bottom + " L " + left + " " + bottom + " Z";
    const pointsMarkup = coords.map(function renderPoint(point) {
      return '<circle cx="' + point.x.toFixed(2) + '" cy="' + point.y.toFixed(2) + '" r="4.5" fill="#0F9E8B"></circle>';
    }).join("");

    const labelsMarkup = coords.filter(function filterLabels(_, index) {
      return index === 0 || index === coords.length - 1 || index === Math.floor(coords.length / 2);
    }).map(function renderLabel(point) {
      return '<text x="' + point.x.toFixed(2) + '" y="194" text-anchor="middle" fill="#75839B" font-size="13" font-family="Manrope">' + utils.escapeHtml(point.label) + "</text>";
    }).join("");

    container.innerHTML = [
      '<svg class="line-chart-svg" viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="Динамика финансового потока">',
      '  <defs>',
      '    <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">',
      '      <stop offset="0%" stop-color="rgba(15, 158, 139, 0.28)"></stop>',
      '      <stop offset="100%" stop-color="rgba(15, 158, 139, 0)"></stop>',
      "    </linearGradient>",
      "  </defs>",
      '  <line x1="' + left + '" y1="' + bottom + '" x2="' + right + '" y2="' + bottom + '" stroke="rgba(15, 24, 40, 0.14)" stroke-width="1"></line>',
      '  <path d="' + areaPath + '" fill="url(#lineGradient)"></path>',
      '  <path d="' + linePath + '" fill="none" stroke="#0F9E8B" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path>',
      pointsMarkup,
      labelsMarkup,
      "</svg>",
      '<p class="chart-meta">Ежедневная динамика чистого потока в рамках выбранного периода.</p>'
    ].join("");
  }

  App.core.charts = {
    renderDonutChart: renderDonutChart,
    renderBarChart: renderBarChart,
    renderLineChart: renderLineChart,
    renderEmpty: renderEmpty
  };
})(window.FinTrackApp);
