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
    feedbackEl.classList.remove("has-action");
    feedbackEl.textContent = message;
    feedbackEl.classList.toggle("error", Boolean(isError));
    feedbackEl.classList.add("visible");
    window.clearTimeout(feedbackTimer);
    feedbackTimer = window.setTimeout(function () {
      feedbackEl.classList.remove("visible");
    }, 3200);
  }

  function dashT(key, fallback) {
    if (window.GamadiemI18n && typeof window.GamadiemI18n.t === "function") {
      return window.GamadiemI18n.t(key, fallback);
    }
    return fallback;
  }

  function dashCatLabel(catName) {
    if (window.GamadiemI18n && typeof window.GamadiemI18n.translateCategory === "function") {
      return window.GamadiemI18n.translateCategory(catName);
    }
    return catName;
  }

  function loadArray(key, fallback, isValidItem) {
    let serialized;
    try {
      serialized = localStorage.getItem(key);
    } catch (error) {
      console.error("Could not read " + key + " from localStorage.", error);
      showFeedback("Could not read local data. Please check your browser storage settings.", true);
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
      showFeedback("Stored " + key + " data is corrupted and could not be loaded.", true);
      return fallback.map(function (item) { return { ...item }; });
    }

    if (!Array.isArray(parsed)) {
      console.error("Stored " + key + " data must be an array.");
      showFeedback("Stored " + key + " data format is invalid.", true);
      return fallback.map(function (item) { return { ...item }; });
    }

    const validItems = parsed.filter(isValidItem);
    if (validItems.length !== parsed.length) {
      console.error("Some stored " + key + " entries were invalid and skipped.");
      showFeedback("Some invalid " + key + " entries were skipped.", true);
    }
    return validItems;
  }

  function saveArray(key, items) {
    try {
      if (key === "history") {
        window.GamadiemFinance.saveHistory(items);
      } else {
        localStorage.setItem(key, JSON.stringify(items));
        if (key === "wishlist") {
          const activeUser = localStorage.getItem("gamadiem_active_user");
          const rawUsers = localStorage.getItem("gamadiem_users");
          if (activeUser && rawUsers) {
            const parsedUsers = JSON.parse(rawUsers);
            if (parsedUsers && typeof parsedUsers === "object" && !Array.isArray(parsedUsers) && parsedUsers[activeUser]) {
              parsedUsers[activeUser].wishlist = items;
              localStorage.setItem("gamadiem_users", JSON.stringify(parsedUsers));
            }
          }
        }
      }
      return true;
    } catch (error) {
      console.error("Could not save " + key + " to localStorage.", error);
      showFeedback("Could not save data. Please check your browser storage space.", true);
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
      showFeedback("Financial settings not found. Please complete your account settings first.", true);
    } else {
      window.GamadiemFinance.renderUserIdentity(financialSettings);
    }
  } catch (error) {
    console.error("Could not load financial settings for the dashboard.", error);
    showFeedback("Could not load financial settings.", true);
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
    return "Rp " + amount.toLocaleString("id-ID");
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

  const DASHBOARD_LUNCH_SPOTS = [
    {
      name: "Kantin BioGeo FMIPA",
      category: "Rice Meals",
      minPrice: 12000,
      maxPrice: 20000,
      distance: "300 m walk",
      area: "Sekip Utara"
    },
    {
      name: "Warung Makan Bu Yati",
      category: "Rice Meals",
      minPrice: 15000,
      maxPrice: 25000,
      distance: "400 m walk",
      area: "Kaliurang / Sekip"
    },
    {
      name: "Pogung Student Food Stalls",
      category: "Rice Meals",
      minPrice: 10000,
      maxPrice: 18000,
      distance: "1 km walk",
      area: "Pogung Baru"
    },
    {
      name: "Angkringan Karangmalang",
      category: "Snacks",
      minPrice: 6000,
      maxPrice: 15000,
      distance: "850 m walk",
      area: "Karangmalang"
    },
    {
      name: "Bakmi Johar",
      category: "Noodles",
      minPrice: 16000,
      maxPrice: 24000,
      distance: "700 m walk",
      area: "Sekip Utara"
    },
    {
      name: "Noted Coffee",
      category: "Drinks",
      minPrice: 20000,
      maxPrice: 50000,
      distance: "550 m walk",
      area: "Bulaksumur"
    }
  ];

  function foodDoodleSvg(category) {
    if (category === "Noodles") {
      return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11h16v2a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6v-2Z"/><path d="M7 11V7l11-2M10 11V6.4M14 11V5.7"/><path d="M8 21h8"/></svg>';
    }
    if (category === "Drinks") {
      return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 8h1.5a3.5 3.5 0 0 1 0 7H17"/><path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z"/><path d="M7 4c0-1 1-1.3 1-2.2M11 4c0-1 1-1.3 1-2.2"/></svg>';
    }
    if (category === "Snacks") {
      return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19 19 5"/><circle cx="9.5" cy="14.5" r="2.2"/><circle cx="13" cy="11" r="2.2"/><circle cx="16.5" cy="7.5" r="2"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16v1.5a6.5 6.5 0 0 1-6.5 6.5h-3A6.5 6.5 0 0 1 4 13.5V12Z"/><path d="M6.5 12c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/><path d="M9 21.5h6"/></svg>';
  }

  function renderDashboardLunch(safeToSpendToday) {
    const grid = document.getElementById("dashboardLunchGrid");
    const sub = document.getElementById("dashboardLunchSub");
    if (!grid) return;

    const searchInputEl = document.getElementById("searchInput");
    const rawQuery = searchInputEl ? searchInputEl.value.trim() : "";
    const query = rawQuery.toLowerCase();

    let chosen;
    if (query) {
      chosen = DASHBOARD_LUNCH_SPOTS.filter(function (spot) {
        const haystack = (
          (spot.name || "") + " " +
          (spot.category || "") + " " +
          (spot.area || "")
        ).toLowerCase();
        return haystack.includes(query);
      });
      if (sub) {
        sub.textContent = chosen.length > 0
          ? chosen.length + (chosen.length === 1 ? " campus spot" : " campus spots") + " matching \"" + rawQuery + "\"."
          : "No nearby campus food spots matched \"" + rawQuery + "\".";
      }
    } else {
      const fitting = safeToSpendToday > 0
        ? DASHBOARD_LUNCH_SPOTS.filter(function (spot) { return spot.minPrice <= safeToSpendToday; })
        : [];
      chosen = (fitting.length >= 3 ? fitting : DASHBOARD_LUNCH_SPOTS.slice().sort(function (a, b) {
        return a.minPrice - b.minPrice;
      })).slice(0, 3);

      if (sub) {
        sub.textContent = fitting.length > 0
          ? "Spots near UGM that fit inside today's " + formatRupiah(safeToSpendToday) + " limit."
          : "Pocket-friendly eats within walking distance of campus.";
      }
    }

    grid.replaceChildren();
    if (chosen.length === 0) {
      const empty = document.createElement("p");
      empty.className = "day-tx-empty";
      empty.style.gridColumn = "1 / -1";
      empty.style.margin = "0";
      empty.textContent = "No campus food spots match \"" + rawQuery + "\". Try another keyword or clear search.";
      grid.appendChild(empty);
      return;
    }

    chosen.forEach(function (spot) {
      const card = document.createElement("a");
      card.className = "mini-food-card";
      card.href = "recommendation.html";

      const top = document.createElement("div");
      top.className = "mini-food-top";
      const doodle = document.createElement("span");
      doodle.className = "mini-food-doodle";
      doodle.innerHTML = foodDoodleSvg(spot.category);
      top.appendChild(doodle);

      if (safeToSpendToday > 0 && spot.minPrice <= safeToSpendToday) {
        const fit = document.createElement("span");
        fit.className = "mini-food-fit";
        fit.textContent = "Fits today";
        top.appendChild(fit);
      }

      const name = document.createElement("h3");
      name.textContent = spot.name;

      const price = document.createElement("p");
      price.className = "mini-food-price";
      price.textContent = formatRupiah(spot.minPrice) + " – " + formatRupiah(spot.maxPrice);

      const meta = document.createElement("p");
      meta.className = "mini-food-meta";
      meta.textContent = spot.category + " · " + spot.distance + " · " + spot.area;

      card.append(top, name, price, meta);
      grid.appendChild(card);
    });
  }

  function removeWishlistItemAt(index) {
    const target = state.wishlist[index];
    if (!target) return null;
    const updatedWishlist = state.wishlist.filter(function (_, idx) { return idx !== index; });
    if (!saveArray("wishlist", updatedWishlist)) return null;
    state.wishlist = updatedWishlist;
    renderWishlist();
    return target;
  }

  function renderWishlist() {
    const wishlistEl = document.getElementById("wishlist");
    wishlistEl.replaceChildren();

    if (state.wishlist.length === 0) {
      const emptyState = document.createElement("li");
      emptyState.className = "wishlist-empty";
      emptyState.textContent = "No wishlist goals yet. Add something you're saving for.";
      wishlistEl.appendChild(emptyState);
      return;
    }

    const savedTarget = financialSettings
      ? (Number(financialSettings.savingTarget) || 0) + (Number(financialSettings.rolloverSavings) || 0)
      : 0;
    state.wishlist.forEach(function (item, index) {
      const row = document.createElement("li");
      row.className = "wishlist-item";

      const top = document.createElement("div");
      top.className = "wishlist-item-top";
      const name = document.createElement("span");
      name.className = "wishlist-item-name";
      name.textContent = item.name;
      const price = document.createElement("span");
      price.className = "price";
      price.textContent = formatRupiah(item.amount);
      top.append(name, price);

      const pct = Math.min(100, Math.max(0, Math.round((savedTarget / item.amount) * 100)));
      const track = document.createElement("div");
      track.className = "wishlist-progress-track";
      track.setAttribute("aria-hidden", "true");
      const fill = document.createElement("div");
      fill.className = "wishlist-progress-fill" + (pct >= 100 ? " is-funded" : "");
      fill.style.width = pct + "%";
      track.appendChild(fill);

      const foot = document.createElement("div");
      foot.className = "wishlist-item-foot";

      const label = document.createElement("span");
      label.className = "wishlist-progress-label";
      label.textContent = pct >= 100
        ? "Savings target covers 100% of this goal"
        : pct + "% covered by your current savings target";

      const actions = document.createElement("div");
      actions.className = "wishlist-actions";

      const doneBtn = document.createElement("button");
      doneBtn.type = "button";
      doneBtn.className = "wishlist-done-btn";
      doneBtn.textContent = "Done";
      doneBtn.setAttribute("aria-label", "Mark " + item.name + " as bought");
      doneBtn.addEventListener("click", function () {
        const completed = removeWishlistItemAt(index);
        if (!completed) return;
        if (editingIndex !== null) {
          editingIndex = null;
          updateDateUI();
          renderDayTransactions();
        }
        buyFormEl.classList.add("is-mobile-expanded");
        itemNameInputEl.value = completed.name;
        priceInputEl.value = completed.amount.toLocaleString("id-ID");
        renderCategoryBudgetNote();
        renderSafeSpendCheck();
        buySubmitBtnEl.focus();
        showFeedback("Ready to log \"" + completed.name + "\" — choose a category and submit.", false);
      });

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "wishlist-delete-btn";
      deleteBtn.textContent = "Delete";
      deleteBtn.setAttribute("aria-label", "Delete " + item.name + " from wishlist");
      deleteBtn.addEventListener("click", function () {
        const snapshot = state.wishlist.slice();
        const removed = removeWishlistItemAt(index);
        if (!removed) return;
        if (window.GamadiemUI && typeof window.GamadiemUI.showUndoToast === "function") {
          window.GamadiemUI.showUndoToast("Removed \"" + removed.name + "\" from wishlist.", function () {
            if (saveArray("wishlist", snapshot)) {
              state.wishlist = snapshot;
              renderWishlist();
              showFeedback("Restored \"" + removed.name + "\".", false);
            }
          });
        } else {
          showFeedback("Removed \"" + removed.name + "\" from wishlist.", false);
        }
      });

      actions.append(doneBtn, deleteBtn);
      foot.append(label, actions);
      row.append(top, track, foot);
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
        remainingDays: 1,
        cycleStartKey: "",
        cycleEndKey: ""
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

  function renderCategoryBudgetNote() {
    let noteEl = document.getElementById("categoryBudgetNote");
    if (!noteEl) {
      const catFieldset = buyFormEl ? buyFormEl.querySelector(".category-field") : null;
      if (!catFieldset) return;
      noteEl = document.createElement("p");
      noteEl.id = "categoryBudgetNote";
      noteEl.className = "category-budget-note hidden";
      noteEl.setAttribute("role", "status");
      noteEl.setAttribute("aria-live", "polite");
      catFieldset.appendChild(noteEl);
    }

    const activeBtn = buyFormEl ? buyFormEl.querySelector(".cat.active") : null;
    const categoryCanonical = activeBtn
      ? (activeBtn.getAttribute("data-category-value") || activeBtn.textContent.trim())
      : "";
    const categoryDisplay = activeBtn ? activeBtn.textContent.trim() : "";
    const budgetKey = typeof window.GamadiemFinance.categoryKeyFromLabel === "function"
      ? window.GamadiemFinance.categoryKeyFromLabel(categoryCanonical)
      : categoryCanonical.toLowerCase();
    const budgets = financialSettings && financialSettings.budgets ? financialSettings.budgets : null;
    const categoryBudget = budgets && Number.isSafeInteger(budgets[budgetKey]) ? budgets[budgetKey] : 0;

    if (!financialSettings || !categoryCanonical || categoryBudget <= 0 || typeof window.GamadiemFinance.getCurrentCycleWindow !== "function") {
      noteEl.classList.add("hidden");
      noteEl.classList.remove("is-over");
      noteEl.textContent = "";
      return;
    }

    const cycleWindow = window.GamadiemFinance.getCurrentCycleWindow(
      financialSettings,
      parseLocalDateKey(selectedDateKey)
    );
    const effectiveHistory = editingIndex !== null && state.history[editingIndex]
      ? state.history.filter(function (_, index) { return index !== editingIndex; })
      : state.history;

    let spentInCategory = 0;
    effectiveHistory.forEach(function (tx) {
      if (!tx || tx.type === "income" || !Number.isSafeInteger(tx.amount) || tx.amount <= 0) return;
      const txCatKey = typeof window.GamadiemFinance.categoryKeyFromLabel === "function"
        ? window.GamadiemFinance.categoryKeyFromLabel(tx.category)
        : (tx.category || "").trim().toLowerCase();
      if (txCatKey !== budgetKey) return;
      const txKey = getTransactionDateKey(tx);
      if (txKey >= cycleWindow.cycleStartKey && txKey <= cycleWindow.cycleEndKey) {
        spentInCategory += tx.amount;
      }
    });

    const remaining = categoryBudget - spentInCategory;
    noteEl.classList.remove("hidden");
    noteEl.classList.toggle("is-over", remaining < 0);
    noteEl.textContent = remaining >= 0
      ? categoryDisplay + " budget: " + formatRupiah(remaining) + " remaining of " + formatRupiah(categoryBudget) + " this cycle"
      : categoryDisplay + " budget: over by " + formatRupiah(Math.abs(remaining)) + " (" + formatRupiah(spentInCategory) + " of " + formatRupiah(categoryBudget) + " spent this cycle)";
  }

  function renderCategoryMeters() {
    const sectionEl = document.getElementById("categoryMetersSection");
    const gridEl = document.getElementById("categoryMetersGrid");
    if (!sectionEl || !gridEl || !financialSettings || typeof window.GamadiemFinance.calculateCategorySpending !== "function") {
      return;
    }
    const items = window.GamadiemFinance.calculateCategorySpending(
      financialSettings,
      state.history,
      parseLocalDateKey(selectedDateKey)
    ).filter(function (item) { return item.budget > 0; });

    if (items.length === 0) {
      sectionEl.classList.add("hidden");
      gridEl.replaceChildren();
      return;
    }

    sectionEl.classList.remove("hidden");
    gridEl.replaceChildren();
    items.forEach(function (item) {
      const card = document.createElement("div");
      card.className = "cat-meter-card";

      const top = document.createElement("div");
      top.className = "cat-meter-top";
      const name = document.createElement("span");
      name.className = "cat-meter-name";
      name.textContent = dashCatLabel(item.label);

      const badge = document.createElement("span");
      const statusClass = item.status === "over" ? "is-over" : (item.status === "warn" ? "is-warn" : "is-safe");
      badge.className = "cat-meter-badge " + statusClass;
      badge.textContent = item.status === "over"
        ? "▲ Over"
        : (item.status === "warn" ? "! " + item.pct + "%" : "✓ " + item.pct + "%");
      top.append(name, badge);

      const track = document.createElement("div");
      track.className = "cat-meter-track";
      track.setAttribute("aria-hidden", "true");
      const fill = document.createElement("div");
      fill.className = "cat-meter-fill " + statusClass;
      fill.style.width = Math.min(100, Math.max(0, item.pct)) + "%";
      track.appendChild(fill);

      const meta = document.createElement("div");
      meta.className = "cat-meter-meta";
      const leftText = document.createElement("span");
      leftText.textContent = item.remaining >= 0
        ? formatRupiah(item.remaining) + " left"
        : "Over " + formatRupiah(Math.abs(item.remaining));
      const totalText = document.createElement("span");
      totalText.textContent = "/ " + formatRupiah(item.budget);
      meta.append(leftText, totalText);

      card.append(top, track, meta);
      gridEl.appendChild(card);
    });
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
          ? "You have Rp 0 Safe-to-Spend Today left."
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

    const remainingDaysEl = document.getElementById("remainingDaysDisplay");
    if (remainingDaysEl) {
      remainingDaysEl.textContent = balances.remainingDays + (balances.remainingDays === 1 ? " day left in cycle" : " days left in cycle");
    }

    const safeMeterFillEl = document.getElementById("safeMeterFill");
    const safeMeterCaptionEl = document.getElementById("safeMeterCaption");
    if (safeMeterFillEl) {
      const pctRemaining = balances.dailyBudget > 0
        ? Math.min(100, Math.max(0, Math.round((balances.safeToSpendToday / balances.dailyBudget) * 100)))
        : 0;
      safeMeterFillEl.style.width = (balances.isOverDailyLimit ? 100 : pctRemaining) + "%";
      if (safeMeterCaptionEl) {
        safeMeterCaptionEl.textContent = balances.isOverDailyLimit
          ? "Over today's daily allowance"
          : (balances.dailyBudget > 0 ? pctRemaining + "% of today's allowance left" : "Set your allowance in Settings");
      }
    }

    renderWishlist();
    renderCategoryMeters();
    renderDashboardLunch(balances.safeToSpendToday);
    renderCategoryBudgetNote();
    renderSafeSpendCheck();
    return balances;
  }

  const LAST_CYCLE_START_KEY = "gamadiem_last_cycle_start";
  const cycleRolloverBannerEl = document.getElementById("cycleRolloverBanner");
  const cycleRolloverTextEl = document.getElementById("cycleRolloverText");
  const dismissRolloverBannerBtn = document.getElementById("dismissRolloverBannerBtn");

  if (dismissRolloverBannerBtn && cycleRolloverBannerEl) {
    dismissRolloverBannerBtn.addEventListener("click", function () {
      cycleRolloverBannerEl.classList.add("hidden");
    });
  }

  function showRolloverBanner(sweptAmount) {
    if (!cycleRolloverBannerEl || !cycleRolloverTextEl) return;
    cycleRolloverTextEl.textContent = sweptAmount > 0
      ? formatRupiah(sweptAmount) + " unspent from your last cycle was added to your Virtual Piggy Bank. Update your allowance or budgets if anything changed."
      : "Your spendable balance has reset for the new cycle while past history stays saved. Update your allowance or budgets if anything changed.";
    cycleRolloverBannerEl.classList.remove("hidden");
  }

  function checkCycleRollover(balances) {
    if (!financialSettings || !balances || !balances.cycleStartKey) return;
    let sweptAmount = 0;
    let settledNow = false;

    if (typeof window.GamadiemFinance.settleCompletedCycle === "function") {
      try {
        const settleResult = window.GamadiemFinance.settleCompletedCycle(financialSettings, state.history, new Date());
        if (settleResult && settleResult.settings) {
          financialSettings = settleResult.settings;
        }
        if (settleResult && settleResult.settled) {
          settledNow = true;
          sweptAmount = settleResult.sweptAmount || 0;
          balances = renderBalances();
        }
      } catch (err) {
        console.error("Could not settle completed budget cycle.", err);
      }
    }

    try {
      const previousCycleStart = localStorage.getItem(LAST_CYCLE_START_KEY);
      if (!previousCycleStart && !settledNow) {
        localStorage.setItem(LAST_CYCLE_START_KEY, balances.cycleStartKey);
        return;
      }
      if (settledNow || (previousCycleStart && balances.cycleStartKey > previousCycleStart)) {
        localStorage.setItem(LAST_CYCLE_START_KEY, balances.cycleStartKey);
        showRolloverBanner(sweptAmount);
        if (financialSettings.sheetsWebhookUrl && typeof window.GamadiemFinance.syncCycleToSheets === "function") {
          window.GamadiemFinance.syncCycleToSheets(financialSettings, state.history, {
            mode: "previous",
            sweptAmount: sweptAmount,
            auto: true
          }).catch(function (err) {
            console.error("Automatic Google Sheets cycle sync failed:", err);
          });
        }
        showFeedback(
          sweptAmount > 0
            ? "New budget cycle started — " + formatRupiah(sweptAmount) + " leftover moved to Virtual Piggy Bank."
            : "New budget cycle started — your spendable balance has reset while past history stays saved.",
          false
        );
      } else if (balances.cycleStartKey !== previousCycleStart) {
        localStorage.setItem(LAST_CYCLE_START_KEY, balances.cycleStartKey);
      }
    } catch (err) {
      console.error("Could not track active budget cycle start.", err);
    }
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
      buyFormTitleEl.textContent = dashT("dash.buyTitle", "What did you buy today?");
      buySubmitBtnEl.textContent = dashT("dash.submitBuy", "Add to purchase history");
    }
    cancelEditBtnEl.classList.toggle("hidden", editingIndex === null);
  }

  function setActiveCategory(categoryName) {
    let matched = false;
    catButtons.forEach(function (button) {
      const canonical = button.getAttribute("data-category-value") || button.textContent.trim();
      const isMatch = canonical === categoryName || button.textContent.trim() === categoryName;
      if (isMatch) matched = true;
      button.classList.toggle("active", isMatch);
      button.setAttribute("aria-pressed", String(isMatch));
    });
    if (!matched && catButtons.length > 0) {
      catButtons[0].classList.add("active");
      catButtons[0].setAttribute("aria-pressed", "true");
    }
    renderCategoryBudgetNote();
  }

  function resetBuyFormFields() {
    buyFormEl.reset();
    buyFormEl.classList.remove("is-mobile-expanded");
    catButtons.forEach(function (button, index) {
      const selected = index === 0;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    renderCategoryBudgetNote();
  }

  function cancelEdit(skipReset) {
    editingIndex = null;
    buyFormEl.classList.remove("is-mobile-expanded");
    if (!skipReset) resetBuyFormFields();
    updateDateUI();
    renderBalances();
    renderDayTransactions();
  }

  function startEditTransaction(index) {
    const tx = state.history[index];
    if (!tx) return;
    editingIndex = index;
    buyFormEl.classList.add("is-mobile-expanded");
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
    const prevHistory = state.history.slice();
    const prevSettings = financialSettings ? Object.assign({}, financialSettings) : null;
    const updatedHistory = state.history.filter(function (_, idx) { return idx !== index; });
    if (!saveArray("history", updatedHistory)) return;

    if (tx.type === "income" && financialSettings && Number(financialSettings.extraFunds) > 0) {
      try {
        const reducedExtra = Math.max(0, (Number(financialSettings.extraFunds) || 0) - tx.amount);
        financialSettings = window.GamadiemFinance.saveSettings(Object.assign({}, financialSettings, {
          extraFunds: reducedExtra
        }));
      } catch (e) {
        console.error("Could not adjust extraFunds on income delete:", e);
      }
    }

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

    if (window.GamadiemUI && typeof window.GamadiemUI.showUndoToast === "function") {
      window.GamadiemUI.showUndoToast("Deleted \"" + tx.name + "\".", function () {
        if (saveArray("history", prevHistory)) {
          state.history = prevHistory;
          if (tx.type === "income" && prevSettings) {
            try {
              financialSettings = window.GamadiemFinance.saveSettings(prevSettings);
            } catch (e) {
              // Ignore restore error
            }
          }
          updateDateUI();
          renderBalances();
          renderDayTransactions();
          showFeedback("Restored \"" + tx.name + "\".", false);
        }
      });
    } else {
      showFeedback("Deleted \"" + tx.name + "\".", false);
    }
  }

  function renderDayTransactions() {
    dayTxListEl.replaceChildren();
    const todayKey = localDateKey(new Date());
    const selectedDate = parseLocalDateKey(selectedDateKey);
    dayTxTitleEl.textContent = selectedDateKey === todayKey
      ? dashT("dash.todayPurchases", "Today's Purchases")
      : "Purchases on " + formatDisplayDate(selectedDate);

    const matching = [];
    let dayTotal = 0;
    state.history.forEach(function (tx, index) {
      if (getTransactionDateKey(tx) === selectedDateKey) {
        matching.push({ tx: tx, index: index });
        if (tx.type !== "income") {
          dayTotal += tx.amount;
        }
      }
    });

    const searchInputEl = document.getElementById("searchInput");
    const rawQuery = searchInputEl ? searchInputEl.value.trim() : "";
    const query = rawQuery.toLowerCase();
    const visibleEntries = query
      ? matching.filter(function (entry) {
        const tx = entry.tx;
        const haystack = (
          (tx.name || "") + " " +
          (tx.category || "Other") + " " +
          (tx.notes || "")
        ).toLowerCase();
        return haystack.includes(query);
      })
      : matching;

    const visibleTotal = query
      ? visibleEntries.reduce(function (sum, entry) {
        return entry.tx.type === "income" ? sum : sum + entry.tx.amount;
      }, 0)
      : dayTotal;
    dayTxTotalEl.textContent = formatRupiah(visibleTotal);

    if (visibleEntries.length === 0) {
      const empty = document.createElement("li");
      empty.className = "day-tx-empty";
      empty.textContent = query
        ? "No purchases on this date match \"" + rawQuery + "\"."
        : "No purchases logged for this date.";
      dayTxListEl.appendChild(empty);
      return;
    }

    visibleEntries.forEach(function (entry) {
      const tx = entry.tx;
      const isIncome = tx.type === "income";
      const row = document.createElement("li");
      row.className = "day-tx-item" +
        (editingIndex === entry.index ? " is-editing" : "") +
        (isIncome ? " is-income" : "");

      const info = document.createElement("div");
      info.className = "day-tx-info";
      const nameEl = document.createElement("span");
      nameEl.className = "day-tx-name";
      nameEl.textContent = tx.name;
      const metaEl = document.createElement("span");
      metaEl.className = "day-tx-meta";
      const catText = isIncome ? dashT("hist.income", "Income") : dashCatLabel(tx.category || "Other");
      metaEl.textContent = tx.notes ? catText + " · " + tx.notes : catText;
      info.append(nameEl, metaEl);

      const right = document.createElement("div");
      right.className = "day-tx-right";
      const amountEl = document.createElement("span");
      amountEl.className = "day-tx-amount" + (isIncome ? " is-income" : "");
      amountEl.textContent = (isIncome ? "+ " : "") + formatRupiah(tx.amount);

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "day-tx-delete-btn";
      deleteBtn.textContent = "×";
      deleteBtn.setAttribute("aria-label", "Delete " + tx.name);
      deleteBtn.addEventListener("click", function () {
        deleteTransaction(entry.index);
      });

      if (!isIncome) {
        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "day-tx-edit-btn";
        editBtn.textContent = "Edit";
        editBtn.setAttribute("aria-label", "Edit " + tx.name);
        editBtn.addEventListener("click", function () {
          startEditTransaction(entry.index);
        });
        right.append(amountEl, editBtn, deleteBtn);
      } else {
        right.append(amountEl, deleteBtn);
      }

      row.append(info, right);
      dayTxListEl.appendChild(row);
    });
  }

  function applySelectedDate(nextKey) {
    const todayKey = localDateKey(new Date());
    const resolvedKey = nextKey ? String(nextKey).trim() : todayKey;
    if (!isValidDateKey(resolvedKey) || resolvedKey > todayKey) {
      showFeedback("Please choose today or a past date.", true);
      datePickerInput.value = selectedDateKey;
      return;
    }
    if (resolvedKey === selectedDateKey) return;
    selectedDateKey = resolvedKey;
    if (editingIndex !== null) {
      editingIndex = null;
      resetBuyFormFields();
    }
    updateDateUI();
    renderBalances();
    renderDayTransactions();
  }

  function tryOpenNativeDatePicker() {
    if (typeof datePickerInput.showPicker === "function") {
      try {
        datePickerInput.showPicker();
        return;
      } catch (err) {
        // Native tap or focus handles opening when showPicker is restricted
      }
    }
    datePickerInput.focus();
  }

  datePickerBtn.addEventListener("click", tryOpenNativeDatePicker);

  datePickerInput.addEventListener("click", function () {
    if (window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      tryOpenNativeDatePicker();
    }
  });

  datePickerInput.addEventListener("change", function () {
    applySelectedDate(datePickerInput.value);
  });

  datePickerInput.addEventListener("blur", function () {
    if (datePickerInput.value && datePickerInput.value !== selectedDateKey) {
      applySelectedDate(datePickerInput.value);
    }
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

  const catButtons = buyFormEl.querySelectorAll(".cat");
  catButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      catButtons.forEach(function (categoryButton) {
        categoryButton.classList.remove("active");
        categoryButton.setAttribute("aria-pressed", "false");
      });
      button.classList.add("active");
      button.setAttribute("aria-pressed", "true");
      renderCategoryBudgetNote();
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
      showFeedback("Please enter a valid item name and amount.", true);
      return;
    }

    if (!financialSettings) {
      showFeedback("Financial settings unavailable. Please update Settings first.", true);
      return;
    }

    const balances = getCurrentBalances();
    if (amount > balances.spendableBalance) {
      showFeedback("This purchase exceeds your Spendable Balance.", true);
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

    const activeCatBtn = buyFormEl.querySelector(".cat.active");
    const canonicalCat = activeCatBtn
      ? (activeCatBtn.getAttribute("data-category-value") || activeCatBtn.textContent.trim())
      : "Food";

    const transaction = {
      id: existingTx && existingTx.id
        ? existingTx.id
        : Date.now() + "-" + Math.random().toString(36).slice(2, 8),
      name: name,
      amount: amount,
      category: canonicalCat,
      notes: document.getElementById("notes").value.trim(),
      date: selectedDateKey,
      createdAt: createdAt
    };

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
      showFeedback("Please enter a valid item name and target price.", true);
      return;
    }

    const updatedWishlist = state.wishlist.concat({ name: name, amount: amount });
    if (!saveArray("wishlist", updatedWishlist)) return;

    state.wishlist = updatedWishlist;
    renderWishlist();
    event.currentTarget.reset();
    showFeedback("Added \"" + name + "\" to wishlist.", false);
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
        showFeedback("Please enter a valid extra funds amount.", true);
        return;
      }

      const finance = window.GamadiemFinance;
      if (!finance || typeof finance.loadSettings !== "function" || typeof finance.saveSettings !== "function" || typeof finance.getCurrentCycleWindow !== "function") {
        showFeedback("Financial settings service is unavailable.", true);
        return;
      }

      const currentSettings = finance.loadSettings();
      if (!currentSettings) {
        showFeedback("Financial settings not found. Please update Settings first.", true);
        return;
      }

      const extraNoteEl = document.getElementById("extraFundsNote");
      const sourceNote = extraNoteEl ? extraNoteEl.value.trim() : "";

      const activeCycle = finance.getCurrentCycleWindow(currentSettings, new Date());
      const matchesActiveCycle = currentSettings.extraFundsCycleStart === activeCycle.cycleStartKey;
      const nextExtraFunds = (matchesActiveCycle ? (Number(currentSettings.extraFunds) || 0) : 0) + extraAmount;
      const nextSettings = Object.assign({}, currentSettings, {
        extraFunds: nextExtraFunds,
        extraFundsCycleStart: activeCycle.cycleStartKey
      });

      try {
        financialSettings = finance.saveSettings(nextSettings);
        const now = new Date();
        const incomeTx = {
          id: String(now.getTime()) + "-inc-" + Math.random().toString(36).slice(2, 7),
          type: "income",
          name: sourceNote || "Extra Funds Top-Up",
          amount: extraAmount,
          category: "Income",
          notes: sourceNote ? "Cycle top-up" : "Added to active cycle allowance",
          date: localDateKey(now),
          createdAt: now.toISOString()
        };
        const nextHistory = [incomeTx].concat(state.history);
        if (saveArray("history", nextHistory)) {
          state.history = nextHistory;
        }
      } catch (err) {
        console.error("Could not save extra funds to settings.", err);
        showFeedback("Could not save extra funds.", true);
        return;
      }

      addFundsFormEl.reset();
      renderBalances();
      renderDayTransactions();
      renderSafeSpendCheck();
      showFeedback("Added + " + formatRupiah(extraAmount) + " to Spendable Balance & History.", false);
    });
  }

  const searchInputEl = document.getElementById("searchInput");
  if (searchInputEl) {
    const handleDashboardSearch = function () {
      const balances = getCurrentBalances();
      renderDayTransactions();
      renderDashboardLunch(balances.safeToSpendToday);
    };
    searchInputEl.addEventListener("input", handleDashboardSearch);
    searchInputEl.addEventListener("search", handleDashboardSearch);
  }

  // Mobile 1-Tap Quick-Log Strip + Global Quick-Log Sheet Sync + URL Prefill
  document.querySelectorAll("[data-quick-log]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const parts = (btn.getAttribute("data-quick-log") || "").split("|");
      const category = parts[0] || "Food";
      const amount = Number(parts[1]) || 15000;
      const name = parts[2] || "Quick Expense";
      const balances = getCurrentBalances();
      if (!financialSettings || amount > balances.spendableBalance) {
        if (window.GamadiemUI && typeof window.GamadiemUI.openQuickLogSheet === "function") {
          window.GamadiemUI.openQuickLogSheet({ name: name, amount: amount, category: category });
        }
        return;
      }
      const now = new Date();
      const tx = {
        id: String(now.getTime()) + "-q-" + Math.random().toString(36).slice(2, 7),
        name: name,
        amount: amount,
        category: category,
        notes: "1-tap quick log",
        date: selectedDateKey,
        createdAt: now.toISOString()
      };
      const prevHistory = state.history.slice();
      const nextHistory = [tx].concat(state.history);
      if (!saveArray("history", nextHistory)) return;
      state.history = nextHistory;
      renderBalances();
      renderDayTransactions();
      if (window.GamadiemUI && typeof window.GamadiemUI.showUndoToast === "function") {
        window.GamadiemUI.showUndoToast("Logged \"" + name + "\" (" + formatRupiah(amount) + ").", function () {
          if (saveArray("history", prevHistory)) {
            state.history = prevHistory;
            renderBalances();
            renderDayTransactions();
          }
        });
      }
    });
  });

  const mobileOpenQlBtn = document.getElementById("mobileOpenQuickLogBtn");
  if (mobileOpenQlBtn) {
    mobileOpenQlBtn.addEventListener("click", function () {
      if (window.GamadiemUI && typeof window.GamadiemUI.openQuickLogSheet === "function") {
        window.GamadiemUI.openQuickLogSheet();
      }
    });
  }

  window.addEventListener("gamadiem-tx-added", function () {
    try {
      state.history = window.GamadiemFinance.readHistory();
      renderBalances();
      renderDayTransactions();
    } catch (e) {
      console.error("Could not refresh dashboard after quick-log:", e);
    }
  });

  window.addEventListener("gamadiem-lang-change", function () {
    updateDateUI();
    renderBalances();
    renderDayTransactions();
  });

  renderWishlist();
  updateDateUI();
  const initialBalances = renderBalances();
  checkCycleRollover(initialBalances);
  renderDayTransactions();

  // Support prefill query parameters (e.g. ?logItem=Bakmi+Johar&logPrice=18000&logCategory=Food)
  try {
    const params = new URLSearchParams(window.location.search);
    const logItem = params.get("logItem");
    if (logItem) {
      const logPrice = Number(params.get("logPrice")) || 0;
      const logCategory = params.get("logCategory") || "Food";
      buyFormEl.classList.add("is-mobile-expanded");
      itemNameInputEl.value = logItem;
      if (logPrice > 0) priceInputEl.value = logPrice.toLocaleString("id-ID");
      setActiveCategory(logCategory);
      renderSafeSpendCheck();
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  } catch (e) {
    // Ignore URL parse errors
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
      console.error("Failed to reload settings after RTDB sync:", err);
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
      console.error("Failed to reload history after RTDB sync:", err);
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
    const syncedBalances = renderBalances();
    if (selectedDateKey === localDateKey(new Date())) {
      checkCycleRollover(syncedBalances);
    }
    renderDayTransactions();
  }

  // Wrap saveArray so every wishlist change also syncs to RTDB
  const originalSaveArray = saveArray;
  saveArray = function (key, items) {
    const ok = originalSaveArray(key, items);
    if (ok && key === "wishlist") {
      // Explicit user save: bypass the startup guard.
      window.GamadiemFinance.syncAccountToRtdb(true);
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
