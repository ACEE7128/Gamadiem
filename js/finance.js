(function (global) {
  const SETTINGS_KEY = "gamadiem_userSettings";
  const USERS_KEY = "gamadiem_users";
  const ACTIVE_USER_KEY = "gamadiem_active_user";
  const HISTORY_KEY = "history";
  const CUSTOM_SPOTS_KEY = "gamadiem_custom_spots";

  const CATEGORY_DEFS = [
    { key: "food", label: "Food" },
    { key: "transport", label: "Transport" },
    { key: "groceries", label: "Groceries" },
    { key: "social", label: "Social" },
    { key: "bills", label: "Bills & Data" },
    { key: "academic", label: "Academic" }
  ];

  function categoryKeyFromLabel(label) {
    const clean = String(label || "").trim().toLowerCase();
    if (clean === "food" || clean === "makan") return "food";
    if (clean === "transport" || clean === "transportasi") return "transport";
    if (clean === "groceries" || clean === "belanja") return "groceries";
    if (clean === "social" || clean === "sosial") return "social";
    if (clean === "bills" || clean === "bills & data" || clean === "tagihan & kuota") return "bills";
    if (clean === "academic" || clean === "academic & other" || clean === "kuliah & lainnya" || clean === "other") return "academic";
    return "food";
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

  function normalizeBudgets(value) {
    const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const keys = ["food", "transport", "groceries", "social", "bills", "academic"];
    const budgets = {};
    for (let i = 0; i < keys.length; i += 1) {
      const key = keys[i];
      const rawValue = key === "groceries" && source.groceries === undefined
        ? source.laundry
        : source[key];
      const amount = rawValue === undefined ? 0 : Number(rawValue);
      if (!Number.isSafeInteger(amount) || amount < 0) return null;
      budgets[key] = amount;
    }
    return budgets;
  }

  function normalizeMonthlySnapshots(raw) {
    const out = {};
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    Object.keys(raw).forEach(function (monthKey) {
      if (/^\d{4}-\d{2}$/.test(monthKey)) {
        const val = Number(raw[monthKey]);
        if (Number.isSafeInteger(val) && val >= 0) out[monthKey] = val;
      }
    });
    return out;
  }

  function normalizeSettings(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;

    const name = typeof value.name === "string"
      ? value.name.trim()
      : typeof value.user === "string" ? value.user.trim() : "";
    const allowanceValue = value.totalAllowance === undefined ? value.allowance : value.totalAllowance;
    const savingsValue = value.savingTarget === undefined ? value.savingsTarget : value.savingTarget;
    const cycleValue = value.cycleDurationDays === undefined
      ? value.daysLeft === undefined ? 30 : value.daysLeft
      : value.cycleDurationDays;
    const totalAllowance = Number(allowanceValue);
    const rentPrice = value.rentPrice === undefined ? 0 : Number(value.rentPrice);
    const electricity = value.electricity === undefined ? 0 : Number(value.electricity);
    const cycleDurationDays = Number(cycleValue);
    const savingTarget = savingsValue === undefined ? 0 : Number(savingsValue);
    const cycleStartDate = value.cycleStartDate === undefined
      ? localDateKey(new Date())
      : value.cycleStartDate;
    const cycleMode = value.cycleMode === "monthly" ? "monthly" : "fixed";
    const extraFunds = value.extraFunds === undefined ? 0 : Number(value.extraFunds);
    const extraFundsCycleStart =
      typeof value.extraFundsCycleStart === "string" && isValidDateKey(value.extraFundsCycleStart)
        ? value.extraFundsCycleStart
        : "";
    const rolloverSavings = value.rolloverSavings === undefined ? 0 : Number(value.rolloverSavings);
    const lastSettledCycleStart =
      typeof value.lastSettledCycleStart === "string" && isValidDateKey(value.lastSettledCycleStart)
        ? value.lastSettledCycleStart
        : "";
    const roleLabel = typeof value.roleLabel === "string" && value.roleLabel.trim()
      ? value.roleLabel.trim().slice(0, 40)
      : "UGM Student";
    const sheetsWebhookUrl = typeof value.sheetsWebhookUrl === "string" && isValidSheetsWebhookUrl(value.sheetsWebhookUrl)
      ? value.sheetsWebhookUrl.trim()
      : "";
    const monthlySnapshots = normalizeMonthlySnapshots(value.monthlySnapshots);
    const currentMonthKey = localDateKey(new Date()).slice(0, 7);
    if (Number.isSafeInteger(totalAllowance) && totalAllowance > 0) {
      monthlySnapshots[currentMonthKey] = totalAllowance;
    }
    const budgets = normalizeBudgets(value.budgets);

    if (!name ||
      !Number.isSafeInteger(totalAllowance) || totalAllowance <= 0 ||
      !Number.isSafeInteger(rentPrice) || rentPrice < 0 ||
      !Number.isSafeInteger(electricity) || electricity < 0 ||
      !Number.isSafeInteger(cycleDurationDays) || cycleDurationDays < 1 || cycleDurationDays > 365 ||
      !Number.isSafeInteger(savingTarget) || savingTarget < 0 ||
      !Number.isSafeInteger(extraFunds) || extraFunds < 0 ||
      !Number.isSafeInteger(rolloverSavings) || rolloverSavings < 0 ||
      !isValidDateKey(cycleStartDate) ||
      !budgets) {
      return null;
    }

    return {
      name: name,
      totalAllowance: totalAllowance,
      rentPrice: rentPrice,
      electricity: electricity,
      cycleDurationDays: cycleDurationDays,
      cycleMode: cycleMode,
      savingTarget: savingTarget,
      cycleStartDate: cycleStartDate,
      extraFunds: extraFunds,
      extraFundsCycleStart: extraFundsCycleStart,
      rolloverSavings: rolloverSavings,
      lastSettledCycleStart: lastSettledCycleStart,
      roleLabel: roleLabel,
      sheetsWebhookUrl: sheetsWebhookUrl,
      monthlySnapshots: monthlySnapshots,
      budgets: budgets
    };
  }

  function readUsers() {
    const serialized = localStorage.getItem(USERS_KEY);
    if (serialized === null) return {};
    const users = JSON.parse(serialized);
    if (!users || typeof users !== "object" || Array.isArray(users)) {
      throw new TypeError("Stored Gamadiem accounts must be an object.");
    }
    return users;
  }

  function readSettings() {
    const serialized = localStorage.getItem(SETTINGS_KEY);
    if (serialized === null) return null;
    const settings = normalizeSettings(JSON.parse(serialized));
    if (!settings) throw new TypeError("Stored Gamadiem financial settings are invalid.");
    return settings;
  }

  function settingsFromAccount(account) {
    if (!account || typeof account !== "object") return null;
    const source = account.userSettings && typeof account.userSettings === "object"
      ? account.userSettings
      : {
        name: account.user,
        totalAllowance: account.allowance,
        rentPrice: account.rentPrice,
        electricity: account.electricity,
        cycleDurationDays: account.cycleDurationDays === undefined ? account.daysLeft : account.cycleDurationDays,
        cycleMode: account.cycleMode,
        savingTarget: account.savingsTarget,
        cycleStartDate: account.cycleStartDate,
        extraFunds: account.extraFunds,
        extraFundsCycleStart: account.extraFundsCycleStart,
        rolloverSavings: account.rolloverSavings,
        lastSettledCycleStart: account.lastSettledCycleStart,
        budgets: account.budgets
      };
    return normalizeSettings(source);
  }

  function loadSettings() {
    const savedSettings = readSettings();
    if (savedSettings) return savedSettings;

    const email = localStorage.getItem(ACTIVE_USER_KEY);
    if (!email) return null;
    const users = readUsers();
    const settings = settingsFromAccount(users[email]);
    if (!settings) return null;
    // Local-only: a startup read must not force an RTDB write before the first pull.
    return persistSettingsLocal(settings);
  }

  function normalizeRtdbList(raw) {
    if (!raw || typeof raw !== "object") return [];
    const items = Array.isArray(raw)
      ? raw
      : Object.keys(raw)
        .sort(function (a, b) {
          const na = Number(a);
          const nb = Number(b);
          if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
          return a.localeCompare(b);
        })
        .map(function (key) {
          return raw[key];
        });
    return items
      .filter(function (item) {
        return item !== null && item !== undefined;
      })
      .map(function (item) {
        // Legacy entries may store amount as a string; validators would silently drop them.
        return typeof item.amount === "string"
          ? Object.assign({}, item, { amount: Number(item.amount) || 0 })
          : item;
      });
  }

  function persistSettingsLocal(settings) {
    const email = localStorage.getItem(ACTIVE_USER_KEY);
    if (!email) throw new Error("No active Gamadiem account was found.");

    const users = readUsers();
    const account = users[email];
    if (!account || typeof account !== "object") {
      throw new Error("The active Gamadiem account could not be found.");
    }

    users[email] = Object.assign({}, account, {
      user: settings.name,
      allowance: settings.totalAllowance,
      rentPrice: settings.rentPrice,
      electricity: settings.electricity,
      savingsTarget: settings.savingTarget,
      cycleDurationDays: settings.cycleDurationDays,
      cycleMode: settings.cycleMode,
      daysLeft: settings.cycleDurationDays,
      cycleStartDate: settings.cycleStartDate,
      extraFunds: settings.extraFunds,
      extraFundsCycleStart: settings.extraFundsCycleStart,
      rolloverSavings: settings.rolloverSavings,
      lastSettledCycleStart: settings.lastSettledCycleStart,
      budgets: settings.budgets,
      userSettings: settings
    });
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return settings;
  }

  function saveSettings(value) {
    const settings = normalizeSettings(value);
    if (!settings) throw new TypeError("Financial settings are invalid.");
    return persistSettingsLocal(settings);
  }

  function readHistory() {
    const serialized = localStorage.getItem(HISTORY_KEY);
    if (serialized === null) return [];
    const parsed = JSON.parse(serialized);
    if (!Array.isArray(parsed)) throw new TypeError("Stored purchase history must be an array.");

    const history = parsed.filter(function (item) {
      return item !== null &&
        typeof item === "object" &&
        typeof item.name === "string" &&
        item.name.trim().length > 0 &&
        Number.isSafeInteger(item.amount) &&
        item.amount > 0;
    });
    if (history.length !== parsed.length) {
      console.error("Invalid purchase history entries were skipped while calculating balances.");
    }
    return history;
  }

  function persistHistoryLocal(history) {
    const email = localStorage.getItem(ACTIVE_USER_KEY);
    if (!email) throw new Error("No active Gamadiem account was found.");

    const users = readUsers();
    const account = users[email];
    if (!account || typeof account !== "object") {
      throw new Error("The active Gamadiem account could not be found.");
    }

    users[email] = Object.assign({}, account, { history: history });
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  }

  function saveHistory(history) {
    if (!Array.isArray(history)) throw new TypeError("Purchase history must be an array.");
    persistHistoryLocal(history);
  }

  function initializeSession(email, settings, history) {
    localStorage.setItem(ACTIVE_USER_KEY, email);
    const normalizedSettings = normalizeSettings(settings);
    if (!normalizedSettings) throw new TypeError("Financial settings are invalid.");
    if (!Array.isArray(history)) throw new TypeError("Purchase history must be an array.");
    persistSettingsLocal(normalizedSettings);
    persistHistoryLocal(history);
    localStorage.setItem("gamadiem_isLoggedIn", "true");
  }

  function clearSession() {
    localStorage.removeItem("gamadiem_isLoggedIn");
    localStorage.removeItem(ACTIVE_USER_KEY);
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(HISTORY_KEY);
    localStorage.removeItem("wishlist");
    localStorage.removeItem(CUSTOM_SPOTS_KEY);
    localStorage.removeItem("gamadiem_last_cycle_start");
  }

  function isValidCustomSpot(spot) {
    return spot !== null &&
      typeof spot === "object" &&
      typeof spot.name === "string" &&
      spot.name.trim().length > 0 &&
      Number.isSafeInteger(Number(spot.minPrice)) &&
      Number(spot.minPrice) >= 0 &&
      Number.isSafeInteger(Number(spot.maxPrice)) &&
      Number(spot.maxPrice) >= Number(spot.minPrice);
  }

  function readCustomSpots() {
    try {
      const raw = localStorage.getItem(CUSTOM_SPOTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.filter(isValidCustomSpot);
      }
      const activeEmail = localStorage.getItem(ACTIVE_USER_KEY);
      if (activeEmail) {
        const users = readUsers();
        if (users[activeEmail] && Array.isArray(users[activeEmail].customSpots)) {
          const fallback = users[activeEmail].customSpots.filter(isValidCustomSpot);
          localStorage.setItem(CUSTOM_SPOTS_KEY, JSON.stringify(fallback));
          return fallback;
        }
      }
    } catch (e) {
      // Ignore parse/storage errors
    }
    return [];
  }

  function persistCustomSpotsLocal(spots) {
    const clean = Array.isArray(spots) ? spots.filter(isValidCustomSpot) : [];
    localStorage.setItem(CUSTOM_SPOTS_KEY, JSON.stringify(clean));
    const email = localStorage.getItem(ACTIVE_USER_KEY);
    if (email) {
      try {
        const users = readUsers();
        if (users[email] && typeof users[email] === "object") {
          users[email] = Object.assign({}, users[email], { customSpots: clean });
          localStorage.setItem(USERS_KEY, JSON.stringify(users));
        }
      } catch (e) {
        // Ignore storage errors
      }
    }
    return clean;
  }

  function addCalendarMonths(year, monthIndex, anchorDay, monthsToAdd) {
    const totalMonths = year * 12 + monthIndex + monthsToAdd;
    const targetYear = Math.floor(totalMonths / 12);
    const targetMonth = ((totalMonths % 12) + 12) % 12;
    const daysInTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
    return new Date(targetYear, targetMonth, Math.min(anchorDay, daysInTargetMonth));
  }

  function utcDayDiff(fromDate, toDate) {
    const a = Date.UTC(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    const b = Date.UTC(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
    return Math.floor((b - a) / 86400000);
  }

  function getCurrentCycleWindow(settings, now) {
    if (!settings || !isValidDateKey(settings.cycleStartDate)) {
      throw new TypeError("Valid financial settings with cycleStartDate are required.");
    }
    const referenceNow = now || new Date();
    const refDate = new Date(referenceNow.getFullYear(), referenceNow.getMonth(), referenceNow.getDate());
    const startParts = settings.cycleStartDate.split("-").map(Number);
    const anchorDate = new Date(startParts[0], startParts[1] - 1, startParts[2]);
    const elapsedDays = utcDayDiff(anchorDate, refDate);

    if (settings.cycleMode === "monthly") {
      let cycleIndex = 0;
      if (elapsedDays >= 0) {
        let approxMonths = (refDate.getFullYear() - startParts[0]) * 12 + (refDate.getMonth() - (startParts[1] - 1));
        if (approxMonths < 0) approxMonths = 0;
        let candidate = addCalendarMonths(startParts[0], startParts[1] - 1, startParts[2], approxMonths);
        while (utcDayDiff(candidate, refDate) < 0 && approxMonths > 0) {
          approxMonths -= 1;
          candidate = addCalendarMonths(startParts[0], startParts[1] - 1, startParts[2], approxMonths);
        }
        while (utcDayDiff(addCalendarMonths(startParts[0], startParts[1] - 1, startParts[2], approxMonths + 1), refDate) >= 0) {
          approxMonths += 1;
        }
        cycleIndex = approxMonths;
      }

      const activeStart = addCalendarMonths(startParts[0], startParts[1] - 1, startParts[2], cycleIndex);
      const nextStart = addCalendarMonths(startParts[0], startParts[1] - 1, startParts[2], cycleIndex + 1);
      const activeEnd = new Date(nextStart.getFullYear(), nextStart.getMonth(), nextStart.getDate() - 1);
      const cycleLength = utcDayDiff(activeStart, nextStart);
      const remainingDays = elapsedDays >= 0 ? Math.max(1, utcDayDiff(refDate, activeEnd) + 1) : cycleLength;

      let prevCycleStartKey = "";
      let prevCycleEndKey = "";
      if (cycleIndex > 0) {
        const prevStart = addCalendarMonths(startParts[0], startParts[1] - 1, startParts[2], cycleIndex - 1);
        const prevEnd = new Date(activeStart.getFullYear(), activeStart.getMonth(), activeStart.getDate() - 1);
        prevCycleStartKey = localDateKey(prevStart);
        prevCycleEndKey = localDateKey(prevEnd);
      }

      return {
        cycleStartKey: localDateKey(activeStart),
        cycleEndKey: localDateKey(activeEnd),
        remainingDays: remainingDays,
        cycleIndex: cycleIndex,
        prevCycleStartKey: prevCycleStartKey,
        prevCycleEndKey: prevCycleEndKey
      };
    }

    const duration = Math.max(1, Number(settings.cycleDurationDays) || 30);
    const cycleIndex = elapsedDays >= 0 ? Math.floor(elapsedDays / duration) : 0;

    const activeStart = new Date(startParts[0], startParts[1] - 1, startParts[2] + cycleIndex * duration);
    const activeEnd = new Date(activeStart.getFullYear(), activeStart.getMonth(), activeStart.getDate() + duration - 1);
    const offsetInCycle = elapsedDays >= 0 ? elapsedDays - cycleIndex * duration : 0;
    const remainingDays = duration - offsetInCycle;

    let prevCycleStartKey = "";
    let prevCycleEndKey = "";
    if (cycleIndex > 0) {
      const prevStart = new Date(startParts[0], startParts[1] - 1, startParts[2] + (cycleIndex - 1) * duration);
      const prevEnd = new Date(activeStart.getFullYear(), activeStart.getMonth(), activeStart.getDate() - 1);
      prevCycleStartKey = localDateKey(prevStart);
      prevCycleEndKey = localDateKey(prevEnd);
    }

    return {
      cycleStartKey: localDateKey(activeStart),
      cycleEndKey: localDateKey(activeEnd),
      remainingDays: remainingDays,
      cycleIndex: cycleIndex,
      prevCycleStartKey: prevCycleStartKey,
      prevCycleEndKey: prevCycleEndKey
    };
  }

  function sumSpentInRange(history, startKey, endKey) {
    let total = 0;
    history.forEach(function (transaction) {
      if (!transaction || transaction.type === "income" || !Number.isSafeInteger(transaction.amount) || transaction.amount <= 0) return;
      const txKey = getTransactionDateKey(transaction);
      if (txKey >= startKey && txKey <= endKey) {
        total += transaction.amount;
      }
    });
    return total;
  }

  function settleCompletedCycle(settings, history, now) {
    if (!settings || !Array.isArray(history)) {
      return { settled: false, sweptAmount: 0, settings: settings };
    }
    const referenceNow = now || new Date();
    const cycleWindow = getCurrentCycleWindow(settings, referenceNow);

    if (!settings.lastSettledCycleStart) {
      const initialized = saveSettings(Object.assign({}, settings, {
        lastSettledCycleStart: cycleWindow.cycleStartKey
      }));
      return { settled: false, sweptAmount: 0, settings: initialized };
    }

    if (cycleWindow.cycleStartKey <= settings.lastSettledCycleStart) {
      return { settled: false, sweptAmount: 0, settings: settings };
    }

    let sweptAmount = 0;
    if (cycleWindow.prevCycleStartKey && cycleWindow.prevCycleEndKey) {
      const prevSpent = sumSpentInRange(history, cycleWindow.prevCycleStartKey, cycleWindow.prevCycleEndKey);
      const prevExtra =
        Number.isSafeInteger(settings.extraFunds) &&
          settings.extraFunds > 0 &&
          settings.extraFundsCycleStart === cycleWindow.prevCycleStartKey
          ? settings.extraFunds
          : 0;
      const prevNetAllowance =
        settings.totalAllowance +
        prevExtra -
        settings.rentPrice -
        settings.electricity -
        settings.savingTarget;
      sweptAmount = Math.max(0, prevNetAllowance - prevSpent);
    }

    const updated = saveSettings(Object.assign({}, settings, {
      rolloverSavings: (Number(settings.rolloverSavings) || 0) + sweptAmount,
      lastSettledCycleStart: cycleWindow.cycleStartKey
    }));
    return {
      settled: true,
      sweptAmount: sweptAmount,
      settings: updated,
      cycleStartKey: cycleWindow.cycleStartKey
    };
  }

  function startNewCycleToday(settings, history, now) {
    if (!settings || !Array.isArray(history)) {
      throw new TypeError("Settings and history are required to start a new cycle.");
    }
    const referenceNow = now || new Date();
    const todayKey = localDateKey(referenceNow);
    const currentBalances = calculateBalances(settings, history, referenceNow);
    const sweptAmount = Math.max(0, currentBalances.spendableBalance);
    const updated = saveSettings(Object.assign({}, settings, {
      cycleStartDate: todayKey,
      extraFunds: 0,
      extraFundsCycleStart: "",
      rolloverSavings: (Number(settings.rolloverSavings) || 0) + sweptAmount,
      lastSettledCycleStart: todayKey
    }));
    return {
      sweptAmount: sweptAmount,
      settings: updated
    };
  }

  function remainingCycleDays(settings, now) {
    return getCurrentCycleWindow(settings, now).remainingDays;
  }

  function getTransactionDateKey(transaction) {
    if (!transaction || typeof transaction !== "object") return "";
    if (typeof transaction.date === "string" && isValidDateKey(transaction.date)) {
      return transaction.date;
    }
    const timestamp = transaction.createdAt || transaction.timestamp;
    if (typeof timestamp === "string") {
      const parsed = new Date(timestamp);
      if (!Number.isNaN(parsed.getTime())) {
        return localDateKey(parsed);
      }
    }
    return "";
  }

  function calculateBalances(settings, history, now) {
    if (!settings) throw new TypeError("Financial settings are required to calculate balances.");
    if (!Array.isArray(history)) throw new TypeError("Purchase history must be an array.");
    const referenceNow = now || new Date();
    const todayKey = localDateKey(referenceNow);
    const cycleWindow = getCurrentCycleWindow(settings, referenceNow);

    let totalSpent = 0;
    let spentToday = 0;

    history.forEach(function (transaction) {
      if (!transaction || transaction.type === "income" || !Number.isSafeInteger(transaction.amount) || transaction.amount <= 0) {
        return;
      }
      const txDateKey = getTransactionDateKey(transaction);
      if (txDateKey >= cycleWindow.cycleStartKey && txDateKey <= cycleWindow.cycleEndKey) {
        totalSpent += transaction.amount;
      }
      if (txDateKey === todayKey) {
        spentToday += transaction.amount;
      }
    });

    const remaining = cycleWindow.remainingDays;
    const activeExtraFunds =
      Number.isSafeInteger(settings.extraFunds) &&
        settings.extraFunds > 0 &&
        settings.extraFundsCycleStart === cycleWindow.cycleStartKey
        ? settings.extraFunds
        : 0;
    const baseNetAllowance =
      settings.totalAllowance +
      activeExtraFunds -
      settings.rentPrice -
      settings.electricity -
      settings.savingTarget;

    const spendableBalance = Math.max(0, baseNetAllowance - totalSpent);
    const spentBeforeToday = Math.max(0, totalSpent - spentToday);
    const spendableBeforeToday = Math.max(0, baseNetAllowance - spentBeforeToday);
    const dailyBudget = spendableBeforeToday === 0 ? 0 : Math.floor(spendableBeforeToday / remaining);
    const safeToSpendToday = Math.max(0, dailyBudget - spentToday);
    const overDailyBy = Math.max(0, spentToday - dailyBudget);

    return {
      totalSpent: totalSpent,
      spentToday: spentToday,
      remainingDays: remaining,
      spendableBalance: spendableBalance,
      piggyBank: settings.savingTarget + (Number(settings.rolloverSavings) || 0),
      rolloverSavings: Number(settings.rolloverSavings) || 0,
      dailyBudget: dailyBudget,
      safeToSpendToday: safeToSpendToday,
      overDailyBy: overDailyBy,
      isOverDailyLimit: overDailyBy > 0,
      cycleStartKey: cycleWindow.cycleStartKey,
      cycleEndKey: cycleWindow.cycleEndKey
    };
  }

  function formatCurrency(amount) {
    return "Rp " + Number(amount || 0).toLocaleString("id-ID");
  }

  function parseMoneyInput(value) {
    const digits = String(value).replace(/\D/g, "");
    const amount = digits ? Number(digits) : NaN;
    return Number.isSafeInteger(amount) ? amount : NaN;
  }

  function attachThousandsFormatter(input) {
    input.addEventListener("input", function () {
      const rawValue = input.value;
      const cursor = input.selectionStart === null ? rawValue.length : input.selectionStart;
      const digitsBeforeCursor = rawValue.slice(0, cursor).replace(/\D/g, "").length;
      const digits = rawValue.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
      const formattedValue = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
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

  function calculateCategorySpending(settings, history, now) {
    if (!settings || !Array.isArray(history)) return [];
    const cycleWindow = getCurrentCycleWindow(settings, now || new Date());
    const budgets = settings.budgets || {};
    const spentMap = { food: 0, transport: 0, groceries: 0, social: 0, bills: 0, academic: 0 };

    history.forEach(function (tx) {
      if (!tx || tx.type === "income" || !Number.isSafeInteger(tx.amount) || tx.amount <= 0) return;
      const txKey = getTransactionDateKey(tx);
      if (txKey >= cycleWindow.cycleStartKey && txKey <= cycleWindow.cycleEndKey) {
        const key = categoryKeyFromLabel(tx.category);
        spentMap[key] = (spentMap[key] || 0) + tx.amount;
      }
    });

    return CATEGORY_DEFS.map(function (def) {
      const budget = Number(budgets[def.key]) || 0;
      const spent = spentMap[def.key] || 0;
      const remaining = budget - spent;
      const pct = budget > 0 ? Math.round((spent / budget) * 100) : 0;
      const status = budget <= 0 ? "unset" : (remaining < 0 ? "over" : (pct >= 80 ? "warn" : "safe"));
      return {
        key: def.key,
        label: def.label,
        budget: budget,
        spent: spent,
        remaining: remaining,
        pct: pct,
        status: status
      };
    });
  }

  function renderUserIdentity(settings) {
    const savedSettings = settings || loadSettings();
    if (!savedSettings) return;
    document.querySelectorAll("[data-user-name]").forEach(function (element) {
      element.textContent = savedSettings.name;
    });
    document.querySelectorAll("[data-user-initial]").forEach(function (element) {
      element.textContent = savedSettings.name.charAt(0).toUpperCase();
    });
    document.querySelectorAll("[data-user-role]").forEach(function (element) {
      element.textContent = savedSettings.roleLabel || "UGM Student";
    });
  }

  global.GamadiemFinance = {
    CATEGORY_DEFS: CATEGORY_DEFS,
    attachThousandsFormatter: attachThousandsFormatter,
    calculateBalances: calculateBalances,
    calculateCategorySpending: calculateCategorySpending,
    categoryKeyFromLabel: categoryKeyFromLabel,
    clearSession: clearSession,
    formatCurrency: formatCurrency,
    getCurrentCycleWindow: getCurrentCycleWindow,
    initializeSession: initializeSession,
    loadSettings: loadSettings,
    localDateKey: localDateKey,
    normalizeRtdbList: normalizeRtdbList,
    normalizeSettings: normalizeSettings,
    parseMoneyInput: parseMoneyInput,
    readCustomSpots: readCustomSpots,
    readHistory: readHistory,
    renderUserIdentity: renderUserIdentity,
    saveCustomSpots: function (spots) {
      const clean = persistCustomSpotsLocal(spots);
      syncAccountToRtdb(true);
      return clean;
    },
    saveHistory: saveHistory,
    saveSettings: saveSettings,
    settleCompletedCycle: settleCompletedCycle,
    settingsFromAccount: settingsFromAccount,
    startNewCycleToday: startNewCycleToday
  };

  try {
    renderUserIdentity(loadSettings());
  } catch (error) {
    console.error("Could not load Gamadiem user settings.", error);
  }
  function sanitizeUserKey(emailOrId) {
    return String(emailOrId || "guest").replace(/[.#$[\]/]/g, "_");
  }

  function onFirebaseReady(callback) {
    if (typeof callback !== "function") return;
    if (global.gamadiemFirebase) {
      callback(global.gamadiemFirebase);
      return;
    }
    global.addEventListener("gamadiem-firebase-ready", function () {
      callback(global.gamadiemFirebase);
    }, { once: true });
  }

  function reportRtdbError(fb, err) {
    const message = err && err.message ? err.message : String(err || "");
    const isPermissionDenied = /permission_denied|permission denied/i.test(message);
    fb.status = isPermissionDenied ? "permission-denied" : "error";
    fb.lastError = message;
    global.dispatchEvent(new CustomEvent("gamadiem-firebase-status", {
      detail: {
        connected: Boolean(fb.connected),
        status: fb.status,
        error: message
      }
    }));
  }

  function getFirebaseConnectionState() {
    const fb = global.gamadiemFirebase;
    if (!fb) {
      return {
        configured: false,
        connected: false,
        status: "loading",
        label: "Checking Firebase..."
      };
    }
    if (!fb.isConfigured) {
      return {
        configured: false,
        connected: false,
        status: "not-configured",
        label: "Not configured (missing databaseURL in js/firebase-config.js)"
      };
    }
    if (fb.status === "permission-denied") {
      return {
        configured: true,
        connected: Boolean(fb.connected),
        status: "permission-denied",
        label: "Connected to " + fb.databaseURL + ", but Firebase RTDB Rules returned PERMISSION_DENIED"
      };
    }
    if (fb.connected) {
      return {
        configured: true,
        connected: true,
        status: "connected",
        label: "Connected to " + fb.databaseURL
      };
    }
    return {
      configured: true,
      connected: false,
      status: fb.status || "offline",
      label: fb.status === "error"
        ? "Firebase error: " + (fb.lastError || "connection failed")
        : "Connecting to " + fb.databaseURL + "..."
    };
  }

  let hasPulledInitialRtdb = false;

  function readWishlistLocal() {
    try {
      const serialized = localStorage.getItem("wishlist");
      if (!serialized) return [];
      return normalizeRtdbList(JSON.parse(serialized));
    } catch (e) {
      return [];
    }
  }

  function syncAccountToRtdb(forceWrite) {
    if (!forceWrite && !hasPulledInitialRtdb) {
      return Promise.resolve(false);
    }

    const fb = global.gamadiemFirebase;
    if (!fb || !fb.isConfigured || !fb.db || !fb.ref || !fb.set) {
      return Promise.resolve(false);
    }

    const activeEmail = localStorage.getItem(ACTIVE_USER_KEY);
    if (!activeEmail) return Promise.resolve(false);

    const userKey = sanitizeUserKey(activeEmail);
    let users = {};
    try {
      users = readUsers();
    } catch (e) {
      users = {};
    }

    let settings = null;
    let history = [];
    const wishlist = readWishlistLocal();
    const customSpots = readCustomSpots();
    try {
      settings = readSettings();
      // RTDB rules validate newData.child('amount').isNumber().
      history = readHistory().map(function (item) {
        return Object.assign({}, item, { amount: Number(item.amount) || 0 });
      });
    } catch (e) {
      // Writing here would replace remote data with empty history.
      console.error("Local Gamadiem data is unreadable; skipping RTDB sync.", e);
      return Promise.resolve(false);
    }

    const account = Object.assign({}, users[activeEmail] || {}, {
      history: history,
      wishlist: wishlist,
      customSpots: customSpots
    });
    if (settings) {
      Object.assign(account, {
        user: settings.name,
        allowance: settings.totalAllowance,
        rentPrice: settings.rentPrice,
        electricity: settings.electricity,
        savingsTarget: settings.savingTarget,
        cycleDurationDays: settings.cycleDurationDays,
        cycleMode: settings.cycleMode,
        daysLeft: settings.cycleDurationDays,
        cycleStartDate: settings.cycleStartDate,
        extraFunds: settings.extraFunds,
        extraFundsCycleStart: settings.extraFundsCycleStart,
        rolloverSavings: settings.rolloverSavings,
        lastSettledCycleStart: settings.lastSettledCycleStart,
        budgets: settings.budgets,
        userSettings: settings
      });
    }

    if (users[activeEmail] || settings || history.length > 0) {
      users[activeEmail] = account;
      try {
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
      } catch (e) {
        // Ignore storage quota errors
      }
    }

    const writeMethod = typeof fb.update === "function" ? fb.update : fb.set;
    return writeMethod(fb.ref(fb.db, "gamadiemUsers/" + userKey), {
      email: activeEmail,
      account: account,
      settings: settings,
      history: history,
      wishlist: wishlist,
      customSpots: customSpots,
      updatedAt: Date.now()
    }).then(function () {
      if (fb.status === "permission-denied") {
        fb.status = fb.connected ? "connected" : "offline";
      }
      return true;
    }).catch(function (err) {
      console.error("Failed to sync to Realtime Database:", err);
      reportRtdbError(fb, err);
      return false;
    });
  }

  function syncRecoveredAccountToRtdb(email, account) {
    const fb = global.gamadiemFirebase;
    if (!fb || !fb.isConfigured || !fb.db || !fb.ref || (!fb.update && !fb.set) || !email || !account) {
      return Promise.resolve(false);
    }
    const userKey = sanitizeUserKey(email);
    const writeMethod = typeof fb.update === "function" ? fb.update : fb.set;
    const payload = {
      email: email,
      account: account,
      updatedAt: Date.now()
    };
    if (account.userSettings) {
      payload.settings = account.userSettings;
    }
    return writeMethod(fb.ref(fb.db, "gamadiemUsers/" + userKey), payload)
      .then(function () {
        return true;
      })
      .catch(function (err) {
        console.error("Failed to sync recovered account to Realtime Database:", err);
        reportRtdbError(fb, err);
        return false;
      });
  }

  function fetchUserFromRtdb(email) {
    const fb = global.gamadiemFirebase;
    if (!fb || !fb.isConfigured || !fb.db || !fb.ref || !fb.get || !email) {
      return Promise.resolve(null);
    }
    const userKey = sanitizeUserKey(email);
    return fb.get(fb.ref(fb.db, "gamadiemUsers/" + userKey))
      .then(function (snapshot) {
        return snapshot.exists() ? snapshot.val() : null;
      })
      .catch(function (err) {
        console.error("Failed to fetch account from Realtime Database:", err);
        reportRtdbError(fb, err);
        return null;
      });
  }

  let activeRtdbListenerKey = null;

  function listenUserFromRtdb(onSynced) {
    const fb = global.gamadiemFirebase;
    if (!fb || !fb.isConfigured || !fb.db || !fb.ref || !fb.onValue) return;

    const activeEmail = localStorage.getItem(ACTIVE_USER_KEY);
    if (!activeEmail) return;

    const userKey = sanitizeUserKey(activeEmail);
    if (activeRtdbListenerKey === userKey && typeof onSynced !== "function") return;
    if (activeRtdbListenerKey !== userKey) {
      hasPulledInitialRtdb = false;
    }
    activeRtdbListenerKey = userKey;

    fb.onValue(fb.ref(fb.db, "gamadiemUsers/" + userKey), function (snapshot) {
      hasPulledInitialRtdb = true;
      const remote = snapshot.val();
      if (!remote) {
        syncAccountToRtdb(true);
        return;
      }

      let users = {};
      try {
        users = readUsers();
      } catch (e) {
        users = {};
      }
      let updatedAccount = Object.assign({}, users[activeEmail] || {}, remote.account || {});

      if (remote.settings) {
        const normalized = normalizeSettings(remote.settings);
        if (normalized) {
          localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalized));
          Object.assign(updatedAccount, {
            user: normalized.name,
            allowance: normalized.totalAllowance,
            rentPrice: normalized.rentPrice,
            electricity: normalized.electricity,
            savingsTarget: normalized.savingTarget,
            cycleDurationDays: normalized.cycleDurationDays,
            cycleMode: normalized.cycleMode,
            daysLeft: normalized.cycleDurationDays,
            cycleStartDate: normalized.cycleStartDate,
            extraFunds: normalized.extraFunds,
            extraFundsCycleStart: normalized.extraFundsCycleStart,
            rolloverSavings: normalized.rolloverSavings,
            lastSettledCycleStart: normalized.lastSettledCycleStart,
            budgets: normalized.budgets,
            userSettings: normalized
          });
        }
      }

      const rawHistory = remote.history !== undefined
        ? remote.history
        : (remote.account && remote.account.history !== undefined ? remote.account.history : undefined);
      if (rawHistory !== undefined || remote.updatedAt !== undefined) {
        const normalizedHistory = normalizeRtdbList(rawHistory);
        localStorage.setItem(HISTORY_KEY, JSON.stringify(normalizedHistory));
        updatedAccount.history = normalizedHistory;
      }

      const rawWishlist = remote.wishlist !== undefined
        ? remote.wishlist
        : (remote.account && remote.account.wishlist !== undefined ? remote.account.wishlist : undefined);
      if (rawWishlist !== undefined || remote.updatedAt !== undefined) {
        const normalizedWishlist = normalizeRtdbList(rawWishlist);
        localStorage.setItem("wishlist", JSON.stringify(normalizedWishlist));
        updatedAccount.wishlist = normalizedWishlist;
      }

      const rawCustomSpots = remote.customSpots !== undefined
        ? remote.customSpots
        : (remote.account && remote.account.customSpots !== undefined ? remote.account.customSpots : undefined);
      if (rawCustomSpots !== undefined) {
        const normalizedSpots = normalizeRtdbList(rawCustomSpots).filter(isValidCustomSpot);
        localStorage.setItem(CUSTOM_SPOTS_KEY, JSON.stringify(normalizedSpots));
        updatedAccount.customSpots = normalizedSpots;
      }

      if (Object.keys(updatedAccount).length > 0) {
        users[activeEmail] = updatedAccount;
        try {
          localStorage.setItem(USERS_KEY, JSON.stringify(users));
        } catch (e) {
          // Ignore storage quota errors
        }
      }

      if (typeof onSynced === "function") {
        onSynced(remote);
      }
    }, function (err) {
      console.error("Failed to listen to Realtime Database:", err);
      reportRtdbError(fb, err);
    });
  }

  // Wrap saveSettings & saveHistory so changes automatically sync to RTDB
  const originalSaveSettings = saveSettings;
  saveSettings = function (value) {
    const result = originalSaveSettings(value);
    syncAccountToRtdb(true);
    return result;
  };

  const originalSaveHistory = saveHistory;
  saveHistory = function (history) {
    originalSaveHistory(history);
    syncAccountToRtdb(true);
  };

  function isValidSheetsWebhookUrl(url) {
    if (typeof url !== "string") return false;
    const trimmed = url.trim();
    if (!trimmed) return false;
    return /^https:\/\/script\.(google|googleusercontent)\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec(\?.*)?$/i.test(trimmed);
  }

  function buildCycleSheetsPayload(settings, history, options) {
    const opts = options && typeof options === "object" ? options : {};
    const now = opts.now instanceof Date ? opts.now : new Date();
    const activeWindow = getCurrentCycleWindow(settings, now);
    let targetWindow = activeWindow;

    if (opts.mode === "previous") {
      const parts = activeWindow.cycleStartKey.split("-").map(Number);
      const prevEndDate = new Date(parts[0], parts[1] - 1, parts[2] - 1);
      targetWindow = getCurrentCycleWindow(settings, prevEndDate);
    }

    const list = Array.isArray(history) ? history : [];
    const cycleTxs = [];
    const spentByCategory = {};
    CATEGORY_DEFS.forEach(function (def) {
      spentByCategory[def.key] = 0;
    });

    let totalSpent = 0;
    let cycleIncomeExtra = 0;
    for (let i = 0; i < list.length; i += 1) {
      const tx = list[i];
      if (!tx || typeof tx !== "object") continue;
      const key = getTransactionDateKey(tx);
      if (!key || key < targetWindow.cycleStartKey || key > targetWindow.cycleEndKey) continue;
      const amount = Number(tx.amount);
      if (!Number.isFinite(amount) || amount <= 0) continue;

      cycleTxs.push({
        date: key,
        type: tx.type === "income" ? "income" : "expense",
        name: String(tx.name || ""),
        category: tx.type === "income" ? "Income" : String(tx.category || "Food"),
        amount: Math.round(amount),
        notes: String(tx.notes || "")
      });

      if (tx.type === "income") {
        cycleIncomeExtra += Math.round(amount);
      } else {
        totalSpent += Math.round(amount);
        const catKey = categoryKeyFromLabel(tx.category);
        spentByCategory[catKey] = (spentByCategory[catKey] || 0) + Math.round(amount);
      }
    }

    const extraFunds = opts.mode === "previous"
      ? (settings.extraFundsCycleStart === targetWindow.cycleStartKey ? (Number(settings.extraFunds) || 0) : cycleIncomeExtra)
      : (settings.extraFundsCycleStart === targetWindow.cycleStartKey ? (Number(settings.extraFunds) || 0) : 0);

    const netAllowance = settings.totalAllowance - settings.rentPrice - settings.electricity - settings.savingTarget + extraFunds;
    const remainingBalance = typeof opts.sweptAmount === "number"
      ? opts.sweptAmount
      : Math.max(0, netAllowance - totalSpent);

    const budgets = settings.budgets || {};
    const categories = CATEGORY_DEFS.map(function (def) {
      return {
        key: def.key,
        label: def.label,
        budget: Number(budgets[def.key]) || 0,
        spent: spentByCategory[def.key] || 0
      };
    });

    return {
      accountName: settings.name || "Student",
      cycleStartKey: targetWindow.cycleStartKey,
      cycleEndKey: targetWindow.cycleEndKey,
      totalAllowance: settings.totalAllowance,
      rentPrice: settings.rentPrice,
      electricity: settings.electricity,
      savingTarget: settings.savingTarget,
      extraFunds: extraFunds,
      totalSpent: totalSpent,
      remainingBalance: remainingBalance,
      categories: categories,
      transactions: cycleTxs,
      syncedAt: new Date().toISOString()
    };
  }

  function syncCycleToSheets(settings, history, options) {
    const opts = options && typeof options === "object" ? options : {};
    const url = settings && typeof settings.sheetsWebhookUrl === "string" ? settings.sheetsWebhookUrl.trim() : "";
    if (!isValidSheetsWebhookUrl(url)) {
      return Promise.resolve({ sent: false, reason: "missing_url" });
    }

    const payload = buildCycleSheetsPayload(settings, history, opts);
    const LAST_SHEETS_KEY = "gamadiem_last_sheets_cycle";
    if (opts.auto) {
      try {
        if (localStorage.getItem(LAST_SHEETS_KEY) === payload.cycleStartKey) {
          return Promise.resolve({ sent: false, reason: "already_synced" });
        }
      } catch (e) {
        // Ignore storage errors
      }
    }

    // text/plain avoids CORS preflight while still letting us read Apps Script's JSON { ok: true/false } response.
    return fetch(url, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    }).then(function (response) {
      return response.text().then(function (text) {
        let parsed = null;
        try {
          parsed = JSON.parse(text);
        } catch (e) {
          parsed = null;
        }
        if (!response.ok || !parsed || parsed.ok !== true) {
          const msg = parsed && parsed.error
            ? parsed.error
            : "Apps Script did not return OK. Check that Deploy -> Who has access is set to 'Anyone'.";
          return { sent: false, error: msg, payload: payload };
        }
        if (opts.auto) {
          try {
            localStorage.setItem(LAST_SHEETS_KEY, payload.cycleStartKey);
          } catch (e) {
            // Ignore storage errors
          }
        }
        return { sent: true, payload: payload };
      });
    });
  }

  global.GamadiemFinance.saveSettings = saveSettings;
  global.GamadiemFinance.saveHistory = saveHistory;
  global.GamadiemFinance.isValidSheetsWebhookUrl = isValidSheetsWebhookUrl;
  global.GamadiemFinance.syncCycleToSheets = syncCycleToSheets;
  global.GamadiemFinance.syncAccountToRtdb = syncAccountToRtdb;
  global.GamadiemFinance.syncRecoveredAccountToRtdb = syncRecoveredAccountToRtdb;
  global.GamadiemFinance.listenUserFromRtdb = listenUserFromRtdb;
  global.GamadiemFinance.fetchUserFromRtdb = fetchUserFromRtdb;
  global.GamadiemFinance.onFirebaseReady = onFirebaseReady;
  global.GamadiemFinance.getFirebaseConnectionState = getFirebaseConnectionState;

  onFirebaseReady(function () {
    let loggedIn = false;
    try {
      loggedIn = localStorage.getItem("gamadiem_isLoggedIn") === "true";
    } catch (e) {
      loggedIn = false;
    }
    if (!loggedIn) return;
    listenUserFromRtdb(function () {
      try {
        renderUserIdentity(loadSettings());
      } catch (e) {
        // Ignore if not logged in yet
      }
    });
  });
})(window);
