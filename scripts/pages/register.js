(function registerRegisterPage(App) {
  const auth = App.services.auth;
  const storage = App.core.storage;
  const ui = App.core.ui;

  document.addEventListener("DOMContentLoaded", function onReady() {
    if (auth.redirectIfAuthenticated("./dashboard.html")) {
      return;
    }

    ui.showQueuedToast();
    ui.bindPasswordToggles(document);

    const form = document.getElementById("register-form");
    const submitButton = document.getElementById("register-submit");

    form.addEventListener("submit", async function handleSubmit(event) {
      event.preventDefault();

      const payload = {
        name: form.name.value,
        email: form.email.value,
        password: form.password.value,
        confirmPassword: form.confirmPassword.value
      };

      ui.clearFormErrors(form);
      ui.setButtonLoading(submitButton, true);

      try {
        await auth.register(payload);
        storage.queueFlash({
          type: "success",
          title: "Аккаунт создан",
          message: "Регистрация прошла успешно. Кабинет уже готов к работе."
        });
        window.location.replace("./dashboard.html");
      } catch (error) {
        if (error.fieldErrors) {
          ui.applyFormErrors(form, error.fieldErrors);
        }

        ui.showToast({
          type: "error",
          title: "Не удалось завершить регистрацию",
          message: error.message || "Проверьте введённые данные."
        });
      } finally {
        ui.setButtonLoading(submitButton, false);
      }
    });
  });
})(window.FinTrackApp);
