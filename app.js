(() => {
  const OVERRIDE_KEY = "behiry_data_override";
  let deferredPrompt = null;

  const state = {
    store: {
      name: "البحيري للألبان",
      tagline: "منتجات ألبان طبيعية\nمن المزرعة إلى بيتك",
      phone: "01016567411",
      whatsapp: "201016567411",
      currency: "جنيه",
      isOpen: true,
      closedMessage: "المحل مغلق حالياً، نستقبل طلباتكم قريباً",
    },
    dailyOffers: [],
    items: [],
    searchQuery: "",
    availabilityFilter: "all", // 'all' | 'available'
    cart: new Map(), // id -> { item, qty }
  };

  let carouselTimer = null;

  const els = {
    storeName: document.getElementById("store-name"),
    drawerStoreName: document.getElementById("drawer-store-name"),
    storeTagline: document.getElementById("store-tagline"),
    searchInput: document.getElementById("search-input"),
    clearSearchBtn: document.getElementById("clear-search-btn"),
    dailyOfferSection: document.getElementById("daily-offer-section"),
    offersCarousel: document.getElementById("offers-carousel"),
    offersDots: document.getElementById("offers-dots"),
    shopStatusPill: document.getElementById("shop-status-pill"),
    shopStatusText: document.getElementById("shop-status-text"),
    closedBanner: document.getElementById("closed-banner"),
    closedBannerText: document.getElementById("closed-banner-text"),
    filterBanner: document.getElementById("filter-banner"),
    filterBannerText: document.getElementById("filter-banner-text"),
    resetFilterBtn: document.getElementById("reset-filter-btn"),
    draftBanner: document.getElementById("draft-banner"),
    resetDraftBtn: document.getElementById("reset-draft-btn"),
    installPwaBtn: document.getElementById("install-pwa-btn"),
    loadingState: document.getElementById("loading-state"),
    errorState: document.getElementById("error-state"),
    emptyState: document.getElementById("empty-state"),
    retryBtn: document.getElementById("retry-btn"),
    itemsList: document.getElementById("items-list"),
    orderNowBtn: document.getElementById("order-now-btn"),
    cartCountBadge: document.getElementById("cart-count-badge"),
    phoneLink: document.getElementById("phone-link"),
    phoneText: document.getElementById("phone-text"),
    drawerPhoneLink: document.getElementById("drawer-phone-link"),
    drawerPhoneText: document.getElementById("drawer-phone-text"),
    drawerWaLink: document.getElementById("drawer-wa-link"),
    menuBtn: document.getElementById("menu-btn"),
    sideDrawer: document.getElementById("side-drawer"),
    closeDrawerBtn: document.getElementById("close-drawer-btn"),
    drawerOverlay: document.getElementById("drawer-overlay"),
    refreshDataBtn: document.getElementById("refresh-data-btn"),
    filterPills: document.querySelectorAll(".filter-pill"),
    modalOverlay: document.getElementById("modal-overlay"),
    orderModal: document.getElementById("order-modal"),
    closeModalBtn: document.getElementById("close-modal-btn"),
    modalItemsList: document.getElementById("modal-items-list"),
    customerName: document.getElementById("customer-name"),
    customerAddress: document.getElementById("customer-address"),
    modalTotalPrice: document.getElementById("modal-total-price"),
    sendWhatsappBtn: document.getElementById("send-whatsapp-btn"),
    modalCallBtn: document.getElementById("modal-call-btn"),
    toast: document.getElementById("toast"),
  };

  let toastTimer = null;

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add("hidden");
    }, 2200);
  }

  function isAvailable(value) {
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return value > 0;
    if (typeof value === "string") {
      const normalized = value.trim().toLowerCase();
      if (["false", "0", "no", "unavailable", "out_of_stock", "غير متوفر", "غير متاح"].includes(normalized)) {
        return false;
      }
      return true;
    }
    return true;
  }

  function isImagePath(icon) {
    if (typeof icon !== "string") return false;
    const trimmed = icon.trim();
    return (
      trimmed.startsWith("http://") ||
      trimmed.startsWith("https://") ||
      trimmed.startsWith("./") ||
      trimmed.startsWith("../") ||
      trimmed.startsWith("assets/") ||
      trimmed.startsWith("/") ||
      /\.(png|jpe?g|webp|svg|gif)(\?.*)?$/i.test(trimmed)
    );
  }

  function normalizeArabic(text) {
    return String(text || "")
      .trim()
      .toLowerCase()
      .replace(/[أإآ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي");
  }

  function createIconElement(iconValue, altText) {
    const wrap = document.createElement("div");
    wrap.className = "item-icon-wrap";

    if (isImagePath(iconValue)) {
      const img = document.createElement("img");
      img.className = "item-icon";
      img.src = iconValue;
      img.alt = altText;
      img.loading = "lazy";
      img.onerror = () => {
        wrap.innerHTML = '<span class="item-emoji" aria-hidden="true">🥛</span>';
      };
      wrap.appendChild(img);
    } else {
      const span = document.createElement("span");
      span.className = "item-emoji";
      span.setAttribute("aria-hidden", "true");
      span.textContent = iconValue || "🥛";
      wrap.appendChild(span);
    }

    return wrap;
  }

  function renderStoreInfo() {
    const { name, tagline, phone, whatsapp } = state.store;
    els.storeName.textContent = name;
    els.drawerStoreName.textContent = name;
    document.title = `${name} | منتجات ألبان طبيعية`;

    const lines = String(tagline || "").split("\n").filter(Boolean);
    if (lines.length >= 2) {
      els.storeTagline.innerHTML = `
        <span></span>
        <span class="tagline-row">
          <span class="tagline-line-2"></span>
          <svg class="heart-icon" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#4D9C28" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
        </span>
      `;
      els.storeTagline.children[0].textContent = lines[0];
      els.storeTagline.querySelector(".tagline-line-2").textContent = lines.slice(1).join(" ");
    } else if (lines.length === 1) {
      els.storeTagline.textContent = lines[0];
    }

    const cleanPhone = String(phone || "01016567411").trim();
    const cleanWa = String(whatsapp || `2${cleanPhone}`).replace(/\D/g, "");
    els.phoneText.textContent = cleanPhone;
    els.phoneLink.href = `tel:${cleanPhone}`;
    els.drawerPhoneText.textContent = cleanPhone;
    els.drawerPhoneLink.href = `tel:${cleanPhone}`;
    els.drawerWaLink.href = `https://wa.me/${cleanWa}`;
    els.modalCallBtn.href = `tel:${cleanPhone}`;

    const isOpen = state.store.isOpen !== false;
    if (els.shopStatusPill && els.shopStatusText) {
      els.shopStatusPill.classList.toggle("open", isOpen);
      els.shopStatusPill.classList.toggle("closed", !isOpen);
      els.shopStatusText.textContent = isOpen ? "مفتوح الآن" : "مغلق حالياً";
    }
    if (els.closedBanner && els.closedBannerText) {
      els.closedBanner.classList.toggle("hidden", isOpen);
      els.closedBannerText.textContent =
        state.store.closedMessage || "المحل مغلق حالياً، نستقبل طلباتكم قريباً";
    }
    if (els.orderNowBtn) {
      els.orderNowBtn.classList.toggle("is-closed", !isOpen);
      const labelSpan = els.orderNowBtn.querySelector("span");
      if (labelSpan) {
        labelSpan.textContent = isOpen ? "اطلب الآن" : "المحل مغلق حالياً";
      }
    }
  }

  function renderDailyOffers() {
    clearInterval(carouselTimer);
    const activeOffers = (state.dailyOffers || []).filter((o) => o && o.enabled !== false);
    if (activeOffers.length === 0) {
      els.dailyOfferSection.classList.add("hidden");
      return;
    }

    els.dailyOfferSection.classList.remove("hidden");
    els.offersCarousel.innerHTML = "";
    els.offersDots.innerHTML = "";

    const currencyDefault = state.store.currency || "جنيه";

    activeOffers.forEach((offer, idx) => {
      const slide = document.createElement("div");
      slide.className = "offer-slide";

      const tabRow = document.createElement("div");
      tabRow.className = "offer-tab-row";
      tabRow.innerHTML = `
        <div class="offer-badge-tab">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="20 12 20 22 4 22 4 12"/>
            <rect x="2" y="7" width="20" height="5" rx="1"/>
            <line x1="12" y1="22" x2="12" y2="7"/>
            <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/>
            <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>
          </svg>
          <span></span>
        </div>
      `;
      tabRow.querySelector("span").textContent = offer.badge || "عروض اليوم";

      const card = document.createElement("button");
      card.type = "button";
      card.className = "offer-card";
      card.innerHTML = `
        <div class="offer-seal" aria-label="سعر العرض">
          <svg class="seal-svg" viewBox="0 0 100 100" aria-hidden="true">
            <path fill="#277911" d="M50 3 L58 10 L68 6 L73 16 L84 15 L85 26 L95 29 L92 39 L99 47 L93 56 L97 66 L88 72 L89 82 L79 84 L76 94 L66 92 L59 99 L50 93 L41 99 L34 92 L24 94 L21 84 L11 82 L12 72 L3 66 L7 56 L1 47 L8 39 L5 29 L15 26 L16 15 L27 16 L32 6 L42 10 Z"/>
          </svg>
          <div class="seal-text">
            <span class="seal-amount"></span>
            <span class="seal-currency"></span>
          </div>
        </div>
        <div class="offer-info">
          <h2 class="offer-title"></h2>
          <p class="offer-subtitle"></p>
        </div>
        <div class="offer-art-wrap">
          <svg class="offer-rays" width="26" height="24" viewBox="0 0 26 24" fill="none" stroke="#277911" stroke-width="2.6" stroke-linecap="round" aria-hidden="true">
            <line x1="22" y1="3" x2="18" y2="10"/>
            <line x1="12" y1="6" x2="13" y2="13"/>
            <line x1="3" y1="15" x2="10" y2="17"/>
          </svg>
          <img class="offer-img" src="assets/butter.png" alt="عرض اليوم" />
        </div>
      `;

      card.querySelector(".seal-amount").textContent = offer.price ?? "";
      card.querySelector(".seal-currency").textContent = offer.currency || currencyDefault;
      card.querySelector(".offer-title").textContent = offer.title || "";
      card.querySelector(".offer-subtitle").textContent = offer.subtitle || "بسعر خاص اليوم";
      const img = card.querySelector(".offer-img");
      if (offer.icon && isImagePath(offer.icon)) {
        img.src = offer.icon;
        img.alt = offer.title || "عرض اليوم";
      }

      card.addEventListener("click", () => {
        const offerItem = {
          id: offer.id || `daily-offer-${idx}`,
          title: `${offer.title} (${offer.badge || "عرض اليوم"})`,
          price: offer.price,
          currency: offer.currency || currencyDefault,
          availability: offer.availability !== false,
        };
        addToCart(offerItem);
      });

      slide.append(tabRow, card);
      els.offersCarousel.appendChild(slide);

      if (activeOffers.length > 1) {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = `offer-dot${idx === 0 ? " active" : ""}`;
        dot.setAttribute("aria-label", `عرض ${idx + 1}`);
        dot.addEventListener("click", () => {
          slide.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
          setActiveDot(idx);
        });
        els.offersDots.appendChild(dot);
      }
    });

    if (activeOffers.length > 1) {
      els.offersDots.classList.remove("hidden");
      let currentIdx = 0;

      function setActiveDot(activeIdx) {
        currentIdx = activeIdx;
        els.offersDots.querySelectorAll(".offer-dot").forEach((d, i) => {
          d.classList.toggle("active", i === activeIdx);
        });
      }

      els.offersCarousel.addEventListener("scroll", () => {
        const width = els.offersCarousel.clientWidth || 1;
        const idx = Math.round(Math.abs(els.offersCarousel.scrollLeft) / width);
        if (idx >= 0 && idx < activeOffers.length) {
          setActiveDot(idx);
        }
      });

      const startAutoAdvance = () => {
        clearInterval(carouselTimer);
        carouselTimer = setInterval(() => {
          const next = (currentIdx + 1) % activeOffers.length;
          const targetSlide = els.offersCarousel.children[next];
          if (targetSlide) {
            targetSlide.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
            setActiveDot(next);
          }
        }, 4500);
      };

      els.offersCarousel.addEventListener("touchstart", () => clearInterval(carouselTimer), { passive: true });
      els.offersCarousel.addEventListener("mouseenter", () => clearInterval(carouselTimer));
      els.offersCarousel.addEventListener("mouseleave", startAutoAdvance);
      startAutoAdvance();
    } else {
      els.offersDots.classList.add("hidden");
    }
  }

  function updateCartBadge() {
    let totalCount = 0;
    state.cart.forEach((entry) => {
      totalCount += entry.qty;
    });

    if (totalCount > 0) {
      els.cartCountBadge.textContent = totalCount;
      els.cartCountBadge.classList.remove("hidden");
    } else {
      els.cartCountBadge.classList.add("hidden");
    }
  }

  function addToCart(item) {
    if (state.store.isOpen === false) {
      showToast(state.store.closedMessage || "المحل مغلق حالياً، لا يمكن استقبال طلبات الآن");
      return;
    }
    if (!isAvailable(item.availability)) {
      showToast(`${item.title} غير متوفر حالياً`);
      return;
    }
    const key = item.id || item.title;
    const existing = state.cart.get(key);
    const nextQty = existing ? existing.qty + 1 : 1;
    state.cart.set(key, { item, qty: nextQty });
    updateCartBadge();
    renderItems();
    showToast(`تمت إضافة ${item.title} (${nextQty})`);
  }

  function renderItems() {
    els.itemsList.innerHTML = "";
    const query = normalizeArabic(state.searchQuery);

    const filtered = state.items.filter((item) => {
      const available = isAvailable(item.availability);
      if (state.availabilityFilter === "available" && !available) return false;
      if (query && !normalizeArabic(item.title).includes(query)) return false;
      return true;
    });

    if (state.availabilityFilter === "available") {
      els.filterBanner.classList.remove("hidden");
      els.filterBannerText.textContent = `عرض المنتجات المتوفرة فقط (${filtered.length})`;
    } else {
      els.filterBanner.classList.add("hidden");
    }

    if (filtered.length === 0) {
      els.emptyState.classList.remove("hidden");
      return;
    }

    els.emptyState.classList.add("hidden");
    const currencyDefault = state.store.currency || "جنيه";

    filtered.forEach((item) => {
      const available = isAvailable(item.availability);
      const key = item.id || item.title;
      const cartEntry = state.cart.get(key);

      const card = document.createElement("button");
      card.type = "button";
      card.setAttribute("role", "listitem");
      card.className = "product-card";
      if (!available) card.classList.add("unavailable");
      if (cartEntry && available) card.classList.add("selected");

      // 1. Product icon (right side in RTL)
      card.appendChild(createIconElement(item.icon, item.title));

      // 2. Title + availability/selection badge (center)
      const info = document.createElement("div");
      info.className = "item-info";

      const title = document.createElement("h3");
      title.className = "item-title";
      title.textContent = item.title;
      info.appendChild(title);

      if (!available) {
        const badge = document.createElement("span");
        badge.className = "unavailable-badge";
        badge.textContent = item.unavailableText || "غير متوفر حالياً";
        info.appendChild(badge);
      } else if (cartEntry) {
        const qtyBadge = document.createElement("span");
        qtyBadge.className = "selected-qty-badge";
        qtyBadge.textContent = `في السلة: ${cartEntry.qty}`;
        info.appendChild(qtyBadge);
      }
      card.appendChild(info);

      // 3. Vertical divider
      const divider = document.createElement("span");
      divider.className = "item-divider";
      divider.setAttribute("aria-hidden", "true");
      card.appendChild(divider);

      // 4. Price pill (left side in RTL)
      const pricePill = document.createElement("span");
      pricePill.className = "item-price-pill";
      const currency = item.currency || currencyDefault;
      pricePill.textContent = `${item.price} ${currency}`;
      card.appendChild(pricePill);

      card.addEventListener("click", () => addToCart(item));
      els.itemsList.appendChild(card);
    });
  }

  async function loadData(showFeedback = false) {
    els.loadingState.classList.remove("hidden");
    els.errorState.classList.add("hidden");
    els.emptyState.classList.add("hidden");

    try {
      let data = null;
      const overrideRaw = localStorage.getItem(OVERRIDE_KEY);
      if (overrideRaw) {
        try {
          data = JSON.parse(overrideRaw);
          if (els.draftBanner) els.draftBanner.classList.remove("hidden");
        } catch {
          localStorage.removeItem(OVERRIDE_KEY);
        }
      }

      if (!data) {
        if (els.draftBanner) els.draftBanner.classList.add("hidden");
        const response = await fetch(`./data.json?t=${Date.now()}`, {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        data = await response.json();
      }

      if (data.store) {
        state.store = { ...state.store, ...data.store };
      }
      if (Array.isArray(data.dailyOffers)) {
        state.dailyOffers = data.dailyOffers;
      } else if (data.dailyOffer) {
        state.dailyOffers = [data.dailyOffer];
      } else {
        state.dailyOffers = [];
      }
      state.items = Array.isArray(data.items) ? data.items : [];

      els.loadingState.classList.add("hidden");
      renderStoreInfo();
      renderDailyOffers();
      renderItems();

      if (showFeedback) {
        showToast("تم تحديث الأسعار والتوفر بنجاح");
      }
    } catch (err) {
      console.error("Failed to load data.json:", err);
      els.loadingState.classList.add("hidden");
      els.errorState.classList.remove("hidden");
    }
  }

  // Drawer controls
  function openDrawer() {
    els.sideDrawer.classList.add("open");
    els.sideDrawer.setAttribute("aria-hidden", "false");
    els.drawerOverlay.classList.remove("hidden");
  }

  function closeDrawer() {
    els.sideDrawer.classList.remove("open");
    els.sideDrawer.setAttribute("aria-hidden", "true");
    els.drawerOverlay.classList.add("hidden");
  }

  // Order Modal controls
  function renderModalItems() {
    els.modalItemsList.innerHTML = "";
    const availableItems = state.items.filter((item) => isAvailable(item.availability));
    const currency = state.store.currency || "جنيه";
    let total = 0;

    availableItems.forEach((item) => {
      const key = item.id || item.title;
      const entry = state.cart.get(key);
      const qty = entry ? entry.qty : 0;
      total += qty * Number(item.price || 0);

      const row = document.createElement("div");
      row.className = "modal-item-row";

      const meta = document.createElement("div");
      meta.innerHTML = `
        <div class="modal-item-name"></div>
        <div class="modal-item-price"></div>
      `;
      meta.querySelector(".modal-item-name").textContent = item.title;
      meta.querySelector(".modal-item-price").textContent = `${item.price} ${item.currency || currency}`;

      const controls = document.createElement("div");
      controls.className = "qty-controls";

      const minusBtn = document.createElement("button");
      minusBtn.type = "button";
      minusBtn.className = "qty-btn";
      minusBtn.textContent = "−";
      minusBtn.addEventListener("click", () => {
        const current = state.cart.get(key)?.qty || 0;
        if (current <= 1) {
          state.cart.delete(key);
        } else {
          state.cart.set(key, { item, qty: current - 1 });
        }
        updateCartBadge();
        renderItems();
        renderModalItems();
      });

      const val = document.createElement("span");
      val.className = "qty-val";
      val.textContent = String(qty);

      const plusBtn = document.createElement("button");
      plusBtn.type = "button";
      plusBtn.className = "qty-btn plus";
      plusBtn.textContent = "+";
      plusBtn.addEventListener("click", () => {
        const current = state.cart.get(key)?.qty || 0;
        state.cart.set(key, { item, qty: current + 1 });
        updateCartBadge();
        renderItems();
        renderModalItems();
      });

      controls.append(minusBtn, val, plusBtn);
      row.append(meta, controls);
      els.modalItemsList.appendChild(row);
    });

    els.modalTotalPrice.textContent = `${total} ${currency}`;
  }

  function openOrderModal() {
    if (state.store.isOpen === false) {
      showToast(state.store.closedMessage || "المحل مغلق حالياً");
      return;
    }
    renderModalItems();
    els.modalOverlay.classList.remove("hidden");
    els.orderModal.classList.remove("hidden");
  }

  function closeOrderModal() {
    els.modalOverlay.classList.add("hidden");
    els.orderModal.classList.add("hidden");
  }

  function sendWhatsappOrder() {
    const currency = state.store.currency || "جنيه";
    const lines = [`السلام عليكم، أريد الطلب من ${state.store.name}:`];
    let total = 0;
    let count = 0;

    state.cart.forEach(({ item, qty }) => {
      if (qty > 0 && isAvailable(item.availability)) {
        const lineTotal = qty * Number(item.price || 0);
        total += lineTotal;
        count += qty;
        lines.push(`• ${item.title} × ${qty} = ${lineTotal} ${item.currency || currency}`);
      }
    });

    if (count === 0) {
      showToast("يرجى اختيار منتج واحد على الأقل");
      return;
    }

    lines.push(`الإجمالي: ${total} ${currency}`);
    const name = els.customerName.value.trim();
    const address = els.customerAddress.value.trim();
    if (name) lines.push(`الاسم: ${name}`);
    if (address) lines.push(`العنوان: ${address}`);

    const cleanWa = String(state.store.whatsapp || `2${state.store.phone}`).replace(/\D/g, "");
    const url = `https://wa.me/${cleanWa}?text=${encodeURIComponent(lines.join("\n"))}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  // Event Listeners
  els.searchInput.addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    els.clearSearchBtn.classList.toggle("hidden", !state.searchQuery);
    renderItems();
  });

  els.clearSearchBtn.addEventListener("click", () => {
    state.searchQuery = "";
    els.searchInput.value = "";
    els.clearSearchBtn.classList.add("hidden");
    renderItems();
    els.searchInput.focus();
  });

  els.menuBtn.addEventListener("click", openDrawer);
  els.closeDrawerBtn.addEventListener("click", closeDrawer);
  els.drawerOverlay.addEventListener("click", closeDrawer);

  els.filterPills.forEach((btn) => {
    btn.addEventListener("click", () => {
      els.filterPills.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.availabilityFilter = btn.dataset.filter || "all";
      renderItems();
      closeDrawer();
    });
  });

  els.resetFilterBtn.addEventListener("click", () => {
    state.availabilityFilter = "all";
    els.filterPills.forEach((b) => {
      b.classList.toggle("active", b.dataset.filter === "all");
    });
    renderItems();
  });

  els.refreshDataBtn.addEventListener("click", () => {
    closeDrawer();
    loadData(true);
  });

  els.retryBtn.addEventListener("click", () => loadData(false));
  els.orderNowBtn.addEventListener("click", openOrderModal);
  els.closeModalBtn.addEventListener("click", closeOrderModal);
  els.modalOverlay.addEventListener("click", closeOrderModal);
  els.sendWhatsappBtn.addEventListener("click", sendWhatsappOrder);

  if (els.resetDraftBtn) {
    els.resetDraftBtn.addEventListener("click", () => {
      localStorage.removeItem(OVERRIDE_KEY);
      loadData(true);
    });
  }

  // PWA Service Worker & Install Handling
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch((err) => {
        console.warn("Service worker registration failed:", err);
      });
    });
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
  });

  if (els.installPwaBtn) {
    els.installPwaBtn.addEventListener("click", async () => {
      closeDrawer();
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const result = await deferredPrompt.userChoice;
        if (result.outcome === "accepted") {
          showToast("تم تثبيت التطبيق بنجاح");
        }
        deferredPrompt = null;
      } else if (window.matchMedia("(display-mode: standalone)").matches) {
        showToast("التطبيق مثبت بالفعل على جهازك");
      } else {
        showToast("للتثبيت: من قائمة المتصفح اختر «إضافة إلى الشاشة الرئيسية»");
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeDrawer();
      closeOrderModal();
    }
  });

  loadData(false);
})();
