(function (global) {
  var LANG_KEY = "gamadiem_lang";

  var DICT = {
    en: {
      // Navigation & Topbar
      "nav.home": "Home",
      "nav.history": "History",
      "nav.food": "Food",
      "nav.settings": "Settings",
      "nav.quickLog": "Quick log expense",
      "topbar.greetingPrefix": "Hi, ",
      "topbar.subtitle": "Today's calm check-in on your UGM budget",
      "topbar.accountBudgets": "Account & Budgets",
      "topbar.categoryBudgets": "Category Budgets",
      "topbar.darkMode": "Dark mode",
      "topbar.lightMode": "Light mode",
      "topbar.logout": "Log out",
      "search.dashboard": "Search spending or food...",
      "search.history": "Search transactions...",
      "search.food": "Search UGM or favorite spots...",
      "search.settings": "Search settings...",

      // Categories
      "cat.All": "All",
      "cat.Food": "Food",
      "cat.Transport": "Transport",
      "cat.Groceries": "Groceries",
      "cat.Social": "Social",
      "cat.Bills": "Bills & Data",
      "cat.Academic": "Academic",

      // Auth (index.html)
      "auth.signInTab": "Sign In",
      "auth.signUpTab": "Sign Up",
      "auth.welcomeBack": "Welcome Back!",
      "auth.startSaving": "Start Saving!",
      "auth.accountRecovery": "Account Recovery",
      "auth.loginTitle": "Login",
      "auth.signUpTitle": "Sign Up",
      "auth.resetTitle": "Reset Password",
      "auth.sub": "A calm little planner for daily student budgets around UGM — open to everyone.",
      "auth.emailLabel": "Username or Email",
      "auth.emailPlaceholder": "Enter username or email",
      "auth.passwordLabel": "Password",
      "auth.passwordPlaceholder": "Enter password",
      "auth.signInBtn": "Sign In",
      "auth.demoBtn": "Try Instant Demo (No Sign-Up)",
      "auth.forgotBtn": "Forgot password?",
      "auth.noAccount": "Don't have an account?",
      "auth.hasAccount": "Already have an account?",
      "auth.step1Pill": "1. Account",
      "auth.step2Pill": "2. Allowance & Rent",
      "auth.nextStepBtn": "Continue to Budget Plan →",
      "auth.backStepBtn": "← Back",
      "auth.nicknameLabel": "Nickname",
      "auth.roleLabel": "Profile Role",
      "auth.roleUgm": "UGM Student",
      "auth.roleStudent": "University Student",
      "auth.rolePersonal": "Personal Planner",
      "auth.allowanceLabel": "Monthly Allowance (Rp)",
      "auth.fixedBillsLabel": "Fixed Rent & Electricity (Rp)",
      "auth.savingsLabel": "Savings Target (Rp)",
      "auth.cycleStartLabel": "Cycle Start Date (Payday)",
      "auth.cycleScheduleLabel": "Cycle Schedule",
      "auth.cycleMonthly": "Monthly",
      "auth.cycle7d": "7 Days",
      "auth.cycle14d": "14 Days",
      "auth.cycle30d": "30 Days",
      "auth.livePreview": "Live Preview",
      "auth.dailySafeLimit": "Daily Safe Limit",
      "auth.spendableBalance": "Spendable Balance",
      "auth.piggyBank": "Virtual Piggy Bank",
      "auth.createAccountBtn": "Create Account",
      "auth.heroHeadline": "Spend thoughtfully, eat well on campus.",
      "auth.heroCopy": "Keep rent, savings, and lunch money clearly separated—without spreadsheets.",
      "auth.feat1Title": "Safe-to-Spend Engine",
      "auth.feat1Desc": "Rent, electricity & savings are set aside upfront from day one",
      "auth.feat2Title": "6 Category Budgets & CSV Export",
      "auth.feat2Desc": "Track Food, Transport, Bills, Academic & export statements",
      "auth.feat3Title": "UGM Lunch Guide + Custom Favorites",
      "auth.feat3Desc": "Filter meals fitting today's limit & save your own favorite spots",

      // Dashboard
      "dash.backToday": "Back to Today",
      "dash.categoryBudgetsBtn": "Category Budgets",
      "dash.safeTitle": "Safe to spend today",
      "dash.resetsTomorrow": "Resets tomorrow",
      "dash.spendableTitle": "Spendable Balance",
      "dash.afterFixed": "After fixed costs",
      "dash.spendableNote": "Allowance minus rent, electricity, savings & spent",
      "dash.savingsTitle": "Savings Target",
      "dash.savingsNote": "Set aside safely in your virtual piggy bank",
      "dash.catMetersTitle": "Category Budget Health",
      "dash.catMetersManage": "Configure 6 categories →",
      "dash.quickStripTitle": "1-Tap Quick Log",
      "dash.quickFood15": "-15k Food",
      "dash.quickMeal25": "-25k Meal",
      "dash.quickRide12": "-12k Ride",
      "dash.quickCustom": "+ Custom Log",
      "dash.buyTitle": "What did you buy today?",
      "dash.buySub": "Quick note to keep today's limit honest.",
      "dash.itemName": "Item name",
      "dash.itemPlaceholder": "e.g., Mie Ayam",
      "dash.priceLabel": "Price (Rp)",
      "dash.categoryLegend": "Category",
      "dash.notesLabel": "Notes (optional)",
      "dash.notesPlaceholder": "e.g., Kantin FMIPA with friends",
      "dash.submitBuy": "Add to purchase history",
      "dash.cancelEdit": "Cancel Edit",
      "dash.extraFundsTitle": "Add Extra Funds",
      "dash.topUpTag": "Top-up",
      "dash.extraNotePlaceholder": "Source note (optional, e.g. Mid-month top-up)",
      "dash.addBtn": "+ Add",
      "dash.wishlistTitle": "Wishlist progress",
      "dash.goalsTag": "Goals",
      "dash.wishlistNamePlaceholder": "e.g., New headphones",
      "dash.wishlistAdd": "Add",
      "dash.todayPurchases": "Today's Purchases",
      "dash.nearbyUgm": "Nearby UGM",
      "dash.lunchTitle": "A little lunch break",
      "dash.lunchSeeAll": "See all spots & map",

      // History
      "hist.eyebrow": "Ledger & trends",
      "hist.title": "Purchase History",
      "hist.sub": "Compare your monthly cashflow and look back over every expense & top-up.",
      "hist.exportCsv": "↓ Export CSV",
      "hist.thisMonth": "This Month",
      "hist.lastMonth": "Last Month",
      "hist.cashflowTitle": "Monthly Cashflow",
      "hist.income": "Income",
      "hist.expense": "Expense",
      "hist.spentThisMonth": "Spent this month",
      "hist.totalSpent": "Total Spent",
      "hist.allRecorded": "All recorded purchases",
      "hist.extraThisMonth": "Extra Funds (Month)",
      "hist.loggedTopUps": "Logged top-ups",
      "hist.average": "Average",
      "hist.perPurchase": "Per purchase",
      "hist.byCategory": "This month by category",
      "hist.byWeek": "This month by week",
      "hist.typeAll": "All",
      "hist.typeExpense": "Expenses",
      "hist.typeIncome": "Income (+Rp)",
      "hist.statement": "Statement",

      // Food Guide
      "food.eyebrow": "UGM Campus Guide & Favorites",
      "food.title": "A little lunch break",
      "food.sub": "Affordable, student-friendly food around UGM plus spots you save yourself.",
      "food.addSpotBtn": "+ Add Favorite Spot",
      "food.fitsTodayChip": "✓ Fits Today's Budget",
      "food.myFavoritesChip": "★ My Favorites",
      "food.allSpots": "All",
      "food.riceMeals": "Rice Meals",
      "food.noodles": "Noodles",
      "food.snacks": "Snacks",
      "food.drinks": "Drinks",
      "food.mapHeading": "MAP · UGM AREA & FAVORITES",
      "food.openMaps": "Open in Google Maps",
      "food.mapHint": "Select a food spot to view it on the map.",
      "food.logMealBtn": "+ Log Meal",
      "food.fitsTodayBadge": "✓ Fits today",
      "food.myFavBadge": "★ Favorite",
      "food.modalTitle": "Add Favorite Food Spot",
      "food.spotNameLabel": "Spot / Restaurant Name",
      "food.spotCategoryLabel": "Category",
      "food.spotMinLabel": "Min Price (Rp)",
      "food.spotMaxLabel": "Max Price (Rp)",
      "food.spotAreaLabel": "Area / Walking Distance",
      "food.spotLocationLabel": "Google Maps Address or Coordinates",
      "food.saveSpotBtn": "Save Favorite Spot",

      // Settings
      "set.eyebrow": "Preferences & Budgets",
      "set.title": "Settings",
      "set.sub": "Manage your allowance cycle, savings goal, and 6 category allocations.",
      "set.accountTitle": "Account & Budget Preferences",
      "set.openBudgetsBtn": "Configure 6 Category Budgets →",
      "set.nameLabel": "Display Name",
      "set.roleLabel": "Profile Role",
      "set.cycleStartLabel": "Cycle Start Date (Payday)",
      "set.cycleModeLabel": "Cycle Schedule",
      "set.cycleDurationLabel": "Cycle Duration (Days)",
      "set.totalAllowanceLabel": "Total Allowance (Rp)",
      "set.savingTargetLabel": "Savings Target (Rp)",
      "set.saveChanges": "Save Changes",
      "set.startNewCycle": "Start New Cycle Today",
      "set.appearanceTitle": "Appearance & Language",
      "set.appearanceSub": "Switch between Warm Porcelain & Obsidian themes, or English & Bahasa Indonesia.",
      "set.passwordTitle": "Change Password",
      "set.passwordSub": "Update the password for your active Gamadiem account.",
      "set.updatePasswordBtn": "Update Password",
      "set.backToSettings": "← Back to Settings",
      "set.catBudgetsTitle": "6 Category Budgets",
      "set.billsBudgetLabel": "Bills & Mobile Data Budget (Rp)",
      "set.academicBudgetLabel": "Academic & Other Budget (Rp)",
      "set.saveBudgetsBtn": "Save Category Budgets",

      // Quick Log & Undo
      "ql.eyebrow": "QUICK LOG EXPENSE",
      "ql.title": "What did you buy?",
      "ql.saveBtn": "Save Expense",
      "undo.button": "Undo"
    },

    id: {
      // Navigation & Topbar
      "nav.home": "Beranda",
      "nav.history": "Riwayat",
      "nav.food": "Makan",
      "nav.settings": "Atur",
      "nav.quickLog": "Catat pengeluaran cepat",
      "topbar.greetingPrefix": "Halo, ",
      "topbar.subtitle": "Cek tenang jatah harianmu hari ini",
      "topbar.accountBudgets": "Akun & Budget",
      "topbar.categoryBudgets": "Budget Kategori",
      "topbar.darkMode": "Mode gelap",
      "topbar.lightMode": "Mode terang",
      "topbar.logout": "Keluar",
      "search.dashboard": "Cari belanja atau makan...",
      "search.history": "Cari transaksi...",
      "search.food": "Cari warung UGM atau favoritmu...",
      "search.settings": "Cari pengaturan...",

      // Categories
      "cat.All": "Semua",
      "cat.Food": "Makan",
      "cat.Transport": "Transport",
      "cat.Groceries": "Belanja",
      "cat.Social": "Sosial",
      "cat.Bills": "Tagihan & Kuota",
      "cat.Academic": "Kuliah & Lainnya",

      // Auth
      "auth.signInTab": "Masuk",
      "auth.signUpTab": "Daftar",
      "auth.welcomeBack": "Selamat Datang!",
      "auth.startSaving": "Mulai Menabung!",
      "auth.accountRecovery": "Pemulihan Akun",
      "auth.loginTitle": "Masuk",
      "auth.signUpTitle": "Daftar Akun",
      "auth.resetTitle": "Reset Sandi",
      "auth.sub": "Perencana tenang untuk jatah harian mahasiswa UGM — terbuka untuk siapa saja.",
      "auth.emailLabel": "Username atau Email",
      "auth.emailPlaceholder": "Masukkan username atau email",
      "auth.passwordLabel": "Kata Sandi",
      "auth.passwordPlaceholder": "Masukkan kata sandi",
      "auth.signInBtn": "Masuk",
      "auth.demoBtn": "Coba Demo Instan (Tanpa Daftar)",
      "auth.forgotBtn": "Lupa kata sandi?",
      "auth.noAccount": "Belum punya akun?",
      "auth.hasAccount": "Sudah punya akun?",
      "auth.step1Pill": "1. Akun",
      "auth.step2Pill": "2. Uang Saku & Kos",
      "auth.nextStepBtn": "Lanjut ke Rencana Budget →",
      "auth.backStepBtn": "← Kembali",
      "auth.nicknameLabel": "Nama Panggilan",
      "auth.roleLabel": "Status Profil",
      "auth.roleUgm": "Mahasiswa UGM",
      "auth.roleStudent": "Mahasiswa",
      "auth.rolePersonal": "Pengguna Umum",
      "auth.allowanceLabel": "Uang Saku / Pemasukan (Rp)",
      "auth.fixedBillsLabel": "Biaya Tetap Kos & Listrik (Rp)",
      "auth.savingsLabel": "Target Tabungan (Rp)",
      "auth.cycleStartLabel": "Tanggal Mulai Siklus (Gajian)",
      "auth.cycleScheduleLabel": "Jadwal Siklus",
      "auth.cycleMonthly": "Bulanan",
      "auth.cycle7d": "7 Hari",
      "auth.cycle14d": "14 Hari",
      "auth.cycle30d": "30 Hari",
      "auth.livePreview": " Simulasi Langsung",
      "auth.dailySafeLimit": "Batas Aman Harian",
      "auth.spendableBalance": "Saldo Bebas Pakai",
      "auth.piggyBank": "Celengan Virtual",
      "auth.createAccountBtn": "Buat Akun",
      "auth.heroHeadline": "Belanja bijak, makan enak di sekitar kampus.",
      "auth.heroCopy": "Pisahkan uang kos, tabungan, dan uang makan dengan jelas—tanpa spreadsheet.",
      "auth.feat1Title": "Mesin Safe-to-Spend",
      "auth.feat1Desc": "Uang kos, listrik & tabungan diamankan sejak hari pertama",
      "auth.feat2Title": "6 Budget Kategori & Export CSV",
      "auth.feat2Desc": "Pantau Makan, Transport, Kuota, Kuliah & unduh laporan",
      "auth.feat3Title": "Panduan Makan UGM + Favoritmu",
      "auth.feat3Desc": "Filter warung sesuai sisa jatah hari ini & simpan langgananmu",

      // Dashboard
      "dash.backToday": "Kembali ke Hari Ini",
      "dash.categoryBudgetsBtn": "Budget Kategori",
      "dash.safeTitle": "Aman dibelanjakan hari ini",
      "dash.resetsTomorrow": "Reset besok",
      "dash.spendableTitle": "Saldo Bebas Pakai",
      "dash.afterFixed": "Setelah biaya tetap",
      "dash.spendableNote": "Uang saku dikurangi kos, listrik, tabungan & terpakai",
      "dash.savingsTitle": "Target Tabungan",
      "dash.savingsNote": "Tersimpan aman di celengan virtualmu",
      "dash.catMetersTitle": "Sisa Budget per Kategori",
      "dash.catMetersManage": "Atur 6 kategori →",
      "dash.quickStripTitle": "Catat Cepat 1-Ketuk",
      "dash.quickFood15": "-15rb Makan",
      "dash.quickMeal25": "-25rb Makan",
      "dash.quickRide12": "-12rb Ojek",
      "dash.quickCustom": "+ Catat Detail",
      "dash.buyTitle": "Beli apa hari ini?",
      "dash.buySub": "Catatan singkat agar jatah hari ini tetap jujur.",
      "dash.itemName": "Nama barang / makanan",
      "dash.itemPlaceholder": "mis., Mie Ayam",
      "dash.priceLabel": "Harga (Rp)",
      "dash.categoryLegend": "Kategori",
      "dash.notesLabel": "Catatan (opsional)",
      "dash.notesPlaceholder": "mis., Kantin FMIPA bareng teman",
      "dash.submitBuy": "Tambahkan ke riwayat",
      "dash.cancelEdit": "Batal Edit",
      "dash.extraFundsTitle": "Tambah Dana Ekstra",
      "dash.topUpTag": "Top-up",
      "dash.extraNotePlaceholder": "Catatan sumber (opsional, mis. Kiriman tambahan)",
      "dash.addBtn": "+ Tambah",
      "dash.wishlistTitle": "Progres Wishlist",
      "dash.goalsTag": "Target",
      "dash.wishlistNamePlaceholder": "mis., Headphone baru",
      "dash.wishlistAdd": "Tambah",
      "dash.todayPurchases": "Belanja Hari Ini",
      "dash.nearbyUgm": "Sekitar UGM",
      "dash.lunchTitle": "Rehat makan siang",
      "dash.lunchSeeAll": "Lihat semua tempat & peta",

      // History
      "hist.eyebrow": "Mutasi & tren",
      "hist.title": "Riwayat Transaksi",
      "hist.sub": "Bandingkan arus kas bulanan dan cek setiap pengeluaran & dana ekstra.",
      "hist.exportCsv": "↓ Export CSV",
      "hist.thisMonth": "Bulan Ini",
      "hist.lastMonth": "Bulan Lalu",
      "hist.cashflowTitle": "Arus Kas Bulanan",
      "hist.income": "Pemasukan",
      "hist.expense": "Pengeluaran",
      "hist.spentThisMonth": "Terpakai bulan ini",
      "hist.totalSpent": "Total Pengeluaran",
      "hist.allRecorded": "Semua belanja tercatat",
      "hist.extraThisMonth": "Dana Ekstra (Bulan Ini)",
      "hist.loggedTopUps": "Top-up tercatat",
      "hist.average": "Rata-rata",
      "hist.perPurchase": "Per belanja",
      "hist.byCategory": "Bulan ini per kategori",
      "hist.byWeek": "Bulan ini per minggu",
      "hist.typeAll": "Semua",
      "hist.typeExpense": "Pengeluaran",
      "hist.typeIncome": "Pemasukan (+Rp)",
      "hist.statement": "Daftar Mutasi",

      // Food Guide
      "food.eyebrow": "Panduan Kampus UGM & Favoritku",
      "food.title": "Rehat makan siang",
      "food.sub": "Makanan ramah kantong sekitar UGM ditambah warung langganan pilihanmu.",
      "food.addSpotBtn": "+ Tambah Warung Favorit",
      "food.fitsTodayChip": "✓ Muat Budget Hari Ini",
      "food.myFavoritesChip": "★ Favoritku",
      "food.allSpots": "Semua",
      "food.riceMeals": "Nasi & Lauk",
      "food.noodles": "Mie & Bakso",
      "food.snacks": "Camilan",
      "food.drinks": "Minuman",
      "food.mapHeading": "PETA · AREA UGM & FAVORITKU",
      "food.openMaps": "Buka di Google Maps",
      "food.mapHint": "Pilih tempat makan untuk melihat lokasinya di peta.",
      "food.logMealBtn": "+ Catat Makan",
      "food.fitsTodayBadge": "✓ Muat hari ini",
      "food.myFavBadge": "★ Favorit",
      "food.modalTitle": "Tambah Tempat Makan Favorit",
      "food.spotNameLabel": "Nama Warung / Tempat Makan",
      "food.spotCategoryLabel": "Kategori",
      "food.spotMinLabel": "Harga Min (Rp)",
      "food.spotMaxLabel": "Harga Maks (Rp)",
      "food.spotAreaLabel": "Area / Jarak Jalan Kaki",
      "food.spotLocationLabel": "Alamat Google Maps atau Koordinat",
      "food.saveSpotBtn": "Simpan Tempat Favorit",

      // Settings
      "set.eyebrow": "Preferensi & Budget",
      "set.title": "Pengaturan",
      "set.sub": "Kelola siklus uang saku, target tabungan, dan alokasi 6 kategori.",
      "set.accountTitle": "Preferensi Akun & Siklus",
      "set.openBudgetsBtn": "Atur 6 Kategori Budget →",
      "set.nameLabel": "Nama Tampilan",
      "set.roleLabel": "Status Profil",
      "set.cycleStartLabel": "Tanggal Mulai Siklus (Gajian)",
      "set.cycleModeLabel": "Jadwal Siklus",
      "set.cycleDurationLabel": "Durasi Siklus (Hari)",
      "set.totalAllowanceLabel": "Total Uang Saku (Rp)",
      "set.savingTargetLabel": "Target Tabungan (Rp)",
      "set.saveChanges": "Simpan Perubahan",
      "set.startNewCycle": "Mulai Siklus Baru Hari Ini",
      "set.appearanceTitle": "Tampilan & Bahasa",
      "set.appearanceSub": "Ganti tema Warm Porcelain / Obsidian, atau bahasa Inggris / Indonesia.",
      "set.passwordTitle": "Ubah Kata Sandi",
      "set.passwordSub": "Perbarui kata sandi untuk akun Gamadiem aktifmu.",
      "set.updatePasswordBtn": "Perbarui Kata Sandi",
      "set.backToSettings": "← Kembali ke Pengaturan",
      "set.catBudgetsTitle": "Alokasi 6 Kategori Budget",
      "set.billsBudgetLabel": "Budget Tagihan & Kuota Internet (Rp)",
      "set.academicBudgetLabel": "Budget Kuliah & Lainnya (Rp)",
      "set.saveBudgetsBtn": "Simpan Budget Kategori",

      // Quick Log & Undo
      "ql.eyebrow": "CATAT PENGELUARAN CEPAT",
      "ql.title": "Beli apa barusan?",
      "ql.saveBtn": "Simpan Pengeluaran",
      "undo.button": "Urungkan"
    }
  };

  function getLang() {
    try {
      var stored = localStorage.getItem(LANG_KEY);
      return stored === "id" ? "id" : "en";
    } catch (e) {
      return "en";
    }
  }

  function t(key, fallback) {
    var lang = getLang();
    var table = DICT[lang] || DICT.en;
    if (table[key] !== undefined) return table[key];
    if (DICT.en[key] !== undefined) return DICT.en[key];
    return fallback !== undefined ? fallback : key;
  }

  function translateCategory(catName) {
    var clean = String(catName || "").trim();
    if (clean === "Bills & Data" || clean === "Bills") return t("cat.Bills", "Bills & Data");
    if (clean === "Academic & Other" || clean === "Academic") return t("cat.Academic", "Academic");
    return t("cat." + clean, clean);
  }

  function updateToggleButtons(lang) {
    var isId = lang === "id";
    var code = isId ? "ID" : "EN";
    document.querySelectorAll("[data-lang-toggle]").forEach(function (btn) {
      btn.setAttribute("aria-label", isId ? "Switch language to English" : "Ganti bahasa ke Indonesia");
      btn.setAttribute("title", isId ? "Bahasa Indonesia — switch to English" : "English — ganti ke Bahasa Indonesia");
      btn.innerHTML = '<strong class="lang-opt is-active">' + code + '</strong>';
    });
  }

  function applyTranslations(root) {
    var lang = getLang();
    var scope = root || document;
    document.documentElement.setAttribute("lang", lang);

    scope.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      var val = t(key, null);
      if (val !== null) el.textContent = val;
    });

    scope.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-placeholder");
      var val = t(key, null);
      if (val !== null) el.setAttribute("placeholder", val);
    });

    scope.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-aria");
      var val = t(key, null);
      if (val !== null) el.setAttribute("aria-label", val);
    });

    updateToggleButtons(lang);
  }

  function setLang(nextLang) {
    var normalized = nextLang === "id" ? "id" : "en";
    try {
      localStorage.setItem(LANG_KEY, normalized);
    } catch (e) {
      // Ignore storage errors
    }
    applyTranslations(document);
    global.dispatchEvent(new CustomEvent("gamadiem-lang-change", {
      detail: { lang: normalized }
    }));
  }

  function toggleLang() {
    setLang(getLang() === "id" ? "en" : "id");
  }

  function bindLangButtons(root) {
    (root || document).querySelectorAll("[data-lang-toggle]").forEach(function (btn) {
      if (!btn.dataset.langBound) {
        btn.dataset.langBound = "true";
        btn.addEventListener("click", toggleLang);
      }
    });
    updateToggleButtons(getLang());
  }

  global.GamadiemI18n = {
    getLang: getLang,
    setLang: setLang,
    toggleLang: toggleLang,
    t: t,
    translateCategory: translateCategory,
    applyTranslations: applyTranslations,
    bindLangButtons: bindLangButtons
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      bindLangButtons(document);
      applyTranslations(document);
    });
  } else {
    bindLangButtons(document);
    applyTranslations(document);
  }
})(window);
