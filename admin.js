(() => {
  const OVERRIDE_KEY = "behiry_data_override";
  const SESSION_KEY = "behiry_admin_session";
  const TARGET_OWNER = "MahmoudMabrok";
  const TARGET_REPO = "albeheiry";
  const TARGET_BRANCH = "main";
  const TARGET_WORKFLOW = "update-data.yml";

  const PRESET_ICONS = [
    { label: "لبن بقري", value: "assets/cow-milk.png" },
    { label: "لبن جاموسي", value: "assets/buffalo-milk.png" },
    { label: "زبدة", value: "assets/butter.png" },
    { label: "جبنة قريش", value: "assets/cottage-cheese.png" },
    { label: "قشطة بلدي", value: "assets/cream.png" },
    { label: "بيض بلدي", value: "assets/eggs.png" },
  ];

  let adminSession = null; // { mode: 'github'|'local', owner, repo, branch, workflow, token, user }

  let dataState = {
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
  };

  const els = {
    authGate: document.getElementById("admin-auth-gate"),
    authForm: document.getElementById("auth-form"),
    dashboard: document.getElementById("admin-dashboard"),
    sessionPill: document.getElementById("admin-session-pill"),
    logoutBtn: document.getElementById("logout-btn"),
    authToken: document.getElementById("auth-token"),
    authLoginBtn: document.getElementById("auth-login-btn"),

    shopOpenBanner: document.getElementById("shop-open-banner"),
    shopOpenLabel: document.getElementById("shop-open-label"),
    storeIsOpen: document.getElementById("store-is-open-input"),
    storeClosedMsg: document.getElementById("store-closed-msg-input"),
    storeName: document.getElementById("store-name-input"),
    storeCurrency: document.getElementById("store-currency-input"),
    storePhone: document.getElementById("store-phone-input"),
    storeWhatsapp: document.getElementById("store-whatsapp-input"),
    storeTagline: document.getElementById("store-tagline-input"),

    offersList: document.getElementById("admin-offers-list"),
    addOfferBtn: document.getElementById("add-offer-btn"),
    itemsList: document.getElementById("admin-items-list"),
    addItemBtn: document.getElementById("add-item-btn"),

    workflowPublishBtn: document.getElementById("workflow-publish-btn"),
    savePreviewBtn: document.getElementById("save-preview-btn"),
    downloadJsonBtn: document.getElementById("download-json-btn"),
    copyJsonBtn: document.getElementById("copy-json-btn"),
    resetDefaultBtn: document.getElementById("reset-default-btn"),

    posterShowUnavailable: document.getElementById("poster-show-unavailable"),
    posterShowDate: document.getElementById("poster-show-date"),
    posterCanvas: document.getElementById("price-poster-canvas"),
    downloadPngBtn: document.getElementById("download-png-btn"),
    headerExportPngBtn: document.getElementById("header-export-png-btn"),
    sharePngBtn: document.getElementById("share-png-btn"),
    toast: document.getElementById("toast"),
  };

  const imageCache = new Map();
  let renderTimer = null;
  let toastTimer = null;

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add("hidden");
    }, 2600);
  }

  function isAvailable(val) {
    if (typeof val === "boolean") return val;
    if (typeof val === "number") return val > 0;
    if (typeof val === "string") {
      return !["false", "0", "no", "unavailable", "غير متوفر"].includes(val.trim().toLowerCase());
    }
    return true;
  }

  function isImagePath(icon) {
    if (typeof icon !== "string") return false;
    const t = icon.trim();
    return (
      t.startsWith("data:image/") ||
      t.startsWith("http://") ||
      t.startsWith("https://") ||
      t.startsWith("./") ||
      t.startsWith("../") ||
      t.startsWith("assets/") ||
      t.startsWith("/") ||
      /\.(png|jpe?g|webp|svg|gif)(\?.*)?$/i.test(t)
    );
  }

  function loadImage(src) {
    if (!src || !isImagePath(src)) return Promise.resolve(null);
    if (imageCache.has(src)) return imageCache.get(src);

    const promise = new Promise((resolve) => {
      const img = new Image();
      if (src.startsWith("http")) img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    imageCache.set(src, promise);
    return promise;
  }

  function removeWhiteBackdrop(img) {
    if (!img) return null;
    try {
      const off = document.createElement("canvas");
      off.width = img.naturalWidth || img.width;
      off.height = img.naturalHeight || img.height;
      const octx = off.getContext("2d");
      octx.drawImage(img, 0, 0);
      const imageData = octx.getImageData(0, 0, off.width, off.height);
      const d = imageData.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];
        if (r > 243 && g > 243 && b > 243) {
          d[i + 3] = 0;
        } else if (r > 226 && g > 226 && b > 226) {
          const avg = (r + g + b) / 3;
          const factor = Math.max(0, Math.min(1, (243 - avg) / 17));
          d[i + 3] = Math.round(d[i + 3] * factor);
        }
      }
      octx.putImageData(imageData, 0, 0);
      return off;
    } catch {
      return img;
    }
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const radius = typeof r === "number" ? { tl: r, tr: r, br: r, bl: r } : r;
    ctx.beginPath();
    ctx.moveTo(x + radius.tl, y);
    ctx.lineTo(x + w - radius.tr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius.tr);
    ctx.lineTo(x + w, y + h - radius.br);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius.br, y + h);
    ctx.lineTo(x + radius.bl, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius.bl);
    ctx.lineTo(x, y + radius.tl);
    ctx.quadraticCurveTo(x, y, x + radius.tl, y);
    ctx.closePath();
  }

  function drawCowHead(ctx, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.strokeStyle = "#FFFFFF";
    ctx.fillStyle = "#FFFFFF";
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(-14, -14);
    ctx.quadraticCurveTo(-20, -21, -24, -20);
    ctx.quadraticCurveTo(-22, -15, -17, -11);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(14, -14);
    ctx.quadraticCurveTo(20, -21, 24, -20);
    ctx.quadraticCurveTo(22, -15, 17, -11);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-16, -11);
    ctx.quadraticCurveTo(-25, -10, -28, -4);
    ctx.quadraticCurveTo(-22, -3, -16, -6);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(16, -11);
    ctx.quadraticCurveTo(25, -10, 28, -4);
    ctx.quadraticCurveTo(22, -3, 16, -6);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-14, -12);
    ctx.quadraticCurveTo(0, -17, 14, -12);
    ctx.lineTo(17, 2);
    ctx.quadraticCurveTo(18, 12, 10, 17);
    ctx.quadraticCurveTo(0, 20, -10, 17);
    ctx.quadraticCurveTo(-18, 12, -17, 2);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-7.5, -2, 2.2, 0, Math.PI * 2);
    ctx.arc(7.5, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-12, 7);
    ctx.quadraticCurveTo(0, 4, 12, 7);
    ctx.quadraticCurveTo(14, 16, 0, 18);
    ctx.quadraticCurveTo(-14, 16, -12, 7);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-5.5, 11.5, 1.8, 0, Math.PI * 2);
    ctx.arc(5.5, 11.5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawScallopedSeal(ctx, cx, cy, outerR, innerR, points) {
    ctx.beginPath();
    const total = points * 2;
    for (let i = 0; i < total; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / points - Math.PI / 2;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = "#277911";
    ctx.fill();
  }

  async function renderPosterCanvas() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const showUnavailable = els.posterShowUnavailable.checked;
    const showDate = els.posterShowDate.checked;
    const currency = dataState.store.currency || "جنيه";
    const visibleItems = (dataState.items || []).filter(
      (item) => showUnavailable || isAvailable(item.availability)
    );
    const activeOffers = (dataState.dailyOffers || []).filter((o) => o && o.enabled !== false);
    const primaryOffer = activeOffers[0] || null;
    const hasOffer = Boolean(primaryOffer);

    const W = 1080;
    const headerH = 175;
    const heroH = 260;
    const offerH = hasOffer ? 275 : 24;
    const rowH = 122;
    const rowGap = 20;
    const listTopPad = 14;
    const itemsBlockH =
      visibleItems.length > 0
        ? visibleItems.length * rowH + (visibleItems.length - 1) * rowGap + 24
        : 120;
    const footerH = 165;
    const H = headerH + heroH + offerH + listTopPad + itemsBlockH + footerH;

    const canvas = els.posterCanvas;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const [heroImg, offerImg, ...itemImgs] = await Promise.all([
      loadImage("assets/hero-dairy.png"),
      hasOffer ? loadImage(primaryOffer.icon) : Promise.resolve(null),
      ...visibleItems.map((it) => loadImage(it.icon)),
    ]);

    ctx.fillStyle = "#F8F7F2";
    ctx.fillRect(0, 0, W, H);

    // 1. Hero Section
    const heroY = headerH - 22;
    ctx.save();
    ctx.fillStyle = "#F8F7F2";
    ctx.fillRect(0, heroY, W, heroH + 22);
    if (heroImg) {
      const targetW = Math.round(W * 0.68);
      const targetH = heroH + 22;
      const scale = Math.max(targetW / heroImg.width, targetH / heroImg.height);
      const dw = heroImg.width * scale;
      const dh = heroImg.height * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, heroY, targetW, targetH);
      ctx.clip();
      ctx.drawImage(heroImg, 0, heroY + (targetH - dh) / 2, dw, dh);
      ctx.restore();
    }
    const heroGrad = ctx.createLinearGradient(W, 0, W * 0.14, 0);
    heroGrad.addColorStop(0, "#F8F7F2");
    heroGrad.addColorStop(0.42, "rgba(248, 247, 242, 0.94)");
    heroGrad.addColorStop(0.68, "rgba(248, 247, 242, 0.25)");
    heroGrad.addColorStop(1, "rgba(248, 247, 242, 0)");
    ctx.fillStyle = heroGrad;
    ctx.fillRect(0, heroY, W, heroH + 22);

    // Open/Closed status pill if closed
    if (dataState.store.isOpen === false) {
      ctx.font = "800 24px Cairo, sans-serif";
      const closedText = "مغلق حالياً";
      const cw = ctx.measureText(closedText).width + 44;
      roundRectPath(ctx, W - 48 - cw, heroY + 34, cw, 40, 20);
      ctx.fillStyle = "#FEE4E2";
      ctx.fill();
      ctx.fillStyle = "#B42318";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(closedText, W - 48 - cw / 2, heroY + 55);
    }

    const taglineLines = String(dataState.store.tagline || "").split("\n").filter(Boolean);
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#12283A";
    ctx.font = "800 40px Cairo, sans-serif";
    const line1 = taglineLines[0] || "منتجات ألبان طبيعية";
    const line2 = taglineLines.slice(1).join(" ") || "من المزرعة إلى بيتك";
    ctx.fillText(line1, W - 48, heroY + 105);
    ctx.fillText(line2, W - 48, heroY + 162);

    const line2Width = ctx.measureText(line2).width;
    const hx = W - 48 - line2Width - 34;
    const hy = heroY + 162;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.strokeStyle = "#4D9C28";
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.bezierCurveTo(-18, 0, -18, -14, -7, -14);
    ctx.bezierCurveTo(-2, -14, 0, -9, 0, -9);
    ctx.bezierCurveTo(0, -9, 2, -14, 7, -14);
    ctx.bezierCurveTo(18, -14, 18, 0, 0, 12);
    ctx.stroke();
    ctx.restore();

    if (showDate) {
      const todayStr = new Intl.DateTimeFormat("ar-EG", {
        weekday: "long",
        day: "numeric",
        month: "long",
      }).format(new Date());
      ctx.font = "700 24px Cairo, sans-serif";
      const dateText = `أسعار اليوم: ${todayStr}`;
      const dw = ctx.measureText(dateText).width + 38;
      roundRectPath(ctx, W - 48 - dw, heroY + 206, dw, 42, 21);
      ctx.fillStyle = "#EAF4E1";
      ctx.fill();
      ctx.fillStyle = "#277911";
      ctx.textAlign = "center";
      ctx.fillText(dateText, W - 48 - dw / 2, heroY + 228);
    }
    ctx.restore();

    // 2. Dark Navy Curved Header
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, headerH - 22);
    ctx.bezierCurveTo(W * 0.72, headerH + 22, W * 0.34, headerH - 36, 0, headerH + 4);
    ctx.closePath();
    ctx.fillStyle = "#12283A";
    ctx.fill();

    const storeTitle = dataState.store.name || "البحيري للألبان";
    ctx.font = "800 54px Cairo, sans-serif";
    const titleW = ctx.measureText(storeTitle).width;
    const cowW = 68;
    const totalBrandW = titleW + 20 + cowW;
    const brandStartX = (W - totalBrandW) / 2;

    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(storeTitle, brandStartX, 76);

    ctx.strokeStyle = "#5CB82B";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(brandStartX + 12, 118);
    ctx.quadraticCurveTo(brandStartX + titleW * 0.5, 102, brandStartX + titleW - 10, 114);
    ctx.stroke();

    drawCowHead(ctx, brandStartX + titleW + 52, 76, 1.55);
    ctx.restore();

    let cursorY = heroY + heroH + 14;

    // 3. Daily Offer Section (first active offer)
    if (hasOffer) {
      const offer = primaryOffer;
      const tabY = cursorY;
      const cardY = tabY + 38;
      const cardH = 216;
      const cardX = 44;
      const cardW = W - 88;

      ctx.save();
      ctx.shadowColor = "rgba(18, 40, 58, 0.08)";
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      roundRectPath(ctx, cardX, cardY, cardW, cardH, 36);
      const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
      cardGrad.addColorStop(0, "#E4F3D4");
      cardGrad.addColorStop(1, "#CCE9B2");
      ctx.fillStyle = cardGrad;
      ctx.fill();
      ctx.restore();

      const tabText = offer.badge || "عروض اليوم";
      ctx.font = "800 32px Cairo, sans-serif";
      const tabW = Math.max(250, ctx.measureText(tabText).width + 95);
      const tabX = W - 44 - tabW;
      ctx.save();
      ctx.shadowColor = "rgba(39, 121, 17, 0.25)";
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      roundRectPath(ctx, tabX, tabY, tabW, 56, 28);
      const tabGrad = ctx.createLinearGradient(tabX, tabY, tabX + tabW, tabY);
      tabGrad.addColorStop(0, "#3C941A");
      tabGrad.addColorStop(1, "#277911");
      ctx.fillStyle = tabGrad;
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 3;
      const gx = tabX + tabW - 44;
      const gy = tabY + 28;
      ctx.strokeRect(gx - 11, gy - 4, 22, 15);
      ctx.strokeRect(gx - 13, gy - 10, 26, 6);
      ctx.beginPath();
      ctx.moveTo(gx, gy - 10);
      ctx.lineTo(gx, gy + 11);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(tabText, tabX + (tabW - 36) / 2, tabY + 29);

      const sealX = cardX + cardW - 110;
      const sealY = cardY + cardH / 2 + 12;
      drawScallopedSeal(ctx, sealX, sealY, 76, 67, 16);
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "900 42px Cairo, sans-serif";
      ctx.fillText(String(offer.price ?? ""), sealX, sealY - 12);
      ctx.font = "700 24px Cairo, sans-serif";
      ctx.fillText(offer.currency || currency, sealX, sealY + 26);

      ctx.fillStyle = "#12283A";
      ctx.font = "800 42px Cairo, sans-serif";
      ctx.fillText(offer.title || "", cardX + cardW / 2 + 12, cardY + 86);
      ctx.fillStyle = "#1B3749";
      ctx.font = "700 30px Cairo, sans-serif";
      ctx.fillText(offer.subtitle || "بسعر خاص اليوم", cardX + cardW / 2 + 12, cardY + 138);

      if (activeOffers.length > 1) {
        ctx.fillStyle = "#277911";
        ctx.font = "700 22px Cairo, sans-serif";
        ctx.fillText(`+ ${activeOffers.length - 1} عروض إضافية على الموقع`, cardX + cardW / 2 + 12, cardY + 184);
      }

      if (offerImg) {
        const cleanedOffer = removeWhiteBackdrop(offerImg);
        const maxW = 215;
        const maxH = 160;
        const ratio = Math.min(maxW / offerImg.width, maxH / offerImg.height);
        const iw = offerImg.width * ratio;
        const ih = offerImg.height * ratio;
        ctx.drawImage(cleanedOffer, cardX + 36, cardY + (cardH - ih) / 2 + 6, iw, ih);
      }

      ctx.save();
      ctx.strokeStyle = "#277911";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cardX + 78, cardY + 26);
      ctx.lineTo(cardX + 68, cardY + 46);
      ctx.moveTo(cardX + 54, cardY + 34);
      ctx.lineTo(cardX + 56, cardY + 54);
      ctx.moveTo(cardX + 30, cardY + 54);
      ctx.lineTo(cardX + 48, cardY + 62);
      ctx.stroke();
      ctx.restore();

      cursorY = cardY + cardH + 26;
    } else {
      cursorY += 16;
    }

    // 4. Product Rows
    const cardX = 44;
    const cardW = W - 88;
    visibleItems.forEach((item, idx) => {
      const available = isAvailable(item.availability);
      const y = cursorY + idx * (rowH + rowGap);

      ctx.save();
      if (available) {
        ctx.shadowColor = "rgba(18, 40, 58, 0.06)";
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 4;
      }
      roundRectPath(ctx, cardX, y, cardW, rowH, 30);
      ctx.fillStyle = available ? "#FFFFFF" : "#E7E9E6";
      ctx.fill();
      ctx.restore();

      const iconCenterX = cardX + cardW - 92;
      const iconCenterY = y + rowH / 2;
      const img = itemImgs[idx];
      if (img) {
        ctx.save();
        if (!available) ctx.globalAlpha = 0.55;
        const source = available ? img : removeWhiteBackdrop(img);
        const maxW = 128;
        const maxH = 92;
        const ratio = Math.min(maxW / img.width, maxH / img.height);
        const iw = img.width * ratio;
        const ih = img.height * ratio;
        ctx.drawImage(source, iconCenterX - iw / 2, iconCenterY - ih / 2, iw, ih);
        ctx.restore();
      } else {
        ctx.save();
        if (!available) ctx.globalAlpha = 0.55;
        ctx.font = "56px Apple Color Emoji, Segoe UI Emoji, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.icon || "🥛", iconCenterX, iconCenterY);
        ctx.restore();
      }

      const pillW = 210;
      const pillH = 66;
      const pillX = cardX + 26;
      const pillY = y + (rowH - pillH) / 2;
      roundRectPath(ctx, pillX, pillY, pillW, pillH, 33);
      ctx.fillStyle = available ? "#EAF4E1" : "#DCE6D5";
      ctx.fill();

      ctx.fillStyle = available ? "#277911" : "#3E6C2E";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "800 34px Cairo, sans-serif";
      const priceStr = `${item.price} ${item.currency || currency}`;
      ctx.fillText(priceStr, pillX + pillW / 2, pillY + pillH / 2 + 2);

      const divX = pillX + pillW + 28;
      ctx.fillStyle = "#D3DBD2";
      ctx.fillRect(divX, y + 32, 2, rowH - 64);

      const textCenterX = (divX + (iconCenterX - 74)) / 2;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = available ? "#12283A" : "#768085";
      ctx.font = "800 36px Cairo, sans-serif";
      if (available) {
        ctx.fillText(item.title || "", textCenterX, y + rowH / 2 + 2);
      } else {
        ctx.fillText(item.title || "", textCenterX, y + rowH / 2 - 16);
        const badgeText = item.unavailableText || "غير متوفر حالياً";
        ctx.font = "700 22px Cairo, sans-serif";
        const bw = Math.max(200, ctx.measureText(badgeText).width + 44);
        roundRectPath(ctx, textCenterX - bw / 2, y + rowH / 2 + 12, bw, 34, 17);
        ctx.fillStyle = "#7E8A83";
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(badgeText, textCenterX, y + rowH / 2 + 30);
      }
    });

    // 5. Bottom Navy Dock
    const dockX = 28;
    const dockW = W - 56;
    const dockH = 122;
    const dockY = H - dockH - 22;
    roundRectPath(ctx, dockX, dockY, dockW, dockH, 42);
    ctx.fillStyle = "#12283A";
    ctx.fill();

    const ctaW = 450;
    const ctaH = 78;
    const ctaX = dockX + dockW - 30 - ctaW;
    const ctaY = dockY + (dockH - ctaH) / 2;
    roundRectPath(ctx, ctaX, ctaY, ctaW, ctaH, 39);
    const ctaGrad = ctx.createLinearGradient(0, ctaY, 0, ctaY + ctaH);
    ctaGrad.addColorStop(0, "#52AA23");
    ctaGrad.addColorStop(1, "#277911");
    ctx.fillStyle = ctaGrad;
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 38px Cairo, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("اطلب الآن", ctaX + ctaW / 2 - 22, ctaY + ctaH / 2 + 2);

    ctx.save();
    ctx.strokeStyle = "#FFFFFF";
    ctx.fillStyle = "#FFFFFF";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const cxCart = ctaX + ctaW - 88;
    const cyCart = ctaY + ctaH / 2;
    ctx.beginPath();
    ctx.moveTo(cxCart - 22, cyCart - 14);
    ctx.lineTo(cxCart - 12, cyCart - 14);
    ctx.lineTo(cxCart - 6, cyCart + 8);
    ctx.lineTo(cxCart + 16, cyCart + 8);
    ctx.lineTo(cxCart + 21, cyCart - 6);
    ctx.lineTo(cxCart - 10, cyCart - 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cxCart - 4, cyCart + 16, 3.2, 0, Math.PI * 2);
    ctx.arc(cxCart + 14, cyCart + 16, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
    ctx.fillRect(dockX + dockW / 2 - 1, dockY + 28, 2, dockH - 56);

    const phoneW = 450;
    const phoneH = 78;
    const phoneX = dockX + 30;
    const phoneY = dockY + (dockH - phoneH) / 2;
    roundRectPath(ctx, phoneX, phoneY, phoneW, phoneH, 39);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();

    ctx.save();
    ctx.fillStyle = "#277911";
    const px = phoneX + 58;
    const py = phoneY + phoneH / 2;
    ctx.beginPath();
    ctx.arc(px, py, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px + 2, py + 2, 7, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#12283A";
    ctx.font = "800 36px Cairo, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(dataState.store.phone || "01016567411", phoneX + phoneW / 2 + 22, phoneY + phoneH / 2 + 2);
  }

  function schedulePosterRender() {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(() => {
      renderPosterCanvas().catch((err) => console.error("Poster render error:", err));
    }, 80);
  }

  function syncShopBanner() {
    const isOpen = dataState.store.isOpen !== false;
    els.storeIsOpen.checked = isOpen;
    els.shopOpenBanner.classList.toggle("is-closed", !isOpen);
    els.shopOpenLabel.textContent = isOpen
      ? "حالة المحل الآن: مفتوح للطلبات"
      : "حالة المحل الآن: مغلق حالياً";
  }

  function syncFormsFromState() {
    els.storeName.value = dataState.store.name || "";
    els.storeCurrency.value = dataState.store.currency || "جنيه";
    els.storePhone.value = dataState.store.phone || "";
    els.storeWhatsapp.value = dataState.store.whatsapp || "";
    els.storeTagline.value = dataState.store.tagline || "";
    els.storeClosedMsg.value =
      dataState.store.closedMessage || "المحل مغلق حالياً، نستقبل طلباتكم قريباً";
    syncShopBanner();
  }

  function resizeUploadedImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 220;
          const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * ratio);
          canvas.height = Math.round(img.height * ratio);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/png"));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function renderOffersEditor() {
    els.offersList.innerHTML = "";
    const offers = dataState.dailyOffers || [];
    if (offers.length === 0) {
      els.offersList.innerHTML =
        '<p class="panel-subtitle" style="text-align:center; padding: 8px;">لا توجد عروض حالياً. اضغط "+ إضافة عرض" لإضافة عرض جديد.</p>';
      return;
    }

    offers.forEach((offer, index) => {
      const enabled = offer.enabled !== false;
      const card = document.createElement("div");
      card.className = `admin-item-card${enabled ? "" : " is-unavailable"}`;

      const top = document.createElement("div");
      top.className = "admin-item-top";

      const thumb = document.createElement("div");
      thumb.className = "admin-item-thumb";
      if (isImagePath(offer.icon)) {
        const img = document.createElement("img");
        img.src = offer.icon;
        img.alt = offer.title || "";
        thumb.appendChild(img);
      } else {
        thumb.innerHTML = `<span>🎁</span>`;
      }

      const enableWrap = document.createElement("label");
      enableWrap.className = "toggle-row";
      enableWrap.style.flex = "1";
      enableWrap.innerHTML = `
        <span>${enabled ? "عرض مفعل" : "عرض مخفي"}</span>
        <span class="switch">
          <input type="checkbox" ${enabled ? "checked" : ""} />
          <span class="slider"></span>
        </span>
      `;
      enableWrap.querySelector("input").addEventListener("change", (e) => {
        offer.enabled = e.target.checked;
        renderOffersEditor();
        schedulePosterRender();
      });

      const controls = document.createElement("div");
      controls.className = "admin-item-controls";

      const upBtn = document.createElement("button");
      upBtn.type = "button";
      upBtn.className = "mini-btn";
      upBtn.textContent = "↑";
      upBtn.disabled = index === 0;
      upBtn.addEventListener("click", () => {
        [offers[index - 1], offers[index]] = [offers[index], offers[index - 1]];
        renderOffersEditor();
        schedulePosterRender();
      });

      const downBtn = document.createElement("button");
      downBtn.type = "button";
      downBtn.className = "mini-btn";
      downBtn.textContent = "↓";
      downBtn.disabled = index === offers.length - 1;
      downBtn.addEventListener("click", () => {
        [offers[index + 1], offers[index]] = [offers[index], offers[index + 1]];
        renderOffersEditor();
        schedulePosterRender();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "mini-btn danger";
      delBtn.textContent = "حذف";
      delBtn.addEventListener("click", () => {
        offers.splice(index, 1);
        renderOffersEditor();
        schedulePosterRender();
      });

      controls.append(upBtn, downBtn, delBtn);
      top.append(thumb, enableWrap, controls);

      const fields = document.createElement("div");
      fields.className = "field-grid two-col";

      const badgeField = document.createElement("div");
      badgeField.className = "field";
      badgeField.innerHTML = `<label>نص الشارة</label>`;
      const badgeInput = document.createElement("input");
      badgeInput.type = "text";
      badgeInput.value = offer.badge || "عروض اليوم";
      badgeInput.addEventListener("input", () => {
        offer.badge = badgeInput.value;
        schedulePosterRender();
      });
      badgeField.appendChild(badgeInput);

      const priceField = document.createElement("div");
      priceField.className = "field";
      priceField.innerHTML = `<label>سعر العرض</label>`;
      const priceInput = document.createElement("input");
      priceInput.type = "number";
      priceInput.min = "0";
      priceInput.step = "1";
      priceInput.value = offer.price ?? 0;
      priceInput.addEventListener("input", () => {
        offer.price = Number(priceInput.value || 0);
        schedulePosterRender();
      });
      priceField.appendChild(priceInput);

      const titleField = document.createElement("div");
      titleField.className = "field";
      titleField.innerHTML = `<label>عنوان العرض</label>`;
      const titleInput = document.createElement("input");
      titleInput.type = "text";
      titleInput.value = offer.title || "";
      titleInput.addEventListener("input", () => {
        offer.title = titleInput.value;
        schedulePosterRender();
      });
      titleField.appendChild(titleInput);

      const subField = document.createElement("div");
      subField.className = "field";
      subField.innerHTML = `<label>الوصف الفرعي</label>`;
      const subInput = document.createElement("input");
      subInput.type = "text";
      subInput.value = offer.subtitle || "";
      subInput.addEventListener("input", () => {
        offer.subtitle = subInput.value;
        schedulePosterRender();
      });
      subField.appendChild(subInput);

      const iconField = document.createElement("div");
      iconField.className = "field";
      iconField.innerHTML = `<label>أيقونة العرض</label>`;
      const iconSelect = document.createElement("select");
      PRESET_ICONS.forEach((p) => {
        const opt = document.createElement("option");
        opt.value = p.value;
        opt.textContent = p.label;
        iconSelect.appendChild(opt);
      });
      iconSelect.value = PRESET_ICONS.some((p) => p.value === offer.icon)
        ? offer.icon
        : "assets/butter.png";
      iconSelect.addEventListener("change", () => {
        offer.icon = iconSelect.value;
        renderOffersEditor();
        schedulePosterRender();
      });
      iconField.appendChild(iconSelect);

      fields.append(badgeField, priceField, titleField, subField, iconField);
      card.append(top, fields);
      els.offersList.appendChild(card);
    });
  }

  function renderItemsEditor() {
    els.itemsList.innerHTML = "";
    dataState.items.forEach((item, index) => {
      const available = isAvailable(item.availability);
      const card = document.createElement("div");
      card.className = `admin-item-card${available ? "" : " is-unavailable"}`;

      const top = document.createElement("div");
      top.className = "admin-item-top";

      const thumb = document.createElement("div");
      thumb.className = "admin-item-thumb";
      if (isImagePath(item.icon)) {
        const img = document.createElement("img");
        img.src = item.icon;
        img.alt = item.title || "";
        thumb.appendChild(img);
      } else {
        const span = document.createElement("span");
        span.textContent = item.icon || "🥛";
        thumb.appendChild(span);
      }

      const availWrap = document.createElement("label");
      availWrap.className = "toggle-row";
      availWrap.style.flex = "1";
      availWrap.innerHTML = `
        <span>${available ? "متوفر للطلب" : "غير متوفر حالياً"}</span>
        <span class="switch">
          <input type="checkbox" ${available ? "checked" : ""} />
          <span class="slider"></span>
        </span>
      `;
      const availInput = availWrap.querySelector("input");
      availInput.addEventListener("change", () => {
        item.availability = availInput.checked;
        if (!item.availability && !item.unavailableText) {
          item.unavailableText = "غير متوفر حالياً";
        }
        renderItemsEditor();
        schedulePosterRender();
      });

      const controls = document.createElement("div");
      controls.className = "admin-item-controls";

      const upBtn = document.createElement("button");
      upBtn.type = "button";
      upBtn.className = "mini-btn";
      upBtn.textContent = "↑";
      upBtn.disabled = index === 0;
      upBtn.addEventListener("click", () => {
        [dataState.items[index - 1], dataState.items[index]] = [
          dataState.items[index],
          dataState.items[index - 1],
        ];
        renderItemsEditor();
        schedulePosterRender();
      });

      const downBtn = document.createElement("button");
      downBtn.type = "button";
      downBtn.className = "mini-btn";
      downBtn.textContent = "↓";
      downBtn.disabled = index === dataState.items.length - 1;
      downBtn.addEventListener("click", () => {
        [dataState.items[index + 1], dataState.items[index]] = [
          dataState.items[index],
          dataState.items[index + 1],
        ];
        renderItemsEditor();
        schedulePosterRender();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "mini-btn danger";
      delBtn.textContent = "حذف";
      delBtn.addEventListener("click", () => {
        dataState.items.splice(index, 1);
        renderItemsEditor();
        schedulePosterRender();
      });

      controls.append(upBtn, downBtn, delBtn);
      top.append(thumb, availWrap, controls);

      const fields = document.createElement("div");
      fields.className = "field-grid two-col";

      const titleField = document.createElement("div");
      titleField.className = "field";
      titleField.innerHTML = `<label>اسم المنتج</label>`;
      const titleInput = document.createElement("input");
      titleInput.type = "text";
      titleInput.value = item.title || "";
      titleInput.addEventListener("input", () => {
        item.title = titleInput.value;
        schedulePosterRender();
      });
      titleField.appendChild(titleInput);

      const priceField = document.createElement("div");
      priceField.className = "field";
      priceField.innerHTML = `<label>السعر (${dataState.store.currency || "جنيه"})</label>`;
      const priceInput = document.createElement("input");
      priceInput.type = "number";
      priceInput.min = "0";
      priceInput.step = "1";
      priceInput.value = item.price ?? 0;
      priceInput.addEventListener("input", () => {
        item.price = Number(priceInput.value || 0);
        schedulePosterRender();
      });
      priceField.appendChild(priceInput);

      const iconField = document.createElement("div");
      iconField.className = "field";
      iconField.innerHTML = `<label>أيقونة المنتج</label>`;
      const iconSelect = document.createElement("select");
      PRESET_ICONS.forEach((p) => {
        const opt = document.createElement("option");
        opt.value = p.value;
        opt.textContent = p.label;
        iconSelect.appendChild(opt);
      });
      const customOpt = document.createElement("option");
      customOpt.value = "__custom__";
      customOpt.textContent = "صورة / رمز مخصص";
      iconSelect.appendChild(customOpt);

      const isPreset = PRESET_ICONS.some((p) => p.value === item.icon);
      iconSelect.value = isPreset ? item.icon : "__custom__";
      iconSelect.addEventListener("change", () => {
        if (iconSelect.value !== "__custom__") {
          item.icon = iconSelect.value;
          renderItemsEditor();
          schedulePosterRender();
        }
      });
      iconField.appendChild(iconSelect);

      const uploadField = document.createElement("div");
      uploadField.className = "field";
      uploadField.innerHTML = `<label>رفع صورة أو مسار مخصص</label>`;
      const uploadRow = document.createElement("div");
      uploadRow.style.display = "flex";
      uploadRow.style.gap = "6px";
      uploadRow.style.alignItems = "center";

      const customPathInput = document.createElement("input");
      customPathInput.type = "text";
      customPathInput.dir = "ltr";
      customPathInput.placeholder = "assets/... أو 🥛";
      customPathInput.value = item.icon && item.icon.startsWith("data:") ? "صورة مرفوعة" : item.icon || "";
      customPathInput.addEventListener("input", () => {
        if (customPathInput.value !== "صورة مرفوعة") {
          item.icon = customPathInput.value.trim();
          schedulePosterRender();
        }
      });

      const uploadLabel = document.createElement("label");
      uploadLabel.className = "upload-label";
      uploadLabel.innerHTML = `<span>رفع</span><input type="file" accept="image/*" />`;
      uploadLabel.querySelector("input").addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          item.icon = await resizeUploadedImage(file);
          renderItemsEditor();
          schedulePosterRender();
          showToast("تم رفع الصورة بنجاح");
        } catch {
          showToast("تعذر قراءة الصورة");
        }
      });

      uploadRow.append(customPathInput, uploadLabel);
      uploadField.appendChild(uploadRow);

      fields.append(titleField, priceField, iconField, uploadField);
      card.append(top, fields);
      els.itemsList.appendChild(card);
    });
  }

  function exportJsonString() {
    return JSON.stringify(dataState, null, 2) + "\n";
  }

  function encodeUtf8Base64(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return btoa(binary);
  }

  async function downloadPosterPng() {
    await renderPosterCanvas();
    els.posterCanvas.toBlob((blob) => {
      if (!blob) {
        showToast("تعذر إنشاء صورة PNG");
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const dateStr = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `behiry-prices-${dateStr}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("تم تحميل قائمة الأسعار كصورة PNG");
    }, "image/png");
  }

  async function sharePosterPng() {
    await renderPosterCanvas();
    els.posterCanvas.toBlob(async (blob) => {
      if (!blob) return;
      const dateStr = new Date().toISOString().slice(0, 10);
      const file = new File([blob], `behiry-prices-${dateStr}.png`, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: `${dataState.store.name} - قائمة الأسعار`,
            text: `قائمة أسعار ${dataState.store.name} - للطلب: ${dataState.store.phone}`,
          });
        } catch (err) {
          if (err?.name !== "AbortError") showToast("تعذر مشاركة الصورة");
        }
      } else {
        downloadPosterPng();
      }
    }, "image/png");
  }

  // Auth & Session Caching
  function applySessionUI() {
    if (!adminSession || !adminSession.token) {
      els.authGate.classList.remove("hidden");
      els.dashboard.classList.add("hidden");
      els.sessionPill.classList.add("hidden");
      els.logoutBtn.classList.add("hidden");
      els.headerExportPngBtn.classList.add("hidden");
      return;
    }

    els.authGate.classList.add("hidden");
    els.dashboard.classList.remove("hidden");
    els.logoutBtn.classList.remove("hidden");
    els.headerExportPngBtn.classList.remove("hidden");
    els.sessionPill.classList.remove("hidden");

    if (adminSession.user) {
      els.sessionPill.innerHTML = `
        <img src="${adminSession.user.avatar_url || "assets/icon-192.png"}" alt="" />
        <span dir="ltr">@${adminSession.user.login}</span>
      `;
    }
  }

  async function loginWithToken(e) {
    if (e) e.preventDefault();
    const token = els.authToken.value.trim();
    if (!token) {
      showToast("يرجى إدخال رمز الدخول");
      return;
    }

    els.authLoginBtn.disabled = true;
    els.authLoginBtn.textContent = "جاري التحقق...";

    try {
      const headers = {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      };

      const [userRes, repoRes] = await Promise.all([
        fetch("https://api.github.com/user", { headers }),
        fetch(`https://api.github.com/repos/${TARGET_OWNER}/${TARGET_REPO}`, { headers }),
      ]);

      if (!userRes.ok || !repoRes.ok) {
        throw new Error("رمز الدخول غير صحيح");
      }

      const user = await userRes.json();

      adminSession = {
        token,
        user: {
          login: user.login,
          avatar_url: user.avatar_url,
        },
        cachedAt: Date.now(),
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(adminSession));
      applySessionUI();
      showToast(`مرحباً @${user.login}`);
    } catch (err) {
      showToast(err.message || "تعذر التحقق من رمز الدخول");
    } finally {
      els.authLoginBtn.disabled = false;
      els.authLoginBtn.textContent = "دخول";
    }
  }

  async function publishViaGithubWorkflow() {
    if (!adminSession || !adminSession.token) {
      adminSession = null;
      applySessionUI();
      return;
    }

    const url = `https://api.github.com/repos/${TARGET_OWNER}/${TARGET_REPO}/actions/workflows/${TARGET_WORKFLOW}/dispatches`;

    els.workflowPublishBtn.disabled = true;
    els.workflowPublishBtn.textContent = "جاري النشر...";

    try {
      const payload_b64 = encodeUtf8Base64(exportJsonString());
      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${adminSession.token}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ref: TARGET_BRANCH,
          inputs: { payload_b64 },
        }),
      });

      if (res.status !== 204 && !res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || `HTTP ${res.status}`);
      }

      localStorage.setItem(OVERRIDE_KEY, exportJsonString());
      showToast("تم إرسال التحديث بنجاح! سيظهر على الموقع خلال ثوانٍ.");
    } catch (err) {
      console.error("Workflow dispatch failed:", err);
      showToast(`تعذر النشر التلقائي (${err.message}). يمكنك تحميل data.json.`);
    } finally {
      els.workflowPublishBtn.disabled = false;
      els.workflowPublishBtn.textContent = "نشر التحديث الآن";
    }
  }

  async function init() {
    const savedSession = localStorage.getItem(SESSION_KEY);
    if (savedSession) {
      try {
        adminSession = JSON.parse(savedSession);
      } catch {
        localStorage.removeItem(SESSION_KEY);
      }
    }
    applySessionUI();

    const override = localStorage.getItem(OVERRIDE_KEY);
    if (override) {
      try {
        dataState = JSON.parse(override);
      } catch {
        localStorage.removeItem(OVERRIDE_KEY);
      }
    }

    if (!override) {
      try {
        const res = await fetch(`./data.json?t=${Date.now()}`, { cache: "no-store" });
        if (res.ok) {
          dataState = await res.json();
        }
      } catch (err) {
        console.error("Failed to fetch data.json:", err);
      }
    }

    if (!Array.isArray(dataState.dailyOffers)) {
      dataState.dailyOffers = dataState.dailyOffer ? [dataState.dailyOffer] : [];
    }

    syncFormsFromState();
    renderOffersEditor();
    renderItemsEditor();
    renderPosterCanvas();
  }

  // Event Bindings
  if (els.authForm) {
    els.authForm.addEventListener("submit", loginWithToken);
  } else {
    els.authLoginBtn.addEventListener("click", loginWithToken);
  }

  els.logoutBtn.addEventListener("click", () => {
    localStorage.removeItem(SESSION_KEY);
    adminSession = null;
    els.authToken.value = "";
    applySessionUI();
    showToast("تم تسجيل الخروج ومسح الجلسة");
  });

  els.storeIsOpen.addEventListener("change", () => {
    dataState.store.isOpen = els.storeIsOpen.checked;
    syncShopBanner();
    schedulePosterRender();
  });

  [
    [els.storeName, (v) => (dataState.store.name = v)],
    [els.storeCurrency, (v) => (dataState.store.currency = v)],
    [els.storePhone, (v) => (dataState.store.phone = v)],
    [els.storeWhatsapp, (v) => (dataState.store.whatsapp = v)],
    [els.storeTagline, (v) => (dataState.store.tagline = v)],
    [els.storeClosedMsg, (v) => (dataState.store.closedMessage = v)],
  ].forEach(([el, setter]) => {
    el.addEventListener("input", () => {
      setter(el.value);
      schedulePosterRender();
    });
  });

  els.posterShowUnavailable.addEventListener("change", schedulePosterRender);
  els.posterShowDate.addEventListener("change", schedulePosterRender);

  els.addOfferBtn.addEventListener("click", () => {
    if (!Array.isArray(dataState.dailyOffers)) dataState.dailyOffers = [];
    dataState.dailyOffers.push({
      id: `offer-${Date.now()}`,
      enabled: true,
      badge: "عرض خاص",
      title: "عرض جديد",
      subtitle: "بسعر خاص اليوم",
      price: 100,
      currency: dataState.store.currency || "جنيه",
      icon: "assets/butter.png",
      availability: true,
    });
    renderOffersEditor();
    schedulePosterRender();
    showToast("تمت إضافة عرض جديد");
  });

  els.addItemBtn.addEventListener("click", () => {
    dataState.items.push({
      id: `item-${Date.now()}`,
      icon: "assets/cow-milk.png",
      title: "منتج جديد",
      price: 50,
      availability: true,
    });
    renderItemsEditor();
    schedulePosterRender();
    showToast("تمت إضافة منتج جديد");
  });

  els.workflowPublishBtn.addEventListener("click", publishViaGithubWorkflow);

  els.savePreviewBtn.addEventListener("click", () => {
    localStorage.setItem(OVERRIDE_KEY, exportJsonString());
    showToast("تم حفظ التعديلات للمعاينة في المتجر");
  });

  els.downloadJsonBtn.addEventListener("click", () => {
    const blob = new Blob([exportJsonString()], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "data.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("تم تحميل ملف data.json");
  });

  els.copyJsonBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(exportJsonString());
      showToast("تم نسخ كود JSON إلى الحافظة");
    } catch {
      showToast("تعذر النسخ التلقائي");
    }
  });

  els.resetDefaultBtn.addEventListener("click", async () => {
    localStorage.removeItem(OVERRIDE_KEY);
    const res = await fetch(`./data.json?t=${Date.now()}`, { cache: "no-store" });
    if (res.ok) {
      dataState = await res.json();
      if (!Array.isArray(dataState.dailyOffers)) {
        dataState.dailyOffers = dataState.dailyOffer ? [dataState.dailyOffer] : [];
      }
      syncFormsFromState();
      renderOffersEditor();
      renderItemsEditor();
      renderPosterCanvas();
      showToast("تمت استعادة البيانات الأصلية من data.json");
    }
  });

  els.downloadPngBtn.addEventListener("click", downloadPosterPng);
  els.headerExportPngBtn.addEventListener("click", downloadPosterPng);
  els.sharePngBtn.addEventListener("click", sharePosterPng);

  init();
})();
