let authenticated = false;
try {
  authenticated = localStorage.getItem("gamadiem_isLoggedIn") === "true";
} catch (error) {
  console.error("Could not read Gamadiem login status.", error);
}

if (!authenticated) {
  window.location.replace("index.html");
} else {
  const UGM_DEFAULT_COORDS = { lat: -7.771385, lng: 110.3775 };

  const restaurants = [
    {
      id: "bu-yati",
      name: "Warung Makan Bu Yati",
      category: "Rice Meals",
      rating: "4.7",
      minPrice: 15000,
      maxPrice: 25000,
      distance: "400 m walk",
      description: "Home-style Indonesian meals • Kaliurang area",
      location: "Jl. Kaliurang / Sekip, near Universitas Gadjah Mada, Yogyakarta",
      lat: -7.7646,
      lng: 110.3788
    },
    {
      id: "soto-pak-marto",
      name: "Soto Ayam Pak Marto",
      category: "Rice Meals",
      rating: "4.6",
      minPrice: 18000,
      maxPrice: 25000,
      distance: "650 m walk",
      description: "Soto ayam and warm rice • Agro area",
      location: "Jl. Agro, Universitas Gadjah Mada, Yogyakarta",
      lat: -7.7686,
      lng: 110.3812
    },
    {
      id: "Noted-Coffee",
      name: "Noted Coffee",
      category: "Drinks",
      rating: "4.9",
      minPrice: 20000,
      maxPrice: 50000,
      distance: "550 m walk",
      description: "Coffee and light bites • Bulaksumur",
      location: "Fisipol UGM, Jl. Sosio Yustisia, Bulaksumur, Yogyakarta",
      lat: -7.7693,
      lng: 110.3795
    },
    {
      id: "bakmi-johar",
      name: "Bakmi Johar",
      category: "Noodles",
      rating: "4.5",
      minPrice: 16000,
      maxPrice: 24000,
      distance: "700 m walk",
      description: "Noodle dishes • near campus",
      location: "Sekip Utara, Universitas Gadjah Mada, Yogyakarta",
      lat: -7.7682,
      lng: 110.3789
    },
    {
      id: "kantin-biogeo",
      name: "Kantin BioGeo FMIPA",
      category: "Rice Meals",
      rating: "4.5",
      minPrice: 12000,
      maxPrice: 20000,
      distance: "300 m walk",
      description: "Student lunch options • BioGeo / FMIPA UGM",
      location: "Sekip Utara (Biologi–Geografi UGM), Yogyakarta",
      lat: -7.7668,
      lng: 110.3776
    },
    {
      id: "pogung-food-stalls",
      name: "Pogung Student Food Stalls",
      category: "Rice Meals",
      rating: "4.4",
      minPrice: 10000,
      maxPrice: 18000,
      distance: "1 km walk",
      description: "Budget-friendly rice meals • Pogung",
      location: "Jl. Pogung Baru, Sinduadi, near UGM, Yogyakarta",
      lat: -7.7632,
      lng: 110.3752
    },
    {
      id: "karangmalang-angkringan",
      name: "Angkringan Karangmalang",
      category: "Snacks",
      rating: "4.5",
      minPrice: 6000,
      maxPrice: 15000,
      distance: "850 m walk",
      description: "Satay, rice packets and snacks • Karangmalang",
      location: "Karangmalang, Caturtunggal, Depok, Sleman",
      lat: -7.7720,
      lng: 110.3866
    },
    {
      id: "klebengan-stalls",
      name: "Klebengan Student Food Stalls",
      category: "Snacks",
      rating: "4.3",
      minPrice: 5000,
      maxPrice: 12000,
      distance: "1.2 km walk",
      description: "Quick bites and student meals • Klebengan",
      location: "Area GOR Klebengan, Jl. Agro, Caturtunggal, Sleman",
      lat: -7.7667,
      lng: 110.3865
    }
  ];

  const foodList = document.getElementById("foodList");
  const searchInput = document.getElementById("searchInput");
  const priceFilter = document.getElementById("priceFilter");
  const mapFrame = document.getElementById("mapFrame");
  const mapPlaceLabel = document.getElementById("mapPlaceLabel");
  const openInMaps = document.getElementById("openInMaps");
  const categoryButtons = document.querySelectorAll(".filter-chip");
  let activeCategory = "All";
  let selectedRestaurantId = null;
  let fitsTodayOnly = false;
  let favoritesOnly = false;
  const fitsTodayBtn = document.getElementById("fitsTodayFilterBtn");
  const favoritesBtn = document.getElementById("favoritesFilterBtn");

  function foodT(key, fallback) {
    if (window.GamadiemI18n && typeof window.GamadiemI18n.t === "function") {
      return window.GamadiemI18n.t(key, fallback);
    }
    return fallback;
  }

  const FOOD_CAT_KEYS = {
    "Rice Meals": "food.riceMeals",
    "Noodles": "food.noodles",
    "Snacks": "food.snacks",
    "Drinks": "food.drinks"
  };

  function foodCatLabel(category) {
    return FOOD_CAT_KEYS[category] ? foodT(FOOD_CAT_KEYS[category], category) : category;
  }

  function formatRupiah(amount) {
    return "Rp " + Number(amount || 0).toLocaleString("id-ID");
  }

  function readCustomSpotsSafe() {
    try {
      return window.GamadiemFinance.readCustomSpots();
    } catch (e) {
      return [];
    }
  }

  function customSpotId(spot, idx) {
    return spot.id || ("custom-" + idx);
  }

  function getAllSpots() {
    const custom = readCustomSpotsSafe().map(function (spot, idx) {
      return {
        id: customSpotId(spot, idx),
        name: spot.name,
        category: FOOD_CAT_KEYS[spot.category] ? spot.category : "Rice Meals",
        rating: "",
        minPrice: Number(spot.minPrice) || 0,
        maxPrice: Number(spot.maxPrice) || 0,
        distance: spot.area || "Saved spot",
        description: spot.area ? "Your saved favorite • " + spot.area : "Your saved favorite spot",
        location: spot.location || spot.name,
        mapQuery: spot.location || spot.name,
        custom: true
      };
    });
    return custom.concat(restaurants);
  }

  function findSpot(id) {
    return getAllSpots().find(function (spot) { return spot.id === id; });
  }

  function getSafeToday() {
    try {
      const s = window.GamadiemFinance.loadSettings();
      if (!s) return 0;
      return window.GamadiemFinance.calculateBalances(s, window.GamadiemFinance.readHistory(), new Date()).safeToSpendToday;
    } catch (e) {
      return 0;
    }
  }

  function updateMap(restaurant) {
    if (!restaurant) {
      const defaultCoords = UGM_DEFAULT_COORDS.lat + "," + UGM_DEFAULT_COORDS.lng;
      mapFrame.src = "https://maps.google.com/maps?q=" + defaultCoords + "&t=&z=15&ie=UTF8&iwloc=&output=embed";
      mapPlaceLabel.textContent = "UNIVERSITAS GADJAH MADA (UGM)";
      openInMaps.href = "https://www.google.com/maps/dir/?api=1&destination=" + defaultCoords;
      return;
    }

    const query = typeof restaurant.lat === "number" && typeof restaurant.lng === "number"
      ? restaurant.lat + "," + restaurant.lng
      : String(restaurant.mapQuery || restaurant.location || restaurant.name);
    const encoded = encodeURIComponent(query);
    mapFrame.src = "https://maps.google.com/maps?q=" + encoded + "&t=&z=17&ie=UTF8&iwloc=&output=embed";
    mapPlaceLabel.textContent = restaurant.name + " • " + restaurant.location;
    openInMaps.href = "https://www.google.com/maps/dir/?api=1&destination=" + encoded;
  }

  function selectRestaurant(restaurant) {
    selectedRestaurantId = restaurant ? restaurant.id : null;
    foodList.querySelectorAll(".food-card").forEach(function (card) {
      const selected = card.dataset.restaurantId === selectedRestaurantId;
      card.classList.toggle("selected", selected);
      card.setAttribute("aria-pressed", String(selected));
    });
    updateMap(restaurant);
  }

  function getFoodIconSvg(category) {
    if (category === "Noodles") {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11h16v2a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6v-2Z"/><path d="M7 11V7l11-2M10 11V6.4M14 11V5.7"/><path d="M8 21h8"/></svg>';
    }
    if (category === "Drinks") {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 8h1.5a3.5 3.5 0 0 1 0 7H17"/><path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z"/><path d="M7 4c0-1 1-1.3 1-2.2M11 4c0-1 1-1.3 1-2.2"/></svg>';
    }
    if (category === "Snacks") {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19 19 5"/><circle cx="9.5" cy="14.5" r="2.2"/><circle cx="13" cy="11" r="2.2"/><circle cx="16.5" cy="7.5" r="2"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16v1.5a6.5 6.5 0 0 1-6.5 6.5h-3A6.5 6.5 0 0 1 4 13.5V12Z"/><path d="M6.5 12c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/><path d="M9 21.5h6"/></svg>';
  }

  function createRestaurantCard(restaurant, safeToday) {
    const card = document.createElement("article");
    card.className = "food-card";
    card.dataset.restaurantId = restaurant.id;
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-pressed", "false");
    card.setAttribute("aria-label", restaurant.name + ", " + restaurant.category + ", " + formatRupiah(restaurant.minPrice) + " to " + formatRupiah(restaurant.maxPrice));

    const iconWrap = document.createElement("span");
    iconWrap.className = "food-icon-wrap";
    iconWrap.setAttribute("aria-hidden", "true");
    iconWrap.innerHTML = getFoodIconSvg(restaurant.category);

    const copy = document.createElement("div");
    copy.className = "food-copy";

    const title = document.createElement("h3");
    title.textContent = restaurant.name;

    const meta = document.createElement("p");
    meta.className = "food-meta";
    const category = document.createElement("span");
    category.textContent = foodCatLabel(restaurant.category);
    meta.appendChild(category);
    if (restaurant.rating) {
      const separator = document.createElement("span");
      separator.setAttribute("aria-hidden", "true");
      separator.textContent = "•";
      const rating = document.createElement("span");
      rating.className = "rating";
      rating.textContent = restaurant.rating + " / 5";
      meta.append(separator, rating);
    }
    if (restaurant.custom) {
      const fav = document.createElement("span");
      fav.className = "food-badge is-fav";
      fav.textContent = foodT("food.myFavBadge", "★ Favorite");
      meta.appendChild(fav);
    }
    if (safeToday > 0 && restaurant.minPrice <= safeToday) {
      const fit = document.createElement("span");
      fit.className = "food-badge is-fit";
      fit.textContent = foodT("food.fitsTodayBadge", "✓ Fits today");
      meta.appendChild(fit);
    }

    const price = document.createElement("p");
    price.className = "food-price";
    price.textContent = formatRupiah(restaurant.minPrice) + " – " + formatRupiah(restaurant.maxPrice);

    const description = document.createElement("p");
    description.className = "food-description";
    description.textContent = restaurant.description;

    const actions = document.createElement("div");
    actions.className = "food-actions";
    const logBtn = document.createElement("button");
    logBtn.type = "button";
    logBtn.className = "food-log-btn";
    logBtn.dataset.action = "log";
    logBtn.textContent = foodT("food.logMealBtn", "+ Log Meal");
    logBtn.setAttribute("aria-label", "Log a meal at " + restaurant.name);
    actions.appendChild(logBtn);
    if (restaurant.custom) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "food-delete-btn";
      delBtn.dataset.action = "delete";
      delBtn.textContent = "Remove";
      delBtn.setAttribute("aria-label", "Remove " + restaurant.name + " from favorites");
      actions.appendChild(delBtn);
    }
    copy.append(title, meta, price, description, actions);

    const distance = document.createElement("span");
    distance.className = "food-distance";
    distance.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z"/>' +
      '<circle cx="12" cy="10" r="3"/>' +
      '</svg>' +
      '<span></span>';
    distance.querySelector("span").textContent = restaurant.distance;

    card.append(iconWrap, copy, distance);

    return card;
  }

  function renderRestaurants() {
    const maxPrice = Number(priceFilter.value);
    const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const safeToday = getSafeToday();
    const filteredRestaurants = getAllSpots().filter(function (restaurant) {
      const matchesCategory = activeCategory === "All" || restaurant.category === activeCategory;
      if (!matchesCategory) return false;
      // Saved favorites stay visible regardless of the price ceiling.
      if (!restaurant.custom && restaurant.maxPrice > maxPrice) return false;
      if (fitsTodayOnly && !(safeToday > 0 && restaurant.minPrice <= safeToday)) return false;
      if (favoritesOnly && !restaurant.custom) return false;
      if (!query) return true;
      return [
        restaurant.name,
        restaurant.category,
        restaurant.description,
        restaurant.location
      ].join(" ").toLowerCase().includes(query);
    });

    if (selectedRestaurantId && !filteredRestaurants.some(function (restaurant) {
      return restaurant.id === selectedRestaurantId;
    })) {
      selectRestaurant(null);
    }

    foodList.replaceChildren();
    if (filteredRestaurants.length === 0) {
      const emptyState = document.createElement("p");
      emptyState.className = "no-recommendations";
      emptyState.textContent = favoritesOnly
        ? "No favorite spots yet — tap \"+ Add Favorite Spot\" to save one."
        : (fitsTodayOnly ? "No spots fit today's remaining budget." : "No recommendations match these filters.");
      foodList.appendChild(emptyState);
      return;
    }

    filteredRestaurants.forEach(function (restaurant) {
      foodList.appendChild(createRestaurantCard(restaurant, safeToday));
    });

    if (selectedRestaurantId) {
      selectRestaurant(findSpot(selectedRestaurantId));
    }
  }

  function logMeal(spot) {
    const amount = Math.round((spot.minPrice + spot.maxPrice) / 2000) * 1000;
    if (window.GamadiemUI && typeof window.GamadiemUI.openQuickLogSheet === "function") {
      window.GamadiemUI.openQuickLogSheet({ name: spot.name, amount: amount, category: "Food", notes: spot.location });
    } else {
      window.location.assign("dashboard.html?logItem=" + encodeURIComponent(spot.name) + "&logPrice=" + amount + "&logCategory=Food");
    }
  }

  function deleteCustomSpot(spot) {
    const previous = readCustomSpotsSafe();
    const next = previous.filter(function (item, idx) { return customSpotId(item, idx) !== spot.id; });
    window.GamadiemFinance.saveCustomSpots(next);
    if (selectedRestaurantId === spot.id) selectRestaurant(null);
    renderRestaurants();
    if (window.GamadiemUI && typeof window.GamadiemUI.showUndoToast === "function") {
      window.GamadiemUI.showUndoToast("Removed \"" + spot.name + "\" from favorites.", function () {
        window.GamadiemFinance.saveCustomSpots(previous);
        renderRestaurants();
      });
    }
  }

  function toggleSmartChip(button, nextValue) {
    button.setAttribute("aria-pressed", String(nextValue));
    renderRestaurants();
  }

  if (fitsTodayBtn) {
    fitsTodayBtn.addEventListener("click", function () {
      fitsTodayOnly = !fitsTodayOnly;
      toggleSmartChip(fitsTodayBtn, fitsTodayOnly);
    });
  }
  if (favoritesBtn) {
    favoritesBtn.addEventListener("click", function () {
      favoritesOnly = !favoritesOnly;
      toggleSmartChip(favoritesBtn, favoritesOnly);
    });
  }

  const mapExpandBtn = document.getElementById("mapExpandBtn");
  if (mapExpandBtn) {
    mapExpandBtn.addEventListener("click", function () {
      const panel = mapExpandBtn.closest(".map-panel");
      const expanded = panel.classList.toggle("is-expanded");
      mapExpandBtn.setAttribute("aria-expanded", String(expanded));
      mapExpandBtn.textContent = expanded ? "Collapse Map" : "Expand Map";
    });
  }

  // Add Favorite Spot modal
  const addSpotModal = document.getElementById("addSpotModal");
  const addSpotForm = document.getElementById("addSpotForm");
  const openAddSpotBtn = document.getElementById("openAddSpotModalBtn");
  const spotMinInput = document.getElementById("spotMin");
  const spotMaxInput = document.getElementById("spotMax");
  let addSpotTrigger = null;

  if (spotMinInput) window.GamadiemFinance.attachThousandsFormatter(spotMinInput);
  if (spotMaxInput) window.GamadiemFinance.attachThousandsFormatter(spotMaxInput);

  function openAddSpotModal() {
    addSpotTrigger = document.activeElement;
    addSpotForm.reset();
    addSpotModal.classList.remove("hidden");
    addSpotModal.setAttribute("aria-hidden", "false");
    document.getElementById("spotName").focus();
  }

  function closeAddSpotModal() {
    addSpotModal.classList.add("hidden");
    addSpotModal.setAttribute("aria-hidden", "true");
    if (addSpotTrigger && typeof addSpotTrigger.focus === "function") addSpotTrigger.focus();
  }

  if (addSpotModal && addSpotForm && openAddSpotBtn) {
    openAddSpotBtn.addEventListener("click", openAddSpotModal);
    document.getElementById("cancelAddSpot").addEventListener("click", closeAddSpotModal);
    addSpotModal.addEventListener("click", function (event) {
      if (event.target === addSpotModal) closeAddSpotModal();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !addSpotModal.classList.contains("hidden")) closeAddSpotModal();
    });
    addSpotForm.addEventListener("submit", function (event) {
      event.preventDefault();
      const name = document.getElementById("spotName").value.trim();
      const minPrice = window.GamadiemFinance.parseMoneyInput(spotMinInput.value);
      const maxRaw = window.GamadiemFinance.parseMoneyInput(spotMaxInput.value);
      const maxPrice = Number.isSafeInteger(maxRaw) ? maxRaw : minPrice;
      if (!name || !Number.isSafeInteger(minPrice) || minPrice <= 0 || maxPrice < minPrice) {
        showSpotFeedback("Please enter a name and a valid price range (max ≥ min).", true);
        return;
      }
      const spot = {
        id: "spot-" + Date.now(),
        name: name,
        category: document.getElementById("spotCategory").value,
        minPrice: minPrice,
        maxPrice: maxPrice,
        area: document.getElementById("spotArea").value.trim(),
        location: document.getElementById("spotLocation").value.trim() || (name + " near UGM Yogyakarta"),
        custom: true
      };
      window.GamadiemFinance.saveCustomSpots(readCustomSpotsSafe().concat(spot));
      closeAddSpotModal();
      renderRestaurants();
      selectRestaurant(findSpot(spot.id));
      showSpotFeedback("Saved \"" + name + "\" to your favorites.", false);
    });
  }

  function showSpotFeedback(message, isError) {
    if (window.GamadiemUI && typeof window.GamadiemUI.showToast === "function") {
      window.GamadiemUI.showToast(message, isError);
    }
  }

  window.addEventListener("gamadiem-tx-added", renderRestaurants);
  window.addEventListener("gamadiem-lang-change", renderRestaurants);
  if (window.GamadiemFinance && typeof window.GamadiemFinance.onFirebaseReady === "function") {
    window.GamadiemFinance.onFirebaseReady(function () {
      if (typeof window.GamadiemFinance.listenUserFromRtdb === "function") {
        window.GamadiemFinance.listenUserFromRtdb(renderRestaurants);
      }
    });
  }

  categoryButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      activeCategory = button.dataset.category;
      categoryButtons.forEach(function (categoryButton) {
        const selected = categoryButton === button;
        categoryButton.classList.toggle("active", selected);
        categoryButton.setAttribute("aria-pressed", String(selected));
      });
      renderRestaurants();
    });
  });

  priceFilter.addEventListener("change", renderRestaurants);
  if (searchInput) {
    searchInput.addEventListener("input", renderRestaurants);
    searchInput.addEventListener("search", renderRestaurants);
  }

  foodList.addEventListener("click", function (event) {
    const card = event.target.closest(".food-card");
    if (!card || !foodList.contains(card)) return;
    const restaurant = findSpot(card.dataset.restaurantId);
    if (!restaurant) return;
    const actionBtn = event.target.closest("[data-action]");
    if (actionBtn) {
      if (actionBtn.dataset.action === "log") logMeal(restaurant);
      else if (actionBtn.dataset.action === "delete") deleteCustomSpot(restaurant);
      return;
    }
    selectRestaurant(restaurant);
  });

  foodList.addEventListener("keydown", function (event) {
    if ((event.key !== "Enter" && event.key !== " ") || !event.target.matches(".food-card")) return;
    event.preventDefault();
    const restaurant = findSpot(event.target.dataset.restaurantId);
    if (restaurant) selectRestaurant(restaurant);
  });

  const logoutModal = document.getElementById("logoutModal");
  const logoutLink = document.getElementById("logoutLink");
  const confirmLogoutButton = document.getElementById("confirmLogout");
  const feedback = document.getElementById("feedback");
  let feedbackTimer;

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
      if (window.GamadiemFinance && typeof window.GamadiemFinance.clearSession === "function") {
        window.GamadiemFinance.clearSession();
      } else {
        localStorage.removeItem("gamadiem_isLoggedIn");
      }
    } catch (error) {
      console.error("Could not clear Gamadiem login status.", error);
      feedback.textContent = "Could not clear login session. Please try again.";
      feedback.classList.add("error", "visible");
      window.clearTimeout(feedbackTimer);
      feedbackTimer = window.setTimeout(function () {
        feedback.classList.remove("visible");
      }, 3200);
      return;
    }
    window.location.assign("index.html");
  });

  renderRestaurants();

  // Defer initial Google Maps iframe handshake until after first paint so page navigation feels instant.
  if (mapFrame && mapFrame.dataset.defaultSrc) {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (!selectedRestaurantId && mapFrame.getAttribute("src") === "about:blank") {
          mapFrame.src = mapFrame.dataset.defaultSrc;
        }
      });
    });
  }
}
