(function registerUi(App) {
  const storage = App.core.storage;
  const utils = App.core.utils;

  let activeEscapeHandler = null;
  let modalOpenFrameLock = false;

  function ensureToastRoot() {
    let root = document.getElementById("toast-root");
    if (!root) {
      root = document.createElement("div");
      root.id = "toast-root";
      root.className = "toast-stack";
      root.setAttribute("aria-live", "polite");
      root.setAttribute("aria-atomic", "true");
      document.body.appendChild(root);
    }

    return root;
  }

  function showToast(options) {
    const settings = Object.assign({
      type: "info",
      title: "Уведомление",
      message: "",
      duration: 3400
    }, options || {});

    const root = ensureToastRoot();
    const toast = document.createElement("article");
    toast.className = "toast toast--" + settings.type;
    toast.innerHTML = [
      '<strong class="toast__title">' + utils.escapeHtml(settings.title) + "</strong>",
      '<p class="toast__message">' + utils.escapeHtml(settings.message) + "</p>"
    ].join("");

    root.appendChild(toast);
    window.setTimeout(function removeToast() {
      toast.remove();
    }, settings.duration);
  }

  function showQueuedToast() {
    const flash = storage.consumeFlash();
    if (flash && flash.title) {
      showToast(flash);
    }
  }

  function setButtonLoading(button, isLoading) {
    if (!button) {
      return;
    }

    const defaultLabel = button.dataset.defaultLabel || button.textContent;
    const loadingLabel = button.dataset.loadingLabel || "Сохраняем...";

    button.disabled = Boolean(isLoading);
    button.textContent = isLoading ? loadingLabel : defaultLabel;
  }

  function clearFormErrors(form) {
    form.querySelectorAll("[data-error-for]").forEach(function clear(node) {
      node.textContent = "";
    });

    form.querySelectorAll(".is-invalid").forEach(function clear(input) {
      input.classList.remove("is-invalid");
    });
  }

  function applyFormErrors(form, errors) {
    clearFormErrors(form);

    Object.keys(errors || {}).forEach(function apply(name) {
      const field = form.querySelector('[name="' + name + '"]');
      const errorNode = form.querySelector('[data-error-for="' + name + '"]');

      if (field) {
        field.classList.add("is-invalid");
      }

      if (errorNode) {
        errorNode.textContent = errors[name];
      }
    });
  }

  function bindPasswordToggles(scope) {
    const root = scope || document;
    root.querySelectorAll("[data-password-toggle]").forEach(function bind(button) {
      if (button.dataset.bound === "true") {
        return;
      }

      button.dataset.bound = "true";
      button.addEventListener("click", function toggleVisibility() {
        const input = document.getElementById(button.dataset.passwordToggle);
        if (!input) {
          return;
        }

        const nextType = input.type === "password" ? "text" : "password";
        input.type = nextType;
        button.textContent = nextType === "password" ? "Показать" : "Скрыть";
      });
    });
  }

  function ensureModalRoot() {
    let root = document.getElementById("modal-root");
    if (!root) {
      root = document.createElement("div");
      root.id = "modal-root";
      root.className = "modal-root";
      root.setAttribute("aria-hidden", "true");
      document.body.appendChild(root);
    }

    return root;
  }

  function releaseModalLock() {
    window.requestAnimationFrame(function clearModalLock() {
      modalOpenFrameLock = false;
    });
  }

  function closeModal() {
    const root = ensureModalRoot();
    root.classList.remove("is-open");
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = "";
    document.body.style.overflow = "";
    modalOpenFrameLock = false;

    if (activeEscapeHandler) {
      document.removeEventListener("keydown", activeEscapeHandler);
      activeEscapeHandler = null;
    }
  }

  function openModal(options) {
    const settings = Object.assign({
      title: "",
      description: "",
      content: "",
      narrow: false,
      actions: ""
    }, options || {});

    const root = ensureModalRoot();
    const isAlreadyOpen = root.classList.contains("is-open");

    if (modalOpenFrameLock && isAlreadyOpen) {
      return root;
    }

    modalOpenFrameLock = true;
    const panelClass = settings.narrow ? "modal-panel modal-panel--narrow" : "modal-panel";

    root.innerHTML = [
      '<div class="modal-backdrop" data-modal-close="true"></div>',
      '<div class="' + panelClass + '" role="dialog" aria-modal="true" aria-labelledby="modal-title">',
      '  <div class="modal-panel__head">',
      '    <h2 class="modal-panel__title" id="modal-title">' + utils.escapeHtml(settings.title) + "</h2>",
      '    <p class="modal-panel__text">' + utils.escapeHtml(settings.description) + "</p>",
      "  </div>",
      '  <div class="modal-panel__body">' + settings.content + "</div>",
      settings.actions ? '<div class="modal-panel__actions">' + settings.actions + "</div>" : "",
      "</div>"
    ].join("");

    if (activeEscapeHandler) {
      document.removeEventListener("keydown", activeEscapeHandler);
      activeEscapeHandler = null;
    }

    if (!isAlreadyOpen) {
      root.classList.add("is-open");
      root.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    }

    root.querySelectorAll("[data-modal-close]").forEach(function bindClose(element) {
      element.addEventListener("click", closeModal);
    });

    activeEscapeHandler = function onEscape(event) {
      if (event.key === "Escape") {
        closeModal();
      }
    };

    document.addEventListener("keydown", activeEscapeHandler);

    if (typeof settings.onOpen === "function") {
      settings.onOpen(root);
    }

    bindPasswordToggles(root);
    releaseModalLock();
    return root;
  }

  function emptyStateMarkup(icon, title, text, actionHtml) {
    return [
      '<article class="empty-state">',
      '  <div class="empty-state__icon">' + utils.escapeHtml(icon) + "</div>",
      '  <div class="flow-space">',
      '    <h3 class="empty-state__title">' + utils.escapeHtml(title) + "</h3>",
      '    <p class="empty-state__text">' + utils.escapeHtml(text) + "</p>",
      actionHtml || "",
      "  </div>",
      "</article>"
    ].join("");
  }

  App.core.ui = {
    showToast: showToast,
    showQueuedToast: showQueuedToast,
    setButtonLoading: setButtonLoading,
    clearFormErrors: clearFormErrors,
    applyFormErrors: applyFormErrors,
    bindPasswordToggles: bindPasswordToggles,
    openModal: openModal,
    closeModal: closeModal,
    emptyStateMarkup: emptyStateMarkup
  };
})(window.FinTrackApp);
