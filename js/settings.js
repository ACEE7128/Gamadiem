let authenticated = false;
try {
  authenticated = localStorage.getItem("gamadiem_isLoggedIn") === "true";
} catch (error) {
  console.error("Could not read Gamadiem login status.", error);
}

if (!authenticated) {
  window.location.replace("index.html");
} else {
  const finance = window.GamadiemFinance;
  const feedback = document.getElementById("feedback");
  const searchInput = document.getElementById("searchInput");
  const settingsPanel = document.getElementById("settingsPanel");
  const budgetPanel = document.getElementById("budgetPanel");
  const openBudgetPanelBtn = document.getElementById("openBudgetPanelBtn");
  const backToSettingsBtn = document.getElementById("backToSettingsBtn");
  const settingsForm = document.getElementById("settingsForm");
  const budgetForm = document.getElementById("budgetForm");
  const saveButton = settingsForm.querySelector('button[type="submit"]');
  const startNewCycleBtn = document.getElementById("startNewCycleBtn");
  const cycleStartDateInput = document.getElementById("cycleStartDate");
  const cycleModeSelect = document.getElementById("cycleMode");
  const cycleDurationInput = document.getElementById("cycleDurationDays");
  const saveBudgetsBtn = document.getElementById("saveBudgetsBtn");
  const rentPriceInput = document.getElementById("rentPrice");
  const budgetElectricityInput = document.getElementById("budgetElectricity");
  const budgetSummaryCard = document.getElementById("budgetSummaryCard");
  const budgetProgressFill = document.getElementById("budgetProgressFill");
  const budgetProgressCaption = document.getElementById("budgetProgressCaption");

  const budgetFields = [
    { key: "food", input: document.getElementById("budgetFood"), hint: document.getElementById("budgetFoodDaily") },
    { key: "transport", input: document.getElementById("budgetTransport"), hint: document.getElementById("budgetTransportDaily") },
    { key: "groceries", input: document.getElementById("budgetGroceries"), hint: document.getElementById("budgetGroceriesDaily") },
    { key: "social", input: document.getElementById("budgetSocial"), hint: document.getElementById("budgetSocialDaily") },
    { key: "bills", input: document.getElementById("budgetBills"), hint: document.getElementById("budgetBillsDaily") },
    { key: "academic", input: document.getElementById("budgetAcademic"), hint: document.getElementById("budgetAcademicDaily") }
  ].filter(function (field) { return field.input && field.hint; });
  const roleSelect = document.getElementById("settingsRole");

  let settings = null;
  let feedbackTimer;

  function showFeedback(message, isError) {
    feedback.classList.remove("has-action");
    feedback.textContent = message;
    feedback.classList.toggle("error", Boolean(isError));
    feedback.classList.add("visible");
    window.clearTimeout(feedbackTimer);
    feedbackTimer = window.setTimeout(function () {
      feedback.classList.remove("visible");
    }, 4200);
  }

  function formatSignedCurrency(amount) {
    return amount < 0
      ? "-" + finance.formatCurrency(Math.abs(amount))
      : finance.formatCurrency(amount);
  }

  function readInputOrDefault(input, fallback) {
    const raw = input.value.trim();
    if (!raw) return 0;
    const parsed = finance.parseMoneyInput(raw);
    return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : fallback;
  }

  function updateBudgetPreview() {
    const fallback = settings || {
      totalAllowance: 0,
      rentPrice: 0,
      electricity: 0,
      savingTarget: 0,
      cycleDurationDays: 30,
      budgets: { food: 0, transport: 0, groceries: 0, social: 0 }
    };

    const totalAllowance = readInputOrDefault(document.getElementById("totalAllowance"), fallback.totalAllowance);
    const rentPrice = readInputOrDefault(rentPriceInput, fallback.rentPrice);
    const electricity = readInputOrDefault(budgetElectricityInput, fallback.electricity);
    const savingTarget = readInputOrDefault(document.getElementById("savingTarget"), fallback.savingTarget);
    const rawDays = Number(document.getElementById("cycleDurationDays").value);
    const cycleDays = Number.isSafeInteger(rawDays) && rawDays >= 1 ? rawDays : Math.max(1, fallback.cycleDurationDays || 30);

    const variablePool = totalAllowance - rentPrice - electricity - savingTarget;
    let totalAllocated = 0;

    budgetFields.forEach(function (field) {
      const amount = readInputOrDefault(field.input, fallback.budgets[field.key] || 0);
      totalAllocated += amount;
      field.hint.textContent = "Est. " + finance.formatCurrency(Math.floor(amount / cycleDays)) + "/day";
    });

    document.getElementById("rentPriceDaily").textContent =
      "Fixed cost · Est. " + finance.formatCurrency(Math.floor(rentPrice / cycleDays)) + "/day";
    document.getElementById("budgetElectricityDaily").textContent =
      "Fixed cost · Est. " + finance.formatCurrency(Math.floor(electricity / cycleDays)) + "/day";

    const remainingVariable = variablePool - totalAllocated;
    const isOverBudget = remainingVariable < 0;
    const pct = variablePool <= 0
      ? (totalAllocated > 0 || variablePool < 0 ? 100 : 0)
      : Math.min(100, Math.max(0, Math.round((totalAllocated / variablePool) * 100)));

    document.getElementById("totalAllocatedDisplay").textContent = finance.formatCurrency(totalAllocated);
    document.getElementById("totalAllocatedDailyDisplay").textContent =
      "Est. " + finance.formatCurrency(Math.floor(totalAllocated / cycleDays)) + "/day";
    document.getElementById("remainingVariableDisplay").textContent = formatSignedCurrency(remainingVariable);
    document.getElementById("variablePoolDisplay").textContent =
      "Of " + formatSignedCurrency(variablePool) + " variable pool";

    budgetSummaryCard.classList.toggle("over-budget", isOverBudget);
    budgetProgressFill.style.width = pct + "%";
    budgetProgressCaption.textContent = isOverBudget
      ? "Over variable funds by " + finance.formatCurrency(Math.abs(remainingVariable))
      : pct + "% of variable funds allocated";
  }

  function showPanel(panelName, syncHash) {
    const showBudget = panelName === "budget";
    settingsPanel.classList.toggle("hidden", showBudget);
    budgetPanel.classList.toggle("hidden", !showBudget);
    if (syncHash) {
      if (showBudget) {
        if (window.location.hash !== "#budget") window.location.hash = "#budget";
      } else if (window.location.hash) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    }
    if (showBudget) updateBudgetPreview();
    if (typeof applySettingsSearch === "function") applySettingsSearch();
  }

  function syncCycleModeUI() {
    if (!cycleModeSelect || !cycleDurationInput) return;
    const isMonthly = cycleModeSelect.value === "monthly";
    cycleDurationInput.disabled = isMonthly;
    if (isMonthly && (!cycleDurationInput.value || Number(cycleDurationInput.value) < 1)) {
      cycleDurationInput.value = "30";
    }
  }

  function populateForm(savedSettings) {
    document.getElementById("settingsName").value = savedSettings.name;
    if (roleSelect) {
      const role = savedSettings.roleLabel || "UGM Student";
      if (!Array.from(roleSelect.options).some(function (o) { return o.value === role; })) {
        const opt = document.createElement("option");
        opt.value = role;
        opt.textContent = role;
        roleSelect.appendChild(opt);
      }
      roleSelect.value = role;
    }
    if (cycleStartDateInput) cycleStartDateInput.value = savedSettings.cycleStartDate;
    if (cycleModeSelect) cycleModeSelect.value = savedSettings.cycleMode === "monthly" ? "monthly" : "fixed";
    document.getElementById("totalAllowance").value = savedSettings.totalAllowance.toLocaleString("id-ID");
    rentPriceInput.value = savedSettings.rentPrice.toLocaleString("id-ID");
    budgetElectricityInput.value = savedSettings.electricity.toLocaleString("id-ID");
    cycleDurationInput.value = String(savedSettings.cycleDurationDays);
    document.getElementById("savingTarget").value = savedSettings.savingTarget.toLocaleString("id-ID");
    const sheetsUrlEl = document.getElementById("sheetsWebhookUrl");
    if (sheetsUrlEl) sheetsUrlEl.value = savedSettings.sheetsWebhookUrl || "";
    syncCycleModeUI();
    const budgets = savedSettings.budgets || { food: 0, transport: 0, groceries: 0, social: 0 };
    budgetFields.forEach(function (field) {
      const val = budgets[field.key] !== undefined
        ? budgets[field.key]
        : (field.key === "groceries" && budgets.laundry !== undefined ? budgets.laundry : 0);
      field.input.value = (val || 0).toLocaleString("id-ID");
    });
    updateBudgetPreview();
  }

  if (cycleModeSelect) {
    cycleModeSelect.addEventListener("change", function () {
      syncCycleModeUI();
      updateBudgetPreview();
    });
  }

  document.querySelectorAll(".money-input").forEach(finance.attachThousandsFormatter);

  [rentPriceInput, budgetElectricityInput].forEach(function (input) {
    input.addEventListener("input", updateBudgetPreview);
  });
  budgetFields.forEach(function (field) {
    field.input.addEventListener("input", updateBudgetPreview);
  });
  ["totalAllowance", "savingTarget", "cycleDurationDays"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", updateBudgetPreview);
  });

  openBudgetPanelBtn.addEventListener("click", function () {
    showPanel("budget", true);
  });
  backToSettingsBtn.addEventListener("click", function () {
    showPanel("settings", true);
  });
  window.addEventListener("hashchange", function () {
    showPanel(window.location.hash === "#budget" ? "budget" : "settings", false);

    // Mobile: collapsible grouped settings (first group open, others folded)
    const settingsGroups = Array.from(document.querySelectorAll(".settings-group"));
    const mobileQuery = window.matchMedia("(max-width: 860px)");
    settingsGroups.forEach(function (group, idx) {
      const toggle = group.querySelector(".settings-group-toggle");
      if (!toggle) return;
      toggle.addEventListener("click", function () {
        const collapsed = group.classList.toggle("is-collapsed");
        toggle.setAttribute("aria-expanded", String(!collapsed));
      });
      if (mobileQuery.matches && idx > 0) {
        group.classList.add("is-collapsed");
        toggle.setAttribute("aria-expanded", "false");
      }
    });

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        if (!searchInput.value.trim()) return;
        settingsGroups.forEach(function (group) {
          group.classList.remove("is-collapsed");
          const toggle = group.querySelector(".settings-group-toggle");
          if (toggle) toggle.setAttribute("aria-expanded", "true");
        });
      });
    }
  });

  try {
    settings = finance.loadSettings();
    if (settings) {
      populateForm(settings);
      finance.renderUserIdentity(settings);
    } else {
      saveButton.disabled = true;
      saveBudgetsBtn.disabled = true;
      showFeedback("Account settings not found. Please create an account first.", true);
    }
  } catch (error) {
    console.error("Could not load Gamadiem financial settings.", error);
    saveButton.disabled = true;
    saveBudgetsBtn.disabled = true;
    showFeedback("Could not load settings. Please check your account data and try again.", true);
  }

  const changePasswordSection = document.getElementById("changePasswordSection");
  const changePasswordForm = document.getElementById("changePasswordForm");
  const changePasswordBtn = document.getElementById("changePasswordBtn");
  const mainSettingFields = Array.from(settingsForm.querySelectorAll(".settings-field"));
  const passwordSettingFields = changePasswordForm
    ? Array.from(changePasswordForm.querySelectorAll(".settings-field"))
    : [];
  const budgetSettingFields = Array.from(budgetForm.querySelectorAll(".settings-field"));
  const appearanceRow = settingsPanel.querySelector(".settings-appearance-row");

  function ensureSearchEmptyNotice(panel, anchorEl) {
    let notice = panel.querySelector(".settings-search-empty");
    if (!notice) {
      notice = document.createElement("p");
      notice.className = "settings-search-empty hidden";
      if (anchorEl && anchorEl.parentNode === panel) {
        panel.insertBefore(notice, anchorEl);
      } else {
        panel.appendChild(notice);
      }
    }
    return notice;
  }

  function applySettingsSearch() {
    if (!searchInput) return;
    const rawQuery = searchInput.value.trim();
    const query = rawQuery.toLowerCase();
    const mainNotice = ensureSearchEmptyNotice(settingsPanel, settingsForm);
    const budgetNotice = ensureSearchEmptyNotice(budgetPanel, budgetForm);

    if (!query) {
      mainSettingFields.concat(passwordSettingFields, budgetSettingFields).forEach(function (field) {
        field.classList.remove("hidden", "is-search-match");
      });
      if (changePasswordSection) changePasswordSection.classList.remove("hidden");
      if (changePasswordBtn) changePasswordBtn.classList.remove("hidden");
      if (appearanceRow) appearanceRow.classList.remove("hidden", "is-search-match");
      saveButton.classList.remove("hidden");
      saveBudgetsBtn.classList.remove("hidden");
      mainNotice.classList.add("hidden");
      budgetNotice.classList.add("hidden");
      return;
    }

    const onBudgetPanel = !budgetPanel.classList.contains("hidden");
    if (onBudgetPanel) {
      let budgetMatches = 0;
      budgetSettingFields.forEach(function (field) {
        const labelEl = field.querySelector("label");
        const labelText = (labelEl ? labelEl.textContent : field.textContent).toLowerCase();
        const matched = labelText.includes(query);
        field.classList.toggle("hidden", !matched);
        field.classList.toggle("is-search-match", matched);
        if (matched) budgetMatches += 1;
      });
      saveBudgetsBtn.classList.toggle("hidden", budgetMatches === 0);
      budgetNotice.textContent = "No settings match \"" + rawQuery + "\".";
      budgetNotice.classList.toggle("hidden", budgetMatches > 0);
      mainNotice.classList.add("hidden");
      return;
    }

    let mainMatches = 0;
    mainSettingFields.forEach(function (field) {
      const labelEl = field.querySelector("label");
      const labelText = (labelEl ? labelEl.textContent : field.textContent).toLowerCase();
      const matched = labelText.includes(query);
      field.classList.toggle("hidden", !matched);
      field.classList.toggle("is-search-match", matched);
      if (matched) mainMatches += 1;
    });
    saveButton.classList.toggle("hidden", mainMatches === 0);

    let passwordMatches = 0;
    passwordSettingFields.forEach(function (field) {
      const labelEl = field.querySelector("label");
      const labelText = (labelEl ? labelEl.textContent : field.textContent).toLowerCase();
      const matched = labelText.includes(query);
      field.classList.toggle("hidden", !matched);
      field.classList.toggle("is-search-match", matched);
      if (matched) passwordMatches += 1;
    });
    if (changePasswordSection) changePasswordSection.classList.toggle("hidden", passwordMatches === 0);
    if (changePasswordBtn) changePasswordBtn.classList.toggle("hidden", passwordMatches === 0);

    let appearanceMatched = false;
    if (appearanceRow) {
      const strongEl = appearanceRow.querySelector("strong");
      const labelText = (strongEl ? strongEl.textContent : appearanceRow.textContent).toLowerCase();
      appearanceMatched = labelText.includes(query);
      appearanceRow.classList.toggle("hidden", !appearanceMatched);
      appearanceRow.classList.toggle("is-search-match", appearanceMatched);
    }

    const totalMatches = mainMatches + passwordMatches + (appearanceMatched ? 1 : 0);
    mainNotice.textContent = "No settings match \"" + rawQuery + "\".";
    mainNotice.classList.toggle("hidden", totalMatches > 0);
    budgetNotice.classList.add("hidden");
  }

  showPanel(window.location.hash === "#budget" ? "budget" : "settings", false);

  // Mobile: collapsible grouped settings (first group open, others folded)
  const settingsGroups = Array.from(document.querySelectorAll(".settings-group"));
  const mobileQuery = window.matchMedia("(max-width: 860px)");
  settingsGroups.forEach(function (group, idx) {
    const toggle = group.querySelector(".settings-group-toggle");
    if (!toggle) return;
    toggle.addEventListener("click", function () {
      const collapsed = group.classList.toggle("is-collapsed");
      toggle.setAttribute("aria-expanded", String(!collapsed));
    });
    if (mobileQuery.matches && idx > 0) {
      group.classList.add("is-collapsed");
      toggle.setAttribute("aria-expanded", "false");
    }
  });

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      if (!searchInput.value.trim()) return;
      settingsGroups.forEach(function (group) {
        group.classList.remove("is-collapsed");
        const toggle = group.querySelector(".settings-group-toggle");
        if (toggle) toggle.setAttribute("aria-expanded", "true");
      });
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", applySettingsSearch);
    searchInput.addEventListener("search", applySettingsSearch);
  }

  if (changePasswordForm) {
    changePasswordForm.addEventListener("submit", function (event) {
      event.preventDefault();
      const currentPasswordInput = document.getElementById("currentPassword");
      const newPasswordInput = document.getElementById("newPassword");
      const confirmNewPasswordInput = document.getElementById("confirmNewPassword");

      const currentPassword = currentPasswordInput.value;
      const newPassword = newPasswordInput.value;
      const confirmNewPassword = confirmNewPasswordInput.value;

      if (newPassword.length < 4) {
        showFeedback("New password must be at least 4 characters.", true);
        newPasswordInput.focus();
        return;
      }
      if (newPassword !== confirmNewPassword) {
        showFeedback("New password and confirmation do not match.", true);
        confirmNewPasswordInput.focus();
        return;
      }

      let activeEmail = null;
      let users = null;
      try {
        activeEmail = localStorage.getItem("gamadiem_active_user");
        const rawUsers = localStorage.getItem("gamadiem_users");
        users = rawUsers ? JSON.parse(rawUsers) : {};
      } catch (err) {
        console.error("Could not read account storage for password change.", err);
        showFeedback("Could not access browser storage to update your password.", true);
        return;
      }

      const account = activeEmail && users && typeof users === "object" ? users[activeEmail] : null;
      if (!account || typeof account !== "object") {
        showFeedback("Active account not found. Please sign in again.", true);
        return;
      }
      if (account.password !== currentPassword) {
        showFeedback("Current password is incorrect.", true);
        currentPasswordInput.focus();
        return;
      }

      try {
        users[activeEmail] = Object.assign({}, account, { password: newPassword });
        localStorage.setItem("gamadiem_users", JSON.stringify(users));
      } catch (err) {
        console.error("Could not save updated password.", err);
        showFeedback("Could not save your new password. Please check browser storage.", true);
        return;
      }

      if (typeof finance.syncAccountToRtdb === "function") {
        finance.syncAccountToRtdb(true);
      }
      changePasswordForm.reset();
      showFeedback("Password updated successfully.", false);
    });
  }

  settingsForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!settings) {
      showFeedback("Account settings are not available to save yet.", true);
      return;
    }

    const name = document.getElementById("settingsName").value.trim();
    const totalAllowance = finance.parseMoneyInput(document.getElementById("totalAllowance").value);
    const savingTarget = finance.parseMoneyInput(document.getElementById("savingTarget").value);
    const cycleMode = cycleModeSelect && cycleModeSelect.value === "monthly" ? "monthly" : "fixed";
    const cycleDurationDays = cycleMode === "monthly"
      ? Math.max(1, Number(cycleDurationInput.value) || settings.cycleDurationDays || 30)
      : Number(cycleDurationInput.value);
    const cycleStartDate = cycleStartDateInput && cycleStartDateInput.value
      ? cycleStartDateInput.value
      : settings.cycleStartDate;

    const draftSettings = finance.normalizeSettings({
      name: name,
      roleLabel: roleSelect ? roleSelect.value : settings.roleLabel,
      monthlySnapshots: settings.monthlySnapshots,
      totalAllowance: totalAllowance,
      rentPrice: settings.rentPrice,
      electricity: settings.electricity,
      cycleDurationDays: cycleDurationDays,
      cycleMode: cycleMode,
      savingTarget: savingTarget,
      cycleStartDate: cycleStartDate,
      extraFunds: settings.extraFunds,
      extraFundsCycleStart: settings.extraFundsCycleStart,
      rolloverSavings: settings.rolloverSavings,
      lastSettledCycleStart: settings.lastSettledCycleStart,
      sheetsWebhookUrl: settings.sheetsWebhookUrl,
      budgets: settings.budgets
    });

    if (!draftSettings) {
      showFeedback("Please check your name, cycle date, allowance, expenses, savings target, and cycle duration.", true);
      return;
    }

    const activeWindow = finance.getCurrentCycleWindow(draftSettings, new Date());
    const updatedSettings = Object.assign({}, draftSettings, {
      lastSettledCycleStart: activeWindow.cycleStartKey
    });

    try {
      const history = finance.readHistory();
      const balances = finance.calculateBalances(updatedSettings, history, new Date());
      settings = finance.saveSettings(updatedSettings);
      try {
        localStorage.setItem("gamadiem_last_cycle_start", activeWindow.cycleStartKey);
      } catch (e) {
        // Ignore storage errors
      }
      populateForm(settings);
      finance.renderUserIdentity(settings);
      showFeedback(
        "Settings saved. Spendable: " + finance.formatCurrency(balances.spendableBalance) +
        " · Safe today: " + finance.formatCurrency(balances.safeToSpendToday) + ".",
        false
      );
    } catch (error) {
      console.error("Could not save Gamadiem financial settings.", error);
      showFeedback("Could not save settings. Please check your browser storage.", true);
    }
  });

  const newCycleModal = document.getElementById("newCycleModal");
  const confirmNewCycleBtn = document.getElementById("confirmNewCycle");
  const cancelNewCycleBtn = document.getElementById("cancelNewCycle");

  function closeNewCycleModal() {
    if (!newCycleModal) return;
    newCycleModal.classList.add("hidden");
    newCycleModal.setAttribute("aria-hidden", "true");
    if (startNewCycleBtn) startNewCycleBtn.focus();
  }

  function executeStartNewCycleToday() {
    if (!settings || typeof finance.startNewCycleToday !== "function") {
      showFeedback("Account settings are not available yet.", true);
      return;
    }
    try {
      const prevSettings = settings;
      const history = finance.readHistory();
      const result = finance.startNewCycleToday(prevSettings, history, new Date());
      settings = result.settings;
      if (prevSettings.sheetsWebhookUrl && typeof finance.syncCycleToSheets === "function") {
        finance.syncCycleToSheets(prevSettings, history, { mode: "current", sweptAmount: result.sweptAmount, auto: true })
          .catch(function (err) { console.error("Google Sheets cycle sync failed:", err); });
      }
      try {
        localStorage.setItem("gamadiem_last_cycle_start", settings.cycleStartDate);
      } catch (e) {
        // Ignore storage errors
      }
      populateForm(settings);
      showFeedback(
        result.sweptAmount > 0
          ? "New cycle started today. Moved " + finance.formatCurrency(result.sweptAmount) + " leftover to your Virtual Piggy Bank."
          : "New cycle started today. Past history stays saved.",
        false
      );
    } catch (error) {
      console.error("Could not start a new cycle today.", error);
      showFeedback("Could not start a new cycle. Please try again.", true);
    }
  }

  if (startNewCycleBtn) {
    startNewCycleBtn.addEventListener("click", function () {
      if (!settings || typeof finance.startNewCycleToday !== "function") {
        showFeedback("Account settings are not available yet.", true);
        return;
      }
      if (newCycleModal && confirmNewCycleBtn) {
        newCycleModal.classList.remove("hidden");
        newCycleModal.setAttribute("aria-hidden", "false");
        confirmNewCycleBtn.focus();
        return;
      }
      executeStartNewCycleToday();
    });
  }

  if (cancelNewCycleBtn && newCycleModal && confirmNewCycleBtn) {
    cancelNewCycleBtn.addEventListener("click", closeNewCycleModal);
    newCycleModal.addEventListener("click", function (event) {
      if (event.target === newCycleModal) closeNewCycleModal();
    });
    confirmNewCycleBtn.addEventListener("click", function () {
      closeNewCycleModal();
      executeStartNewCycleToday();
    });
  }

  budgetForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!settings) {
      showFeedback("Account settings are not available to save yet.", true);
      return;
    }

    const rentPrice = finance.parseMoneyInput(rentPriceInput.value);
    const electricity = finance.parseMoneyInput(budgetElectricityInput.value);
    const budgets = {};
    budgetFields.forEach(function (field) {
      const raw = field.input.value.trim();
      budgets[field.key] = raw ? finance.parseMoneyInput(raw) : 0;
    });

    const updatedSettings = finance.normalizeSettings({
      name: settings.name,
      roleLabel: settings.roleLabel,
      monthlySnapshots: settings.monthlySnapshots,
      totalAllowance: settings.totalAllowance,
      rentPrice: rentPrice,
      electricity: electricity,
      cycleDurationDays: settings.cycleDurationDays,
      cycleMode: settings.cycleMode,
      savingTarget: settings.savingTarget,
      cycleStartDate: settings.cycleStartDate,
      extraFunds: settings.extraFunds,
      extraFundsCycleStart: settings.extraFundsCycleStart,
      rolloverSavings: settings.rolloverSavings,
      lastSettledCycleStart: settings.lastSettledCycleStart,
      sheetsWebhookUrl: settings.sheetsWebhookUrl,
      budgets: budgets
    });

    if (!updatedSettings) {
      showFeedback("Please check the category budget amounts you entered.", true);
      return;
    }

    try {
      settings = finance.saveSettings(updatedSettings);
      populateForm(settings);
      const variablePool = settings.totalAllowance - settings.rentPrice - settings.electricity - settings.savingTarget;
      const totalAllocated = Object.keys(settings.budgets).reduce(function (sum, key) {
        return sum + (Number(settings.budgets[key]) || 0);
      }, 0);
      const remainingVariable = variablePool - totalAllocated;
      showFeedback(
        remainingVariable < 0
          ? "Category budgets saved (over variable funds by " + finance.formatCurrency(Math.abs(remainingVariable)) + ")."
          : "Category budgets saved. Remaining variable funds: " + finance.formatCurrency(remainingVariable) + ".",
        remainingVariable < 0
      );
    } catch (error) {
      console.error("Could not save Gamadiem category budgets.", error);
      showFeedback("Could not save category budgets. Please check your browser storage.", true);
    }
  });

  const sheetsSyncForm = document.getElementById("sheetsSyncForm");
  const sheetsWebhookUrlInput = document.getElementById("sheetsWebhookUrl");
  const syncSheetsNowBtn = document.getElementById("syncSheetsNowBtn");

  if (sheetsSyncForm && sheetsWebhookUrlInput) {
    sheetsSyncForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!settings) {
        showFeedback("Account settings are not available yet.", true);
        return;
      }
      const rawUrl = sheetsWebhookUrlInput.value.trim();
      if (rawUrl && (!finance.isValidSheetsWebhookUrl || !finance.isValidSheetsWebhookUrl(rawUrl))) {
        showFeedback("Enter a valid Google Apps Script URL ending in /exec (or leave blank to disconnect).", true);
        sheetsWebhookUrlInput.focus();
        return;
      }
      const updated = finance.normalizeSettings(Object.assign({}, settings, { sheetsWebhookUrl: rawUrl }));
      if (!updated) {
        showFeedback("Could not update Google Sheets URL.", true);
        return;
      }
      try {
        settings = finance.saveSettings(updated);
        populateForm(settings);
        showFeedback(rawUrl ? "Google Sheets auto-report URL saved." : "Google Sheets auto-report disconnected.", false);
      } catch (err) {
        console.error("Could not save Google Sheets URL.", err);
        showFeedback("Could not save Google Sheets URL. Please sign in again or check browser storage.", true);
      }
    });
  }

  if (syncSheetsNowBtn && sheetsWebhookUrlInput) {
    syncSheetsNowBtn.addEventListener("click", function () {
      if (!settings || typeof finance.syncCycleToSheets !== "function") return;
      const activeUrl = sheetsWebhookUrlInput.value.trim() || settings.sheetsWebhookUrl || "";
      if (!finance.isValidSheetsWebhookUrl || !finance.isValidSheetsWebhookUrl(activeUrl)) {
        showFeedback("Paste and save a valid Google Apps Script Web App URL first.", true);
        sheetsWebhookUrlInput.focus();
        return;
      }
      const syncSettings = Object.assign({}, settings, { sheetsWebhookUrl: activeUrl });
      syncSheetsNowBtn.disabled = true;
      finance.syncCycleToSheets(syncSettings, finance.readHistory(), { mode: "current" })
        .then(function (res) {
          if (res && res.sent) {
            showFeedback("Synced cycle report (" + res.payload.cycleStartKey + " to " + res.payload.cycleEndKey + ") to Google Sheets.", false);
          } else {
            showFeedback((res && res.error) || "Could not send report. Check your Google Apps Script URL.", true);
          }
        })
        .catch(function (err) {
          console.error("Google Sheets sync failed:", err);
          showFeedback("Network error while syncing to Google Sheets.", true);
        })
        .finally(function () {
          syncSheetsNowBtn.disabled = false;
        });
    });
  }

  const logoutModal = document.getElementById("logoutModal");
  const logoutLink = document.getElementById("logoutLink");
  const confirmLogoutButton = document.getElementById("confirmLogout");

  function openLogoutModal() {
    logoutModal.classList.remove("hidden");
    logoutModal.setAttribute("aria-hidden", "false");
    confirmLogoutButton.focus();
  }

  function closeLogoutModal() {
    logoutModal.classList.add("hidden");
    logoutModal.setAttribute("aria-hidden", "true");
    logoutLink.focus();
  }

  logoutLink.addEventListener("click", function (event) {
    event.preventDefault();
    openLogoutModal();
  });
  document.getElementById("cancelLogout").addEventListener("click", closeLogoutModal);
  logoutModal.addEventListener("click", function (event) {
    if (event.target === logoutModal) closeLogoutModal();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      if (newCycleModal && !newCycleModal.classList.contains("hidden")) {
        closeNewCycleModal();
      } else if (!logoutModal.classList.contains("hidden")) {
        closeLogoutModal();
      }
    }
  });
  confirmLogoutButton.addEventListener("click", function () {
    try {
      if (window.GamadiemFinance && typeof window.GamadiemFinance.clearSession === "function") {
        window.GamadiemFinance.clearSession();
      } else {
        localStorage.removeItem("gamadiem_isLoggedIn");
      }
    } catch (error) {
      console.error("Could not clear Gamadiem login status.", error);
      showFeedback("Could not clear login session. Please try again.", true);
      return;
    }
    window.location.assign("index.html");
  });
  const firebaseStatusBadge = document.getElementById("firebaseStatusBadge");

  function renderFirebaseStatus() {
    if (!firebaseStatusBadge || typeof finance.getFirebaseConnectionState !== "function") return;
    const state = finance.getFirebaseConnectionState();
    firebaseStatusBadge.classList.remove("status-connected", "status-warning", "status-error");
    if (state.status === "permission-denied" || state.status === "error") {
      firebaseStatusBadge.classList.add("status-error");
      firebaseStatusBadge.textContent = "Database: " + state.label;
    } else if (state.connected) {
      firebaseStatusBadge.classList.add("status-connected");
      firebaseStatusBadge.textContent = "Database: " + state.label;
    } else if (state.status === "not-configured") {
      firebaseStatusBadge.classList.add("status-warning");
      firebaseStatusBadge.textContent = "Database: " + state.label + " — using local browser storage.";
    } else {
      firebaseStatusBadge.classList.add("status-warning");
      firebaseStatusBadge.textContent = "Database: " + state.label;
    }
  }

  renderFirebaseStatus();
  window.addEventListener("gamadiem-firebase-status", renderFirebaseStatus);

  if (typeof finance.onFirebaseReady === "function") {
    finance.onFirebaseReady(function () {
      renderFirebaseStatus();
      if (typeof finance.listenUserFromRtdb === "function") {
        finance.listenUserFromRtdb(function () {
          try {
            const updated = finance.loadSettings();
            if (updated) {
              settings = updated;
              saveButton.disabled = false;
              saveBudgetsBtn.disabled = false;
              populateForm(updated);
              finance.renderUserIdentity(updated);
            }
          } catch (err) {
            console.error("Failed to refresh settings form from RTDB:", err);
          }
        });
      }
    });
  }
}