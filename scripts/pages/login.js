(function registerLoginPage(App) {
  const auth = App.services.auth;
  const storage = App.core.storage;
  const ui = App.core.ui;

  document.addEventListener("DOMContentLoaded", function onReady() {
    if (auth.redirectIfAuthenticated("./dashboard.html")) {
      return;
    }

    ui.showQueuedToast();
    ui.bindPasswordToggles(document);

    const form = document.getElementById("login-form");
    const submitButton = document.getElementById("login-submit");

    form.addEventListener("submit", async function handleSubmit(event) {
      event.preventDefault();

      const payload = {
        email: form.email.value,
        password: form.password.value
      };

      ui.clearFormErrors(form);
      ui.setButtonLoading(submitButton, true);

      try {
        await auth.login(payload);
        storage.queueFlash({
          type: "success",
          title: "Вход выполнен",
          message: "Сессия восстановлена. Переходим в кабинет."
        });
        window.location.replace("./dashboard.html");
      } catch (error) {
        if (error.fieldErrors) {
          ui.applyFormErrors(form, error.fieldErrors);
        }

        ui.showToast({
          type: "error",
          title: "Не удалось войти",
          message: error.message || "Проверьте введённые данные."
        });
      } finally {
        ui.setButtonLoading(submitButton, false);
      }
    });
  });
})(window.FinTrackApp);
