/* Trees Spa v2 – lightweight interactions: sticky-header shadow, scroll reveal, menu tabs.
   No libraries. Respects prefers-reduced-motion. */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Sticky header shadow + shrink on scroll */
  function onScroll() {
    document.body.classList.toggle('ts-scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Menu tabs: buttons in .ts-tabs-nav switch .ts-tab-panel groups in order */
  document.querySelectorAll('.ts-tabs').forEach(function (wrap) {
    var buttons = wrap.querySelectorAll('.ts-tabs-nav button');
    var panels = wrap.querySelectorAll('.ts-tab-panel');
    if (!buttons.length || !panels.length) return;
    function activate(i) {
      buttons.forEach(function (b, j) { b.classList.toggle('ts-active', i === j); b.setAttribute('aria-selected', i === j ? 'true' : 'false'); });
      panels.forEach(function (p, j) { p.classList.toggle('ts-active', i === j); });
    }
    buttons.forEach(function (b, i) { b.addEventListener('click', function () { activate(i); }); });
    activate(0);
  });

  /* Scroll reveal (ts-anim also enables tab panel switching) */
  document.documentElement.classList.add('ts-anim');
  if (reduceMotion || !('IntersectionObserver' in window)) return;
  var targets = document.querySelectorAll(
    '.ts-section .ts-wrap > *, .ts-svc-card, .ts-feature, .ts-contact-card, .ts-review-card, .ts-offers, .ts-menu-card, .wp-block-details'
  );
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('ts-in'); io.unobserve(e.target); }
    });
  }, { threshold: 0, rootMargin: '0px 0px 240px 0px' });
  targets.forEach(function (el, i) {
    if (el.closest('.ts-hero-cover, .ts-page-hero, .ts-cta-cover')) return;
    el.classList.add('ts-reveal');
    el.style.transitionDelay = (Math.min(i % 4, 3) * 70) + 'ms';
    io.observe(el);
  });
  /* Safety: reveal everything after 4s no matter what (e.g. print/screenshot) */
  setTimeout(function () {
    document.querySelectorAll('.ts-reveal:not(.ts-in)').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight + 400) el.classList.add('ts-in');
    });
  }, 4000);
})();

/* ===== v3: quick-book, duration toggle, USD approx, booking prefill, lightbox, back-to-top =====
   Prices are read from the editable page text; USD is approximate (25,000 VND ≈ $1). */
