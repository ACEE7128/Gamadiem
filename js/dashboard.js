let isLoggedIn = false;
try {
  isLoggedIn = localStorage.getItem("gamadiem_isLoggedIn") === "true";
} catch (error) {
  console.error("Could not read Gamadiem login status.", error);
}

if (!isLoggedIn) {
  window.location.replace("index.html");
} else {
  const feedbackEl = document.getElementById("feedback");
  let feedbackTimer;

  function showFeedback(message, isError) {
    feedbackEl.textContent = message;
    feedbackEl.classList.toggle("error", Boolean(isError));
    feedbackEl.classList.add("visible");
    window.clearTimeout(feedbackTimer);
    feedbackTimer = window.setTimeout(function () {
      feedbackEl.classList.remove("visible");
    }, 3200);
  }

  function loadArray(key, fallback, isValidItem) {
    let serialized;
    try {
      serialized = localStorage.getItem(key);
    } catch (error) {
      console.error("Could not read " + key + " from localStorage.", error);
      showFeedback("Data lokal tidak dapat dibaca. Periksa pengaturan browser.", true);
      return fallback.map(function (item) { return { ...item }; });
    }

    if (serialized === null) {
      return fallback.map(function (item) { return { ...item }; });
    }

    let parsed;
    try {
      parsed = JSON.parse(serialized);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      console.error("Stored " + key + " data is not valid JSON.", error);
      showFeedback("Data " + key + " rusak dan tidak dapat dimuat.", true);
      return fallback.map(function (item) { return { ...item }; });
    }

    if (!Array.isArray(parsed)) {
      console.error("Stored " + key + " data must be an array.");
      showFeedback("Format data " + key + " tidak valid.", true);
      return fallback.map(function (item) { return { ...item }; });
    }

    const validItems = parsed.filter(isValidItem);
    if (validItems.length !== parsed.length) {
      console.error("Some stored " + key + " entries were invalid and skipped.");
      showFeedback("Sebagian data " + key + " tidak valid dan dilewati.", true);
    }
    return validItems;
  }

  function saveArray(key, items) {
    try {
      if (key === "history") {
        window.GamadiemFinance.saveHistory(items);
      } else {
        localStorage.setItem(key, JSON.stringify(items));
      }
      return true;
    } catch (error) {
      console.error("Could not save " + key + " to localStorage.", error);
      showFeedback("Data tidak berhasil disimpan. Periksa ruang penyimpanan browser.", true);
      return false;
    }
  }

  function isValidTransaction(item) {
    return item !== null &&
      typeof item === "object" &&
      typeof item.name === "string" &&
      item.name.trim().length > 0 &&
      Number.isSafeInteger(item.amount) &&
      item.amount > 0 &&
      (typeof item.date === "string" || typeof item.createdAt === "string");
  }

  function isValidWishlistItem(item) {
    return item !== null &&
      typeof item === "object" &&
      typeof item.name === "string" &&
      item.name.trim().length > 0 &&
      Number.isSafeInteger(item.amount) &&
      item.amount > 0;
  }

  const state = {
    history: loadArray("history", [], isValidTransaction),
    wishlist: loadArray("wishlist", [], isValidWishlistItem)
  };
  let financialSettings = null;
  try {
    financialSettings = window.GamadiemFinance.loadSettings();
    if (!financialSettings) {
      showFeedback("Pengaturan keuangan tidak ditemukan. Lengkapi pengaturan akun terlebih dahulu.", true);
    } else {
      window.GamadiemFinance.renderUserIdentity(financialSettings);
    }
  } catch (error) {
    console.error("Could not load financial settings for the dashboard.", error);
    showFeedback("Pengaturan keuangan tidak dapat dibaca.", true);
  }

  function localDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  function isValidDateKey(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parts = value.split("-").map(Number);
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    return date.getFullYear() === parts[0] &&
      date.getMonth() === parts[1] - 1 &&
      date.getDate() === parts[2];
  }

  function parseLocalDateKey(dateKey) {
    const parts = dateKey.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function getTransactionDateKey(transaction) {
    if (!transaction || typeof transaction !== "object") return "";
    if (typeof transaction.date === "string" && isValidDateKey(transaction.date)) {
      return transaction.date;
    }
    const timestamp = transaction.createdAt || transaction.timestamp;
    if (typeof timestamp === "string") {
      const parsed = new Date(timestamp);
      if (!Number.isNaN(parsed.getTime())) return localDateKey(parsed);
    }
    return "";
  }

  function formatDisplayDate(date) {
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  function formatRupiah(amount) {
    return "Rp. " + amount.toLocaleString("id-ID");
  }

  function formatThousands(value) {
    const digits = value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  function parseRupiahInput(input) {
    const digits = input.value.replace(/\D/g, "");
    return digits ? Number(digits) : NaN;
  }

  function attachThousandsFormatter(input) {
    input.addEventListener("input", function () {
      const rawValue = input.value;
      const cursor = input.selectionStart === null ? rawValue.length : input.selectionStart;
      const digitsBeforeCursor = rawValue.slice(0, cursor).replace(/\D/g, "").length;
      const formattedValue = formatThousands(rawValue);
      input.value = formattedValue;

      let nextCursor = 0;
      let digitsCounted = 0;
      while (nextCursor < formattedValue.length && digitsCounted < digitsBeforeCursor) {
        if (/\d/.test(formattedValue.charAt(nextCursor))) digitsCounted += 1;
        nextCursor += 1;
      }
      input.setSelectionRange(nextCursor, nextCursor);
    });
  }

  function renderWishlist() {
    const wishlistEl = document.getElementById("wishlist");
    wishlistEl.replaceChildren();

    if (state.wishlist.length === 0) {
      const emptyState = document.createElement("li");
      emptyState.className = "wishlist-empty";
      emptyState.textContent = "No wishlist items yet.";
      wishlistEl.appendChild(emptyState);
      return;
    }

    state.wishlist.forEach(function (item) {
      const row = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = item.name;
      const price = document.createElement("span");
      price.className = "price";
      price.textContent = formatRupiah(item.amount);
      row.append(name, price);
      wishlistEl.appendChild(row);
    });
  }

  const safeCardEl = document.getElementById("safeCard");
  const safeMetaEl = document.getElementById("safeMeta");
  const safeWarningIconEl = document.getElementById("safeWarningIcon");
  const safeCheckBannerEl = document.getElementById("safeCheckBanner");
  const safeCheckIconEl = document.getElementById("safeCheckIcon");
  const safeCheckTitleEl = document.getElementById("safeCheckTitle");
  const safeCheckMessageEl = document.getElementById("safeCheckMessage");
  const priceInputEl = document.getElementById("price");
  const itemNameInputEl = document.getElementById("itemName");
  const dateEl = document.getElementById("date");
  const datePickerBtn = document.getElementById("datePickerBtn");
  const datePickerInput = document.getElementById("datePickerInput");
  const resetTodayBtn = document.getElementById("resetTodayBtn");
  const buyFormEl = document.getElementById("buyForm");
  const buyFormTitleEl = document.getElementById("buyFormTitle");
  const buySubmitBtnEl = document.getElementById("buySubmitBtn");
  const cancelEditBtnEl = document.getElementById("cancelEditBtn");
  const dayTxTitleEl = document.getElementById("dayTxTitle");
  const dayTxTotalEl = document.getElementById("dayTxTotal");
  const dayTxListEl = document.getElementById("dayTxList");

  const overLimitModal = document.getElementById("overLimitModal");
  const overLimitMessageEl = document.getElementById("overLimitMessage");
  const confirmOverLimitButton = document.getElementById("confirmOverLimit");
  const cancelOverLimitButton = document.getElementById("cancelOverLimit");
  let pendingOverLimitPurchase = null;
  let selectedDateKey = localDateKey(new Date());
  let editingIndex = null;

  function getCurrentBalances() {
    if (!financialSettings) {
      return {
        spendableBalance: 0,
        piggyBank: 0,
        dailyBudget: 0,
        spentToday: 0,
        safeToSpendToday: 0,
        overDailyBy: 0,
        isOverDailyLimit: false,
        remainingDays: 1
      };
    }
    const effectiveHistory = editingIndex !== null && state.history[editingIndex]
      ? state.history.filter(function (_, index) { return index !== editingIndex; })
      : state.history;
    return window.GamadiemFinance.calculateBalances(
      financialSettings,
      effectiveHistory,
      parseLocalDateKey(selectedDateKey)
    );
  }

  function formatFutureBudgetNote(balances, purchaseAmount) {
    const remainingAfter = Math.max(0, balances.spendableBalance - purchaseAmount);
    if (balances.remainingDays <= 1) {
      return " Remaining balance will be " + formatRupiah(remainingAfter) + ".";
    }
    const nextDaily = Math.floor(remainingAfter / (balances.remainingDays - 1));
    if (nextDaily < balances.dailyBudget) {
      return " Future daily budget drops from " + formatRupiah(balances.dailyBudget) +
        "/day to " + formatRupiah(nextDaily) + "/day.";
    }
    return " Future daily budget remains " + formatRupiah(nextDaily) + "/day.";
  }

  function setSafeBanner(mode, title, message, showWarningIcon) {
    safeCheckBannerEl.classList.remove("hidden", "status-safe", "status-warn", "status-danger");
    safeCheckBannerEl.classList.add("status-" + mode);
    safeCheckIconEl.classList.toggle("hidden", !showWarningIcon);
    safeCheckTitleEl.textContent = title;
    safeCheckMessageEl.textContent = message;
  }

  function renderSafeSpendCheck() {
    if (!financialSettings) {
      safeCheckBannerEl.classList.add("hidden");
      return;
    }

    const balances = getCurrentBalances();
    const enteredAmount = parseRupiahInput(priceInputEl);
    const hasEnteredAmount = Number.isSafeInteger(enteredAmount) && enteredAmount > 0;
    const itemLabel = itemNameInputEl.value.trim() || "this item";

    if (hasEnteredAmount) {
      if (enteredAmount > balances.spendableBalance) {
        setSafeBanner(
          "danger",
          "Insufficient Spendable Balance",
          "You cannot buy " + itemLabel + " because it exceeds your Spendable Balance by " +
          formatRupiah(enteredAmount - balances.spendableBalance) + ".",
          true
        );
        return;
      }

      if (enteredAmount > balances.safeToSpendToday) {
        const projectedDaily = formatFutureBudgetNote(balances, enteredAmount);
        const detail = balances.safeToSpendToday === 0
          ? "You have Rp. 0 Safe-to-Spend Today left."
          : "Exceeds today's Safe-to-Spend by " + formatRupiah(enteredAmount - balances.safeToSpendToday) + ".";
        setSafeBanner(
          "warn",
          "Warning: Exceeds Safe-to-Spend Today",
          detail + projectedDaily,
          true
        );
        return;
      }

      const leftAfterToday = balances.safeToSpendToday - enteredAmount;
      setSafeBanner(
        "safe",
        "You can buy this!",
        "You can buy " + itemLabel + " because you have enough Safe-to-Spend Today (" +
        formatRupiah(leftAfterToday) + " left today after purchase).",
        false
      );
      return;
    }

    if (balances.isOverDailyLimit) {
      setSafeBanner(
        "warn",
        "Daily Safe-to-Spend Limit Exceeded",
        "You have spent " + formatRupiah(balances.spentToday) + " today — " +
        formatRupiah(balances.overDailyBy) + " over today's budget (" + formatRupiah(balances.dailyBudget) + ").",
        true
      );
      return;
    }

    if (balances.dailyBudget > 0 && balances.safeToSpendToday === 0) {
      setSafeBanner(
        "warn",
        "Today's Safe-to-Spend Limit Reached",
        "You have used your full " + formatRupiah(balances.dailyBudget) +
        " daily allowance today. Extra purchases today will reduce tomorrow's budget.",
        true
      );
      return;
    }

    safeCheckBannerEl.classList.add("hidden");
  }

  function renderBalances() {
    const balances = getCurrentBalances();

    document.getElementById("spendableBalance").textContent = formatRupiah(balances.spendableBalance);
    document.getElementById("virtualPiggyBank").textContent = formatRupiah(balances.piggyBank);
    document.getElementById("safeToSpendToday").textContent = formatRupiah(balances.safeToSpendToday);

    safeCardEl.classList.toggle("over-limit", balances.isOverDailyLimit);
    safeCardEl.classList.toggle("at-limit", !balances.isOverDailyLimit && balances.dailyBudget > 0 && balances.safeToSpendToday === 0);
    safeWarningIconEl.classList.toggle(
      "hidden",
      !(balances.isOverDailyLimit || (balances.dailyBudget > 0 && balances.safeToSpendToday === 0))
    );

    if (balances.isOverDailyLimit) {
      safeMetaEl.textContent = "Over daily limit by " + formatRupiah(balances.overDailyBy) +
        " · Spent " + formatRupiah(balances.spentToday) + " today";
    } else if (balances.dailyBudget > 0 && balances.safeToSpendToday === 0) {
      safeMetaEl.textContent = "Daily limit reached · Spent " + formatRupiah(balances.spentToday) +
        " / " + formatRupiah(balances.dailyBudget) + " today";
    } else {
      safeMetaEl.textContent = "Daily limit: " + formatRupiah(balances.dailyBudget) +
        " · Spent today: " + formatRupiah(balances.spentToday);
    }

    renderSafeSpendCheck();
  }

  function updateDateUI() {
    const todayKey = localDateKey(new Date());
    if (!isValidDateKey(selectedDateKey) || selectedDateKey > todayKey) {
      selectedDateKey = todayKey;
    }
    const selectedDate = parseLocalDateKey(selectedDateKey);
    const formatted = formatDisplayDate(selectedDate);
    const isPastDate = selectedDateKey !== todayKey;

    dateEl.textContent = formatted;
    dateEl.dateTime = selectedDateKey;
    datePickerInput.max = todayKey;
    datePickerInput.value = selectedDateKey;
    datePickerBtn.classList.toggle("is-past-date", isPastDate);
    resetTodayBtn.classList.toggle("hidden", !isPastDate);

    if (editingIndex !== null) {
      buyFormTitleEl.textContent = "Edit purchase";
      buySubmitBtnEl.textContent = "Save changes";
    } else if (isPastDate) {
      buyFormTitleEl.textContent = "What did you buy on " + formatted + "?";
      buySubmitBtnEl.textContent = "Add to " + formatted;
    } else {
      buyFormTitleEl.textContent = "What did you buy today?";
      buySubmitBtnEl.textContent = "Add to purchase history";
    }
    cancelEditBtnEl.classList.toggle("hidden", editingIndex === null);
  }

  function setActiveCategory(categoryName) {
    let matched = false;
    catButtons.forEach(function (button) {
      const isMatch = button.textContent.trim() === categoryName;
      if (isMatch) matched = true;
      button.classList.toggle("active", isMatch);
      button.setAttribute("aria-pressed", String(isMatch));
    });
    if (!matched && catButtons.length > 0) {
      catButtons[0].classList.add("active");
      catButtons[0].setAttribute("aria-pressed", "true");
    }
  }

  function resetBuyFormFields() {
    buyFormEl.reset();
    catButtons.forEach(function (button, index) {
      const selected = index === 0;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function cancelEdit(skipReset) {
    editingIndex = null;
    if (!skipReset) resetBuyFormFields();
    updateDateUI();
    renderBalances();
    renderDayTransactions();
  }

  function startEditTransaction(index) {
    const tx = state.history[index];
    if (!tx) return;
    editingIndex = index;
    itemNameInputEl.value = tx.name;
    priceInputEl.value = tx.amount.toLocaleString("id-ID");
    setActiveCategory(tx.category || "Food");
    document.getElementById("notes").value = tx.notes || "";
    updateDateUI();
    renderBalances();
    renderDayTransactions();
    itemNameInputEl.focus();
  }

  function deleteTransaction(index) {
    const tx = state.history[index];
    if (!tx) return;
    const updatedHistory = state.history.filter(function (_, idx) { return idx !== index; });
    if (!saveArray("history", updatedHistory)) return;

    state.history = updatedHistory;
    if (editingIndex === index) {
      editingIndex = null;
      resetBuyFormFields();
    } else if (editingIndex !== null && editingIndex > index) {
      editingIndex -= 1;
    }
    updateDateUI();
    renderBalances();
    renderDayTransactions();
    showFeedback("Deleted \"" + tx.name + "\".", false);
  }

  function renderDayTransactions() {
    dayTxListEl.replaceChildren();
    const todayKey = localDateKey(new Date());
    const selectedDate = parseLocalDateKey(selectedDateKey);
    dayTxTitleEl.textContent = selectedDateKey === todayKey
      ? "Today's Purchases"
      : "Purchases on " + formatDisplayDate(selectedDate);

    const matching = [];
    let dayTotal = 0;
    state.history.forEach(function (tx, index) {
      if (getTransactionDateKey(tx) === selectedDateKey) {
        matching.push({ tx: tx, index: index });
        dayTotal += tx.amount;
      }
    });
    dayTxTotalEl.textContent = formatRupiah(dayTotal);

    if (matching.length === 0) {
      const empty = document.createElement("li");
      empty.className = "day-tx-empty";
      empty.textContent = "No purchases logged for this date.";
      dayTxListEl.appendChild(empty);
      return;
    }

    matching.forEach(function (entry) {
      const tx = entry.tx;
      const row = document.createElement("li");
      row.className = "day-tx-item" + (editingIndex === entry.index ? " is-editing" : "");

      const info = document.createElement("div");
      info.className = "day-tx-info";
      const nameEl = document.createElement("span");
      nameEl.className = "day-tx-name";
      nameEl.textContent = tx.name;
      const metaEl = document.createElement("span");
      metaEl.className = "day-tx-meta";
      metaEl.textContent = tx.notes ? (tx.category || "Other") + " · " + tx.notes : (tx.category || "Other");
      info.append(nameEl, metaEl);

      const right = document.createElement("div");
      right.className = "day-tx-right";
      const amountEl = document.createElement("span");
      amountEl.className = "day-tx-amount";
      amountEl.textContent = formatRupiah(tx.amount);

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "day-tx-edit-btn";
      editBtn.textContent = "Edit";
      editBtn.setAttribute("aria-label", "Edit " + tx.name);
      editBtn.addEventListener("click", function () {
        startEditTransaction(entry.index);
      });

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "day-tx-delete-btn";
      deleteBtn.textContent = "×";
      deleteBtn.setAttribute("aria-label", "Delete " + tx.name);
      deleteBtn.addEventListener("click", function () {
        deleteTransaction(entry.index);
      });

      right.append(amountEl, editBtn, deleteBtn);
      row.append(info, right);
      dayTxListEl.appendChild(row);
    });
  }

  function applySelectedDate(nextKey) {
    const todayKey = localDateKey(new Date());
    if (!isValidDateKey(nextKey) || nextKey > todayKey) {
      showFeedback("Please choose today or a past date.", true);
      datePickerInput.value = selectedDateKey;
      return;
    }
    if (nextKey === selectedDateKey) return;
    selectedDateKey = nextKey;
    if (editingIndex !== null) {
      editingIndex = null;
      resetBuyFormFields();
    }
    updateDateUI();
    renderBalances();
    renderDayTransactions();
  }

  datePickerBtn.addEventListener("click", function () {
    if (typeof datePickerInput.showPicker === "function") {
      try {
        datePickerInput.showPicker();
        return;
      } catch (err) {
        // Fallback to focus/click below
      }
    }
    datePickerInput.focus();
    datePickerInput.click();
  });

  datePickerInput.addEventListener("change", function () {
    applySelectedDate(datePickerInput.value);
  });

  resetTodayBtn.addEventListener("click", function () {
    applySelectedDate(localDateKey(new Date()));
  });

  cancelEditBtnEl.addEventListener("click", function () {
    cancelEdit(false);
  });

  document.getElementById("logoutLink").addEventListener("click", function (event) {
    event.preventDefault();
    openLogoutModal();
  });

  const logoutModal = document.getElementById("logoutModal");
  const logoutLink = document.getElementById("logoutLink");
  const cancelLogoutButton = document.getElementById("cancelLogout");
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

  cancelLogoutButton.addEventListener("click", closeLogoutModal);
  logoutModal.addEventListener("click", function (event) {
    if (event.target === logoutModal) closeLogoutModal();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      if (!overLimitModal.classList.contains("hidden")) {
        closeOverLimitModal();
      } else if (!logoutModal.classList.contains("hidden")) {
        closeLogoutModal();
      }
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

  const catButtons = document.querySelectorAll(".cat");
  catButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      catButtons.forEach(function (categoryButton) {
        categoryButton.classList.remove("active");
        categoryButton.setAttribute("aria-pressed", "false");
      });
      button.classList.add("active");
      button.setAttribute("aria-pressed", "true");
    });
  });

  attachThousandsFormatter(priceInputEl);
  attachThousandsFormatter(document.getElementById("wishlistPrice"));
  priceInputEl.addEventListener("input", renderSafeSpendCheck);
  itemNameInputEl.addEventListener("input", renderSafeSpendCheck);

  function openOverLimitModal(transaction, balances) {
    pendingOverLimitPurchase = transaction;
    const excess = transaction.amount - balances.safeToSpendToday;
    const futureText = formatFutureBudgetNote(balances, transaction.amount);
    overLimitMessageEl.textContent =
      "\"" + transaction.name + "\" (" + formatRupiah(transaction.amount) + ") exceeds your remaining Safe-to-Spend Today (" +
      formatRupiah(balances.safeToSpendToday) + ") by " + formatRupiah(excess) + "." + futureText;
    overLimitModal.classList.remove("hidden");
    overLimitModal.setAttribute("aria-hidden", "false");
    confirmOverLimitButton.focus();
  }

  function closeOverLimitModal() {
    pendingOverLimitPurchase = null;
    overLimitModal.classList.add("hidden");
    overLimitModal.setAttribute("aria-hidden", "true");
    priceInputEl.focus();
  }

  cancelOverLimitButton.addEventListener("click", closeOverLimitModal);
  overLimitModal.addEventListener("click", function (event) {
    if (event.target === overLimitModal) closeOverLimitModal();
  });
  confirmOverLimitButton.addEventListener("click", function () {
    if (!pendingOverLimitPurchase) {
      closeOverLimitModal();
      return;
    }
    const confirmedTx = pendingOverLimitPurchase;
    closeOverLimitModal();
    commitPurchase(confirmedTx, true);
  });

  function commitPurchase(transaction, wasOverDailyLimit) {
    const isEditing = editingIndex !== null && state.history[editingIndex];
    const updatedHistory = isEditing
      ? state.history.map(function (item, idx) { return idx === editingIndex ? transaction : item; })
      : state.history.concat(transaction);
    if (!saveArray("history", updatedHistory)) return;

    state.history = updatedHistory;
    editingIndex = null;
    resetBuyFormFields();
    updateDateUI();
    renderBalances();
    renderDayTransactions();

    const updatedBalances = getCurrentBalances();
    const actionLabel = isEditing ? "Updated!" : "Purchased!";
    if (wasOverDailyLimit || updatedBalances.isOverDailyLimit) {
      showFeedback(
        actionLabel + " Warning: Safe-to-Spend Today exceeded by " + formatRupiah(updatedBalances.overDailyBy) + ".",
        true
      );
    } else {
      showFeedback(
        actionLabel + " Within Safe-to-Spend Today (" + formatRupiah(updatedBalances.safeToSpendToday) + " left today).",
        false
      );
    }
  }

  buyFormEl.addEventListener("submit", function (event) {
    event.preventDefault();

    const name = itemNameInputEl.value.trim();
    const amount = parseRupiahInput(priceInputEl);
    if (!name || !Number.isSafeInteger(amount) || amount <= 0) {
      showFeedback("Masukkan nama barang dan nominal yang valid.", true);
      return;
    }

    if (!financialSettings) {
      showFeedback("Pengaturan keuangan tidak tersedia. Perbarui Settings terlebih dahulu.", true);
      return;
    }

    const balances = getCurrentBalances();
    if (amount > balances.spendableBalance) {
      showFeedback("Pengeluaran melebihi Spendable Balance.", true);
      return;
    }

    const existingTx = editingIndex !== null ? state.history[editingIndex] : null;
    const todayKey = localDateKey(new Date());
    let createdAt;
    if (existingTx && getTransactionDateKey(existingTx) === selectedDateKey && existingTx.createdAt) {
      createdAt = existingTx.createdAt;
    } else if (selectedDateKey === todayKey) {
      createdAt = new Date().toISOString();
    } else {
      const selectedDate = parseLocalDateKey(selectedDateKey);
      createdAt = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(), 12, 0, 0).toISOString();
    }

    const transaction = {
      name: name,
      amount: amount,
      category: document.querySelector(".cat.active").textContent.trim(),
      notes: document.getElementById("notes").value.trim(),
      date: selectedDateKey,
      createdAt: createdAt
    };
    if (existingTx && existingTx.id) transaction.id = existingTx.id;

    if (amount > balances.safeToSpendToday) {
      openOverLimitModal(transaction, balances);
      return;
    }

    commitPurchase(transaction, false);
  });

  document.getElementById("wishlistForm").addEventListener("submit", function (event) {
    event.preventDefault();

    const name = document.getElementById("wishlistItemName").value.trim();
    const amount = parseRupiahInput(document.getElementById("wishlistPrice"));
    if (!name || !Number.isSafeInteger(amount) || amount <= 0) {
      showFeedback("Masukkan nama item dan harga yang valid.", true);
      return;
    }

    const updatedWishlist = state.wishlist.concat({ name: name, amount: amount });
    if (!saveArray("wishlist", updatedWishlist)) return;

    state.wishlist = updatedWishlist;
    renderWishlist();
    event.currentTarget.reset();
    showFeedback("Item berhasil ditambahkan ke Wishlist.", false);
  });

  const addFundsFormEl = document.getElementById("addFundsForm");
  const extraFundsInputEl = document.getElementById("extraFundsAmount");
  const addFundChipButtons = document.querySelectorAll("[data-add-fund]");

  if (extraFundsInputEl) {
    attachThousandsFormatter(extraFundsInputEl);
  }

  addFundChipButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      if (!extraFundsInputEl) return;
      const increment = Number(button.dataset.addFund);
      if (!Number.isSafeInteger(increment) || increment <= 0) return;
      const current = parseRupiahInput(extraFundsInputEl);
      const nextTotal = (Number.isSafeInteger(current) && current > 0 ? current : 0) + increment;
      extraFundsInputEl.value = nextTotal.toLocaleString("id-ID");
      extraFundsInputEl.focus();
    });
  });

  if (addFundsFormEl) {
    addFundsFormEl.addEventListener("submit", function (event) {
      event.preventDefault();
      const extraAmount = parseRupiahInput(extraFundsInputEl);
      if (!Number.isSafeInteger(extraAmount) || extraAmount <= 0) {
        showFeedback("Masukkan nominal tambahan dana yang valid.", true);
        return;
      }

      const finance = window.GamadiemFinance;
      if (!finance || typeof finance.loadSettings !== "function" || typeof finance.saveSettings !== "function") {
        showFeedback("Layanan pengaturan keuangan tidak tersedia.", true);
        return;
      }

      const currentSettings = finance.loadSettings();
      if (!currentSettings) {
        showFeedback("Pengaturan keuangan tidak ditemukan. Perbarui Settings terlebih dahulu.", true);
        return;
      }

      const budgetKeys = ["totalAllowance", "monthlyBudget", "allowance", "totalBudget", "budget"];
      const activeKey = budgetKeys.find(function (key) {
        return Number.isSafeInteger(currentSettings[key]) && currentSettings[key] >= 0;
      }) || "totalAllowance";

      const nextSettings = Object.assign({}, currentSettings);
      nextSettings[activeKey] = (Number(currentSettings[activeKey]) || 0) + extraAmount;

      try {
        financialSettings = finance.saveSettings(nextSettings);
      } catch (err) {
        console.error("Could not save extra funds to settings.", err);
        showFeedback("Tambahan dana tidak berhasil disimpan.", true);
        return;
      }

      addFundsFormEl.reset();
      renderBalances();
      renderSafeSpendCheck();
      showFeedback("Added " + formatRupiah(extraAmount) + " to Spendable Balance.", false);
    });
  }

  renderWishlist();
  updateDateUI();
  renderBalances();
  renderDayTransactions();
  function syncDashboardWishlistToRtdb() {
    if (window.GamadiemFinance && typeof window.GamadiemFinance.syncAccountToRtdb === "function") {
      window.GamadiemFinance.syncAccountToRtdb(true);
      return;
    }

    const fb = window.gamadiemFirebase;
    if (!fb || !fb.db || !fb.ref || !fb.set) return;

    const activeEmail = localStorage.getItem("gamadiem_active_user");
    if (!activeEmail) return;

    const userKey = String(activeEmail).replace(/[.#$[\]/]/g, "_");
    fb.set(fb.ref(fb.db, "gamadiemUsers/" + userKey + "/wishlist"), state.wishlist)
      .catch(function (err) {
        console.error("Gagal sync wishlist ke RTDB:", err);
      });
  }

  function refreshDashboardFromRtdb(remote) {
    const finance = window.GamadiemFinance;
    const normalizeList = finance && typeof finance.normalizeRtdbList === "function"
      ? finance.normalizeRtdbList
      : function (raw) { return Array.isArray(raw) ? raw : []; };

    try {
      if (remote && remote.settings && finance && typeof finance.normalizeSettings === "function") {
        const normalizedSettings = finance.normalizeSettings(remote.settings);
        if (normalizedSettings) {
          localStorage.setItem("gamadiem_userSettings", JSON.stringify(normalizedSettings));
          financialSettings = normalizedSettings;
        }
      } else if (finance) {
        financialSettings = finance.loadSettings();
      }
      if (financialSettings && finance) {
        finance.renderUserIdentity(financialSettings);
      }
    } catch (err) {
      console.error("Gagal memuat ulang settings setelah sync RTDB:", err);
    }

    try {
      const rawHistory = remote
        ? (remote.history !== undefined ? remote.history : (remote.account ? remote.account.history : undefined))
        : undefined;
      if (remote && (rawHistory !== undefined || remote.updatedAt !== undefined)) {
        const validHistory = normalizeList(rawHistory).filter(isValidTransaction);
        state.history = validHistory;
        localStorage.setItem("history", JSON.stringify(validHistory));
      } else if (finance) {
        state.history = finance.readHistory();
      }
    } catch (err) {
      console.error("Gagal memuat ulang history setelah sync RTDB:", err);
    }

    if (remote) {
      const rawWishlist = remote.wishlist !== undefined
        ? remote.wishlist
        : (remote.account ? remote.account.wishlist : undefined);
      if (rawWishlist !== undefined || remote.updatedAt !== undefined) {
        const validWishlist = normalizeList(rawWishlist).filter(isValidWishlistItem);
        state.wishlist = validWishlist;
        localStorage.setItem("wishlist", JSON.stringify(validWishlist));
        renderWishlist();
      }
    }

    if (editingIndex !== null && !state.history[editingIndex]) {
      editingIndex = null;
      resetBuyFormFields();
      updateDateUI();
    }
    renderBalances();
    renderDayTransactions();
  }

  // Bungkus saveArray agar setiap perubahan wishlist juga ikut ke RTDB
  const originalSaveArray = saveArray;
  saveArray = function (key, items) {
    const ok = originalSaveArray(key, items);
    if (ok && key === "wishlist") {
      syncDashboardWishlistToRtdb();
    }
    return ok;
  };

  if (window.GamadiemFinance && typeof window.GamadiemFinance.onFirebaseReady === "function") {
    window.GamadiemFinance.onFirebaseReady(function () {
      if (typeof window.GamadiemFinance.listenUserFromRtdb === "function") {
        window.GamadiemFinance.listenUserFromRtdb(function (remote) {
          refreshDashboardFromRtdb(remote);
        });
      }
    });
  }
}
