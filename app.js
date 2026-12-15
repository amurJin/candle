/* ==========================================================================
   OURÉNOS 100% JSON-DRIVEN CONTENT ENGINE & INTERACTIVE SCRIPTS
   Toàn bộ nội dung văn bản, sản phẩm, tầng hương & liên kết được tải từ data/*.json
   ========================================================================== */

(() => {
  document.documentElement.classList.add("js-enabled");

  const esc = (value) =>
    String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let revealObserver = null;

  if (!prefersReducedMotion && "IntersectionObserver" in window) {
    revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -24px 0px" }
    );
  }

  const observeReveals = (root = document) => {
    root.querySelectorAll("[data-reveal]").forEach((el, index) => {
      if (!revealObserver) {
        el.classList.add("is-visible");
        return;
      }
      if (!el.style.getPropertyValue("--reveal-delay")) {
        el.style.setProperty("--reveal-delay", `${(index % 3) * 80}ms`);
      }
      revealObserver.observe(el);
    });
  };

  const fetchJson = async (url) => {
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`HTTP ${res.status} (${url})`);
    return res.json();
  };

  const renderSocialCluster = (social, labels) => {
    const zaloUrl = esc(social?.zalo || "#");
    const fbUrl = esc(social?.facebook || "#");
    const tiktokUrl = esc(social?.tiktok || "#");
    return `
      <div class="social-cta-group">
        <a class="social-btn social-btn--zalo" href="${zaloUrl}" target="_blank" rel="noopener noreferrer">${esc(labels.ctaZalo)}</a>
        <a class="social-btn social-btn--facebook" href="${fbUrl}" target="_blank" rel="noopener noreferrer">${esc(labels.ctaFacebook)}</a>
        <a class="social-btn social-btn--tiktok" href="${tiktokUrl}" target="_blank" rel="noopener noreferrer">${esc(labels.ctaTikTok)}</a>
      </div>`;
  };

  const renderSharedShell = (site, fragrances, pageKey) => {
    const common = site.common;
    const page = site.pages[pageKey] || {};
    const brand = fragrances.brand || {};
    const social = brand.social || {};

    if (page.title) document.title = page.title;
    if (page.description) {
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) metaDesc.setAttribute("content", page.description);
    }

    const skipEl = document.querySelector("[data-component='skip']");
    if (skipEl) skipEl.textContent = common.skipLink;

    const annEl = document.querySelector("[data-component='announcement']");
    if (annEl) {
      const ann = page.announcement || common.announcement;
      annEl.innerHTML = `<span>${esc(ann.text)}</span><a href="${esc(ann.linkHref)}">${esc(ann.linkLabel)}</a>`;
    }

    const headerEl = document.querySelector("[data-component='header']");
    if (headerEl) {
      const activeGroup = page.navGroup || "";
      const navHtml = common.nav
        .map((item) => {
          const current = item.page === activeGroup ? ' aria-current="page"' : "";
          return `<a href="${esc(item.href)}"${current}>${esc(item.label)}</a>`;
        })
        .join("");

      headerEl.innerHTML = `
        <div class="header-inner">
          <a class="wordmark" href="index.html" aria-label="${esc(common.wordmarkAria)}">${esc(common.wordmark)}</a>
          <button class="menu-toggle" type="button" aria-label="${esc(common.menuToggleAria)}" aria-expanded="false">☰</button>
          <nav class="main-nav" aria-label="${esc(common.navAria)}">${navHtml}</nav>
          <div class="header-social" aria-label="${esc(common.socialAria)}">
            <a class="header-social-link" href="${esc(social.zalo || "#")}" target="_blank" rel="noopener noreferrer">${esc(common.socialLabels.zalo)}</a>
            <a class="header-social-link" href="${esc(social.facebook || "#")}" target="_blank" rel="noopener noreferrer">${esc(common.socialLabels.facebook)}</a>
            <a class="header-social-link" href="${esc(social.tiktok || "#")}" target="_blank" rel="noopener noreferrer">${esc(common.socialLabels.tiktok)}</a>
          </div>
        </div>`;

      const onScroll = () => headerEl.classList.toggle("is-scrolled", window.scrollY > 12);
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();

      const menuToggle = headerEl.querySelector(".menu-toggle");
      const mainNav = headerEl.querySelector(".main-nav");
      if (menuToggle && mainNav) {
        menuToggle.addEventListener("click", () => {
          const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
          menuToggle.setAttribute("aria-expanded", String(!isOpen));
          mainNav.classList.toggle("is-open", !isOpen);
        });
        mainNav.querySelectorAll("a").forEach((link) => {
          link.addEventListener("click", () => {
            menuToggle.setAttribute("aria-expanded", "false");
            mainNav.classList.remove("is-open");
          });
        });
      }
    }

    const bcEl = document.querySelector("[data-component='breadcrumbs']");
    if (bcEl && Array.isArray(page.breadcrumbs)) {
      const items = [
        `<a href="index.html">${esc(common.breadcrumbHome)}</a>`,
        ...page.breadcrumbs.map((b, idx) => {
          const isLast = idx === page.breadcrumbs.length - 1;
          return isLast || !b.href
            ? `<span aria-current="page">${esc(b.label)}</span>`
            : `<a href="${esc(b.href)}">${esc(b.label)}</a>`;
        })
      ];
      bcEl.innerHTML = items.join("<span>/</span>");
    }

    const consultEl = document.querySelector("[data-component='consult']");
    if (consultEl) {
      const banner = { ...common.consultBanner, ...(page.consultOverride || {}) };
      const btns = common.consultBanner.buttons
        .map(
          (b) => `<a class="social-btn ${esc(b.class)}" href="${esc(social[b.channel] || "#")}" target="_blank" rel="noopener noreferrer">${esc(b.label)}</a>`
        )
        .join("");
      consultEl.innerHTML = `
        <div class="container">
          <p class="eyebrow">${esc(banner.eyebrow)}</p>
          <h2>${esc(banner.heading)}</h2>
          <p class="lead" style="margin-inline: auto;">${esc(banner.lead)}</p>
          <div class="social-cta-group">${btns}</div>
        </div>`;
    }

    const footerEl = document.querySelector("[data-component='footer']");
    if (footerEl) {
      const f = common.footer;
      const colsHtml = f.columns
        .map(
          (col) => `
          <div class="footer-col">
            <h4>${esc(col.title)}</h4>
            <ul class="footer-links">
              ${col.links
                .map((lnk) => {
                  const href = lnk.channel ? social[lnk.channel] || "#" : lnk.href;
                  const attrs = lnk.channel ? ' target="_blank" rel="noopener noreferrer"' : "";
                  return `<li><a href="${esc(href)}"${attrs}>${esc(lnk.label)}</a></li>`;
                })
                .join("")}
            </ul>
          </div>`
        )
        .join("");

      footerEl.innerHTML = `
        <div class="footer-grid">
          <div class="footer-col">
            <a class="wordmark wordmark-light" href="index.html">${esc(common.wordmark)}</a>
            <p style="margin-top: 1rem; color: var(--color-beige);">${esc(f.description)}</p>
          </div>
          ${colsHtml}
        </div>
        <div class="footer-bottom">
          <span>${esc(f.copyrightPrefix)} ${esc(brand.studioName || "")} · ${esc(brand.shortAddress || "")}</span>
          <span>${esc(f.bottomNote)}</span>
        </div>`;
    }
  };

  const buildProductCardHtml = (product, social, labels) => {
    const jarHtml = product.jarClass
      ? `<span class="product-visual ${esc(product.jarClass)}" data-label="${esc(product.jarLabel)}" aria-hidden="true"></span>`
      : "";
    return `
      <article class="product-card" data-category="${esc(product.category)}" data-reveal>
        <a class="product-photo" href="${esc(product.slug)}" aria-label="${esc(product.shortName)}">
          <img src="${esc(product.image)}" alt="${esc(product.imageAlt)}" width="640" height="800" loading="lazy">
          <span class="product-badge">${esc(product.badge)}</span>
          <span class="product-botanical-badge">${esc(product.botanicalTag)}</span>
          ${jarHtml}
        </a>
        <div class="product-body">
          <div class="product-meta">
            <div>
              <p class="eyebrow">${esc(product.cardEyebrow)}</p>
              <h3><a href="${esc(product.slug)}">${esc(product.shortName)}</a></h3>
            </div>
            <span class="product-price">${esc(product.priceFormatted)}</span>
          </div>
          <p class="product-description">${esc(product.summary)}</p>
          <div class="product-card-actions">
            <a class="text-link" href="${esc(product.slug)}">${esc(labels.detailLink)}</a>
            <div class="mini-social-row">
              <a class="mini-social-link" href="${esc(social?.zalo || "#")}" target="_blank" rel="noopener noreferrer">Zalo</a>
              <a class="mini-social-link" href="${esc(social?.facebook || "#")}" target="_blank" rel="noopener noreferrer">FB</a>
              <a class="mini-social-link" href="${esc(social?.tiktok || "#")}" target="_blank" rel="noopener noreferrer">TikTok</a>
            </div>
          </div>
        </div>
      </article>`;
  };

  const renderPyramidCards = (items) =>
    (items || [])
      .map(
        (item) => `
      <article class="pyramid-card" data-reveal>
        <span class="pyramid-ratio">${esc(item.badge)}</span>
        <h3>${esc(item.title)}</h3>
        <p>${esc(item.description)}</p>
      </article>`
      )
      .join("");

  const renderSplitHero = (hero, social) => {
    const primaryHref = hero.primaryChannel ? social?.[hero.primaryChannel] || "#" : hero.primaryHref;
    const primaryTarget = hero.primaryChannel ? ' target="_blank" rel="noopener noreferrer"' : "";
    const secondaryHref = hero.secondaryChannel ? social?.[hero.secondaryChannel] || "#" : social?.zalo || "#";

    const actionsHtml = hero.primaryLabel
      ? `<div class="hero-actions">
          <a class="button button-primary" href="${esc(primaryHref)}"${primaryTarget}>${esc(hero.primaryLabel)}</a>
          ${hero.secondaryLabel ? `<a class="button button-outline" href="${esc(secondaryHref)}" target="_blank" rel="noopener noreferrer">${esc(hero.secondaryLabel)}</a>` : ""}
        </div>`
      : "";

    const pillHtml = hero.pill ? `<div style="margin-top: 1.25rem;"><span class="botanical-pill">${esc(hero.pill)}</span></div>` : "";

    return `
      <div class="page-hero-inner page-hero-split">
        <div>
          <p class="eyebrow">${esc(hero.eyebrow)}</p>
          <h1>${hero.titleHtml}</h1>
          <p class="lead">${esc(hero.lead)}</p>
          ${actionsHtml}
          ${pillHtml}
        </div>
        <div class="page-hero-media">
          <img src="${esc(hero.image)}" alt="${esc(hero.imageAlt)}" width="800" height="600" fetchpriority="high">
        </div>
      </div>`;
  };

  const renderTextHero = (hero) => `
    <div class="page-hero-inner">
      <p class="eyebrow">${esc(hero.eyebrow)}</p>
      <h1>${hero.titleHtml}</h1>
      <p class="lead">${esc(hero.lead)}</p>
    </div>`;

  const renderLongFormPage = (main, page, social, labels, extraAfterSectionsHtml = "") => {
    const tocItems = [
      ...(page.sections || []).map((s) => `<a href="#${esc(s.id)}">${esc(s.heading)}</a>`),
      ...(page.faqSection ? [`<a href="#${esc(page.faqSection.id)}">${esc(page.faqSection.heading)}</a>`] : []),
      ...(page.supportSection ? [`<a href="#${esc(page.supportSection.id)}">${esc(page.supportSection.tocLabel || page.supportSection.heading)}</a>`] : [])
    ].join("");

    const sectionsHtml = (page.sections || [])
      .map((s) => {
        const paras = (s.paragraphsHtml || []).map((p) => `<p>${p}</p>`).join("");
        const bullets = (s.bulletsHtml || []).length ? `<ul>${s.bulletsHtml.map((b) => `<li>${b}</li>`).join("")}</ul>` : "";
        const tableHtml = s.table
          ? `<div class="table-wrap"><table class="data-table">
              <thead><tr>${s.table.headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead>
              <tbody>${s.table.rows.map((r) => `<tr>${r.map((c, i) => `<td>${i === 0 ? `<strong>${esc(c)}</strong>` : esc(c)}</td>`).join("")}</tr>`).join("")}</tbody>
            </table></div>`
          : "";
        return `<section id="${esc(s.id)}"><p class="eyebrow">${esc(s.eyebrow)}</p><h2>${esc(s.heading)}</h2>${paras}${bullets}${tableHtml}</section>`;
      })
      .join("");

    const faqHtml = page.faqSection
      ? `<section id="${esc(page.faqSection.id)}">
          <p class="eyebrow">${esc(page.faqSection.eyebrow)}</p>
          <h2>${esc(page.faqSection.heading)}</h2>
          <div class="accordion-list">
            ${page.faqSection.items
              .map(
                (item) => `<details ${item.open ? "open" : ""}><summary>${esc(item.q)}<span class="accordion-icon">+</span></summary><p>${item.aHtml}</p></details>`
              )
              .join("")}
          </div>
        </section>`
      : "";

    const supportHtml = page.supportSection
      ? `<section id="${esc(page.supportSection.id)}">
          <p class="eyebrow">${esc(page.supportSection.eyebrow)}</p>
          <h2>${esc(page.supportSection.heading)}</h2>
          ${renderSocialCluster(social, labels)}
        </section>`
      : "";

    main.querySelector("[data-slot='hero']").innerHTML = renderTextHero(page.hero);
    main.querySelector("[data-slot='layout']").innerHTML = `
      <aside class="policy-nav" aria-label="${esc(page.tocTitle)}">
        <p class="eyebrow">${esc(page.tocTitle)}</p>
        ${tocItems}
      </aside>
      <article class="policy-content">${sectionsHtml}${faqHtml}${supportHtml}${extraAfterSectionsHtml}</article>`;
  };

  const renderPage = (site, products, fragrances, pageKey) => {
    const main = document.querySelector("#main-content");
    if (!main) return;
    const page = site.pages[pageKey];
    const social = fragrances.brand?.social || {};
    const labels = site.common.productLabels;

    if (pageKey === "home") {
      const h = page.hero;
      main.querySelector("[data-slot='hero']").innerHTML = `
        <div class="hero-grid">
          <div class="hero-copy">
            <p class="eyebrow">${esc(h.eyebrow)}</p>
            <h1 id="hero-heading">${h.titleHtml}</h1>
            <p class="lead">${esc(h.lead)}</p>
            <div class="hero-actions">
              <a class="button button-primary" href="${esc(h.primaryHref)}">${esc(h.primaryLabel)}</a>
              <a class="button button-outline" href="${esc(social.zalo || "#")}" target="_blank" rel="noopener noreferrer">${esc(h.secondaryLabel)}</a>
            </div>
            <div class="hero-meta-row">
              <span class="botanical-pill">${esc(h.pill)}</span>
              <p class="hero-note">${esc(h.note)}</p>
            </div>
          </div>
          <div class="hero-media">
            <figure class="hero-frame">
              <img src="${esc(h.image)}" alt="${esc(h.imageAlt)}" width="800" height="1000" fetchpriority="high">
              <figcaption class="hero-caption-card">
                <div><strong>${esc(h.captionTitle)}</strong><span>${esc(h.captionSub)}</span></div>
                <span class="flame-dot" aria-hidden="true"></span>
              </figcaption>
            </figure>
          </div>
        </div>`;

      main.querySelector("[data-slot='intro']").innerHTML = `
        <div class="container">
          <p class="eyebrow">${esc(page.intro.eyebrow)}</p>
          <p class="serif-copy">${page.intro.copyHtml}</p>
          <a class="text-link" href="${esc(page.intro.linkHref)}">${esc(page.intro.linkLabel)}</a>
        </div>`;

      const featCards = products.filter((p) => p.featured).map((p) => buildProductCardHtml(p, social, labels)).join("");
      main.querySelector("[data-slot='featured']").innerHTML = `
        <div class="section-inner">
          <div class="section-heading" data-reveal>
            <div><p class="eyebrow">${esc(page.featured.eyebrow)}</p><h2>${page.featured.headingHtml}</h2></div>
            <a class="text-link" href="${esc(page.featured.linkHref)}">${esc(page.featured.linkLabel)}</a>
          </div>
          <div class="product-grid">${featCards}</div>
        </div>`;

      const st = page.story;
      main.querySelector("[data-slot='story']").innerHTML = `
        <div class="story-image" data-reveal><img src="${esc(st.image)}" alt="${esc(st.imageAlt)}" width="800" height="700" loading="lazy"></div>
        <div class="story-copy" data-reveal>
          <p class="eyebrow">${esc(st.eyebrow)}</p>
          <h2>${st.headingHtml}</h2>
          <p class="lead">${esc(st.lead)}</p>
          <a class="text-link" href="${esc(st.linkHref)}">${esc(st.linkLabel)}</a>
        </div>`;

      main.querySelector("[data-slot='pyramid']").innerHTML = `
        <div class="section-inner">
          <div class="section-heading" data-reveal>
            <div><p class="eyebrow">${esc(page.pyramidSection.eyebrow)}</p><h2>${page.pyramidSection.headingHtml}</h2></div>
            <a class="text-link" href="${esc(page.pyramidSection.linkHref)}">${esc(page.pyramidSection.linkLabel)}</a>
          </div>
          <div class="pyramid-grid">${renderPyramidCards(fragrances.pyramid)}</div>
        </div>`;

      const occ = page.occasionsSection;
      main.querySelector("[data-slot='occasions']").innerHTML = `
        <div class="section-inner">
          <div class="section-heading" data-reveal>
            <div><p class="eyebrow">${esc(occ.eyebrow)}</p><h2>${occ.headingHtml}</h2></div>
            <a class="text-link" href="${esc(occ.linkHref)}">${esc(occ.linkLabel)}</a>
          </div>
          <div class="occasion-grid">
            ${occ.items
              .map(
                (o) => `
              <a class="occasion-card" href="${esc(o.href)}" data-reveal>
                <img src="${esc(o.image)}" alt="${esc(o.alt)}" width="600" height="450" loading="lazy">
                <span>${esc(o.eyebrow)}</span>
                <strong>${o.titleHtml}</strong>
                <span>${esc(o.cta)}</span>
              </a>`
              )
              .join("")}
          </div>
        </div>`;
    } else if (pageKey === "products") {
      main.querySelector("[data-slot='hero']").innerHTML = renderSplitHero(page.hero, social);
      const tb = page.toolbar;
      const cardsHtml = products.map((p) => buildProductCardHtml(p, social, labels)).join("");
      const filtersHtml = tb.filters
        .map(
          (f, idx) => `<button class="filter-button${idx === 0 ? " is-active" : ""}" type="button" data-filter="${esc(f.key)}" aria-pressed="${idx === 0 ? "true" : "false"}">${esc(f.label)}</button>`
        )
        .join("");

      const colEl = main.querySelector("[data-slot='collection']");
      colEl.innerHTML = `
        <div class="section-inner">
          <div class="catalog-toolbar">
            <div>
              <p class="eyebrow">${esc(tb.eyebrow)}</p>
              <h2>${esc(tb.heading)} <span data-catalog-count style="color: var(--color-walnut-readable); font-size: 1.25rem;">(${String(products.length).padStart(2, "0")})</span></h2>
            </div>
            <div class="filter-list" role="group" aria-label="${esc(tb.filterAria)}">${filtersHtml}</div>
          </div>
          <div class="product-grid" data-products-grid>${cardsHtml}</div>
        </div>`;

      const countEl = colEl.querySelector("[data-catalog-count]");
      const btns = colEl.querySelectorAll("[data-filter]");
      btns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const filter = btn.dataset.filter;
          btns.forEach((b) => {
            const active = b === btn;
            b.classList.toggle("is-active", active);
            b.setAttribute("aria-pressed", String(active));
          });
          let count = 0;
          colEl.querySelectorAll("[data-category]").forEach((card) => {
            const match = filter === "all" || card.dataset.category === filter;
            card.hidden = !match;
            if (match) count += 1;
          });
          if (countEl) countEl.textContent = `(${String(count).padStart(2, "0")})`;
        });
      });
    } else if (["wood", "floral", "citrus", "signature"].includes(pageKey)) {
      const idMap = { wood: "tinh-tam", floral: "ngay-diu", citrus: "vuon-som", signature: "set-signature" };
      const product = products.find((p) => p.id === idMap[pageKey]);
      if (!product) return;

      const gallery = product.gallery?.length ? product.gallery : [{ src: product.image, alt: product.imageAlt, caption: product.name }];
      const thumbsHtml = gallery.length > 1
        ? `<div class="detail-thumbnails">${gallery
            .map(
              (g, idx) => `<button class="thumb" type="button" data-gallery-thumb data-src="${esc(g.src)}" data-alt="${esc(g.alt)}" data-caption="${esc(g.caption)}" aria-pressed="${idx === 0 ? "true" : "false"}"><img src="${esc(g.thumb || g.src)}" alt="${esc(g.alt)}" width="240" height="180"></button>`
            )
            .join("")}</div>`
        : "";

      const jarHtml = product.jarClass
        ? `<span class="product-visual ${esc(product.jarClass)}" data-label="${esc(product.jarLabel)}" aria-hidden="true"></span>`
        : "";
      const ratingHtml = product.rating
        ? `<div class="detail-rating"><span>★★★★★</span><a href="#reviews">${esc(product.rating.score)} (${esc(product.rating.count)} ${esc(labels.ratingSuffix)})</a></div>`
        : "";
      const notesHtml = product.notes?.length
        ? `<div class="scent-notes"><p class="eyebrow" style="margin-bottom: 0.25rem;">${esc(labels.notesTitle)}</p>${product.notes
            .map((n) => `<div class="scent-note-row"><span>${esc(n.tier)}</span><strong>${esc(n.value)}</strong></div>`)
            .join("")}</div>`
        : "";
      const accordionsHtml = product.accordions?.length
        ? `<div class="accordion-list" style="margin-top: 1.5rem;">${product.accordions
            .map((a) => `<details ${a.open ? "open" : ""}><summary>${esc(a.title)}<span class="accordion-icon">+</span></summary><p>${esc(a.body)}</p></details>`)
            .join("")}</div>`
        : "";

      const detailSlot = main.querySelector("[data-slot='detail']");
      detailSlot.innerHTML = `
        <div>
          <figure class="detail-main-photo">
            <img data-gallery-main src="${esc(gallery[0].src)}" alt="${esc(gallery[0].alt)}" width="800" height="1000" fetchpriority="high">
            <span class="product-botanical-badge">${esc(product.botanicalTag)}</span>
            ${jarHtml}
          </figure>
          <p data-gallery-caption class="eyebrow" style="margin-top: 0.75rem;">${esc(gallery[0].caption)}</p>
          ${thumbsHtml}
        </div>
        <div>
          <p class="eyebrow">${esc(product.eyebrow)}</p>
          <h1>${esc(product.name)}</h1>
          <p class="lead">${esc(product.lead)}</p>
          ${ratingHtml}
          <p class="detail-price">${esc(product.priceFormatted)} <span>${esc(product.priceNote)}</span></p>
          <div class="spec-pills">
            <span class="spec-pill">${esc(labels.weightLabel)} ${esc(product.weight)}</span>
            <span class="spec-pill">${esc(labels.burnLabel)} ${esc(product.burnHours)}</span>
            <span class="spec-pill">${esc(labels.cureLabel)} ${esc(product.cureDays)}</span>
          </div>
          ${notesHtml}
          <div class="social-cta-box">
            <p class="eyebrow">${esc(labels.ctaEyebrow)}</p>
            <p class="social-cta-note">${esc(labels.ctaPrefix)} <strong>${esc(product.shortName)}</strong> ${esc(labels.ctaSuffix)}</p>
            ${renderSocialCluster(social, labels)}
          </div>
          ${accordionsHtml}
        </div>`;

      const mainImg = detailSlot.querySelector("[data-gallery-main]");
      const captionEl = detailSlot.querySelector("[data-gallery-caption]");
      detailSlot.querySelectorAll("[data-gallery-thumb]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (mainImg && btn.dataset.src) mainImg.src = btn.dataset.src;
          if (mainImg && btn.dataset.alt) mainImg.alt = btn.dataset.alt;
          if (captionEl && btn.dataset.caption) captionEl.textContent = btn.dataset.caption;
          detailSlot.querySelectorAll("[data-gallery-thumb]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        });
      });

      const reviewSlot = main.querySelector("[data-slot='review']");
      if (reviewSlot && product.review) {
        reviewSlot.innerHTML = `
          <div class="container">
            <p class="eyebrow">${esc(labels.reviewEyebrow)}</p>
            <p class="serif-copy">${esc(product.review.quote)}</p>
            <p class="eyebrow" style="margin-bottom: 0;">${esc(product.review.author)}</p>
          </div>`;
      }
    } else if (pageKey === "accessories") {
      main.querySelector("[data-slot='hero']").innerHTML = renderSplitHero(page.hero, social);
      main.querySelector("[data-slot='body']").innerHTML = `
        <div class="section-inner">
          <div class="pyramid-grid">${renderPyramidCards(fragrances.accessories)}</div>
          <div class="social-cta-box" data-reveal style="margin-top: 2.5rem;">
            <p class="eyebrow">${esc(page.ctaBox.eyebrow)}</p>
            <p class="social-cta-note">${esc(page.ctaBox.note)}</p>
            ${renderSocialCluster(social, labels)}
          </div>
        </div>`;
    } else if (pageKey === "sleep") {
      main.querySelector("[data-slot='hero']").innerHTML = renderSplitHero(page.hero, social);
      const ls = page.listSection;
      const matched = products.filter((p) => Array.isArray(p.needs) && p.needs.includes("ngu"));
      main.querySelector("[data-slot='list']").innerHTML = `
        <div class="section-inner">
          <div class="section-heading" data-reveal>
            <div><p class="eyebrow">${esc(ls.eyebrow)}</p><h2>${ls.headingHtml}</h2></div>
            <a class="text-link" href="${esc(ls.linkHref)}">${esc(ls.linkLabel)}</a>
          </div>
          ${matched
            .map(
              (item, idx) => `
            <article class="need-row" data-reveal>
              <div class="need-number">${String(idx + 1).padStart(2, "0")}</div>
              <div>
                <p class="eyebrow">${esc(item.needBadge || item.categoryLabel)}</p>
                <h3>${esc(item.name)}</h3>
                <p class="lead">${esc(item.lead)}</p>
                <div class="social-cta-group" style="margin-top: 1rem;">
                  <a class="button button-primary" href="${esc(item.slug)}">${esc(labels.viewDetailBtn)}</a>
                  <a class="social-btn social-btn--zalo" href="${esc(social.zalo || "#")}" target="_blank" rel="noopener noreferrer">${esc(labels.ctaZalo)}</a>
                  <a class="social-btn social-btn--facebook" href="${esc(social.facebook || "#")}" target="_blank" rel="noopener noreferrer">${esc(labels.ctaFacebook)}</a>
                  <a class="social-btn social-btn--tiktok" href="${esc(social.tiktok || "#")}" target="_blank" rel="noopener noreferrer">${esc(labels.ctaTikTok)}</a>
                </div>
              </div>
              <div class="need-photo"><img src="${esc(item.image)}" alt="${esc(item.imageAlt)}" width="720" height="540" loading="lazy"></div>
            </article>`
            )
            .join("")}
        </div>`;
      const tip = page.tipSection;
      main.querySelector("[data-slot='tip']").innerHTML = `
        <div class="section-inner article-content">
          <p class="eyebrow">${esc(tip.eyebrow)}</p>
          <h2>${esc(tip.heading)}</h2>
          <p>${tip.bodyHtml}</p>
          <a class="text-link" href="${esc(tip.linkHref)}">${esc(tip.linkLabel)}</a>
        </div>`;
    } else if (pageKey === "decor") {
      main.querySelector("[data-slot='hero']").innerHTML = renderSplitHero(page.hero, social);
      main.querySelector("[data-slot='body']").innerHTML = `
        <div class="section-inner">
          <div class="section-heading" data-reveal>
            <div><p class="eyebrow">${esc(page.spacesSection.eyebrow)}</p><h2>${page.spacesSection.headingHtml}</h2></div>
          </div>
          <div class="pyramid-grid">${renderPyramidCards(fragrances.decorSpaces)}</div>
          <div class="social-cta-box" data-reveal style="margin-top: 2.5rem;">
            <p class="eyebrow">${esc(page.ctaBox.eyebrow)}</p>
            <p class="social-cta-note">${esc(page.ctaBox.note)}</p>
            ${renderSocialCluster(social, labels)}
          </div>
        </div>`;
    } else if (pageKey === "gifts") {
      main.querySelector("[data-slot='hero']").innerHTML = renderSplitHero(page.hero, social);
      const os = page.optionsSection;
      main.querySelector("[data-slot='body']").innerHTML = `
        <div class="section-inner">
          <div class="section-heading" data-reveal>
            <div><p class="eyebrow">${esc(os.eyebrow)}</p><h2>${os.headingHtml}</h2></div>
            <a class="text-link" href="${esc(os.linkHref)}">${esc(os.linkLabel)}</a>
          </div>
          <div class="pyramid-grid">${renderPyramidCards(fragrances.giftOptions)}</div>
          <div class="social-cta-box" data-reveal style="margin-top: 2.5rem;">
            <p class="eyebrow">${esc(page.ctaBox.eyebrow)}</p>
            <p class="social-cta-note">${esc(page.ctaBox.note)}</p>
            ${renderSocialCluster(social, labels)}
          </div>
        </div>`;
    } else if (pageKey === "b2b") {
      main.querySelector("[data-slot='hero']").innerHTML = renderSplitHero(page.hero, social);
      const ts = page.tableSection;
      main.querySelector("[data-slot='body']").innerHTML = `
        <div class="section-inner">
          <div class="section-heading" data-reveal>
            <div><p class="eyebrow">${esc(ts.eyebrow)}</p><h2>${ts.headingHtml}</h2></div>
          </div>
          <div class="table-wrap" data-reveal>
            <table class="data-table">
              <thead><tr>${ts.headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead>
              <tbody>${fragrances.b2bPackages
                .map(
                  (r) => `<tr><td><strong>${esc(r.package)}</strong></td><td>${esc(r.minQty)}</td><td>${esc(r.customization)}</td><td>${esc(r.leadTime)}</td></tr>`
                )
                .join("")}</tbody>
            </table>
          </div>
          <div class="social-cta-box" data-reveal style="margin-top: 2rem;">
            <p class="eyebrow">${esc(page.ctaBox.eyebrow)}</p>
            <p class="social-cta-note">${esc(page.ctaBox.note)}</p>
            ${renderSocialCluster(social, labels)}
          </div>
        </div>`;
    } else if (pageKey === "about") {
      main.querySelector("[data-slot='hero']").innerHTML = renderSplitHero(page.hero, social);
      main.querySelector("[data-slot='pillars']").innerHTML = `
        <div class="section-inner">
          <div class="section-heading" data-reveal>
            <div><p class="eyebrow">${esc(page.pillarsSection.eyebrow)}</p><h2>${page.pillarsSection.headingHtml}</h2></div>
          </div>
          <div class="pyramid-grid">${renderPyramidCards(fragrances.craftPillars)}</div>
        </div>`;
      const ss = page.stepsSection;
      main.querySelector("[data-slot='steps']").innerHTML = `
        <div class="section-inner article-content">
          <p class="eyebrow">${esc(ss.eyebrow)}</p>
          <h2>${esc(ss.heading)}</h2>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr>${ss.headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead>
              <tbody>${fragrances.craftSteps
                .map((r) => `<tr><td><strong>${esc(r.step)}</strong></td><td>${esc(r.spec)}</td><td>${esc(r.purpose)}</td></tr>`)
                .join("")}</tbody>
            </table>
          </div>
        </div>`;
    } else if (pageKey === "contact") {
      main.querySelector("[data-slot='hero']").innerHTML = renderTextHero(page.hero);
      const c = page.cards;
      const b = fragrances.brand;
      main.querySelector("[data-slot='cards']").innerHTML = `
        <div class="section-inner">
          <div class="pyramid-grid">
            <article class="pyramid-card" data-reveal>
              <span class="pyramid-ratio">${esc(c.studioBadge)}</span>
              <h3>${esc(c.studioTitle)}</h3>
              <address style="font-style: normal; color: var(--color-walnut-readable);">
                <strong>${esc(b.studioName)}</strong><br>
                ${esc(b.address)}<br>
                ${esc(c.hoursLabel)} ${esc(b.hours)}<br>
                ${esc(c.phoneLabel)} <a href="tel:${esc(b.phone.replace(/\s+/g, ""))}" style="text-decoration: underline;">${esc(b.phone)}</a><br>
                ${esc(c.emailLabel)} <a href="mailto:${esc(b.email)}" style="text-decoration: underline;">${esc(b.email)}</a>
              </address>
              <div style="margin-top: 1rem;">
                <a class="text-link" href="${esc(b.mapsUrl)}" target="_blank" rel="noopener noreferrer">${esc(c.mapsLabel)}</a>
              </div>
            </article>
            <article class="pyramid-card" data-reveal>
              <span class="pyramid-ratio">${esc(c.socialBadge)}</span>
              <h3>${esc(c.socialTitle)}</h3>
              <p>${esc(c.socialDesc)}</p>
              <div style="margin-top: 1rem;">${renderSocialCluster(social, labels)}</div>
            </article>
            <article class="pyramid-card" data-reveal>
              <span class="pyramid-ratio">${esc(c.b2bBadge)}</span>
              <h3>${esc(c.b2bTitle)}</h3>
              <p>${esc(c.b2bDesc)}</p>
              <div style="margin-top: 1rem;">
                <a class="text-link" href="${esc(c.b2bLinkHref)}">${esc(c.b2bLinkLabel)}</a>
              </div>
            </article>
          </div>
        </div>`;
    } else if (["guide", "knowledge", "policy"].includes(pageKey)) {
      renderLongFormPage(main, page, social, labels);
    } else if (pageKey === "notFound") {
      main.querySelector("[data-slot='notfound']").innerHTML = `
        <div class="container">
          <p class="eyebrow">${esc(page.eyebrow)}</p>
          <h1>${page.titleHtml}</h1>
          <p class="lead" style="margin-inline: auto;">${esc(page.lead)}</p>
          <div class="hero-actions" style="justify-content: center;">
            <a class="button button-primary" href="${esc(page.primaryHref)}">${esc(page.primaryLabel)}</a>
            <a class="button button-outline" href="${esc(page.secondaryHref)}">${esc(page.secondaryLabel)}</a>
          </div>
          <div style="margin-top: 1.5rem; display: flex; justify-content: center;">${renderSocialCluster(social, labels)}</div>
        </div>`;
    }

    observeReveals(main);
  };

  const init = async () => {
    const main = document.querySelector("#main-content");
    const pageKey = main?.dataset.page;
    if (!pageKey) return;

    try {
      const [site, products, fragrances] = await Promise.all([
        fetchJson("data/site.json"),
        fetchJson("data/products.json"),
        fetchJson("data/fragrances.json")
      ]);
      renderSharedShell(site, fragrances, pageKey);
      renderPage(site, products, fragrances, pageKey);
    } catch (error) {
      if (main) {
        main.innerHTML = `<section class="section"><div class="container"><p class="lead">Không thể tải dữ liệu JSON (${esc(error.message)}). Vui lòng mở qua máy chủ HTTP (Live Server / local server).</p></div></section>`;
      }
    }
  };

  init();
})();