(function () {
  'use strict';
  var RATE = 25000;
  function usd(vnd) { return '≈ $' + Math.max(1, Math.round(vnd / RATE)); }
  function num(s) { var m = (s || '').replace(/,/g, '').match(/\d{5,}/); return m ? parseInt(m[0], 10) : 0; }
  var SERVICE_MAP = { 'Back, Neck & Shoulder': 'Back / Neck / Shoulder', 'Hairwash Ritual': 'Hairwash', 'Spa Packages': 'Not sure yet' };
  function svcName(n) { return SERVICE_MAP[n] || n; }
  /* Owner 2026-12-29: primary Book Now buttons go to Fresha (new tab).
     Own booking engine stays on price chips + "or request booking" links. */
  var FRESHA_URL = window.TS_FRESHA_URL || 'https://www.fresha.com/a/trees-spa-da-nang-301-duong-dinh-nghe-da-nang-301-duong-dinh-nghe-f9sa5cux/booking?menu=true&dppub=true';
  function bookUrl(service, duration) { return FRESHA_URL; }

  /* --- Service cards: USD approx, preselected Book link, duration chips --- */
  document.querySelectorAll('.ts-svc-card').forEach(function (card) {
    var titleEl = card.querySelector('h3'), priceEl = card.querySelector('.ts-price'),
        durEl = card.querySelector('.ts-duration'), link = card.querySelector('.ts-book-link a');
    if (!titleEl || !priceEl) return;
    var title = titleEl.textContent.trim(), vnd = num(priceEl.textContent);
    if (vnd) { var u = document.createElement('span'); u.className = 'ts-usd'; u.textContent = usd(vnd) + ' USD'; priceEl.appendChild(u); }
    if (link && vnd) link.href = bookUrl(title, '');
    if (durEl && /60\s*\/\s*90\s*\/\s*120/.test(durEl.textContent)) {
      /* v6.9: duration chip SELECTS and updates displayed price (was/disc/USD/label);
         Request booking then carries treatment+duration+price into the drawer. */
      var PRICES = { 60: 550000, 90: 690000, 120: 790000 };
      var pct = (window.TS_PROMO && window.TS_PROMO.percent) || 0;
      var chips = document.createElement('div'); chips.className = 'ts-dur-chips notranslate';
      chips.setAttribute('role', 'group');
      chips.setAttribute('aria-label', 'Choose duration for ' + title);
      var req = document.createElement('button'); req.type = 'button'; req.className = 'ts-card-request';
      function discOf(orig) { return pct ? Math.round(orig * (100 - pct) / 100 / 1000) * 1000 : orig; }
      function selectDur(d, btn) {
        var orig = PRICES[d], disc = discOf(orig);
        chips.querySelectorAll('button').forEach(function (x) {
          var on = x === btn; x.classList.toggle('ts-chip-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        var was = priceEl.querySelector('.ts-was'), now = priceEl.querySelector('.ts-now'),
            badge = priceEl.querySelector('.ts-off-badge'), small = priceEl.querySelector('small'),
            usdEl = priceEl.querySelector('.ts-usd');
        if (was) was.textContent = orig.toLocaleString('en-US');
        if (now) now.textContent = disc.toLocaleString('en-US');
        if (badge) badge.textContent = '-' + pct + '%';
        if (small) small.textContent = 'VND / ' + d + ' min';
        if (usdEl) usdEl.textContent = usd(disc) + ' USD';
        durEl.textContent = d + ' min selected';
        card.dataset.tsDuration = d + ' min';
        card.dataset.tsPrice = disc.toLocaleString('en-US') + ' VND';
        card.dataset.tsOriginal = orig.toLocaleString('en-US') + ' VND';
        req.textContent = 'Request booking · ' + d + ' min · ' + disc.toLocaleString('en-US') + '₫';
        if (link) link.setAttribute('aria-label', 'Book ' + title + ' ' + d + ' min on Fresha');
      }
      [60, 90, 120].forEach(function (d) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = d + ' min';
        b.setAttribute('aria-pressed', d === 60 ? 'true' : 'false');
        b.addEventListener('click', function () { selectDur(d, b); });
        chips.appendChild(b);
        if (d === 60) b.classList.add('ts-chip-on');
      });
      req.addEventListener('click', function () {
        var d = parseInt(card.dataset.tsDuration, 10) || 60, orig = PRICES[d];
        if (window.TreesSpaBook) window.TreesSpaBook(svcName(title), d + ' min',
          discOf(orig).toLocaleString('en-US') + ' VND', '',
          { original: orig.toLocaleString('en-US') + ' VND', percent: pct,
            options: [60, 90, 120].map(function (x) { return { dur: x + ' min', price: PRICES[x] }; }) });
      });
      var body = card.querySelector('.ts-svc-body') || card;
      body.appendChild(chips); body.appendChild(req);
      selectDur(60, chips.querySelector('button'));
    }
  });

  /* --- Menu items: USD approx + Book chip; massage items get duration data --- */
  var massageItems = [];
  document.querySelectorAll('.ts-menu-item').forEach(function (item) {
    var nameEl = item.querySelector('.ts-mi-name'), priceEl = item.querySelector('.ts-mi-price');
    if (!nameEl || !priceEl) return;
    var name = nameEl.textContent.trim(), small = priceEl.querySelector('small');
    var smallText = small ? small.textContent : '';
    var prices = {};
    var base = num(priceEl.childNodes[0] ? priceEl.childNodes[0].textContent : '');
    var m60 = smallText.match(/^(\d+)\s*min/);
    if (base && m60) prices[m60[1]] = base;
    var re = /(\d+)\s*min\s*([\d,]+)/g, mm;
    while ((mm = re.exec(smallText))) prices[mm[1]] = parseInt(mm[2].replace(/,/g, ''), 10);
    var usdEl = document.createElement('span'); usdEl.className = 'ts-usd';
    if (base) usdEl.textContent = usd(base) + ' USD';
    priceEl.appendChild(usdEl);
    var book = document.createElement('a'); book.className = 'ts-mi-book'; book.textContent = 'Book';
    var firstDur = Object.keys(prices)[0];
    book.href = bookUrl(name, firstDur ? firstDur + ' min' : ''); book.target = '_blank'; book.rel = 'noopener'; book.textContent = 'Book Now';
    book.setAttribute('aria-label', 'Book ' + name);
    priceEl.appendChild(book);
    if (Object.keys(prices).length >= 3) massageItems.push({ item: item, name: name, prices: prices, priceEl: priceEl, usdEl: usdEl, book: book, small: small });
  });

  /* --- Duration toggle (60/90/120) injected above each tabbed menu --- */
  document.querySelectorAll('.ts-tabs').forEach(function (wrap) {
    var items = massageItems.filter(function (x) { return wrap.contains(x.item); });
    if (!items.length) return;
    var toggle = document.createElement('div'); toggle.className = 'ts-dur-toggle';
    toggle.setAttribute('role', 'group'); toggle.setAttribute('aria-label', 'Choose treatment duration');
    [60, 90, 120].forEach(function (d) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = d + ' min';
      if (d === 60) b.classList.add('ts-active');
      b.addEventListener('click', function () {
        toggle.querySelectorAll('button').forEach(function (x) { x.classList.toggle('ts-active', x === b); });
        items.forEach(function (x) {
          var p = x.prices[d]; if (!p) return;
          x.priceEl.childNodes[0].textContent = p.toLocaleString('en-US');
          x.usdEl.textContent = usd(p) + ' USD';
          if (x.small) x.small.textContent = d + ' min · VND';
          x.book.href = bookUrl(x.name, d + ' min');
        });
      });
      toggle.appendChild(b);
    });
    var note = document.createElement('p'); note.className = 'ts-usd-note';
    note.textContent = 'USD prices are approximate (25,000 VND ≈ $1) — you pay in VND at the spa.';
    wrap.parentNode.insertBefore(toggle, wrap);
    wrap.parentNode.insertBefore(note, wrap.nextSibling);
  });

  /* --- Booking form prefill from URL (?service=&duration=&date=&time=&guests=) --- */
  var params = new URLSearchParams(window.location.search);
  var cf7 = document.querySelector('.wpcf7-form');
  if (cf7 && params.has('service')) {
    var set = function (name, val) {
      if (!val) return; var el = cf7.querySelector('[name="' + name + '"]'); if (!el) return;
      if (el.tagName === 'SELECT') {
        for (var i = 0; i < el.options.length; i++)
          if (el.options[i].text.trim().toLowerCase() === val.trim().toLowerCase()) { el.selectedIndex = i; return; }
      } else el.value = val;
    };
    set('service', params.get('service')); set('duration', params.get('duration'));
    set('booking-date', params.get('date')); set('booking-time', params.get('time'));
    set('guests', (params.get('guests') || '').replace('+', ''));
    var banner = document.createElement('p'); banner.className = 'ts-prefill ts-show';
    banner.textContent = 'You are booking: ' + [params.get('service'), params.get('duration'),
      params.get('date'), params.get('time')].filter(Boolean).join(' · ') +
      ' — just add your name and phone below.';
    cf7.parentNode.insertBefore(banner, cf7);
  }

  /* --- Gallery lightbox --- */
  var galleryImgs = document.querySelectorAll('.ts-gallery2 img');
  if (galleryImgs.length) {
    var box = document.createElement('div'); box.className = 'ts-lightbox';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Photo viewer');
    box.innerHTML = '<button type="button" aria-label="Close photo viewer">✕</button><figure style="margin:0"><img alt=""><figcaption></figcaption></figure>';
    document.body.appendChild(box);
    var boxImg = box.querySelector('img'), boxCap = box.querySelector('figcaption'), closeBtn = box.querySelector('button');
    function close() { box.classList.remove('ts-open'); document.body.style.overflow = ''; }
    galleryImgs.forEach(function (img) {
      img.setAttribute('tabindex', '0'); img.setAttribute('role', 'button');
      img.setAttribute('aria-label', 'View larger: ' + (img.alt || 'Trees Spa photo'));
      function open() { boxImg.src = img.currentSrc || img.src; boxImg.alt = img.alt; boxCap.textContent = img.alt;
        box.classList.add('ts-open'); document.body.style.overflow = 'hidden'; closeBtn.focus(); }
      img.addEventListener('click', open);
      img.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
    closeBtn.addEventListener('click', close);
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  /* --- FAQ: one open at a time --- */
  document.querySelectorAll('.wp-block-details').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      document.querySelectorAll('.wp-block-details[open]').forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* --- Back to top --- */
  var topBtn = document.querySelector('.ts-to-top');
  if (topBtn) {
    window.addEventListener('scroll', function () {
      topBtn.classList.toggle('ts-show', window.scrollY > 700);
    }, { passive: true });
    topBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }
})();

/* ===== Booking drawer: book directly from menu / service card / ritual ===== */
(function () {
  'use strict';
  var drawer = document.querySelector('.ts-drawer'), overlay = document.querySelector('.ts-drawer-overlay');
  if (!drawer) return;
  var summary = drawer.querySelector('.ts-drawer-summary'), form = drawer.querySelector('.ts-drawer-form'),
      status = drawer.querySelector('.ts-drawer-status'), closeBtn = drawer.querySelector('.ts-drawer-close');
  var current = { service: '', duration: '', price: '', fresha: '', original: '', percent: 0 };
  var freshaBtn = document.createElement('a');
  freshaBtn.className = 'ts-drawer-fresha'; freshaBtn.target = '_blank'; freshaBtn.rel = 'noopener';
  freshaBtn.textContent = 'or book instantly on Fresha';
  form.appendChild(freshaBtn);
  var dateInput = form.querySelector('[name=booking-date]');
  dateInput.min = new Date().toISOString().slice(0, 10); dateInput.value = dateInput.min;
  var lastFocus = null;

  function openDrawer(service, duration, price, fresha, meta) {
    current = { service: service || 'Treatment', duration: duration || '', price: price || '',
                fresha: fresha || window.TS_FRESHA_URL || '',
                original: (meta && meta.original) || '', percent: (meta && meta.percent) || 0,
                options: (meta && meta.options) || null };
    freshaBtn.href = current.fresha || '#';
    var mins = parseInt(current.duration, 10) || 60;
    var cfg = window.TS_BOOK || { openHour: 9, closeHour: 22, slotMinutes: 30 };
    var timeSel = form.querySelector('[name=booking-time]');
    timeSel.innerHTML = '';
    for (var t = cfg.openHour * 60; t + mins <= cfg.closeHour * 60; t += cfg.slotMinutes) {
      var hh = String(Math.floor(t / 60)).padStart(2, '0'), mm = String(t % 60).padStart(2, '0');
      var opt = document.createElement('option'); opt.value = hh + ':' + mm;
      opt.textContent = hh + ':' + mm; if (opt.value === '10:00') opt.selected = true;
      timeSel.appendChild(opt);
    }
    form.querySelectorAll('label,.ts-drawer-row,.ts-drawer-submit,.ts-drawer-wa,.ts-drawer-alt')
      .forEach(function (el) { el.style.display = ''; });
    var succ = form.querySelector('.ts-drawer-success'); if (succ) succ.hidden = true;
    summary.innerHTML = '';
    var strong = document.createElement('strong'); strong.textContent = current.service;
    summary.appendChild(strong);
    var line = document.createElement('span');
    line.textContent = [current.duration, '301 Dương Đình Nghệ, Đà Nẵng'].filter(Boolean).join(' · ');
    summary.appendChild(line);
    if (current.price) {
      summary.appendChild(document.createElement('br'));
      var p = document.createElement('span'); p.className = 'ts-drawer-price notranslate';
      if (current.original && current.percent) {
        var was = document.createElement('s'); was.className = 'ts-was'; was.textContent = current.original;
        var badge = document.createElement('span'); badge.className = 'ts-off-badge';
        badge.textContent = '-' + current.percent + '%';
        p.appendChild(was); p.appendChild(document.createTextNode(' '));
        p.appendChild(badge); p.appendChild(document.createElement('br'));
        var total = document.createElement('strong');
        total.textContent = 'Total to pay at the spa: ' + current.price;
        p.appendChild(total);
      } else p.textContent = current.price;
      summary.appendChild(p);
    }
    if (current.options && current.options.length > 1) {
      var dchips = document.createElement('div'); dchips.className = 'ts-drawer-chips notranslate';
      dchips.setAttribute('role', 'group'); dchips.setAttribute('aria-label', 'Choose duration');
      current.options.forEach(function (o) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = o.dur;
        var on = o.dur === current.duration;
        b.className = on ? 'ts-chip-on' : ''; b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.addEventListener('click', function () {
          var pct2 = current.percent || 0;
          var disc2 = pct2 ? Math.round(o.price * (100 - pct2) / 100 / 1000) * 1000 : o.price;
          openDrawer(current.service, o.dur, disc2.toLocaleString('en-US') + ' VND', current.fresha,
            { original: o.price.toLocaleString('en-US') + ' VND', percent: pct2, options: current.options,
              date: dateInput.value, time: timeSel.value, guests: form.guests ? form.guests.value : '' });
        });
        dchips.appendChild(b);
      });
      summary.appendChild(dchips);
    }
    if (meta && meta.date) dateInput.value = meta.date;
    if (meta && meta.time) {
      for (var i = 0; i < timeSel.options.length; i++)
        if (timeSel.options[i].value === meta.time) { timeSel.selectedIndex = i; break; }
    }
    if (meta && meta.guests && form.guests) form.guests.value = String(meta.guests).replace('+','');
    status.textContent = '';
    lastFocus = document.activeElement;
    overlay.hidden = false; drawer.hidden = false;
    requestAnimationFrame(function () { drawer.classList.add('ts-open'); });
    document.body.style.overflow = 'hidden';
    setTimeout(function () { form.querySelector('[name=your-name]').focus(); }, 350);
  }
  window.TreesSpaBook = openDrawer; /* used by v4 menu side panel */
  /* Contact-page form uses the same booking engine: CPT + #TS number + emails. */
  document.querySelectorAll('.wpcf7-form').forEach(function (cf7) {
    cf7.addEventListener('submit', function (e) {
      e.preventDefault(); e.stopImmediatePropagation();
      var get = function (n) { var el = cf7.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
      var service = get('service') || 'Treatment', duration = get('duration');
      openDrawer(service, duration, '', '', { date: get('booking-date'),
        time: get('booking-time'), guests: get('guests') });
      form['your-name'].value = get('your-name');
      form['your-phone'].value = get('your-phone');
      if (form['your-email']) form['your-email'].value = get('your-email');
      form['your-note'].value = get('your-note');
      setTimeout(function () {
        if (form.reportValidity()) form.requestSubmit();
      }, 350);
    }, true);
  });
  function closeDrawer() {
    drawer.classList.remove('ts-open'); overlay.hidden = true;
    document.body.style.overflow = '';
    setTimeout(function () { drawer.hidden = true; }, 450);
    if (lastFocus) lastFocus.focus();
  }
  closeBtn.addEventListener('click', closeDrawer);
  overlay.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !drawer.hidden) closeDrawer();
    if (e.key === 'Tab' && !drawer.hidden) {
      var f = drawer.querySelectorAll('button,input,select,textarea,a[href]');
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  function priceText(el) {
    if (!el) return '';
    var now = el.querySelector('.ts-now');
    if (now) return now.textContent.trim() + ' VND';
    var t = el.textContent.replace(/≈ \$[\d,]+ USD/g, '').replace(/Book/g, '').trim().replace(/\s+/g, ' ');
    var m = t.match(/(\d{3}(?:,\d{3})+)/);
    return m ? m[1] + ' VND' : '';
  }
  function promoMeta(originalNum) {
    var pct = (window.TS_PROMO && window.TS_PROMO.percent) || 0;
    if (!pct || !originalNum) return {};
    return { original: originalNum.toLocaleString('en-US') + ' VND', percent: pct };
  }
  function intercept(selector, extract) {
    document.querySelectorAll(selector).forEach(function (a) {
      a.addEventListener('click', function (e) {
        var d = extract(a); if (!d) return;
        e.preventDefault(); openDrawer(d.service, d.duration, d.price, '', d.meta);
      });
    });
  }
  /* v6.9: card duration chips select price; Request button opens drawer (above). */

  function formVals() {
    return { name: form['your-name'].value.trim(), phone: form['your-phone'].value.trim(),
             date: form['booking-date'].value, time: form['booking-time'].value,
             guests: form.guests.value, note: form['your-note'].value.trim() };
  }
  function fmtDate(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || '');
    if (!m) return d || '';
    var mon = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m[2] - 1];
    return (+m[3]) + ' ' + mon + ' ' + m[1];
  }
  /* v7.0: WhatsApp confirmation carries full booking details (Minh request). */
  function waMessage(v, confirmation) {
    var price = current.price ? current.price.replace(/\s*VND\s*$/i, '₫') : '';
    return 'Hello Trees Spa, I would like to confirm my booking' +
      (confirmation ? ' #' + confirmation : '') + '.' +
      ' Treatment: ' + current.service + (current.duration ? ' ' + current.duration : '') + '.' +
      ' Date/time: ' + fmtDate(v.date) + (v.time ? ', ' + v.time : '') + '.' +
      ' Guests: ' + v.guests + '.' +
      (price ? ' Price: ' + price + (current.percent ? ' (-' + current.percent + '%)' : '') + '.' : '') +
      ' Name: ' + v.name + '. Phone: ' + v.phone + '.' +
      (v.note ? ' Note: ' + v.note + '.' : '') + ' Please confirm. Thank you!';
  }
  function showSuccess(confirmation, summaryText, demo) {
    form.querySelectorAll('label,.ts-drawer-row,.ts-drawer-submit,.ts-drawer-wa,.ts-drawer-alt')
      .forEach(function (el) { el.style.display = 'none'; });
    freshaBtn.style.display = 'none';
    status.textContent = '';
    var succ = form.querySelector('.ts-drawer-success');
    succ.querySelector('.ts-success-num').textContent = '#' + confirmation;
    succ.querySelector('.ts-success-summary').textContent = summaryText;
    succ.querySelector('.ts-success-note').textContent = demo
      ? 'DEMO version: this confirmation number is for preview only — no email was sent. On the real website your booking is emailed to Trees Spa instantly. To book now, use WhatsApp, email or Fresha below.'
      : 'This is a booking request — Trees Spa will confirm shortly by phone/WhatsApp or email. Please keep your confirmation number.';
    var v = formVals();
    var links = succ.querySelector('.ts-success-links');
    links.innerHTML = '';
    var wa = document.createElement('a');
    wa.className = 'ts-success-wa';
    wa.href = 'https://wa.me/84888343779?text=' + encodeURIComponent(waMessage(v, confirmation));
    wa.target = '_blank'; wa.rel = 'noopener'; wa.textContent = 'Confirm on WhatsApp';
    links.appendChild(wa);
    if (current.fresha) {
      var fr = document.createElement('a');
      fr.href = current.fresha; fr.target = '_blank'; fr.rel = 'noopener';
      fr.textContent = 'or book instantly on Fresha';
      links.appendChild(fr);
    }
    if (demo) {
      var mail = document.createElement('a');
      mail.href = 'mailto:treesspa@gmail.com?subject=' +
        encodeURIComponent('[Trees Spa Booking] ' + confirmation + ' — ' + current.service) +
        '&body=' + encodeURIComponent(waMessage(v, confirmation));
      mail.textContent = 'Email Trees Spa';
      links.appendChild(mail);
    }
    succ.hidden = false;
    succ.scrollIntoView({ block: 'center' });
  }
  /* Primary: own booking engine (confirmation number + email to the spa). */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    var v = formVals();
    var submitBtn = form.querySelector('.ts-drawer-submit');
    if (window.TS_DEMO) {
      var demoNum = 'TS' + String(Math.floor(100000 + Math.random() * 900000));
      showSuccess(demoNum, current.service + ' · ' + current.duration + ' · ' +
        v.date + ' ' + v.time + ' · ' + v.guests + ' guest(s)', true);
      return;
    }
    var cfg = window.TS_BOOK || {};
    if (!cfg.ajaxUrl) { status.textContent = 'Online booking is unavailable — please use WhatsApp below.'; return; }
    submitBtn.disabled = true; status.textContent = 'Sending booking request…';
    var data = new FormData();
    data.append('action', 'ts_book'); data.append('nonce', cfg.nonce || '');
    data.append('service', current.service); data.append('duration', current.duration);
    data.append('price', current.price);
    data.append('original_price', current.original || '');
    data.append('discount_percent', current.percent || '');
    data.append('your-name', v.name); data.append('your-phone', v.phone);
    data.append('your-email', form['your-email'] ? form['your-email'].value.trim() : '');
    data.append('booking-date', v.date); data.append('booking-time', v.time);
    data.append('guests', v.guests); data.append('your-note', v.note);
    data.append('ts-website', form['ts-website'] ? form['ts-website'].value : '');
    fetch(cfg.ajaxUrl, { method: 'POST', body: data, credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        submitBtn.disabled = false;
        if (res && res.success) showSuccess(res.data.confirmation, res.data.summary, false);
        else status.textContent = (res && res.data && res.data.message) ||
          'Could not send your booking — please use WhatsApp below.';
      })
      .catch(function () {
        submitBtn.disabled = false;
        status.textContent = 'Could not send your booking — please use WhatsApp below.';
      });
  });
  /* Secondary: WhatsApp */
  form.querySelector('.ts-drawer-wa').addEventListener('click', function () {
    if (!form.reportValidity()) return;
    window.open('https://wa.me/84888343779?text=' + encodeURIComponent(waMessage(formVals(), '')),
      '_blank', 'noopener');
    status.textContent = 'Opening WhatsApp with your booking details…';
  });
})();

