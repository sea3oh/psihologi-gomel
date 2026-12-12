(() => {
  "use strict";

  const body = document.body;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const on = (el, event, handler, options) => el && el.addEventListener(event, handler, options);

  /* ---------- header, progress ---------- */
  const header = document.querySelector(".header");
  const progress = document.querySelector(".progress span");

  const onScroll = () => {
    const y = window.scrollY || 0;
    if (header) header.classList.toggle("is-scrolled", y > 8);
    if (progress) {
      const height = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = `${height > 0 ? Math.min(100, (y / height) * 100) : 0}%`;
    }
  };
  onScroll();
  on(window, "scroll", onScroll, { passive: true });

  /* ---------- mobile menu ---------- */
  const burger = document.querySelector(".burger");
  const nav = document.getElementById("nav");
  let menuOpen = false;

  const menuFocusables = () => {
    if (!nav) return [];
    return [burger, ...all('a[href], button:not([disabled])', nav)].filter(
      (el) => el && el.getClientRects().length > 0
    );
  };

  const setMenu = (open, restoreFocus = true) => {
    if (!burger || !nav) return;
    menuOpen = open;
    burger.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
    body.classList.toggle("menu-open", open);
    if (open) {
      const first = all("a[href]", nav)[0];
      if (first) window.setTimeout(() => first.focus(), 40);
    } else if (restoreFocus) {
      burger.focus();
    }
  };

  on(burger, "click", () => setMenu(!menuOpen));

  on(document, "keydown", (event) => {
    if (!menuOpen) return;
    if (event.key === "Escape") {
      event.preventDefault();
      setMenu(false);
      return;
    }
    if (event.key !== "Tab") return;
    const items = menuFocusables();
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  on(nav, "click", (event) => {
    if (event.target.closest("a[href]")) setMenu(false, false);
  });

  on(document, "click", (event) => {
    if (!menuOpen || !nav || !burger) return;
    if (!nav.contains(event.target) && !burger.contains(event.target)) setMenu(false, false);
  });

  on(window, "resize", () => {
    if (window.innerWidth > 900 && menuOpen) setMenu(false, false);
  });

  /* ---------- reveal ---------- */
  const revealItems = all("[data-reveal]");
  if (!reduced && "IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -8% 0px" }
    );
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-in"));
  }

  /* ---------- topics ---------- */
  const topicsRoot = document.querySelector("[data-topics]");
  if (topicsRoot) {
    const topics = all(".topic", topicsRoot);
    const panel = topicsRoot.querySelector("[data-topic-panel]");
    const panelNum = topicsRoot.querySelector("[data-topic-num]");
    const panelTitle = topicsRoot.querySelector("[data-topic-title]");
    const panelText = topicsRoot.querySelector("[data-topic-text]");
    const desktop = window.matchMedia("(min-width: 901px)");
    const pad = (n) => String(n).padStart(2, "0");

    const titleOf = (item) => (item.querySelector(".topic__name")?.textContent || "").trim();
    const noteOf = (item) => (item.querySelector(".topic__note")?.textContent || "").trim();

    const activate = (item, index) => {
      if (!item) return;
      topics.forEach((topic) => topic.classList.remove("is-active"));
      item.classList.add("is-active");
      if (panelNum) panelNum.textContent = `${pad(index + 1)} / ${pad(topics.length)}`;
      if (panelTitle) panelTitle.textContent = titleOf(item);
      if (panelText) panelText.textContent = noteOf(item);
      if (panel) panel.setAttribute("aria-label", `Запрос: ${titleOf(item)}`);
    };

    topics.forEach((item, index) => {
      const summary = item.querySelector("summary");
      on(summary, "click", (event) => {
        if (desktop.matches) {
          event.preventDefault();
          activate(item, index);
        }
      });
      on(item, "toggle", () => {
        if (!desktop.matches && item.open) {
          topics.forEach((other) => {
            if (other !== item) other.open = false;
          });
        }
      });
    });

    const current = topics.find((item) => item.classList.contains("is-active")) || topics[0];
    if (current) activate(current, topics.indexOf(current));

    on(desktop, "change", () => {
      if (desktop.matches) {
        topics.forEach((item) => {
          item.open = false;
        });
        const active = topics.find((item) => item.classList.contains("is-active")) || topics[0];
        if (active) activate(active, topics.indexOf(active));
      }
    });
  }

  /* ---------- faq ---------- */
  const faqItems = all(".faq__item");
  const setFaq = (item, open) => {
    const button = item.querySelector(".faq__q");
    const answer = item.querySelector(".faq__a");
    if (!button || !answer) return;
    item.classList.toggle("is-open", open);
    button.setAttribute("aria-expanded", String(open));
    answer.style.maxHeight = open ? `${answer.scrollHeight}px` : "";
  };

  faqItems.forEach((item) => {
    const button = item.querySelector(".faq__q");
    on(button, "click", () => {
      const willOpen = !item.classList.contains("is-open");
      faqItems.forEach((other) => setFaq(other, false));
      if (willOpen) setFaq(item, true);
    });
  });

  on(window, "resize", () => {
    faqItems.forEach((item) => {
      if (item.classList.contains("is-open")) setFaq(item, true);
    });
  });

  /* ---------- copy ---------- */
  const toast = document.querySelector(".toast");
  let toastTimer;
  const showToast = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
  };

  const fallbackCopy = (text) => {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.top = "-1000px";
    body.appendChild(field);
    field.select();
    try {
      document.execCommand("copy");
    } catch (error) {
      /* silent */
    }
    field.remove();
  };

  all("[data-copy]").forEach((button) => {
    on(button, "click", async () => {
      const text = button.getAttribute("data-copy") || "";
      if (!text) return;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        } else {
          fallbackCopy(text);
        }
        showToast("Номер скопирован");
      } catch (error) {
        fallbackCopy(text);
        showToast("Номер скопирован");
      }
    });
  });

  /* ---------- mobile cta ---------- */
  const mobileCta = document.querySelector(".mobile-cta");
  if (mobileCta) {
    const hero = document.querySelector(".hero");
    const booking = document.querySelector("#booking");
    if ("IntersectionObserver" in window && hero) {
      let heroVisible = true;
      let bookingVisible = false;
      const updateCta = () => mobileCta.classList.toggle("is-visible", !heroVisible && !bookingVisible);
      new IntersectionObserver(
        (entries) => {
          heroVisible = entries[0].isIntersecting;
          updateCta();
        },
        { threshold: 0.04 }
      ).observe(hero);
      if (booking) {
        new IntersectionObserver(
          (entries) => {
            bookingVisible = entries[0].isIntersecting;
            updateCta();
          },
          { threshold: 0.12 }
        ).observe(booking);
      }
    } else {
      on(window, "scroll", () => mobileCta.classList.toggle("is-visible", window.scrollY > 620), {
        passive: true,
      });
    }
  }

  /* ---------- portrait parallax ---------- */
  if (!reduced && window.matchMedia("(pointer: fine)").matches) {
    const figures = all("[data-parallax]");
    if (figures.length) {
      let ticking = false;
      const updateParallax = () => {
        figures.forEach((figure) => {
          const rect = figure.getBoundingClientRect();
          if (rect.bottom < -100 || rect.top > window.innerHeight + 100) return;
          const center = rect.top + rect.height / 2 - window.innerHeight / 2;
          const shift = Math.max(-6, Math.min(6, (center / window.innerHeight) * -6));
          figure.style.transform = `translate3d(0, ${shift.toFixed(2)}px, 0)`;
        });
        ticking = false;
      };
      on(
        window,
        "scroll",
        () => {
          if (!ticking) {
            ticking = true;
            window.requestAnimationFrame(updateParallax);
          }
        },
        { passive: true }
      );
      updateParallax();
    }
  }

  /* ---------- pointer glow ---------- */
  if (!reduced && window.matchMedia("(pointer: fine)").matches) {
    const glow = document.createElement("div");
    glow.className = "cursor-glow";
    glow.setAttribute("aria-hidden", "true");
    body.appendChild(glow);
    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let currentX = targetX;
    let currentY = targetY;
    let active = false;

    on(document, "mousemove", (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      if (!active) {
        active = true;
        glow.style.opacity = "1";
      }
    });
    on(document, "mouseleave", () => {
      active = false;
      glow.style.opacity = "0";
    });

    const loop = () => {
      currentX += (targetX - currentX) * 0.085;
      currentY += (targetY - currentY) * 0.085;
      glow.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
      window.requestAnimationFrame(loop);
    };
    loop();
  }

  /* ---------- catalog filters ---------- */
  const catalogRoot = document.querySelector("[data-catalog]");
  if (catalogRoot) {
    const cards = all(".card", catalogRoot);
    const cityButtons = all("[data-filter-city]");
    const formatButtons = all("[data-filter-format]");
    const search = document.querySelector("[data-search]");
    const count = document.querySelector("[data-count]");
    const empty = document.querySelector("[data-empty]");
    let city = "all";
    let format = "all";
    let query = "";
    let searchTimer;

    const normalize = (value) =>
      (value || "")
        .toLowerCase()
        .replace(/ё/g, "е")
        .replace(/\s+/g, " ")
        .trim();

    const apply = () => {
      let shown = 0;
      cards.forEach((card) => {
        const formats = (card.dataset.formats || "").split(" ").filter(Boolean);
        const okCity = city === "all" || card.dataset.city === city;
        const okFormat = format === "all" || formats.includes(format);
        const okQuery = !query || normalize(card.dataset.search).includes(query);
        const visible = okCity && okFormat && okQuery;
        card.hidden = !visible;
        if (visible) shown += 1;
      });
      if (count) count.innerHTML = `Показано <strong>${shown}</strong> из ${cards.length}`;
      if (empty) empty.hidden = shown !== 0;
    };

    const selectCity = (button) => {
      city = button.dataset.filterCity || "all";
      cityButtons.forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      apply();
    };

    const selectFormat = (button) => {
      format = button.dataset.filterFormat || "all";
      formatButtons.forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      apply();
    };

    cityButtons.forEach((button) => on(button, "click", () => selectCity(button)));
    formatButtons.forEach((button) => on(button, "click", () => selectFormat(button)));

    on(search, "input", () => {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => {
        query = normalize(search.value);
        apply();
      }, 120);
    });

    const reset = document.querySelector("[data-reset]");
    on(reset, "click", () => {
      if (search) search.value = "";
      query = "";
      const allCity = cityButtons.find((button) => button.dataset.filterCity === "all");
      const allFormat = formatButtons.find((button) => button.dataset.filterFormat === "all");
      if (allCity) selectCity(allCity);
      if (allFormat) selectFormat(allFormat);
      if (search) search.focus();
    });

    cityButtons.forEach((button) =>
      button.setAttribute("aria-pressed", String(button.classList.contains("is-active")))
    );
    formatButtons.forEach((button) =>
      button.setAttribute("aria-pressed", String(button.classList.contains("is-active")))
    );
    apply();
  }
})();
