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
  const saveBudgetsBtn = document.getElementById("saveBudgetsBtn");
  const rentPriceInput = document.getElementById("rentPrice");
  const budgetElectricityInput = document.getElementById("budgetElectricity");
  const budgetSummaryCard = document.getElementById("budgetSummaryCard");
  const budgetProgressFill = document.getElementById("budgetProgressFill");
  const budgetProgressCaption = document.getElementById("budgetProgressCaption");

  const budgetFields = [
    { key: "food", input: document.getElementById("budgetFood"), hint: document.getElementById("budgetFoodDaily") },
    { key: "transport", input: document.getElementById("budgetTransport"), hint: document.getElementById("budgetTransportDaily") },
    { key: "laundry", input: document.getElementById("budgetLaundry"), hint: document.getElementById("budgetLaundryDaily") },
    { key: "social", input: document.getElementById("budgetSocial"), hint: document.getElementById("budgetSocialDaily") }
  ];

  let settings = null;
  let feedbackTimer;

  function showFeedback(message, isError) {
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
      budgets: { food: 0, transport: 0, laundry: 0, social: 0 }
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
  }

  function populateForm(savedSettings) {
    document.getElementById("settingsName").value = savedSettings.name;
    document.getElementById("totalAllowance").value = savedSettings.totalAllowance.toLocaleString("id-ID");
    rentPriceInput.value = savedSettings.rentPrice.toLocaleString("id-ID");
    budgetElectricityInput.value = savedSettings.electricity.toLocaleString("id-ID");
    document.getElementById("cycleDurationDays").value = String(savedSettings.cycleDurationDays);
    document.getElementById("savingTarget").value = savedSettings.savingTarget.toLocaleString("id-ID");
    const budgets = savedSettings.budgets || { food: 0, transport: 0, laundry: 0, social: 0 };
    budgetFields.forEach(function (field) {
      field.input.value = (budgets[field.key] || 0).toLocaleString("id-ID");
    });
    updateBudgetPreview();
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

  let panelBeforeAutoSwitch = null;

  openBudgetPanelBtn.addEventListener("click", function () {
    panelBeforeAutoSwitch = null;
    showPanel("budget", true);
  });
  backToSettingsBtn.addEventListener("click", function () {
    panelBeforeAutoSwitch = null;
    showPanel("settings", true);
  });
  window.addEventListener("hashchange", function () {
    panelBeforeAutoSwitch = null;
    showPanel(window.location.hash === "#budget" ? "budget" : "settings", false);
  });

  try {
    settings = finance.loadSettings();
    if (settings) {
      populateForm(settings);
      finance.renderUserIdentity(settings);
    } else {
      saveButton.disabled = true;
      saveBudgetsBtn.disabled = true;
      showFeedback("Pengaturan akun tidak ditemukan. Silakan buat akun terlebih dahulu.", true);
    }
  } catch (error) {
    console.error("Could not load Gamadiem financial settings.", error);
    saveButton.disabled = true;
    saveBudgetsBtn.disabled = true;
    showFeedback("Pengaturan tidak dapat dimuat. Periksa data akun dan coba lagi.", true);
  }

  showPanel(window.location.hash === "#budget" ? "budget" : "settings", false);

  const mainSettingFields = Array.from(settingsForm.querySelectorAll(".settings-field"));
  const budgetSettingFields = Array.from(budgetForm.querySelectorAll(".settings-field"));
  const appearanceRow = settingsPanel.querySelector(".settings-appearance-row");

  function ensureSearchEmptyNotice(panel, form) {
    let notice = panel.querySelector(".settings-search-empty");
    if (!notice) {
      notice = document.createElement("p");
      notice.className = "settings-search-empty hidden";
      panel.insertBefore(notice, form);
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
      mainSettingFields.concat(budgetSettingFields).forEach(function (field) {
        field.classList.remove("hidden", "is-search-match");
      });
      if (appearanceRow) {
        appearanceRow.classList.remove("hidden", "is-search-match");
      }
      saveButton.classList.remove("hidden");
      saveBudgetsBtn.classList.remove("hidden");
      mainNotice.classList.add("hidden");
      budgetNotice.classList.add("hidden");
      if (panelBeforeAutoSwitch) {
        showPanel(panelBeforeAutoSwitch, false);
        panelBeforeAutoSwitch = null;
      }
      return;
    }

    let mainMatches = 0;
    mainSettingFields.forEach(function (field) {
      const labelText = (field.querySelector("label") ? field.querySelector("label").textContent : field.textContent).toLowerCase();
      const matched = labelText.includes(query) || field.textContent.toLowerCase().includes(query);
      field.classList.toggle("hidden", !matched);
      field.classList.toggle("is-search-match", matched);
      if (matched) mainMatches += 1;
    });

    let appearanceMatched = false;
    if (appearanceRow) {
      appearanceMatched = appearanceRow.textContent.toLowerCase().includes(query);
      appearanceRow.classList.toggle("hidden", !appearanceMatched);
      appearanceRow.classList.toggle("is-search-match", appearanceMatched);
    }

    let budgetMatches = 0;
    budgetSettingFields.forEach(function (field) {
      const labelText = (field.querySelector("label") ? field.querySelector("label").textContent : field.textContent).toLowerCase();
      const matched = labelText.includes(query) || field.textContent.toLowerCase().includes(query);
      field.classList.toggle("hidden", !matched);
      field.classList.toggle("is-search-match", matched);
      if (matched) budgetMatches += 1;
    });

    saveButton.classList.toggle("hidden", mainMatches === 0);
    saveBudgetsBtn.classList.toggle("hidden", budgetMatches === 0);

    const onBudgetPanel = !budgetPanel.classList.contains("hidden");
    const totalMainMatches = mainMatches + (appearanceMatched ? 1 : 0);

    if (!onBudgetPanel && totalMainMatches === 0 && budgetMatches > 0) {
      if (!panelBeforeAutoSwitch) panelBeforeAutoSwitch = "settings";
      showPanel("budget", false);
    } else if (onBudgetPanel && budgetMatches === 0 && totalMainMatches > 0) {
      if (!panelBeforeAutoSwitch) panelBeforeAutoSwitch = "budget";
      showPanel("settings", false);
    }

    const noMatchesAnywhere = totalMainMatches === 0 && budgetMatches === 0;
    mainNotice.textContent = "No settings match \"" + rawQuery + "\".";
    budgetNotice.textContent = "No category budgets match \"" + rawQuery + "\".";
    mainNotice.classList.toggle("hidden", !noMatchesAnywhere);
    budgetNotice.classList.toggle("hidden", !noMatchesAnywhere);
  }

  if (searchInput) {
    searchInput.addEventListener("input", applySettingsSearch);
  }

  settingsForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!settings) {
      showFeedback("Pengaturan akun belum tersedia untuk disimpan.", true);
      return;
    }

    const name = document.getElementById("settingsName").value.trim();
    const totalAllowance = finance.parseMoneyInput(document.getElementById("totalAllowance").value);
    const savingTarget = finance.parseMoneyInput(document.getElementById("savingTarget").value);
    const cycleDurationDays = Number(document.getElementById("cycleDurationDays").value);

    const cycleStartDate = cycleDurationDays === settings.cycleDurationDays
      ? settings.cycleStartDate
      : finance.localDateKey(new Date());
    const updatedSettings = finance.normalizeSettings({
      name: name,
      totalAllowance: totalAllowance,
      rentPrice: settings.rentPrice,
      electricity: settings.electricity,
      cycleDurationDays: cycleDurationDays,
      savingTarget: savingTarget,
      cycleStartDate: cycleStartDate,
      budgets: settings.budgets
    });

    if (!updatedSettings) {
      showFeedback("Periksa nama, allowance, biaya, target tabungan, dan durasi siklus.", true);
      return;
    }

    try {
      const history = finance.readHistory();
      const balances = finance.calculateBalances(updatedSettings, history, new Date());
      settings = finance.saveSettings(updatedSettings);
      populateForm(settings);
      finance.renderUserIdentity(settings);
      showFeedback(
        "Settings saved. Spendable: " + finance.formatCurrency(balances.spendableBalance) +
        " · Safe today: " + finance.formatCurrency(balances.safeToSpendToday) + ".",
        false
      );
    } catch (error) {
      console.error("Could not save Gamadiem financial settings.", error);
      showFeedback("Pengaturan tidak berhasil disimpan. Periksa penyimpanan browser.", true);
    }
  });

  budgetForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!settings) {
      showFeedback("Pengaturan akun belum tersedia untuk disimpan.", true);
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
      totalAllowance: settings.totalAllowance,
      rentPrice: rentPrice,
      electricity: electricity,
      cycleDurationDays: settings.cycleDurationDays,
      savingTarget: settings.savingTarget,
      cycleStartDate: settings.cycleStartDate,
      budgets: budgets
    });

    if (!updatedSettings) {
      showFeedback("Periksa nominal alokasi budget kategori yang dimasukkan.", true);
      return;
    }

    try {
      settings = finance.saveSettings(updatedSettings);
      populateForm(settings);
      const variablePool = settings.totalAllowance - settings.rentPrice - settings.electricity - settings.savingTarget;
      const totalAllocated = settings.budgets.food + settings.budgets.transport + settings.budgets.laundry + settings.budgets.social;
      const remainingVariable = variablePool - totalAllocated;
      showFeedback(
        remainingVariable < 0
          ? "Category budgets saved (over variable funds by " + finance.formatCurrency(Math.abs(remainingVariable)) + ")."
          : "Category budgets saved. Remaining variable funds: " + finance.formatCurrency(remainingVariable) + ".",
        remainingVariable < 0
      );
    } catch (error) {
      console.error("Could not save Gamadiem category budgets.", error);
      showFeedback("Budget kategori tidak berhasil disimpan. Periksa penyimpanan browser.", true);
    }
  });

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
    if (event.key === "Escape" && !logoutModal.classList.contains("hidden")) {
      closeLogoutModal();
    }
  });
  confirmLogoutButton.addEventListener("click", function () {
    try {
      localStorage.removeItem("gamadiem_isLoggedIn");
    } catch (error) {
      console.error("Could not clear Gamadiem login status.", error);
      showFeedback("Status login tidak dapat dihapus. Coba lagi.", true);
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
            console.error("Gagal menyegarkan form settings dari RTDB:", err);
          }
        });
      }
    });
  }
}