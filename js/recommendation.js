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
      lng: 110.3788,
      emoji: "🍛"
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
      lng: 110.3812,
      emoji: "🍲"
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
      lng: 110.3795,
      emoji: "☕"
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
      lng: 110.3789,
      emoji: "🍜"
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
      lng: 110.3776,
      emoji: "🍱"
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
      lng: 110.3752,
      emoji: "🍚"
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
      lng: 110.3866,
      emoji: "🍢"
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
      lng: 110.3865,
      emoji: "🥟"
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

  function formatRupiah(amount) {
    return "Rp " + amount.toLocaleString("id-ID");
  }

  function updateMap(restaurant) {
    if (!restaurant) {
      const defaultCoords = UGM_DEFAULT_COORDS.lat + "," + UGM_DEFAULT_COORDS.lng;
      mapFrame.src = "https://maps.google.com/maps?q=" + defaultCoords + "&t=&z=15&ie=UTF8&iwloc=&output=embed";
      mapPlaceLabel.textContent = "UNIVERSITAS GADJAH MADA (UGM)";
      openInMaps.href = "https://www.google.com/maps/dir/?api=1&destination=" + defaultCoords;
      return;
    }

    const coords = restaurant.lat + "," + restaurant.lng;
    mapFrame.src = "https://maps.google.com/maps?q=" + coords + "&ll=" + coords + "&t=&z=17&ie=UTF8&iwloc=&output=embed";
    mapPlaceLabel.textContent = restaurant.name + " • " + restaurant.location;
    openInMaps.href = "https://www.google.com/maps/dir/?api=1&destination=" + coords;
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

  function createRestaurantCard(restaurant) {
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
    category.textContent = restaurant.category;
    const separator = document.createElement("span");
    separator.setAttribute("aria-hidden", "true");
    separator.textContent = "•";
    const rating = document.createElement("span");
    rating.className = "rating";
    rating.textContent = restaurant.rating + " / 5";
    meta.append(category, separator, rating);

    const price = document.createElement("p");
    price.className = "food-price";
    price.textContent = formatRupiah(restaurant.minPrice) + " – " + formatRupiah(restaurant.maxPrice);

    const description = document.createElement("p");
    description.className = "food-description";
    description.textContent = restaurant.description;
    copy.append(title, meta, price, description);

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
    const filteredRestaurants = restaurants.filter(function (restaurant) {
      const matchesCategory = activeCategory === "All" || restaurant.category === activeCategory;
      if (!matchesCategory || restaurant.maxPrice > maxPrice) return false;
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
      emptyState.textContent = "No recommendations match these filters.";
      foodList.appendChild(emptyState);
      return;
    }

    filteredRestaurants.forEach(function (restaurant) {
      foodList.appendChild(createRestaurantCard(restaurant));
    });

    if (selectedRestaurantId) {
      selectRestaurant(restaurants.find(function (restaurant) {
        return restaurant.id === selectedRestaurantId;
      }));
    }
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
    const restaurant = restaurants.find(function (item) {
      return item.id === card.dataset.restaurantId;
    });
    if (restaurant) selectRestaurant(restaurant);
  });

  foodList.addEventListener("keydown", function (event) {
    if ((event.key !== "Enter" && event.key !== " ") || !event.target.matches(".food-card")) return;
    event.preventDefault();
    const restaurant = restaurants.find(function (item) {
      return item.id === event.target.dataset.restaurantId;
    });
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