/* ===== v4: simple menu list + side detail panel =====
   Service data is read from the editable blocks in each .ts-svc group
   (name / desc / detail / good-for / prices text / image). Selecting a
   service updates the sticky side panel; tapping a price chip (or Book
   now) opens the booking drawer prefilled. Mobile: panel = bottom sheet. */
(function () {
  'use strict';
  function fmt(vnd) { return vnd.toLocaleString('en-US'); }

  document.querySelectorAll('.ts-menu2').forEach(function (menu) {
    var RATE = parseInt(menu.getAttribute('data-usd-rate'), 10) || 25000;
    var PROMO = parseInt(menu.getAttribute('data-promo-percent'), 10) || 0;
    var PROMO_LABEL = menu.getAttribute('data-promo-label') || (PROMO + '% OFF');
    function discPrice(price, exclude) {
      if (!PROMO || exclude) return price;
      return Math.round(price * (100 - PROMO) / 100 / 1000) * 1000;
    }
    function usd(vnd) { return '~$' + Math.max(1, Math.round(vnd / RATE)); }
    var list = menu.querySelector('.ts-menu2-list'),
        panel = menu.querySelector('.ts-panel'),
        services = Array.prototype.slice.call(menu.querySelectorAll('.ts-svc'));
    if (!list || !panel || !services.length) return;
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', 'Trees Spa treatments — choose one to see details');

    var backdrop = document.createElement('div');
    backdrop.className = 'ts-menu2-backdrop';
    menu.appendChild(backdrop);

    var pImg = panel.querySelector('.ts-panel-img img'),
        pBadge = panel.querySelector('.ts-panel-badge'),
        pName = panel.querySelector('.ts-panel-name'),
        pDetail = panel.querySelector('.ts-panel-detail'),
        pGood = panel.querySelector('.ts-panel-good'),
        pChips = panel.querySelector('.ts-panel-chips'),
        pBook = panel.querySelector('.ts-panel-book'),
        pRequest = panel.querySelector('.ts-panel-request'),
        pPromo = panel.querySelector('.ts-panel-promo'),
        pCouple = panel.querySelector('.ts-panel-couple'),
        pVideo = panel.querySelector('.ts-panel-video'),
        pClose = panel.querySelector('.ts-panel-close');
    var current = null; /* {name, options:[{dur,price}], selected:index} */
    var panelFallbackImg = pImg ? (pImg.getAttribute('src') || '') : '';
    if (pImg) { pImg.removeAttribute('srcset'); pImg.removeAttribute('sizes');
      pImg.loading = 'eager';
      pImg.addEventListener('error', function () {
        if (panelFallbackImg && pImg.src !== panelFallbackImg) pImg.src = panelFallbackImg;
      }); }

    function parsePrices(text) {
      var out = [], re = /(\d+)\s*min\s*([\d,]+)/g, m;
      while ((m = re.exec(text || ''))) out.push({ dur: m[1] + ' min', price: parseInt(m[2].replace(/,/g, ''), 10) });
      return out;
    }
    function dataOf(svc) {
      var img = svc.querySelector('.ts-svc-img img');
      var nameEl = svc.querySelector('.ts-svc-name'), name = '';
      if (nameEl) { var clone = nameEl.cloneNode(true);
        var b = clone.querySelector('.ts-svc-badge'); if (b) b.remove();
        name = clone.textContent.trim(); }
      return {
        name: svc.getAttribute('data-name-en') || name,
        badge: svc.querySelector('.ts-svc-badge') ? svc.querySelector('.ts-svc-badge').textContent.trim() : '',
        detail: (svc.querySelector('.ts-svc-detail') || {}).textContent.trim(),
        good: (svc.querySelector('.ts-svc-good') || {}).textContent.trim(),
        imgSrc: img ? (img.getAttribute('src') || img.src) : '', imgAlt: img ? img.alt : '',
        options: parsePrices((svc.querySelector('.ts-svc-prices') || {}).textContent),
        promo: svc.getAttribute('data-promo') || '',
        couple: svc.getAttribute('data-couple') || '',
        video: svc.getAttribute('data-video') || '',
        fresha: svc.getAttribute('data-fresha') || '',
        exclude: svc.getAttribute('data-promo-exclude') === '1'
      };
    }

    /* Row right side: duration range + from-price + USD (derived from editable prices) */
    services.forEach(function (svc, i) {
      var d = dataOf(svc);
      var nameEl = svc.querySelector('.ts-svc-name'),
          badgeEl = svc.querySelector('.ts-svc-badge'),
          descEl = svc.querySelector('.ts-svc-desc');
      if (nameEl && !svc.querySelector('.ts-svc-main')) {
        var main = document.createElement('div'); main.className = 'ts-svc-main';
        nameEl.parentNode.insertBefore(main, nameEl);
        main.appendChild(nameEl);
        if (badgeEl) nameEl.appendChild(badgeEl);
        if (descEl) main.appendChild(descEl);
      }
      svc.setAttribute('role', 'option');
      svc.setAttribute('tabindex', i === 0 ? '0' : '-1');
      svc.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      svc.setAttribute('aria-label', d.name + (d.options.length
        ? ', from ' + fmt(discPrice(Math.min.apply(null, d.options.map(function(o){return o.price;})), d.exclude)) + ' VND' : ''));
      if (d.options.length && !svc.querySelector('.ts-svc-from')) {
        var from = document.createElement('div'); from.className = 'ts-svc-from';
        var durs = d.options.map(function (o) { return parseInt(o.dur, 10); });
        var durLabel = durs.length > 1 ? Math.min.apply(null, durs) + '–' + Math.max.apply(null, durs) + ' min'
                                       : d.options[0].dur;
        var fromOrig = Math.min.apply(null, d.options.map(function (o) { return o.price; }));
        var fromDisc = discPrice(fromOrig, d.exclude);
        from.innerHTML = '<span class="ts-from-dur"></span>' +
          (fromDisc < fromOrig ? '<span class="ts-from-was"><s>' + fmt(fromOrig) + '₫</s></span><span class="ts-off-badge">-' + PROMO + '%</span>' : '') +
          '<span class="ts-from-price"></span><span class="ts-from-usd"></span>';
        from.querySelector('.ts-from-dur').textContent = durLabel;
        from.querySelector('.ts-from-price').textContent = (d.options.length > 1 ? 'from ' : '') + fmt(fromDisc) + '₫';
        from.querySelector('.ts-from-usd').textContent = usd(fromDisc) + ' USD';
        svc.appendChild(from);
      }
      if (!svc.querySelector('.ts-svc-arrow')) {
        var arrow = document.createElement('span');
        arrow.className = 'ts-svc-arrow'; arrow.setAttribute('aria-hidden', 'true'); arrow.textContent = '›';
        svc.appendChild(arrow);
      }
      svc.addEventListener('click', function () { select(i, true); });
      svc.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(i, true); }
        else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          var step = e.key === 'ArrowDown' ? 1 : -1, next = i;
          for (var k = 0; k < services.length; k++) {
            next = (next + step + services.length) % services.length;
            if (!services[next].hidden) break;
          }
          services[next].focus(); select(next, false);
        }
      });
    });

    function renderChips() {
      pChips.innerHTML = '';
      current.options.forEach(function (o, j) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ts-price-chip' + (j === current.selected ? ' ts-chip-selected' : '');
        var disc = discPrice(o.price, current.exclude);
        b.setAttribute('aria-label', 'Book ' + current.name + ', ' + o.dur + ', ' + fmt(disc) + ' VND' +
          (disc < o.price ? ' after -' + PROMO + '% promotion' : ''));
        b.innerHTML = '<span class="ts-chip-dur"></span>' +
          (disc < o.price ? '<span class="ts-chip-was"><s>' + fmt(o.price) + '₫</s></span>' : '') +
          '<span class="ts-chip-price"></span><span class="ts-chip-usd"></span>';
        b.querySelector('.ts-chip-dur').textContent = o.dur;
        b.querySelector('.ts-chip-price').textContent = fmt(disc) + '₫';
        b.querySelector('.ts-chip-usd').textContent = usd(disc);
        b.setAttribute('aria-pressed', j === current.selected ? 'true' : 'false');
        b.addEventListener('click', function () {
          current.selected = j; renderChips(); renderSelected();
        });
        pChips.appendChild(b);
      });
    }
    var pSelected = document.createElement('p');
    pSelected.className = 'ts-panel-selected notranslate'; pSelected.setAttribute('aria-live', 'polite');
    if (pChips && pChips.parentNode) pChips.parentNode.insertBefore(pSelected, pChips.nextSibling);
    function renderSelected() {
      var o = current.options[current.selected]; if (!o) { pSelected.textContent = ''; return; }
      var disc = discPrice(o.price, current.exclude);
      pSelected.innerHTML = 'Selected: <strong></strong> ' +
        (disc < o.price ? '<s>' + fmt(o.price) + '₫</s> <span class="ts-off-badge">-' + PROMO + '%</span> ' : '') +
        '<strong>' + fmt(disc) + '₫</strong> <span class="ts-from-usd">' + usd(disc) + ' USD</span>';
      pSelected.querySelector('strong').textContent = o.dur;
      if (pRequest) pRequest.textContent = 'Request booking · ' + o.dur + ' · ' + fmt(disc) + '₫';
      var tap = panel.querySelector('.ts-panel-tap');
      if (tap) tap.textContent = 'Choose a duration — price updates instantly';
      /* Menu row price follows the selected duration too. */
      var row = services.filter(function (x) { return x.classList.contains('ts-selected'); })[0];
      if (row) {
        var fd = row.querySelector('.ts-from-dur'), fw = row.querySelector('.ts-from-was s'),
            fp = row.querySelector('.ts-from-price'), fu = row.querySelector('.ts-from-usd');
        if (fd) fd.textContent = o.dur;
        if (fw) fw.textContent = fmt(o.price) + '₫';
        if (fp) fp.textContent = fmt(disc) + '₫';
        if (fu) fu.textContent = usd(disc) + ' USD';
      }
    }
    function book(option) {
      var o = option || current.options[current.selected] || current.options[0];
      if (!o) return;
      closeSheet();
      var disc = discPrice(o.price, current.exclude);
      if (window.TreesSpaBook) window.TreesSpaBook(current.name, o.dur, fmt(disc) + ' VND', current.fresha,
        { original: disc < o.price ? fmt(o.price) + ' VND' : '', percent: disc < o.price ? PROMO : 0,
          options: current.options });
      else window.location.href = '/contact-us/?service=' + encodeURIComponent(current.name) +
        '&duration=' + encodeURIComponent(o.dur) + '#booking';
    }
    if (pRequest) pRequest.addEventListener('click', function () { book(); });

    function select(i, openSheet) {
      var svc = services[i], d = dataOf(svc);
      /* default duration: middle option (90 min treatment), else first */
      current = { name: d.name, options: d.options, fresha: d.fresha, exclude: d.exclude,
                  selected: d.options.length > 1 ? 1 : 0 };
      services.forEach(function (s, j) {
        s.classList.toggle('ts-selected', j === i);
        s.setAttribute('aria-selected', j === i ? 'true' : 'false');
        s.setAttribute('tabindex', j === i ? '0' : '-1');
      });
      if (pImg && d.imgSrc) { pImg.removeAttribute('srcset'); pImg.removeAttribute('sizes');
        pImg.loading = 'eager'; pImg.alt = d.imgAlt; pImg.src = d.imgSrc; }
      if (pBadge) pBadge.textContent = d.badge;
      if (pName) { pName.innerHTML = window.tsWrapTerm ? window.tsWrapTerm(d.name) : d.name; if (window.tsApplyTermLang) window.tsApplyTermLang(); }
      if (pDetail) pDetail.textContent = d.detail;
      if (pGood) pGood.textContent = d.good;
      if (pPromo) {
        if (PROMO && !d.exclude) { pPromo.hidden = false;
          pPromo.textContent = PROMO_LABEL + ' applied — prices below are after discount'; }
        else { pPromo.hidden = !d.promo;
          pPromo.textContent = d.promo ? 'Promotion: ' + d.promo + '₫' : ''; }
      }
      if (pCouple) { pCouple.hidden = !d.couple;
        pCouple.textContent = d.couple ? 'Couple price: ' + d.couple + '₫' : ''; }
      if (pVideo) { pVideo.hidden = !d.video;
        var va = pVideo.querySelector('a'); if (va && d.video) va.href = d.video; }
      if (pBook && d.fresha) pBook.href = d.fresha; /* Book Now -> Fresha (per-service override) */
      renderChips(); renderSelected();
      panel.classList.remove('ts-panel-flash'); void panel.offsetWidth;
      panel.classList.add('ts-panel-flash');
      if (openSheet && window.matchMedia('(max-width: 900px)').matches) {
        menu.classList.add('ts-sheet-open');
        document.body.style.overflow = 'hidden';
        if (pClose) setTimeout(function () { pClose.focus(); }, 350);
      }
    }
    function closeSheet() {
      if (!menu.classList.contains('ts-sheet-open')) return;
      menu.classList.remove('ts-sheet-open');
      document.body.style.overflow = '';
      var sel = menu.querySelector('.ts-svc.ts-selected');
      if (sel) sel.focus();
    }
    if (pClose) pClose.addEventListener('click', closeSheet);
    backdrop.addEventListener('click', closeSheet);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeSheet();
    });

    /* Category filter chips (Herbal-style): instant filter, panel follows. */
    menu.querySelectorAll('.ts-filter-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var f = chip.getAttribute('data-filter');
        menu.querySelectorAll('.ts-filter-chip').forEach(function (c) {
          var on = c === chip;
          c.classList.toggle('ts-active', on);
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        services.forEach(function (svc) {
          svc.hidden = f !== 'all' && svc.getAttribute('data-cat') !== f;
        });
        menu.querySelectorAll('.ts-cat').forEach(function (h) {
          h.hidden = f !== 'all' && h.getAttribute('data-cat') !== f;
        });
        var sel = menu.querySelector('.ts-svc.ts-selected');
        if (!sel || sel.hidden) {
          var firstVisible = services.filter(function (svc) { return !svc.hidden; })[0];
          if (firstVisible) select(services.indexOf(firstVisible), false);
        }
      });
    });

    select(0, false); /* default: first service (Aroma Treatment), sheet closed on mobile */
  });
})();

