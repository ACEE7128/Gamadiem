let authenticated = false;
try {
  authenticated = localStorage.getItem("gamadiem_isLoggedIn") === "true";
} catch (error) {
  console.error("Could not read Gamadiem login status.", error);
}

if (!authenticated) {
  window.location.replace("index.html");
} else {
  const HISTORY_KEY = "history";
  const categories = ["Food", "Transport", "Groceries", "Social", "Bills & Data", "Academic"];
  const ICONS = {
    income:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 19V5M6 11l6-6 6 6"/>' +
      '<path d="M5 20h14"/>' +
      '</svg>',
    bills:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="6" y="3" width="12" height="18" rx="2.5"/>' +
      '<path d="M11 17.5h2M13 7l-2.5 4h3L11 15"/>' +
      '</svg>',
    academic:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="m3 9 9-4.5L21 9l-9 4.5L3 9Z"/>' +
      '<path d="M7 11.2V16c0 1.5 2.2 2.8 5 2.8s5-1.3 5-2.8v-4.8"/>' +
      '</svg>',
    coffee:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M17 8h1.5a3.5 3.5 0 0 1 0 7H17"/>' +
      '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z"/>' +
      '<path d="M8 4.5c0-1 .9-1.3.9-2.2M12 4.5c0-1 .9-1.3.9-2.2"/>' +
      '</svg>',
    transport:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M5 17h14v-4.5L16.8 7a2 2 0 0 0-1.85-1.25H9.05A2 2 0 0 0 7.2 7L5 12.5V17Z"/>' +
      '<path d="M3.5 17h17M6.5 17v2M17.5 17v2"/>' +
      '<circle cx="7.75" cy="14.25" r="1"/>' +
      '<circle cx="16.25" cy="14.25" r="1"/>' +
      '</svg>',
    groceries:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M4.5 10h15l-1.4 8.3a2 2 0 0 1-2 1.7H7.9a2 2 0 0 1-2-1.7L4.5 10Z"/>' +
      '<path d="M8.5 10 10.5 5M15.5 10 13.5 5"/>' +
      '<path d="M9.5 14v2.5M14.5 14v2.5"/>' +
      '</svg>',
    social:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M18 13.5a5.5 5.5 0 0 1-5.5 5.5H7.5L4 20.8v-3.8A5.5 5.5 0 0 1 9.5 6.5h3A5.5 5.5 0 0 1 18 12v1.5Z"/>' +
      '<path d="M19 3.5v3M17.5 5h3"/>' +
      '<path d="M9 12.8h.01M12.5 12.8h.01"/>' +
      '</svg>',
    food:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M4 11.5h16V13a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6v-1.5Z"/>' +
      '<path d="M8.5 7.5c0-1 .9-1.3.9-2.3M12 7.5c0-1 .9-1.3.9-2.3M15.5 7.5c0-1 .9-1.3.9-2.3"/>' +
      '<path d="M9 21h6"/>' +
      '</svg>'
  };
  // Word boundaries keep "steak" from matching "tea" and "business" from matching "bus".
  const COFFEE_PATTERN = /\b(kopi|coffee?|latte|tea|teh|matcha|boba|drinks?|juice|jus)\b/i;
  const TRANSPORT_PATTERN = /\b(grab|gojek|ojek|bensin|parkir|bus|kereta)\b/i;
  const categoryFilter = document.getElementById("historyFilters");
  const typeFilter = document.getElementById("historyTypeFilters");
  const searchInput = document.getElementById("searchInput");
  const monthInput = document.getElementById("historyMonth");
  const dateInput = document.getElementById("historyDate");
  const feedback = document.getElementById("feedback");
  let selectedCategory = "All";
  let selectedType = "all";
  let editingTransaction = null;
  let feedbackTimer;

  function histT(key, fallback) {
    if (window.GamadiemI18n && typeof window.GamadiemI18n.t === "function") {
      return window.GamadiemI18n.t(key, fallback);
    }
    return fallback;
  }

  function histCatLabel(catName) {
    if (window.GamadiemI18n && typeof window.GamadiemI18n.translateCategory === "function") {
      return window.GamadiemI18n.translateCategory(catName);
    }
    return catName;
  }

  function isIncomeTx(tx) {
    return Boolean(tx && tx.type === "income");
  }

  function showFeedback(message, isError) {
    feedback.classList.remove("has-action");
    feedback.textContent = message;
    feedback.classList.toggle("error", Boolean(isError));
    feedback.classList.add("visible");
    window.clearTimeout(feedbackTimer);
    feedbackTimer = window.setTimeout(function () {
      feedback.classList.remove("visible");
    }, 3500);
  }

  function isValidHistoryItem(item) {
    return item !== null &&
      typeof item === "object" &&
      typeof item.name === "string" &&
      item.name.trim().length > 0 &&
      Number.isSafeInteger(item.amount) &&
      item.amount > 0;
  }

  function readTransactions() {
    let serialized;
    try {
      serialized = localStorage.getItem(HISTORY_KEY);
    } catch (error) {
      console.error("Could not read purchase history from localStorage.", error);
      showFeedback("Could not read purchase history from browser storage.", true);
      return [];
    }

    if (serialized === null) return [];

    let parsed;
    try {
      parsed = JSON.parse(serialized);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      console.error("Stored purchase history is not valid JSON.", error);
      showFeedback("Stored purchase history is corrupted and could not be loaded.", true);
      return [];
    }

    if (!Array.isArray(parsed)) {
      console.error("Stored purchase history must be an array.");
      showFeedback("Stored purchase history format is invalid.", true);
      return [];
    }

    const transactions = parsed.filter(isValidHistoryItem);

    if (transactions.length !== parsed.length) {
      console.error("Some invalid purchase history entries were skipped.");
      showFeedback("Some invalid transactions were skipped.", true);
    }
    return transactions;
  }

  const transactions = readTransactions();

  function formatCurrency(amount) {
    return "Rp " + Number(amount || 0).toLocaleString("id-ID");
  }

  function formatCompactCurrency(amount) {
    return "Rp " + new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(amount);
  }

  function getDateKey(transaction) {
    if (typeof transaction.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(transaction.date)) {
      return transaction.date;
    }

    const timestamp = transaction.createdAt || transaction.timestamp;
    if (typeof timestamp === "string") {
      const parsed = new Date(timestamp);
      if (!Number.isNaN(parsed.getTime())) return localDateKey(parsed);
    }
    return "";
  }

  function getPurchaseDate(transaction) {
    const dateKey = getDateKey(transaction);
    if (!dateKey) return null;
    const parts = dateKey.split("-").map(Number);
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function localDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  function getMonthKey(date) {
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
  }

  function getTransactionDateTime(transaction) {
    const timestamp = transaction.createdAt || transaction.timestamp;
    if (typeof timestamp === "string") {
      const parsed = new Date(timestamp);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return getPurchaseDate(transaction);
  }

  function getCategory(transaction) {
    if (isIncomeTx(transaction)) return "Income";
    if (categories.includes(transaction.category)) return transaction.category;
    if (transaction.category === "Bills") return "Bills & Data";
    if (transaction.category === "Academic & Other") return "Academic";
    return "Academic";
  }

  // Explicit category wins over name guesses ("Kopi" logged as Transport stays Transport).
  function getTransactionIcon(transaction) {
    if (isIncomeTx(transaction)) return ICONS.income;
    const category = getCategory(transaction);
    if (category === "Transport") return ICONS.transport;
    if (category === "Groceries") return ICONS.groceries;
    if (category === "Bills & Data") return ICONS.bills;
    if (category === "Academic") return ICONS.academic;
    if (COFFEE_PATTERN.test(transaction.name)) return ICONS.coffee;
    if (category === "Social") return ICONS.social;
    if (TRANSPORT_PATTERN.test(transaction.name)) return ICONS.transport;
    return ICONS.food;
  }

  function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function getActiveBudget() {
    try {
      const settings = window.GamadiemFinance.loadSettings();
      if (!settings) return 0;
      // Normalized settings only carry totalAllowance; the other keys cover legacy shapes.
      return Number(
        settings.monthlyBudget ?? settings.allowance ?? settings.totalBudget ?? settings.budget ?? settings.totalAllowance
      ) || 0;
    } catch (error) {
      console.error("Could not read the active cycle budget.", error);
      return 0;
    }
  }

  function renderMonthlyCashflowChart(transactions) {
    const chart = document.getElementById("cashflowComparisonChart");
    const now = new Date();
    const currentMonthKey = getMonthKey(now);
    const spentByMonth = {};
    const extraIncomeByMonth = {};
    transactions.forEach(function (transaction) {
      const monthKey = getDateKey(transaction).slice(0, 7);
      if (!monthKey) return;
      if (isIncomeTx(transaction)) {
        extraIncomeByMonth[monthKey] = (extraIncomeByMonth[monthKey] || 0) + transaction.amount;
      } else {
        spentByMonth[monthKey] = (spentByMonth[monthKey] || 0) + transaction.amount;
      }
    });

    let snapshots = {};
    try {
      const settings = window.GamadiemFinance.loadSettings();
      if (settings && settings.monthlySnapshots) snapshots = settings.monthlySnapshots;
    } catch (e) {
      snapshots = {};
    }

    const activeAllowance = getActiveBudget();
    const months = [
      { label: histT("hist.lastMonth", "Last Month"), date: new Date(now.getFullYear(), now.getMonth() - 1, 1) },
      { label: histT("hist.thisMonth", "This Month"), date: now }
    ].map(function (month) {
      const mKey = getMonthKey(month.date);
      const expense = spentByMonth[mKey] || 0;
      const loggedExtra = extraIncomeByMonth[mKey] || 0;
      let baseAllowance = 0;
      if (snapshots[mKey] !== undefined) {
        baseAllowance = Number(snapshots[mKey]) || 0;
      } else if (mKey === currentMonthKey || expense > 0) {
        baseAllowance = activeAllowance;
      }
      return {
        label: month.label,
        shortName: month.date.toLocaleDateString("en-US", { month: "short" }),
        income: baseAllowance + loggedExtra,
        expense: expense
      };
    });
    const maximum = Math.max(1, months[0].income, months[1].income, months[0].expense, months[1].expense);

    chart.replaceChildren();
    months.forEach(function (month) {
      const group = createElement("div", "cashflow-group");
      const bars = createElement("div", "cashflow-bars");
      [
        ["is-income", histT("hist.income", "Income"), month.income],
        ["is-expense", histT("hist.expense", "Expense"), month.expense]
      ].forEach(function (series) {
        const bar = createElement("div", "cashflow-bar " + series[0]);
        bar.style.height = (series[2] / maximum * 100) + "%";
        bar.title = series[1] + " " + month.label + ": " + formatCurrency(series[2]);
        bar.appendChild(createElement("span", "cashflow-value", formatCompactCurrency(series[2])));
        bars.appendChild(bar);
      });
      group.append(bars, createElement("span", "cashflow-label", month.label + " · " + month.shortName));
      chart.appendChild(group);
    });

    chart.setAttribute("aria-label", months.map(function (month) {
      return month.label + ": Income " + formatCurrency(month.income) +
        ", Expense " + formatCurrency(month.expense);
    }).join(". "));
  }

  function renderStatistics() {
    const expenseTxs = transactions.filter(function (tx) { return !isIncomeTx(tx); });
    const currentMonthKey = getMonthKey(new Date());
    const extraThisMonth = transactions.reduce(function (sum, tx) {
      if (!isIncomeTx(tx)) return sum;
      return getDateKey(tx).startsWith(currentMonthKey) ? sum + tx.amount : sum;
    }, 0);
    const total = expenseTxs.reduce(function (sum, transaction) {
      return sum + transaction.amount;
    }, 0);
    const categoryCount = new Set(expenseTxs.map(getCategory)).size;

    document.getElementById("historyTotal").textContent = formatCurrency(total);
    const extraEl = document.getElementById("historyExtraMonth");
    if (extraEl) extraEl.textContent = "+ " + formatCurrency(extraThisMonth);
    const countEl = document.getElementById("historyCount");
    if (countEl) countEl.textContent = String(transactions.length);
    document.getElementById("historyCountDetail").textContent =
      expenseTxs.length + " purchases · " + categoryCount + (categoryCount === 1 ? " category" : " categories");
    document.getElementById("historyAverage").textContent = formatCurrency(
      expenseTxs.length ? Math.round(total / expenseTxs.length) : 0
    );
    renderMonthlyCashflowChart(transactions);
  }

  function dateGroupLabel(dateKey, todayKey, yesterdayKey) {
    const date = new Date(dateKey + "T00:00:00");
    const formattedDate = date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric"
    }).toUpperCase();
    if (dateKey === todayKey) return "TODAY • " + formattedDate;
    if (dateKey === yesterdayKey) return "YESTERDAY • " + formattedDate;
    return formattedDate;
  }

  function persistTransactions(nextTransactions) {
    try {
      window.GamadiemFinance.saveHistory(nextTransactions);
    } catch (error) {
      console.error("Could not save purchase history.", error);
      showFeedback("Could not save purchase history. Please try again.", true);
      return false;
    }
    transactions.splice(0, transactions.length, ...nextTransactions);
    editingTransaction = null;
    renderAll();
    return true;
  }

  function startEdit(transaction) {
    editingTransaction = transaction;
    renderTransactions();
    const nameInput = document.querySelector(".transaction-edit [name='name']");
    if (nameInput) nameInput.focus();
  }

  function cancelEdit() {
    editingTransaction = null;
    renderTransactions();
  }

  const deleteTxModal = document.getElementById("deleteTxModal");
  const deleteTxMessage = document.getElementById("deleteTxMessage");
  const confirmDeleteTxBtn = document.getElementById("confirmDeleteTx");
  const cancelDeleteTxBtn = document.getElementById("cancelDeleteTx");
  let pendingDeleteTx = null;
  let lastDeleteTrigger = null;

  function openDeleteTxModal(transaction, triggerEl) {
    pendingDeleteTx = transaction;
    lastDeleteTrigger = triggerEl || null;
    if (deleteTxMessage) {
      deleteTxMessage.textContent = "Delete \"" + transaction.name + "\" (" + formatCurrency(transaction.amount) + ") from your purchase history?";
    }
    deleteTxModal.classList.remove("hidden");
    deleteTxModal.setAttribute("aria-hidden", "false");
    confirmDeleteTxBtn.focus();
  }

  function closeDeleteTxModal() {
    pendingDeleteTx = null;
    deleteTxModal.classList.add("hidden");
    deleteTxModal.setAttribute("aria-hidden", "true");
    if (lastDeleteTrigger && document.contains(lastDeleteTrigger)) {
      lastDeleteTrigger.focus();
    }
    lastDeleteTrigger = null;
  }

  if (cancelDeleteTxBtn && deleteTxModal && confirmDeleteTxBtn) {
    cancelDeleteTxBtn.addEventListener("click", closeDeleteTxModal);
    deleteTxModal.addEventListener("click", function (event) {
      if (event.target === deleteTxModal) closeDeleteTxModal();
    });
    confirmDeleteTxBtn.addEventListener("click", function () {
      const target = pendingDeleteTx;
      closeDeleteTxModal();
      if (!target) return;
      const prevSnapshot = transactions.slice();
      if (persistTransactions(transactions.filter(function (item) { return item !== target; }))) {
        if (window.GamadiemUI && typeof window.GamadiemUI.showUndoToast === "function") {
          window.GamadiemUI.showUndoToast("Deleted \"" + target.name + "\".", function () {
            if (persistTransactions(prevSnapshot)) {
              showFeedback("Restored \"" + target.name + "\".", false);
            }
          });
        } else {
          showFeedback("Deleted \"" + target.name + "\".", false);
        }
      }
    });
  }

  function deleteTransaction(transaction, triggerEl) {
    if (deleteTxModal && confirmDeleteTxBtn) {
      openDeleteTxModal(transaction, triggerEl);
      return;
    }
    if (persistTransactions(transactions.filter(function (item) { return item !== transaction; }))) {
      showFeedback("Deleted \"" + transaction.name + "\".", false);
    }
  }

  function createActionButton(label, transaction, onClick, extraClass) {
    const button = createElement("button", "ledger-action" + (extraClass ? " " + extraClass : ""), label);
    button.type = "button";
    button.setAttribute("aria-label", label + " " + transaction.name);
    button.addEventListener("click", function () {
      onClick(transaction, button);
    });
    return button;
  }

  function createTransactionRow(transaction) {
    const isInc = isIncomeTx(transaction);
    const row = createElement("article", "transaction-row" + (isInc ? " is-income" : ""));

    const icon = createElement("span", "transaction-icon" + (isInc ? " is-income" : ""));
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = getTransactionIcon(transaction);

    const info = createElement("div", "transaction-info");
    const purchasedAt = getTransactionDateTime(transaction);
    const time = purchasedAt
      ? purchasedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
      : "";
    info.append(
      createElement("h3", "", transaction.name),
      createElement("p", "", [transaction.notes, time].filter(Boolean).join(" · ") || "No notes")
    );

    const actions = createElement("div", "transaction-actions");
    actions.append(
      createActionButton("Edit", transaction, startEdit),
      createActionButton("Delete", transaction, deleteTransaction, "is-danger")
    );

    const catText = isInc ? histT("hist.income", "Income") : histCatLabel(getCategory(transaction));
    const amountText = (isInc ? "+ " : "− ") + formatCurrency(transaction.amount);

    row.append(
      icon,
      info,
      createElement("span", "transaction-category", catText),
      createElement("span", "transaction-amount" + (isInc ? " is-income" : ""), amountText),
      actions
    );
    return row;
  }

  function createEditRow(transaction) {
    const form = createElement("form", "transaction-row transaction-edit");
    form.setAttribute("aria-label", "Edit " + transaction.name);

    const nameInput = createElement("input");
    nameInput.name = "name";
    nameInput.required = true;
    nameInput.maxLength = 80;
    nameInput.value = transaction.name;
    nameInput.setAttribute("aria-label", "Item name");

    const amountInput = createElement("input");
    amountInput.name = "amount";
    amountInput.inputMode = "numeric";
    amountInput.required = true;
    amountInput.value = transaction.amount.toLocaleString("id-ID");
    amountInput.setAttribute("aria-label", "Amount in Rupiah");
    window.GamadiemFinance.attachThousandsFormatter(amountInput);

    const categorySelect = createElement("select");
    categorySelect.name = "category";
    categorySelect.setAttribute("aria-label", "Category");
    if (isIncomeTx(transaction)) {
      const incOpt = createElement("option", "", "Income");
      incOpt.value = "Income";
      incOpt.selected = true;
      categorySelect.appendChild(incOpt);
      categorySelect.disabled = true;
    } else {
      const options = categories.includes(transaction.category)
        ? categories
        : categories.concat(transaction.category || "Academic");
      options.forEach(function (category) {
        const option = createElement("option", "", histCatLabel(category));
        option.value = category;
        option.selected = category === (transaction.category || "Academic");
        categorySelect.appendChild(option);
      });
    }

    const notesInput = createElement("input");
    notesInput.name = "notes";
    notesInput.maxLength = 120;
    notesInput.placeholder = "Notes";
    notesInput.value = transaction.notes || "";
    notesInput.setAttribute("aria-label", "Notes");

    const saveButton = createElement("button", "ledger-action is-primary", "Save");
    saveButton.type = "submit";
    const cancelButton = createElement("button", "ledger-action", "Cancel");
    cancelButton.type = "button";
    cancelButton.addEventListener("click", cancelEdit);

    form.addEventListener("keydown", function (event) {
      if (event.key === "Escape") cancelEdit();
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const name = nameInput.value.trim();
      const amount = window.GamadiemFinance.parseMoneyInput(amountInput.value);
      if (!name || !Number.isSafeInteger(amount) || amount <= 0) {
        showFeedback("Please enter a valid item name and amount.", true);
        return;
      }
      const updated = Object.assign({}, transaction, {
        name: name,
        amount: amount,
        category: categorySelect.value,
        notes: notesInput.value.trim()
      });
      const nextTransactions = transactions.map(function (item) {
        return item === transaction ? updated : item;
      });
      if (persistTransactions(nextTransactions)) showFeedback("Updated \"" + name + "\".", false);
    });

    form.append(nameInput, amountInput, categorySelect, notesInput, saveButton, cancelButton);
    return form;
  }

  function matchesFilters(transaction, query, period) {
    const isInc = isIncomeTx(transaction);
    if (selectedType === "expense" && isInc) return false;
    if (selectedType === "income" && !isInc) return false;
    if (selectedCategory !== "All") {
      if (isInc || getCategory(transaction) !== selectedCategory) return false;
    }
    if (period && !getDateKey(transaction).startsWith(period)) return false;
    if (!query) return true;
    return [transaction.name, transaction.notes || "", getCategory(transaction)]
      .join(" ")
      .toLowerCase()
      .includes(query);
  }

  function getFilteredTransactions() {
    const query = searchInput.value.trim().toLowerCase();
    const period = dateInput.value || monthInput.value;
    return transactions.filter(function (transaction) {
      return matchesFilters(transaction, query, period);
    }).sort(function (first, second) {
      const firstDate = getTransactionDateTime(first);
      const secondDate = getTransactionDateTime(second);
      return (secondDate ? secondDate.getTime() : 0) - (firstDate ? firstDate.getTime() : 0);
    });
  }

  function renderTransactions() {
    const list = document.getElementById("transactions");
    const today = new Date();
    const todayKey = localDateKey(today);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = localDateKey(yesterday);
    const visibleTransactions = getFilteredTransactions();

    document.getElementById("visibleCount").textContent =
      visibleTransactions.length + (visibleTransactions.length === 1 ? " transaction" : " transactions");
    list.replaceChildren();

    if (visibleTransactions.length === 0) {
      list.appendChild(createElement(
        "p",
        "history-empty",
        transactions.length ? "No purchases match these filters." : "No purchase history yet."
      ));
      return;
    }

    const groups = new Map();
    visibleTransactions.forEach(function (transaction) {
      const dateKey = getDateKey(transaction) || "unknown";
      if (!groups.has(dateKey)) groups.set(dateKey, []);
      groups.get(dateKey).push(transaction);
    });

    groups.forEach(function (items, dateKey) {
      const group = createElement("section", "date-group");
      group.appendChild(createElement(
        "h3",
        "date-group-heading",
        dateKey === "unknown" ? "DATE UNAVAILABLE" : dateGroupLabel(dateKey, todayKey, yesterdayKey)
      ));
      items.forEach(function (transaction) {
        group.appendChild(transaction === editingTransaction
          ? createEditRow(transaction)
          : createTransactionRow(transaction));
      });
      list.appendChild(group);
    });
  }

  function getMonthlyTotal(monthKey) {
    return transactions.reduce(function (total, transaction) {
      if (isIncomeTx(transaction)) return total;
      const dateKey = getDateKey(transaction);
      return dateKey.startsWith(monthKey) ? total + transaction.amount : total;
    }, 0);
  }

  function renderWeeklyBars(monthStart, monthKey) {
    const container = document.getElementById("weeklyBars");
    container.replaceChildren();
    const totals = [0, 0, 0, 0, 0, 0];
    const firstWeekday = monthStart.getDay();

    transactions.forEach(function (transaction) {
      if (isIncomeTx(transaction)) return;
      const dateKey = getDateKey(transaction);
      if (!dateKey.startsWith(monthKey)) return;
      const date = getPurchaseDate(transaction);
      if (!date) return;
      const index = Math.min(5, Math.floor((date.getDate() + firstWeekday - 1) / 7));
      totals[index] += transaction.amount;
    });

    const maximum = Math.max.apply(null, totals);
    totals.forEach(function (total, index) {
      const bar = createElement("span", "weekly-bar");
      const height = maximum ? Math.max(6, Math.round(total / maximum * 74)) : 6;
      bar.style.height = height + "px";
      bar.title = "Week " + (index + 1) + ": " + formatCurrency(total);
      container.appendChild(bar);
    });
    container.setAttribute("aria-label", "Weekly spending this month: " + totals.map(function (total, index) {
      return "week " + (index + 1) + " " + formatCurrency(total);
    }).join(", "));
  }

  function renderTopCategories(monthKey) {
    const totals = new Map(categories.map(function (category) {
      return [category, 0];
    }));

    transactions.forEach(function (transaction) {
      if (isIncomeTx(transaction)) return;
      if (!getDateKey(transaction).startsWith(monthKey)) return;
      const category = getCategory(transaction);
      totals.set(category, (totals.get(category) || 0) + transaction.amount);
    });

    const monthlyTotal = Array.from(totals.values()).reduce(function (sum, amount) {
      return sum + amount;
    }, 0);
    const sorted = Array.from(totals.entries()).sort(function (first, second) {
      return second[1] - first[1];
    });
    const container = document.getElementById("topCategories");
    container.replaceChildren();

    sorted.forEach(function (entry) {
      const share = monthlyTotal ? Math.round(entry[1] / monthlyTotal * 100) : 0;
      const row = createElement("div", "top-category");
      const track = createElement("span", "category-track");
      const fill = document.createElement("span");
      fill.style.width = share + "%";
      track.appendChild(fill);
      row.append(
        createElement("span", "", histCatLabel(entry[0])),
        createElement("span", "top-category-amount", formatCurrency(entry[1]) + " · " + share + "%"),
        track
      );
      container.appendChild(row);
    });
  }

  function renderSpendingSummary() {
    const now = new Date();
    const currentMonthKey = getMonthKey(now);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const previousMonthKey = getMonthKey(previousMonth);
    const currentTotal = getMonthlyTotal(currentMonthKey);
    const previousTotal = getMonthlyTotal(previousMonthKey);

    document.getElementById("spendingTotal").textContent = formatCurrency(currentTotal);
    document.getElementById("spendingPeriod").textContent =
      now.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) +
      " · compared with " + previousMonth.toLocaleDateString("en-US", { month: "short", year: "numeric" });

    const trend = document.getElementById("spendingTrend");
    trend.className = "spending-trend";
    if (previousTotal === 0 && currentTotal > 0) {
      trend.textContent = "↑ New spending this month · Rp 0 last month";
      trend.classList.add("trend-up");
    } else if (previousTotal === 0) {
      trend.textContent = "No spending in either period";
      trend.classList.add("trend-flat");
    } else {
      const difference = currentTotal - previousTotal;
      const percentage = Math.round(Math.abs(difference) / previousTotal * 100);
      if (difference > 0) {
        trend.textContent = "↑ " + percentage + "% more than last month";
        trend.classList.add("trend-up");
      } else if (difference < 0) {
        trend.textContent = "↓ " + percentage + "% less than last month";
        trend.classList.add("trend-down");
      } else {
        trend.textContent = "→ No change from last month";
        trend.classList.add("trend-flat");
      }
    }

    renderWeeklyBars(monthStart, currentMonthKey);
    renderTopCategories(currentMonthKey);
  }

  function renderAll() {
    renderStatistics();
    renderTransactions();
    renderSpendingSummary();
  }

  const filterButtons = categoryFilter.querySelectorAll("[data-category]");
  filterButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      selectedCategory = button.dataset.category;
      filterButtons.forEach(function (filterButton) {
        const selected = filterButton === button;
        filterButton.classList.toggle("active", selected);
        filterButton.setAttribute("aria-pressed", String(selected));
      });
      renderTransactions();
    });
  });

  if (typeFilter) {
    const typeBtns = typeFilter.querySelectorAll("[data-tx-type]");
    typeBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectedType = btn.dataset.txType || "all";
        typeBtns.forEach(function (other) {
          const active = other === btn;
          other.classList.toggle("active", active);
          other.setAttribute("aria-pressed", String(active));
        });
        renderTransactions();
      });
    });
  }

  const quickThisMonthBtn = document.getElementById("quickThisMonthBtn");
  const quickLastMonthBtn = document.getElementById("quickLastMonthBtn");

  function syncQuickPeriodButtons() {
    const now = new Date();
    const thisKey = getMonthKey(now);
    const lastKey = getMonthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));
    if (quickThisMonthBtn) quickThisMonthBtn.classList.toggle("active", monthInput.value === thisKey);
    if (quickLastMonthBtn) quickLastMonthBtn.classList.toggle("active", monthInput.value === lastKey);
  }

  if (quickThisMonthBtn) {
    quickThisMonthBtn.addEventListener("click", function () {
      const thisKey = getMonthKey(new Date());
      dateInput.value = "";
      monthInput.value = monthInput.value === thisKey ? "" : thisKey;
      syncQuickPeriodButtons();
      renderTransactions();
    });
  }

  if (quickLastMonthBtn) {
    quickLastMonthBtn.addEventListener("click", function () {
      const now = new Date();
      const lastKey = getMonthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));
      dateInput.value = "";
      monthInput.value = monthInput.value === lastKey ? "" : lastKey;
      syncQuickPeriodButtons();
      renderTransactions();
    });
  }

  const exportCsvBtn = document.getElementById("exportCsvBtn");
  if (exportCsvBtn) {
    exportCsvBtn.addEventListener("click", function () {
      const rowsToExport = getFilteredTransactions();
      if (rowsToExport.length === 0) {
        showFeedback("No transactions match the current filters to export.", true);
        return;
      }
      const escapeCsv = function (val) {
        const str = String(val === undefined || val === null ? "" : val);
        return /[",\r\n]/.test(str) ? '"' + str.replace(/"/g, '""') + '"' : str;
      };
      const lines = ["Date,Time,Type,Item,Category,Amount_IDR,Notes"];
      rowsToExport.forEach(function (tx) {
        const dt = getTransactionDateTime(tx);
        const dateStr = getDateKey(tx) || "";
        const timeStr = dt ? dt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "";
        const typeStr = isIncomeTx(tx) ? "Income" : "Expense";
        const catStr = isIncomeTx(tx) ? "Income" : getCategory(tx);
        const signedAmt = isIncomeTx(tx) ? tx.amount : -tx.amount;
        lines.push([
          escapeCsv(dateStr),
          escapeCsv(timeStr),
          escapeCsv(typeStr),
          escapeCsv(tx.name),
          escapeCsv(catStr),
          escapeCsv(signedAmt),
          escapeCsv(tx.notes || "")
        ].join(","));
      });
      const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "gamadiem-statement-" + localDateKey(new Date()) + ".csv";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showFeedback("Exported " + rowsToExport.length + " transactions to CSV.", false);
    });
  }

  const syncSheetsBtn = document.getElementById("syncSheetsBtn");
  if (syncSheetsBtn) {
    syncSheetsBtn.addEventListener("click", function () {
      const fin = window.GamadiemFinance;
      if (!fin || typeof fin.loadSettings !== "function" || typeof fin.syncCycleToSheets !== "function") return;
      const activeSettings = fin.loadSettings();
      if (!activeSettings || !fin.isValidSheetsWebhookUrl(activeSettings.sheetsWebhookUrl)) {
        showFeedback("Connect your Google Sheets URL first in Settings → 4. Google Sheets Cycle Report.", true);
        return;
      }
      syncSheetsBtn.disabled = true;
      fin.syncCycleToSheets(activeSettings, transactions, { mode: "current" })
        .then(function (res) {
          if (res && res.sent) {
            showFeedback("Synced cycle report (" + res.payload.cycleStartKey + " to " + res.payload.cycleEndKey + ") to Google Sheets.", false);
          } else {
            showFeedback((res && res.error) || "Could not sync report to Google Sheets.", true);
          }
        })
        .catch(function (err) {
          console.error("Google Sheets sync failed:", err);
          showFeedback("Network error while syncing to Google Sheets.", true);
        })
        .finally(function () {
          syncSheetsBtn.disabled = false;
        });
    });
  }

  searchInput.addEventListener("input", renderTransactions);
  // Month and date filters are exclusive so the active period is never ambiguous.
  monthInput.addEventListener("input", function () {
    dateInput.value = "";
    syncQuickPeriodButtons();
    renderTransactions();
  });
  dateInput.addEventListener("input", function () {
    monthInput.value = "";
    syncQuickPeriodButtons();
    renderTransactions();
  });

  window.addEventListener("gamadiem-tx-added", function () {
    const latest = readTransactions();
    transactions.splice(0, transactions.length, ...latest);
    renderAll();
  });

  window.addEventListener("gamadiem-lang-change", function () {
    renderAll();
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
    if (event.key === "Escape") {
      if (deleteTxModal && !deleteTxModal.classList.contains("hidden")) {
        closeDeleteTxModal();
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

  renderAll();

  // finance.js has already written the normalized snapshot to localStorage when this runs.
  function refreshHistoryFromRtdb(remote) {
    const rawHistory = remote
      ? (remote.history !== undefined ? remote.history : (remote.account ? remote.account.history : undefined))
      : undefined;
    const latest = remote && (rawHistory !== undefined || remote.updatedAt !== undefined)
      ? window.GamadiemFinance.normalizeRtdbList(rawHistory).filter(isValidHistoryItem)
      : readTransactions();
    transactions.splice(0, transactions.length, ...latest);
    editingTransaction = null;
    renderAll();
  }

  window.GamadiemFinance.onFirebaseReady(function () {
    window.GamadiemFinance.listenUserFromRtdb(refreshHistoryFromRtdb);
  });
}