/* ===== v5.1: language-specific term — EN Treatment / VI Trị liệu / other Massage.
   Owner instruction 2026-12-29: Vietnamese forced to "Trị liệu" (not GTranslate's
   "Điều trị"); KO/JA/ZH/FR/RU/TH keep "Massage" for search-term recognition.
   Spans are notranslate; language read from googtrans cookie / html lang. ===== */
(function () {
  'use strict';
  function termLang() {
    var m = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
    if (m) {
      var parts = decodeURIComponent(m[1]).split('/').filter(Boolean);
      var target = parts[parts.length - 1];
      if (target && target !== 'en') return target === 'vi' ? 'vi' : 'other';
      if (target === 'en') return 'en';
    }
    var lang = (document.documentElement.getAttribute('lang') || 'en').toLowerCase();
    if (lang.indexOf('vi') === 0) return 'vi';
    if (lang.indexOf('en') === 0) return 'en';
    return 'other';
  }
  function variants(en) {
    var lower = en === en.toLowerCase();
    return { en: en, vi: lower ? 'trị liệu' : 'Trị liệu', other: lower ? 'massage' : 'Massage' };
  }
  window.tsWrapTerm = function (text) {
    return String(text).replace(/\b(Treatments|Treatment|treatments|treatment)\b/g, function (en) {
      var v = variants(en);
      return '<span class="ts-term notranslate" data-en="' + v.en + '" data-vi="' + v.vi +
        '" data-other="' + v.other + '">' + v.en + '</span>';
    });
  };
  /* Wrap the term in headings not already wrapped server-side. */
  function wrapHeadings() {
    document.querySelectorAll('h1, h2, h3').forEach(function (h) {
      if (h.querySelector('.ts-term')) return;
      var walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
      var nodes = [];
      while (walker.nextNode()) {
        if (/\b(Treatments|Treatment|treatments|treatment)\b/.test(walker.currentNode.nodeValue)) nodes.push(walker.currentNode);
      }
      nodes.forEach(function (node) {
        var tmp = document.createElement('span');
        tmp.innerHTML = window.tsWrapTerm(node.nodeValue);
        node.parentNode.replaceChild(tmp, node);
        while (tmp.firstChild) tmp.parentNode.insertBefore(tmp.firstChild, tmp);
        tmp.remove();
      });
    });
  }
  /* Select options can't hold spans: swap text, keep English value for booking. */
  function swapOptions(lang) {
    document.querySelectorAll('select[name="service"] option').forEach(function (opt) {
      if (!opt.dataset.en) { opt.dataset.en = opt.textContent.trim(); if (!opt.value || opt.value === opt.textContent.trim()) opt.value = opt.dataset.en; }
      opt.textContent = opt.dataset.en.replace(/\b(Treatments|Treatment|treatments|treatment)\b/g, function (en) {
        return variants(en)[lang];
      });
    });
  }
  var lastLang = null;
  window.tsApplyTermLang = function () {
    var lang = termLang();
    document.querySelectorAll('.ts-term').forEach(function (span) {
      var txt = span.getAttribute('data-' + lang) || span.getAttribute('data-en');
      if (span.textContent !== txt) span.textContent = txt;
    });
    swapOptions(lang);
    lastLang = lang;
  };
  function init() {
    wrapHeadings();
    window.tsApplyTermLang();
    /* GTranslate switches: html lang/class mutation + cookie polling. */
    new MutationObserver(function () {
      if (termLang() !== lastLang) window.tsApplyTermLang();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'class'] });
    setInterval(function () { if (termLang() !== lastLang) window.tsApplyTermLang(); }, 800);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
/* Lazy click-to-load embeds (TripAdvisor / Facebook) */
document.querySelectorAll('.ts-embed-lazy .ts-embed-btn').forEach(function(btn){
  btn.addEventListener('click',function(){
    var box=btn.parentElement,f=document.createElement('iframe');
    f.src=box.dataset.src;f.loading='lazy';f.title=box.dataset.embed;
    f.setAttribute('allowfullscreen','');box.innerHTML='';box.appendChild(f);
  });
});

/* ===== v6.6 video hero + intro autoplay: Enter with sound / Mute / Skip ===== */
(function () {
  'use strict';
  var hero = document.querySelector('.ts-hero-cover');
  if (!hero) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var src = window.TS_HERO_VIDEO || (location.hostname.indexOf('github.io') > -1
    ? 'https://new.treesspa.vn/wp-content/uploads/2026/12/trees-spa-hero-video.mp4'
    : '/wp-content/uploads/2026/12/trees-spa-hero-video.mp4');
  var posterImg = hero.querySelector('.wp-block-cover__image-background');
  var poster = posterImg ? posterImg.currentSrc || posterImg.src : '';

  function makeVideo(cls) {
    var v = document.createElement('video');
    v.className = cls; v.src = src; if (poster) v.poster = poster;
    v.muted = true; v.defaultMuted = true; v.volume = 0.35; v.autoplay = true; v.loop = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('autoplay', ''); v.setAttribute('playsinline', ''); v.preload = 'auto';
    v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
    return v;
  }
  function autoplay(v) {
    v.muted = true;
    var p = v.play();
    if (p && p.catch) p.catch(function () {
      v.addEventListener('canplay', function once() { v.removeEventListener('canplay', once); v.play().catch(function () {}); });
    });
  }
  /* Try autoplay WITH sound (Shevet pattern). Chrome/Safari normally block
     unmuted autoplay without a prior user gesture, so on rejection we start
     muted instantly and arm first-tap-anywhere to turn the music on. */
  function autoplayWithSound(v, onBlocked) {
    v.muted = false; v.removeAttribute('muted');
    var p = v.play();
    if (p && p.catch) p.catch(function () {
      v.muted = true; v.setAttribute('muted', '');
      autoplay(v);
      if (onBlocked) onBlocked();
    });
  }
  var heroVideo = makeVideo('ts-hero-video');
  hero.insertBefore(heroVideo, hero.firstChild);
  if (posterImg) posterImg.style.opacity = '0';

  var soundBtn = document.createElement('button');
  soundBtn.type = 'button'; soundBtn.className = 'ts-sound-btn';
  soundBtn.setAttribute('aria-label', 'Turn music on');
  soundBtn.innerHTML = '<span class="ts-sound-ico" aria-hidden="true">&#128263;</span><span class="ts-sound-label">Sound off</span>';
  hero.appendChild(soundBtn);
  function setSound(on) {
    heroVideo.muted = !on;
    soundBtn.innerHTML = '<span class="ts-sound-ico" aria-hidden="true">' + (on ? '&#128266;' : '&#128263;') + '</span><span class="ts-sound-label">' + (on ? 'Sound on' : 'Sound off') + '</span>';
    soundBtn.classList.toggle('ts-sound-on', !!on);
    soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    soundBtn.setAttribute('aria-label', on ? 'Mute music' : 'Turn music on');
    if (on) heroVideo.play().catch(function () {});
  }
  soundBtn.addEventListener('click', function () { setSound(heroVideo.muted); });

  var seen = false;
  try { seen = sessionStorage.getItem('ts_intro_done') === '1'; } catch (e) {}
  function startHero(sound, atTime) {
    if (typeof atTime === 'number' && isFinite(atTime)) { try { heroVideo.currentTime = atTime; } catch (e) {} }
    if (!reduce) { if (sound) { heroVideo.muted = false; heroVideo.play().catch(function () { autoplay(heroVideo); setSound(false); }); } else autoplay(heroVideo); }
    setSound(!!sound);
  }
  if (seen || reduce) { startHero(false); if (!reduce) autoplayWithSound(heroVideo, function () { setSound(false); }); else setSound(false); return; }

  var intro = document.createElement('div');
  intro.className = 'ts-intro'; intro.setAttribute('role', 'dialog');
  intro.setAttribute('aria-label', 'Trees Spa Da Nang welcome');
  var iv = makeVideo('ts-intro-video');
  intro.appendChild(iv);
  intro.insertAdjacentHTML('beforeend',
    '<div class="ts-intro-shade"></div><div class="ts-intro-box">' +
    '<div class="ts-intro-eyebrow">Trees Spa Da Nang</div>' +
    '<h2>Calm, green<br>&amp; unhurried</h2>' +
    '<p>Massage &amp; wellness treatments near My Khe Beach — 301 Dương Đình Nghệ, open daily 09:00–22:00.</p>' +
    '<div class="ts-intro-btns">' +
    '<button type="button" class="ts-intro-sound">Enter with sound &#128266;</button>' +
    '<button type="button" class="ts-intro-mute">Mute</button>' +
    '<button type="button" class="ts-intro-skip">Skip</button>' +
    '</div></div>');
  document.body.appendChild(intro);
  document.body.classList.add('ts-intro-open');
  autoplayWithSound(iv, function () {
    intro.classList.add('ts-intro-needs-sound');
    var b = intro.querySelector('.ts-intro-sound');
    if (b) b.innerHTML = 'Tap anywhere for sound &#128266;';
  });
  /* First click/tap anywhere on intro (except Mute/Skip) turns music on. */
  intro.addEventListener('pointerdown', function (e) {
    if (e.target.closest('.ts-intro-mute,.ts-intro-skip')) return;
    if (iv.muted) { iv.muted = false; iv.play().catch(function () {}); intro.classList.remove('ts-intro-needs-sound'); }
  });
  var done = false;
  function enter(sound) {
    if (done) return; done = true;
    try { sessionStorage.setItem('ts_intro_done', '1'); } catch (e) {}
    var t = iv.currentTime;
    intro.classList.add('ts-intro-out');
    document.body.classList.remove('ts-intro-open');
    startHero(sound, t);
    setTimeout(function () { iv.pause(); intro.remove(); }, 750);
  }
  intro.querySelector('.ts-intro-sound').addEventListener('click', function () { enter(true); });
  intro.querySelector('.ts-intro-mute').addEventListener('click', function () { enter(false); });
  intro.querySelector('.ts-intro-skip').addEventListener('click', function () { enter(!iv.muted); });
  document.addEventListener('keydown', function esc(e) {
    if (e.key === 'Escape') { enter(!iv.muted); document.removeEventListener('keydown', esc); }
  });
  intro.querySelector('.ts-intro-sound').focus();
})();

/* ===== v6.8 scroll journey: progress bar, section rail, parallax ===== */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Reveal variants: ritual image/text slide from opposite sides, cards zoom */
  document.querySelectorAll('.ts-ritual').forEach(function (r, i) {
    var cols = r.querySelectorAll('.wp-block-column');
    cols.forEach(function (c, j) {
      c.classList.add('ts-reveal', (i % 2 === 0) === (j === 0) ? 'ts-rv-left' : 'ts-rv-right');
    });
  });
  document.querySelectorAll('.ts-svc-card,.ts-menu-card,.ts-review-card').forEach(function (c) {
    c.classList.add('ts-rv-zoom');
  });
  if (!reduce && 'IntersectionObserver' in window) {
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('ts-in'); io2.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.ts-ritual .wp-block-column.ts-reveal:not(.ts-in)').forEach(function (el) { io2.observe(el); });
  } else {
    document.querySelectorAll('.ts-reveal').forEach(function (el) { el.classList.add('ts-in'); });
  }

  /* Reading progress bar */
  var bar = document.createElement('div');
  bar.className = 'ts-progress'; bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  /* Section rail (desktop): dots for main chapters, click = smooth jump */
  var LABELS = [
    [/green escape/i, 'Welcome'], [/four journeys|ritual/i, 'Rituals'],
    [/most loved/i, 'Treatments'], [/confidence/i, 'Why Trees'],
    [/honest prices/i, 'Prices'], [/complete relaxation/i, 'Packages'],
    [/wellness experience/i, 'Experience'], [/today at/i, 'Today'],
    [/inside trees/i, 'Gallery'], [/guests say/i, 'Reviews'],
    [/frequently/i, 'FAQ'], [/find your way/i, 'Visit']
  ];
  var chapters = [];
  document.querySelectorAll('.ts-section').forEach(function (sec) {
    var h = sec.querySelector('h2');
    if (!h) return;
    for (var k = 0; k < LABELS.length; k++) {
      if (LABELS[k][0].test(h.textContent)) { chapters.push({ sec: sec, label: LABELS[k][1] }); break; }
    }
  });
  var rail = null, dots = [];
  if (chapters.length > 3 && window.innerWidth > 1023) {
    rail = document.createElement('nav');
    rail.className = 'ts-rail'; rail.setAttribute('aria-label', 'Page sections');
    chapters.forEach(function (ch) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', 'Go to ' + ch.label);
      b.innerHTML = '<span>' + ch.label + '</span>';
      b.addEventListener('click', function () {
        ch.sec.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      });
      rail.appendChild(b); dots.push(b);
    });
    document.body.appendChild(rail);
    if ('IntersectionObserver' in window) {
      var io3 = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          var idx = chapters.findIndex(function (c) { return c.sec === e.target; });
          dots.forEach(function (d, j) { d.classList.toggle('ts-rail-on', j === idx); });
        });
      }, { rootMargin: '-42% 0px -52% 0px' });
      chapters.forEach(function (c) { io3.observe(c.sec); });
    }
  }

  /* Gentle parallax: ritual images drift inside their frame; hero video eases */
  var px = [];
  if (!reduce) {
    document.querySelectorAll('.ts-ritual figure img').forEach(function (img) {
      img.classList.add('ts-parallax'); px.push({ el: img, amt: 26, scale: 1.09 });
    });
    var hv = document.querySelector('.ts-hero-video');
    if (hv) { hv.classList.add('ts-parallax'); px.push({ el: hv, amt: 34, scale: 1.06 }); }
  }
  var ticking = false;
  function update() {
    ticking = false;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? Math.min(100, window.scrollY / max * 100) : 0) + '%';
    if (reduce) return;
    px.forEach(function (p) {
      var r = p.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      var prog = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
      var y = Math.max(-1, Math.min(1, prog)) * -p.amt;
      p.el.style.transform = 'scale(' + p.scale + ') translateY(' + y.toFixed(1) + 'px)';
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();
