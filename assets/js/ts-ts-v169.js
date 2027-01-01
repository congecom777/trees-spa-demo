/* ===== v11.0: STATIC professional translations (owner 2026-12-30) =====
   Dynamic GTranslate removed — too many machine-translation errors.
   Fixed, human-reviewed dictionaries per language in i18n/{lang}.json,
   lazy-loaded only for the chosen language. English is the source.
   Ritual/Package/Aroma/brand names stay untranslated by design.
   First visit follows device language; manual choice remembered
   (ts_site_lang). Currency follows language (module below). */
(function () {
  'use strict';
  var LANGS = [
    ['ko', '한국어'], ['zh-CN', '简体中文'], ['hi', 'हिन्दी'], ['en', 'English'],
    ['zh-TW', '繁體中文（台灣）'], ['zh-HK', '廣東話（香港）'], ['th', 'ไทย'], ['ru', 'Русский'], ['vi', 'Tiếng Việt'],
    ['ja', '日本語'], ['fr', 'Français']
  ];
  var CODES = LANGS.map(function (l) { return l[0].toLowerCase(); });
  function normCode(c) {
    c = String(c || '').toLowerCase();
    if (c === 'zh-hk' || c === 'zh-mo' || c.indexOf('yue') === 0 || c.indexOf('-hk') > -1 || c.indexOf('-mo') > -1) return 'zh-hk'; /* v13.39 Cantonese */
    if (c === 'zh-tw' || c.indexOf('zh-hant') === 0) return 'zh-tw'; /* v13.39 Taiwan Traditional */
    if (c.indexOf('zh') === 0) return 'zh-cn';
    var base = c.split('-')[0];
    return CODES.indexOf(base) > -1 ? base : '';
  }
  function initialLang() {
    try {
      var saved = normCode(localStorage.getItem('ts_site_lang'));
      if (saved) return saved;
    } catch (e) {}
    var nav = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en'];
    for (var i = 0; i < nav.length; i++) { var c = normCode(nav[i]); if (c) return c; }
    return 'en';
  }
  var lang = initialLang();
  var dict = null, dictLang = '';
  var dictCache = {}, dictPromises = {}; /* v13.2: preloaded dictionaries -> instant switch */
  function loadDict(code){ if(dictCache[code])return Promise.resolve(dictCache[code]);
    if(!dictPromises[code])dictPromises[code]=fetch(dictUrl(code),{credentials:'same-origin'})
      .then(function(r){if(!r.ok)throw new Error(r.status);return r.json();})
      .then(function(d){dictCache[code]=d;return d;});
    return dictPromises[code]; }
  function preloadDicts(){ var c=navigator.connection||{};
    if(c.saveData||/2g/.test(c.effectiveType||''))return;
    var queue=LANGS.map(function(l){return l[0].toLowerCase();}).filter(function(x){return x!=='en'&&x!==lang});
    (function next(){ var code=queue.shift(); if(!code)return;
      loadDict(code).catch(function(){}).then(function(){ setTimeout(next,60); }); })(); }
  var origText = new WeakMap(), origAttr = new WeakMap();
  var scriptEl = document.currentScript;
  function dictUrl(code) {
    var file = code === 'zh-cn' ? 'zh-CN' : code === 'zh-tw' ? 'zh-TW' : code === 'zh-hk' ? 'zh-HK' : code;
    var src = scriptEl && scriptEl.src ? scriptEl.src : '';
    /* v11.2: version the dictionary URL with the script version so a
       cached old dictionary is never served after a translation update */
    var vm = src.match(/[?&](?:v|ver)=([^&]+)/);
    var q = '?v=' + (vm ? vm[1] : '116');
    if (window.TS_I18N_BASE) return window.TS_I18N_BASE + file + '.json' + q;
    var dir = src.replace(/[^/]+(\?.*)?$/, '');
    /* demo: assets/js/ts-ts.js -> assets/i18n/ ; WP theme: ts.js -> i18n/ */
    if (/ts-ts[^/]*\.js/.test(src) || /\/assets\/js\//.test(src)) dir += '../i18n/'; /* v13.1: versioned demo filenames ts-ts-vNNN.js */
    else dir += 'i18n/';
    return dir + file + '.json' + q;
  }
  function skip(el) {
    return !el || el.closest('script,style,noscript,.notranslate,[translate="no"],.ts-lang-select,.ts-cur-select');
  }
  function translateTextNode(node) {
    if (!origText.has(node)) origText.set(node, node.nodeValue);
    var orig = origText.get(node);
    if (!dict) { if (node.nodeValue !== orig) node.nodeValue = orig; return; }
    var key = orig.replace(/\s+/g, ' ').trim();
    if (!key) return;
    var hit = dict[key];
    if (hit == null) return;
    var lead = (orig.match(/^\s*/) || [''])[0], tail = (orig.match(/\s*$/) || [''])[0];
    var next = lead + hit + tail;
    if (node.nodeValue !== next) node.nodeValue = next;
  }
  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  function translateAttrs(el) {
    if (!origAttr.has(el)) {
      var store = {};
      ATTRS.forEach(function (a) { if (el.hasAttribute(a)) store[a] = el.getAttribute(a); });
      origAttr.set(el, store);
    }
    var store = origAttr.get(el);
    ATTRS.forEach(function (a) {
      if (!(a in store)) return;
      var key = store[a].replace(/\s+/g, ' ').trim();
      var hit = dict ? dict[key] : null;
      el.setAttribute(a, hit != null ? hit : store[a]);
    });
  }
  /* v11.3: translate whole phrases, never word fragments. Legacy
     .ts-term spans split names like "Hot Stone Treatment" into
     "Hot Stone" + "Treatment", which produced reversed word order
     in Vietnamese ("Đá nóng Trị liệu"). Unwrap them back into one
     text node so the dictionary entry for the full name applies. */
  function unwrapTerms(root) {
    if (!root || root.nodeType !== 1) return;
    var spans = [];
    if (root.classList && root.classList.contains('ts-term')) spans.push(root);
    if (root.querySelectorAll) root.querySelectorAll('.ts-term').forEach(function (x) { spans.push(x); });
    spans.forEach(function (span) {
      var parent = span.parentNode; if (!parent) return;
      var prev = span.previousSibling;
      var spaced = false;
      if (prev && prev.nodeType === 1 && prev.getAttribute('aria-hidden') === 'true' &&
          /^\s*$/.test(prev.textContent.replace(/\u00a0/g, ' '))) { prev.remove(); spaced = true; }
      parent.replaceChild(document.createTextNode((spaced ? ' ' : '') + (span.getAttribute('data-en') || span.textContent)), span);
      parent.normalize();
    });
  }
  /* v13.36: whole-phrase translation for ANY text element split by inline
     markup — <em> styling ("The <em>Facial</em> Ritual"), legacy
     notranslate spans around proper nouns ("...near <span>My Khe
     Beach</span> — ..."), <strong>, <br>. Fragment-by-fragment lookup
     left those sentences in English because no single text node matched
     a dictionary key. If the element's full original text is a key, the
     whole element becomes the translation; original markup is restored
     for English. Elements containing links/buttons/inputs/media are
     left to fragment translation (their inner a/button still translate
     as phrases themselves). */
  var origHTML = new WeakMap();
  var PHRASE_SEL = 'h1,h2,h3,h4,h5,h6,p,li,summary,td,th,figcaption,blockquote,button,a,span,div,label,dt,dd';
  var INLINE_OK = /^(SPAN|EM|STRONG|B|I|BR|SMALL|SUP|SUB|U|S|MARK|A)$/;
  function decodeEntities(s) {
    var t = document.createElement('textarea'); t.innerHTML = s; return t.value;
  }
  function phraseEligible(el) {
    if (skip(el)) return false;
    if (!/^(A|BUTTON)$/.test(el.tagName) &&
        el.querySelector('button,img,svg,input,select,textarea,iframe,video,.ts-svc-badge')) return false;
    for (var i = 0; i < el.children.length; i++) {
      if (!INLINE_OK.test(el.children[i].tagName)) return false;
    }
    return true;
  }
  /* Rebuild a translated phrase keeping its <a> links: each link's
     translated text must appear verbatim in the translation. */
  function setPhraseWithLinks(el, hit) {
    if (el.textContent.replace(/\s+/g, ' ').trim() === hit.replace(/\s+/g, ' ').trim()) return true;
    var links = Array.prototype.slice.call(el.querySelectorAll('a'));
    if (!links.length) { if (el.textContent !== hit) el.textContent = hit; return true; }
    var segments = [hit];
    for (var li = 0; li < links.length; li++) {
      var link = links[li];
      var lt = origHTML.has(link)
        ? decodeEntities(origHTML.get(link).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
        : link.textContent.replace(/\s+/g, ' ').trim();
      var shown = (dict && dict[lt]) || lt;
      var placed = false;
      for (var si = 0; si < segments.length; si++) {
        if (typeof segments[si] !== 'string') continue;
        var at = segments[si].indexOf(shown);
        if (at < 0) continue;
        var clone = link.cloneNode(false);
        clone.textContent = shown;
        segments.splice(si, 1, segments[si].slice(0, at), clone,
                        segments[si].slice(at + shown.length));
        placed = true; break;
      }
      if (!placed) return false;
    }
    el.textContent = '';
    segments.forEach(function (seg) {
      el.appendChild(typeof seg === 'string' ? document.createTextNode(seg) : seg);
    });
    return true;
  }
  function phraseElements(root) {
    if (!root || root.nodeType !== 1) return;
    var els = [];
    if (root.matches && root.matches(PHRASE_SEL)) els.push(root);
    if (root.querySelectorAll) root.querySelectorAll(PHRASE_SEL).forEach(function (x) { els.push(x); });
    els = els.filter(phraseEligible);
    /* Capture originals before translating anything, so a container's
       key still reads the English source after inner phrases change. */
    els.forEach(function (el) { if (!origHTML.has(el)) origHTML.set(el, el.innerHTML); });
    /* deepest first: an inner phrase wins before its container is read */
    els.sort(function (a, b) {
      var da = 0, db = 0, n;
      for (n = a; n.parentElement; n = n.parentElement) da++;
      for (n = b; n.parentElement; n = n.parentElement) db++;
      return db - da;
    });
    els.forEach(function (el) {
      var orig = origHTML.get(el);
      var full = decodeEntities(orig.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
      if (!full) return;
      var hit = dict ? dict[full] : null;
      if (hit == null && dict) {
        /* markup may have introduced spaces before punctuation */
        var alt = full.replace(/\s+([,.!?;:%\)\]])/g, '$1').replace(/([\(\[])\s+/g, '$1');
        if (alt !== full) hit = dict[alt];
      }
      if (hit != null && hit === full) {
        if (el.innerHTML !== orig) el.innerHTML = orig;
      } else if (hit != null) {
        if (setPhraseWithLinks(el, hit)) el.dataset.tsPhrase = '1';
      } else if (el.dataset.tsPhrase && el.innerHTML !== orig) {
        el.innerHTML = orig; delete el.dataset.tsPhrase;
      }
    });
  }
  var applying = false;
  function apply(root) {
    if (applying) return; applying = true;
    try {
      root = root || document.body;
      if (!root) return;
      unwrapTerms(root);
      phraseElements(root);
      if (root.nodeType === 3) { if (!skip(root.parentElement)) translateTextNode(root); return; }
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          return skip(n.parentElement) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
        }
      });
      var nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(translateTextNode);
      if (root.querySelectorAll) root.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(function (el) {
        if (!skip(el)) translateAttrs(el);
      });
      if (document.title) {
        if (!apply._title) apply._title = document.title;
        var t = dict && dict[apply._title.replace(/\s+/g, ' ').trim()];
        document.title = t || apply._title;
      }
    } finally { applying = false; }
  }
  function setLang(code, manual) {
    code = normCode(code) || 'en';
    lang = code;
    try { localStorage.setItem('ts_site_lang', code); } catch (e) {}
    document.documentElement.setAttribute('lang', code === 'zh-cn' ? 'zh-CN' : code === 'zh-tw' ? 'zh-TW' : code === 'zh-hk' ? 'zh-HK' : code);
    document.documentElement.setAttribute('data-ts-lang', code);
    var sel = document.querySelector('.ts-lang-select');
    if (sel && sel.value !== code) sel.value = code;
    function done() {
      apply(document.body);
      if (window.tsApplyTermLang) window.tsApplyTermLang();
      document.dispatchEvent(new CustomEvent('ts:langchange', { detail: { lang: code, manual: !!manual } }));
      if (window.tsTrack) tsTrack('language_switch', { language: code });
    }
    if (code === 'en') { dict = null; dictLang = 'en'; done(); return; }
    if (dictLang === code && dict) { done(); return; }
    if (dictCache[code]) { dict = dictCache[code]; dictLang = code; done(); return; }
    loadDict(code)
      .then(function (d) { if (lang === code) { dict = d; dictLang = code; done(); } })
      .catch(function () { if (lang === code) { dict = null; dictLang = ''; done(); } });
  }
  function buildSwitcher() {
    var host = document.querySelector('.ts-topbar-lang');
    if (!host || host.querySelector('.ts-lang-select')) return;
    host.querySelectorAll('.gtranslate_wrapper').forEach(function (g) { g.remove(); });
    var wrap = document.createElement('span');
    wrap.className = 'ts-lang-wrap notranslate'; wrap.setAttribute('translate', 'no');
    var globe = document.createElement('span');
    globe.className = 'ts-lang-globe'; globe.setAttribute('aria-hidden', 'true');
    globe.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.9 5.7 3.9 9S14.5 18.4 12 21c-2.5-2.6-3.9-5.7-3.9-9S9.5 5.6 12 3z"/></svg>';
    var sel = document.createElement('select');
    sel.className = 'ts-lang-select'; sel.setAttribute('aria-label', window.tsT ? window.tsT('Language') : 'Language'); /* v13.31 Korean complete */
    document.addEventListener('ts:langchange', function(){ sel.setAttribute('aria-label', window.tsT('Language')); });
    LANGS.forEach(function (l) {
      var o = document.createElement('option');
      o.value = l[0].toLowerCase(); o.textContent = l[1]; sel.appendChild(o);
    });
    sel.value = lang;
    sel.addEventListener('change', function () { setLang(sel.value, true); });
    wrap.appendChild(globe); wrap.appendChild(sel);
    host.insertBefore(wrap, host.firstChild);
  }
  window.TreesSpaI18n = { lang: function () { return lang; }, set: setLang,
    t: function (s) { return (dict && dict[s]) || s; } };
  /* v13.31: static 'from {price}' labels repaint per language (parent is notranslate). */
  document.addEventListener('ts:langchange', function () {
    document.querySelectorAll('.ts-from-price').forEach(function (el) {
      if (!el.dataset.fromPrice) { var m = el.textContent.match(/([\d,]+)\s*(?:₫|VND)/); if (m && /^from\s/.test(el.textContent.trim())) el.dataset.fromPrice = m[1]; }
      if (el.dataset.fromPrice) el.textContent = window.tsT('from {price} VND', { price: el.dataset.fromPrice });
    });
    /* v13.41: every exact-price badge localized, even inside notranslate
       price wraps (homepage cards showed English 40% OFF in zh-TW while
       menu showed 6折優惠). Hero up-to badge is painted separately. */
    /* v13.41: normalize legacy static markup to canonical order/unit */
    document.querySelectorAll('.ts-was,.ts-from-was s,.ts-chip-was s').forEach(function (el) {
      el.textContent = el.textContent.replace(/\s*(?:₫|VND)\s*$/, '');
    });
    document.querySelectorAll('.ts-svc-from').forEach(function (row) {
      var badge = row.querySelector('.ts-off-badge'), fp = row.querySelector('.ts-from-price');
      if (badge && fp && badge.compareDocumentPosition(fp) & Node.DOCUMENT_POSITION_FOLLOWING) fp.after(badge);
    });
    document.querySelectorAll('.ts-off-badge').forEach(function (el) {
      if (el.closest('.ts-hero-trust')) return;
      if (!el.dataset.pct) { var m = el.textContent.match(/(\d+)\s*%/); el.dataset.pct = m ? m[1] : String((window.TS_PROMO && window.TS_PROMO.percent) || 40); }
      el.classList.toggle('ts-badge-hh', el.dataset.pct === '40');
      el.textContent = window.tsT(el.dataset.pct + '% OFF'); /* v13.42 compact: clock icon carries Happy Hour, words dropped */
      el.title = el.dataset.pct === '40' ? window.tsT('40% OFF Happy Hour') : window.tsT(el.dataset.pct + '% OFF');
      el.setAttribute('aria-label', el.title);
    });
    /* v13.36: duration range label ("60–120 min") localized too */
    document.querySelectorAll('.ts-from-dur').forEach(function (el) {
      if (!el.dataset.en) el.dataset.en = el.textContent.trim();
      el.textContent = window.TreesSpaI18n ? window.TreesSpaI18n.t(el.dataset.en) : el.dataset.en;
    });
  });
  /* v11.5: dynamic UI strings (built in JS with numbers/prices) translate
     as whole natural sentences via {placeholder} templates in the same
     dictionaries — never word-by-word fragments. Modules re-render on
     ts:langchange (dispatched after apply(), so templates win). */
  window.tsT = function (key, vars) {
    var out = (dict && dict[key]) || key;
    if (vars) Object.keys(vars).forEach(function (k) {
      out = out.split('{' + k + '}').join(String(vars[k]));
    });
    return out;
  };
  /* Set before currency module reads ts_site_lang. */
  try { localStorage.setItem('ts_site_lang', lang); } catch (e) {}
  document.documentElement.setAttribute('lang', lang === 'zh-cn' ? 'zh-CN' : lang === 'zh-tw' ? 'zh-TW' : lang === 'zh-hk' ? 'zh-HK' : lang);
  function init() {
    buildSwitcher();
    setLang(lang, false);
    if(window.requestIdleCallback)requestIdleCallback(preloadDicts,{timeout:2500});else setTimeout(preloadDicts,1200);
    /* Translate dynamically added content (booking drawer, panels). */
    var queued = false;
    new MutationObserver(function (muts) {
      if (applying || !dict || queued) return;
      var added = [];
      muts.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1 || n.nodeType === 3) added.push(n); }); });
      if (!added.length) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; added.forEach(function (n) {
        apply(n);
        /* v13.36: a fragment added inside a phrase element (e.g. panel
           name repainted with a ts-term span) must re-translate the
           whole parent phrase, not just the fragment. */
        var host = (n.nodeType === 1 ? n.parentElement : n.parentElement);
        var phrase = host && host.closest ? host.closest(PHRASE_SEL) : null;
        if (phrase && phrase !== n) apply(phrase);
      }); });
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ===== v8.4: currency by nationality/language (owner 2026-12-30) =====
   Free, no API/IP: browser language + timezone, manual selector override.
   v8.3 rule: guest may change currency manually, but the NEXT language
   change clears that override and currency follows the new language again.
   v8.4 fix: current GTranslate (url_structure "none") does NOT set the
   googtrans cookie — it stores localStorage __GT_TRANSLATE_LANGS
   {srcLang,tgtLang}. Reading only the cookie meant the chosen language
   was never seen and currency stayed on browser-locale detection.
   VND is authoritative; converted figure is a labelled estimate.
   Rates: window.TS_FX from Settings (manual), defaults below. */
(function () {
  'use strict';
  /* v8.7 Vietcombank cash-buying 2026-12-30 15:10 (INR/RUB transfer-buying,
     TWD manual — not quoted by VCB). Daily auto-update on WordPress. */
  var DEFAULT_RATES = { USD:25750, KRW:16.87, CNY:3798.83, INR:275.75, TWD:800, HKD:3290, THB:674.04,
                        RUB:299.40, JPY:153.92, EUR:26881.65, AUD:16407.85, GBP:32198.26 };
  var cfg = window.TS_FX || {};
  var RATES = {}; Object.keys(DEFAULT_RATES).forEach(function (k) {
    var v = cfg.rates && parseFloat(cfg.rates[k]); RATES[k] = v > 0 ? v : DEFAULT_RATES[k];
  });
  var UPDATED = cfg.updated || '2026-12-30';
  var NAMES = { VND:'Vietnamese Dong ₫', USD:'US Dollar $', KRW:'Korean Won ₩', CNY:'Chinese Yuan ¥',
    INR:'Indian Rupee ₹', TWD:'Taiwan Dollar NT$', HKD:'Hong Kong Dollar HK$', THB:'Thai Baht ฿', RUB:'Russian Ruble ₽',
    JPY:'Japanese Yen ¥', EUR:'Euro €', AUD:'Australian Dollar A$', GBP:'British Pound £' };
  var LANG_CUR = { ko:'KRW', 'zh-cn':'CNY', 'zh-tw':'TWD', 'zh-hk':'HKD', yue:'HKD', zh:'CNY', hi:'INR',
    th:'THB', ru:'RUB', vi:'VND', ja:'JPY', fr:'EUR', de:'EUR', es:'EUR', it:'EUR' };
  var REGION_CUR = { KR:'KRW', CN:'CNY', IN:'INR', US:'USD', TW:'TWD', HK:'HKD', MO:'HKD', TH:'THB',
    RU:'RUB', VN:'VND', JP:'JPY', FR:'EUR', DE:'EUR', ES:'EUR', IT:'EUR', NL:'EUR',
    AU:'AUD', NZ:'AUD', GB:'GBP', CA:'USD' };
  var TZ_CUR = [ [/Seoul/,'KRW'], [/Shanghai|Chongqing|Beijing|Urumqi/,'CNY'], [/Taipei/,'TWD'], [/Hong_Kong|Macau/,'HKD'],
    [/Bangkok/,'THB'], [/Ho_Chi_Minh|Saigon/,'VND'], [/Tokyo/,'JPY'], [/Kolkata|Calcutta/,'INR'],
    [/Moscow/,'RUB'], [/Sydney|Melbourne|Brisbane|Perth|Adelaide/,'AUD'], [/London/,'GBP'],
    [/Paris|Berlin|Madrid|Rome|Amsterdam/,'EUR'], [/^America\//,'USD'] ];
  var forcedLang = ''; /* set instantly by the pill change listener */
  function siteLang() { /* v11 static i18n: ts_site_lang only */
    if (forcedLang) return forcedLang;
    try { return (localStorage.getItem('ts_site_lang') || '').toLowerCase(); }
    catch (e) { return ''; }
  }
  window.tsSiteLang = siteLang;
  function detect() {
    var sl = siteLang();
    if (sl === 'en') return 'USD'; /* guest explicitly chose English */
    if (sl && LANG_CUR[sl]) return LANG_CUR[sl];
    var langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en'];
    for (var i = 0; i < langs.length; i++) {
      var l = String(langs[i]).toLowerCase(), base = l.split('-')[0];
      var region = (l.match(/-([a-z]{2})\b/) || [])[1];
      if (region && REGION_CUR[region.toUpperCase()]) return REGION_CUR[region.toUpperCase()];
      if (LANG_CUR[l]) return LANG_CUR[l];
      if (base !== 'en' && LANG_CUR[base]) return LANG_CUR[base];
    }
    try {
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      for (var j = 0; j < TZ_CUR.length; j++) if (TZ_CUR[j][0].test(tz)) return TZ_CUR[j][1];
    } catch (e) {}
    return 'USD';
  }
  var override = '', overrideLang = null;
  try { override = localStorage.getItem('ts_currency') || '';
        overrideLang = localStorage.getItem('ts_currency_lang'); } catch (e) {}
  if (override && !NAMES[override]) override = '';
  /* Manual override survives reloads only while the language is unchanged:
     if the language changed since it was set (incl. GTranslate page reload),
     drop it so currency follows the new language. Legacy v8.2 overrides have
     no stored language: adopt the current one, clear on the next change. */
  if (override && overrideLang === null) {
    overrideLang = siteLang();
    try { localStorage.setItem('ts_currency_lang', overrideLang); } catch (e) {}
  } else if (override && overrideLang !== siteLang()) {
    override = '';
    try { localStorage.removeItem('ts_currency');
          localStorage.removeItem('ts_currency_lang'); } catch (e) {}
  }
  var current = override || detect();
  function clearOverride() {
    override = '';
    try { localStorage.removeItem('ts_currency');
          localStorage.removeItem('ts_currency_lang'); } catch (e) {}
  }
  function nice(v) {
    if (v >= 10000) return Math.round(v / 500) * 500;
    if (v >= 1000) return Math.round(v / 50) * 50;
    if (v >= 100) return Math.round(v / 5) * 5;
    return Math.max(1, Math.round(v));
  }
  function format(vnd, code) {
    code = code || current;
    if (!vnd || code === 'VND' || !RATES[code]) return '';
    var amt = nice(vnd / RATES[code]);
    var s;
    try { s = new Intl.NumberFormat('en-US', { style:'currency', currency:code,
      maximumFractionDigits:0 }).format(amt); }
    catch (e) { s = amt.toLocaleString('en-US') + ' ' + code; }
    if (code === 'USD') s = s.replace(/^\$/, 'US$'); /* v13.41 symbol only: NT$415, not NT$415 TWD */
    return '≈ ' + s;
  }
  function noteText() {
    return current === 'VND'
      ? window.tsT('Prices in VND — you pay in VND at the spa.')
      : window.tsT('Prices in VND; {cur} estimate — {rate}, updated {date}; pay in VND at the spa.',
          { cur: current, date: UPDATED,
            rate: window.tsT(current === 'TWD' ? 'manual rate' : 'Vietcombank cash buying rate') });
  }
  function renderAll() {
    document.querySelectorAll('.ts-usd,.ts-from-usd,.ts-chip-usd').forEach(function (el) {
      var vnd = parseInt(el.getAttribute('data-vnd'), 10);
      if (!vnd) { /* infer from neighbouring VND price */
        var host = el.closest('.ts-price,.ts-mi-price,.ts-svc-from,.ts-price-chip,.ts-panel-selected');
        var m = host && host.textContent.replace(/≈[^₫]*?(?=\d{3},|$)/g,'').match(/(\d{3}(?:,\d{3})+)\s*₫?/g);
        if (m) { var nums = m.map(function (x) { return parseInt(x.replace(/\D/g,''),10); })
                            .filter(function (n) { return n >= 50000; });
                 vnd = nums.length ? Math.min.apply(null, nums) : 0; }
        if (vnd) el.setAttribute('data-vnd', vnd);
      }
      el.textContent = vnd ? format(vnd) : '';
      el.style.display = el.textContent ? '' : 'none';
    });
    document.querySelectorAll('.ts-usd-note').forEach(function (n) { n.textContent = noteText(); });
    var sel = document.querySelector('.ts-cur-select');
    if (sel) { sel.value = override || 'AUTO';
      sel.setAttribute('aria-label', window.tsT('Show estimated prices in your currency'));
      sel.title = window.tsT('Estimated prices in your currency — VND is the real price');
      if (sel.options[0]) sel.options[0].textContent = window.tsT('Auto') + ' · ' + detect();
      Array.prototype.forEach.call(sel.options, function(o){ if (NAMES[o.value]) o.textContent = o.value + ' · ' + window.tsT(NAMES[o.value]); }); } /* v13.31 */
    document.documentElement.setAttribute('data-ts-currency', current);
  }
  function setCurrency(code, manual) {
    if (manual) {
      override = code === 'AUTO' ? '' : code;
      try { if (override) { localStorage.setItem('ts_currency', override);
              localStorage.setItem('ts_currency_lang', siteLang()); }
            else clearOverride(); } catch (e) {}
      current = override || detect();
    } else { clearOverride(); current = code || detect(); } /* language follow wins */
    renderAll();
    if (window.tsTrack) tsTrack('currency_change', { currency: current, manual: !!manual });
  }
  /* Selector beside the language pill in the top bar. */
  function buildSelector() {
    var host = document.querySelector('.ts-topbar-lang');
    if (!host || host.querySelector('.ts-cur-select')) return;
    var wrap = document.createElement('span'); wrap.className = 'ts-cur-wrap notranslate';
    var sel = document.createElement('select'); sel.className = 'ts-cur-select';
    sel.setAttribute('aria-label', 'Show estimated prices in your currency');
    sel.title = 'Estimated prices in your currency — VND is the real price';
    var auto = document.createElement('option'); auto.value = 'AUTO';
    auto.textContent = window.tsT('Auto') + ' · ' + current; sel.appendChild(auto);
    Object.keys(NAMES).forEach(function (code) {
      var o = document.createElement('option'); o.value = code;
      o.textContent = code + ' · ' + window.tsT(NAMES[code]); sel.appendChild(o);
    });
    sel.value = override || 'AUTO';
    sel.addEventListener('change', function () {
      setCurrency(sel.value, true);
      auto.textContent = window.tsT('Auto') + ' · ' + detect();
    });
    wrap.appendChild(sel); host.appendChild(wrap);
  }
  window.TreesSpaCurrency = { current: function () { return current; }, format: format,
    set: setCurrency, detect: detect, note: noteText, render: renderAll, rates: RATES };
  function decoratePrices() {
    /* v13.33: order is discounted amount + VND + badge + FX estimate.
       Normalize stored/demo markup too, so VND never lands after KRW/USD. */
    document.querySelectorAll('.ts-price-wrap .ts-now, .ts-ritual-price .ts-now').forEach(function (now) {
      var wrap = now.closest('.ts-price-wrap') || now.parentNode;
      var host = now.closest('.ts-price,.ts-ritual-price') || wrap.parentNode;
      if (!wrap.querySelector('.ts-vnd-unit')) {
        var unit = document.createElement('span');
        unit.className = 'ts-vnd-unit notranslate'; unit.textContent = 'VND';
        now.parentNode.insertBefore(unit, now.nextSibling);
      }
      /* Remove a trailing unit outside the wrap (small/text/hero note). */
      var node = wrap.nextSibling, hops = 0;
      while (node && hops++ < 4) {
        var next = node.nextSibling;
        if (node.nodeType === 3) {
          var txt = node.nodeValue;
          if (/^\s*VND\b/.test(txt)) node.nodeValue = txt.replace(/^\s*VND\s*(?:[·—-]\s*)?/, function (m) {
            return /[·—-]/.test(m) ? '' : ' ';
          });
          if (/\S/.test(node.nodeValue)) break;
        } else if (node.nodeType === 1 && node.tagName === 'SMALL') {
          var st = node.textContent.replace(/^\s*VND\b\s*/, '');
          if (st !== node.textContent) {
            node.textContent = st;
            if (!st.trim()) node.remove();
          }
          break;
        } else if (node.nodeType === 1 && node.tagName === 'BR') {
          /* hero: <br>VND · final price... (old stored content) */
        } else break;
        node = next;
      }
      if (host.querySelector('.ts-usd')) return;
      var vnd = parseInt(now.textContent.replace(/\D/g, ''), 10);
      if (!vnd) return;
      var u = document.createElement('span');
      u.className = 'ts-usd ts-usd-inline notranslate'; u.setAttribute('data-vnd', vnd);
      /* Insert after duration suffix when present: amount VND badge / 60 min FX. */
      var anchor = wrap;
      if (anchor.nextSibling && anchor.nextSibling.nodeType === 1 && anchor.nextSibling.tagName === 'SMALL') anchor = anchor.nextSibling;
      anchor.parentNode.insertBefore(u, anchor.nextSibling);
    });
  }
  function init() {
    decoratePrices(); buildSelector(); renderAll();
    /* Language-pill switch always wins: clear any manual currency override
       and follow the new language (owner rule v8.3). Instant change-event
       listener on the real GTranslate selector + storage polling (covers
       browser-language autoswitch); reload switches handled at load. */
    var last = siteLang();
    function followLang() {
      var sl = siteLang();
      if (sl !== last) { last = sl; clearOverride(); current = detect(); renderAll();
        if (window.tsTrack) tsTrack('currency_change', { currency: current, manual: false }); }
    }
    document.addEventListener('ts:langchange', function (e) {
      var target = String((e.detail && e.detail.lang) || '').toLowerCase();
      if (!target) return;
      forcedLang = target;
      last = target; clearOverride(); current = detect(); decoratePrices(); renderAll();
      if (window.tsTrack) tsTrack('currency_change', { currency: current, manual: false });
    });
    setInterval(followLang, 400);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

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
  function usd(vnd) { return window.TreesSpaCurrency ? TreesSpaCurrency.format(vnd) : ''; }
  function setUsd(el, vnd) { el.setAttribute('data-vnd', vnd); el.textContent = usd(vnd);
    el.style.display = el.textContent ? '' : 'none'; }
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
    /* v8.4: reuse the converted-price span decoratePrices() added (it holds
       the discounted price); appending another showed a duplicate figure
       converted from the pre-discount price. */
    if (vnd && !priceEl.querySelector('.ts-usd')) {
      var nowEl = priceEl.querySelector('.ts-now');
      var u = document.createElement('span'); u.className = 'ts-usd notranslate';
      setUsd(u, nowEl ? num(nowEl.textContent) || vnd : vnd); priceEl.appendChild(u);
    }
    if (link && vnd) link.href = bookUrl(title, '');
    if (durEl && /60\s*\/\s*90\s*\/\s*120/.test(durEl.textContent)) {
      /* v6.9: duration chip SELECTS and updates displayed price (was/disc/USD/label);
         Request booking then carries treatment+duration+price into the drawer. */
      var PRICES = { 60: 550000, 90: 690000, 120: 790000 };
      var pct = (window.TS_PROMO && window.TS_PROMO.percent) || 0;
      var chips = document.createElement('div'); chips.className = 'ts-dur-chips notranslate';
      chips.setAttribute('role', 'group');
      chips.setAttribute('aria-label', window.tsT('Choose duration for {service}', {service: window.TreesSpaI18n ? TreesSpaI18n.t(title) : title}));
      var req = document.createElement('button'); req.type = 'button'; req.className = 'ts-card-request';
      function discOf(orig) { return pct ? Math.round(orig * (100 - pct) / 100 / 1000) * 1000 : orig; }
      function selectDur(d, btn) {
        chosenDur = d;
        var orig = PRICES[d], disc = discOf(orig);
        chips.querySelectorAll('button').forEach(function (x) {
          var on = x === btn; x.classList.toggle('ts-chip-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        var was = priceEl.querySelector('.ts-was'), now = priceEl.querySelector('.ts-now'),
            badge = priceEl.querySelector('.ts-off-badge'), small = priceEl.querySelector('small'),
            usdEl = priceEl.querySelector('.ts-usd');
        if (was) was.textContent = orig.toLocaleString('en-US');
        if (now) now.textContent = disc.toLocaleString('en-US');
        if (badge) { badge.classList.toggle('ts-badge-hh', pct === 40); badge.dataset.pct = pct; badge.textContent = window.tsT ? window.tsT(pct + '% OFF') : (pct + '% OFF'); badge.title = pct === 40 && window.tsT ? window.tsT('40% OFF Happy Hour') : badge.textContent; }
        if (small) small.textContent = ''; /* v13.41 canonical price line; duration is on the chips */
        if (usdEl) setUsd(usdEl, disc);
        durEl.textContent = window.tsT('{d} min selected', { d: d });
        card.dataset.tsDuration = d + ' min';
        card.dataset.tsPrice = disc.toLocaleString('en-US') + ' VND';
        card.dataset.tsOriginal = orig.toLocaleString('en-US') + ' VND';
        req.textContent = window.tsT('Check Availability · {d} min · {price} VND', { d: d, price: disc.toLocaleString('en-US') });
        if (link) link.setAttribute('aria-label', window.tsT('Book {service} {d} min on Fresha', {service: window.TreesSpaI18n ? TreesSpaI18n.t(title) : title, d: d}));
      }
      var chosenDur = 60;
      [60, 90, 120].forEach(function (d) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = window.tsT('{d} min', { d: d });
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
      document.addEventListener('ts:langchange', function () {
        chips.setAttribute('aria-label', window.tsT('Choose duration for {service}', {service: window.TreesSpaI18n ? TreesSpaI18n.t(title) : title}));
        chips.querySelectorAll('button').forEach(function (b, i) {
          b.textContent = window.tsT('{d} min', { d: [60, 90, 120][i] });
        });
        selectDur(chosenDur, chips.querySelectorAll('button')[[60, 90, 120].indexOf(chosenDur)]);
      });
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
    var usdEl = document.createElement('span'); usdEl.className = 'ts-usd notranslate';
    if (base) setUsd(usdEl, base);
    priceEl.appendChild(usdEl);
    var book = document.createElement('a'); book.className = 'ts-mi-book'; book.textContent = 'Book';
    var firstDur = Object.keys(prices)[0];
    book.href = bookUrl(name, firstDur ? firstDur + ' min' : ''); book.target = '_blank'; book.rel = 'noopener'; book.textContent = window.tsT('Book Now');
    book.setAttribute('aria-label', window.tsT('Book {service} {d} min on Fresha', {service: window.TreesSpaI18n ? TreesSpaI18n.t(name) : name, d: firstDur || 60})); document.addEventListener('ts:langchange', function(){ book.textContent = window.tsT('Book Now'); book.setAttribute('aria-label', window.tsT('Book {service} {d} min on Fresha', {service: window.TreesSpaI18n ? TreesSpaI18n.t(name) : name, d: firstDur || 60})); });
    priceEl.appendChild(book);
    if (Object.keys(prices).length >= 3) massageItems.push({ item: item, name: name, prices: prices, priceEl: priceEl, usdEl: usdEl, book: book, small: small });
  });

  /* --- Duration toggle (60/90/120) injected above each tabbed menu --- */
  document.querySelectorAll('.ts-tabs').forEach(function (wrap) {
    var items = massageItems.filter(function (x) { return wrap.contains(x.item); });
    if (!items.length) return;
    var toggle = document.createElement('div'); toggle.className = 'ts-dur-toggle';
    toggle.setAttribute('role', 'group'); toggle.setAttribute('aria-label', window.tsT('Choose duration'));
    [60, 90, 120].forEach(function (d) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = window.tsT('{d} min', { d: d });
      if (d === 60) b.classList.add('ts-active');
      b.addEventListener('click', function () {
        toggle.querySelectorAll('button').forEach(function (x) { x.classList.toggle('ts-active', x === b); });
        items.forEach(function (x) {
          var p = x.prices[d]; if (!p) return;
          x.priceEl.childNodes[0].textContent = p.toLocaleString('en-US');
          setUsd(x.usdEl, p);
          if (x.small) x.small.textContent = window.tsT('{d} min', { d: d }) + ' · VND';
          x.book.href = bookUrl(x.name, d + ' min');
        });
      });
      toggle.appendChild(b);
    });
    var note = document.createElement('p'); note.className = 'ts-usd-note';
    note.textContent = window.TreesSpaCurrency ? TreesSpaCurrency.note() : 'Prices in VND — you pay in VND at the spa.';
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
    banner.textContent = window.tsT('You are booking: {x}', { x: [params.get('service'), params.get('duration'),
      params.get('date'), params.get('time')].filter(Boolean).join(' · ') });
    cf7.parentNode.insertBefore(banner, cf7);
  }

  /* --- Gallery lightbox --- */
  var galleryImgs = document.querySelectorAll('.ts-gallery2 img');
  if (galleryImgs.length) {
    var box = document.createElement('div'); box.className = 'ts-lightbox';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', window.tsT('Photo viewer'));
    box.innerHTML = '<button type="button" aria-label="' + window.tsT('Close photo viewer') + '">✕</button><figure style="margin:0"><img alt=""><figcaption></figcaption></figure>';
    document.body.appendChild(box);
    var boxImg = box.querySelector('img'), boxCap = box.querySelector('figcaption'), closeBtn = box.querySelector('button');
    function close() { box.classList.remove('ts-open'); document.body.style.overflow = ''; }
    function paintGallery(){ box.setAttribute('aria-label', window.tsT('Photo viewer')); closeBtn.setAttribute('aria-label', window.tsT('Close photo viewer'));
      galleryImgs.forEach(function(img){ var alt=window.TreesSpaI18n ? TreesSpaI18n.t(img.alt || 'Trees Spa photo') : (img.alt || 'Trees Spa photo');
        img.setAttribute('aria-label', window.tsT('View larger: {alt}', {alt: alt})); }); }
    galleryImgs.forEach(function (img) {
      img.setAttribute('tabindex', '0'); img.setAttribute('role', 'button');
      function open() { boxImg.src = img.currentSrc || img.src; boxImg.alt = window.TreesSpaI18n ? TreesSpaI18n.t(img.alt) : img.alt; boxCap.textContent = boxImg.alt;
        box.classList.add('ts-open'); document.body.style.overflow = 'hidden'; closeBtn.focus(); }
      img.addEventListener('click', open);
      img.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
    paintGallery(); document.addEventListener('ts:langchange', paintGallery);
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
  function renderFreshaBtn() {
freshaBtn.textContent = window.tsT('Book Now') + ' →'; /* v13.31 keep whole phrase */
  }
  renderFreshaBtn();
  document.addEventListener('ts:langchange', renderFreshaBtn);
  form.appendChild(freshaBtn);
  /* v8.9 honeypot: readonly blocks browser autofill of the trap field;
     only a real focus (never happens, hidden) removes readonly. */
  var hpField = form['ts-qx7v9'];
  if (hpField) hpField.addEventListener('focus', function () { hpField.removeAttribute('readonly'); });
  var dateInput = form.querySelector('[name=booking-date]');
  dateInput.min = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date()); dateInput.value = dateInput.min;
  var lastFocus = null;

  function guestCount(){ var n=parseInt(form.guests&&form.guests.value,10); return isNaN(n)||n<1?1:n; }
  function totalPrice(){ return current.unitPrice*guestCount(); }
  function totalOriginal(){ return current.originalUnit*guestCount(); }
  function money(n){ return n.toLocaleString('en-US')+' VND'; }
  function renderPriceSummary(){
    var p=summary.querySelector('.ts-drawer-price'); if(!p||!current.unitPrice)return;
    p.innerHTML='';
    if(current.originalUnit&&current.percent){
      var was=document.createElement('s');was.className='ts-was';was.textContent=money(totalOriginal());p.appendChild(was);p.appendChild(document.createTextNode(' '));
      var badge=document.createElement('span');badge.className='ts-off-badge'+(current.percent===40?' ts-badge-hh':'');badge.dataset.pct=current.percent;badge.textContent=window.tsT?window.tsT(current.percent+'% OFF'):(current.percent+'% OFF');badge.title=current.percent===40&&window.tsT?window.tsT('40% OFF Happy Hour'):badge.textContent;p.appendChild(badge);p.appendChild(document.createElement('br'));
      var total=document.createElement('strong');total.textContent=window.tsT('Estimated total: {price}',{price:money(totalPrice())});p.appendChild(total);
    } else p.textContent=money(totalPrice());
    var approx=window.TreesSpaCurrency?TreesSpaCurrency.format(totalPrice()):'';
    if(approx){var ap=document.createElement('span');ap.className='ts-usd notranslate';ap.setAttribute('data-vnd',totalPrice());ap.textContent=window.tsT('{approx} (estimate)',{approx:approx});p.appendChild(document.createElement('br'));p.appendChild(ap);}
  }
  function openDrawer(service, duration, price, fresha, meta) {
    current = { service: service || 'Treatment', duration: duration || '', price: price || '',
                fresha: fresha || window.TS_FRESHA_URL || '',
                original: (meta && meta.original) || '', percent: (meta && meta.percent) || 0,
                options: (meta && meta.options) || null,
                unitPrice: parseInt(String(price||'').replace(/\D/g,''),10)||0,
                originalUnit: parseInt(String((meta&&meta.original)||'').replace(/\D/g,''),10)||0 };
    freshaBtn.href = current.fresha || '#';
    var mins = parseInt(current.duration, 10) || 60;
    var cfg = window.TS_BOOK || { openHour: 9, closeHour: 22, slotMinutes: 30 };
    var timeSel = form.querySelector('[name=booking-time]');
    timeSel.innerHTML = '';
    for (var t = cfg.openHour * 60; t <= 20*60 && t + mins <= cfg.closeHour * 60; t += cfg.slotMinutes) { /* last order 20:00 */
      var hh = String(Math.floor(t / 60)).padStart(2, '0'), mm = String(t % 60).padStart(2, '0');
      var opt = document.createElement('option'); opt.value = hh + ':' + mm;
      opt.textContent = hh + ':' + mm; if (opt.value === '10:00') opt.selected = true;
      timeSel.appendChild(opt);
    }
    form.querySelectorAll('label,.ts-drawer-row,.ts-drawer-submit,.ts-drawer-alt')
      .forEach(function (el) { el.style.display = ''; });
    var succ = form.querySelector('.ts-drawer-success'); if (succ) succ.hidden = true;
    summary.innerHTML = '';
    var strong = document.createElement('strong'); strong.textContent = window.TreesSpaI18n ? TreesSpaI18n.t(current.service) : current.service; /* v13.31 localized display, English kept internally */
    summary.appendChild(strong);
    var line = document.createElement('span');
    line.textContent = [current.duration, '301 Dương Đình Nghệ, Đà Nẵng'].filter(Boolean).join(' · ');
    summary.appendChild(line);
    if (current.price) {
      summary.appendChild(document.createElement('br'));
      var p = document.createElement('span'); p.className = 'ts-drawer-price notranslate';
      summary.appendChild(p);
    }
    if (current.options && current.options.length > 1) {
      var dchips = document.createElement('div'); dchips.className = 'ts-drawer-chips notranslate';
      dchips.setAttribute('role', 'group'); dchips.setAttribute('aria-label', window.tsT('Choose duration'));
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
    renderPriceSummary();
    status.textContent = '';
    lastFocus = document.activeElement;
    overlay.hidden = false; drawer.hidden = false;
    requestAnimationFrame(function () { drawer.classList.add('ts-open'); });
    document.body.style.overflow = 'hidden';
    refreshAvailability();
    setTimeout(function () { form.querySelector('[name=your-name]').focus(); }, 350);
  }
  /* v7.3 availability: mark full slots / closed dates in the time picker. */
  function refreshAvailability() { return; /* enquiry: no server availability */
    var cfg = window.TS_BOOK;
    if (!cfg || !cfg.ajaxUrl || window.TS_DEMO) return;
    var mins = parseInt(current.duration, 10) || 60;
    var body = new URLSearchParams({ action: 'ts_book_availability', nonce: cfg.nonce,
      date: dateInput.value, minutes: mins, guests: form.guests ? form.guests.value : 1 });
    fetch(cfg.ajaxUrl, { method: 'POST', body: body }).then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res.success) return;
        var timeSel = form.querySelector('[name=booking-time]');
        var byTime = {};
        res.data.slots.forEach(function (sl) { byTime[sl.time] = sl; });
        var firstFree = null;
        Array.prototype.forEach.call(timeSel.options, function (opt) {
          var sl = byTime[opt.value];
          if (!sl) return;
          opt.disabled = sl.full;
          opt.textContent = opt.value + (res.data.closed ? ' — ' + window.tsT('closed') : sl.full ? ' — ' + window.tsT('full') : sl.remaining <= 2 ? ' — ' + window.tsT('{n} left', { n: sl.remaining }) : '');
          if (!sl.full && !firstFree) firstFree = opt;
        });
        if (res.data.closed) status.textContent = res.data.closed + ' ' + window.tsT('Please choose another date.');
        else if (timeSel.selectedOptions[0] && timeSel.selectedOptions[0].disabled && firstFree) {
          timeSel.value = firstFree.value;
          status.textContent = window.tsT('That time is full — we selected the next available time.');
        }
      }).catch(function () {});
  }
  dateInput.addEventListener('change', refreshAvailability);
  if (form.guests) form.guests.addEventListener('change', function(){ renderPriceSummary(); refreshAvailability(); });
  window.TreesSpaBook = openDrawer; /* used by v4 menu side panel */
  /* v12.2 mobile: delegated fallback if a Request button was rendered
     before this drawer code (or its direct handler was lost). */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.ts-card-request,.ts-panel-request');
    if (!btn || !drawer.hidden) return;
    setTimeout(function () {
      if (!drawer.hidden) return;
      var card = btn.closest('.ts-svc-card,.ts-card,.ts-panel');
      var title = card && card.querySelector('.ts-svc-title,.ts-panel-name,h3');
      var m = btn.textContent.match(/(\d+)\s*min[^\d]*([\d,]+)/);
      openDrawer(title ? title.textContent.trim() : 'Treatment', m ? m[1] + ' min' : '60 min',
        m ? m[2] + ' VND' : '', '', { percent: (window.TS_PROMO && window.TS_PROMO.percent) || 0 });
    }, 60);
  });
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
    var t = el.textContent.replace(/≈ [^A-Za-z]*[\d,]+ [A-Z]{3}/g, '').replace(/Book/g, '').trim().replace(/\s+/g, ' ');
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
    var price = current.unitPrice ? money(totalPrice()) : ''; /* v13.41 VND everywhere */
    return 'Hello Trees Spa, I would like to confirm my booking' +
      (confirmation ? ' #' + confirmation : '') + '.' +
      ' Treatment: ' + current.service + (current.duration ? ' ' + current.duration : '') + '.' +
      ' Date/time: ' + fmtDate(v.date) + (v.time ? ', ' + v.time : '') + '.' +
      ' Guests: ' + v.guests + '.' +
      (price ? ' Price: ' + price + (current.percent ? ' (-' + current.percent + '%)' : '') +
        '.' : '') + /* v13.5: message VND only, no FX */
      ' Name: ' + v.name + '. Phone: ' + v.phone + '.' +
      (v.note ? ' Note: ' + v.note + '.' : '') + ' Please confirm. Thank you!';
  }
  /* v7.9: confirmation channels — WhatsApp pre-fills; Messenger/LINE/Kakao
     cannot, so copy the full booking message + open the app (paste to send).
     LINE/Kakao links are backend-editable (Settings); empty = copy-only. */
  function channels() {
    var c = (window.TS_BOOK && window.TS_BOOK.channels) || {};
    return {
      whatsapp: c.whatsapp || 'https://wa.me/84888343779',
      messenger: c.messenger || ((window.TS_BOOK&&TS_BOOK.channels&&TS_BOOK.channels.messenger)||'https://m.me/treesspadanang'),
      line: c.line || ((window.TS_BOOK&&TS_BOOK.channels&&TS_BOOK.channels.line)||'https://line.me/ti/p/EKt6MiNYWl'), kakao: c.kakao || ((window.TS_BOOK&&TS_BOOK.channels&&TS_BOOK.channels.kakao)||'https://qr.kakao.com/talk/4m14439x5pLZgaRN9StD7gqHPWw-'), kakaoId: c.kakaoId || 'treesspa',
      zalo: c.zalo || ((window.TS_BOOK&&TS_BOOK.channels&&TS_BOOK.channels.zalo)||'https://zalo.me/0888343779')
    };
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText)
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return false; });
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy'); ta.remove();
      return Promise.resolve(ok);
    } catch (e) { return Promise.resolve(false); }
  }
  function showSuccess(confirmation, summaryText, demo) {
    form.querySelectorAll('label,.ts-drawer-row,.ts-drawer-submit,.ts-drawer-alt')
      .forEach(function (el) { el.style.display = 'none'; });
    freshaBtn.style.display = 'none';
    status.textContent = '';
    var succ = form.querySelector('.ts-drawer-success');
    succ.querySelector('.ts-success-num').textContent = '#' + confirmation;
    succ.querySelector('.ts-success-summary').textContent = summaryText;
    succ.querySelector('.ts-success-note').textContent = window.tsT(demo
      ? 'Your booking request is ready, but it has not been submitted yet. Please send it to Trees Spa by Email or your preferred messaging app. Your appointment is not confirmed until our team replies.'
      : 'Not yet submitted — please send your request to Trees Spa by Email or your preferred messaging app. Your appointment is not confirmed until our team replies.');
    var v = formVals();
    var msg = waMessage(v, confirmation);
    var ch = channels();
    var links = succ.querySelector('.ts-success-links');
    links.innerHTML = '';
    var title = document.createElement('p'); title.className = 'ts-confirm-title';
    title.textContent = window.tsT('Contact Trees Spa');
    links.appendChild(title);
    var sub = document.createElement('p'); sub.className = 'ts-confirm-sub';
    sub.textContent = window.tsT('Choose how to send — your booking details are filled in for you.');
    links.appendChild(sub);
    var toast = document.createElement('p');
    toast.className = 'ts-confirm-toast'; toast.setAttribute('role', 'status'); toast.hidden = true;
    /* Option 1: Email — prefilled mailto, guest just presses Send. */
    var opt1 = document.createElement('p'); opt1.className = 'ts-confirm-opt';
    opt1.textContent = window.tsT('Email'); links.appendChild(opt1);
    var mailBtn = document.createElement('a');
    mailBtn.className = 'ts-confirm-btn ts-confirm-email';
    mailBtn.href = 'mailto:treesspa@gmail.com?subject=' +
      encodeURIComponent('[Trees Spa Booking] #' + confirmation + ' — ' + current.service + ' ' + current.duration) +
      '&body=' + encodeURIComponent(msg + '\n\nPlease confirm my booking. Thank you!');
    mailBtn.innerHTML = '<span class="ts-ch-ico" aria-hidden="true">✉️</span> ' +
      window.tsT('Email').replace('Trees Spa', '<span class="notranslate">Trees Spa</span>');
    mailBtn.addEventListener('click', function () {
      copyText(msg);
      toast.hidden = false;
      toast.textContent = window.tsT('Opening your email app — just press Send. (Booking details also copied.)');
      if (window.tsTrack) tsTrack('booking_confirm_channel', { channel: 'Email' });
    });
    links.appendChild(mailBtn);
    /* Option 2: Message — messaging apps. */
    var opt2 = document.createElement('p'); opt2.className = 'ts-confirm-opt';
    opt2.textContent = window.tsT('Message'); links.appendChild(opt2);
    var grid = document.createElement('div'); grid.className = 'ts-confirm-grid notranslate'; grid.setAttribute('translate','no');
    function btn(cls, icon, label) {
      var a = document.createElement('a');
      a.className = 'ts-confirm-btn ' + cls; a.href = '#';
      a.innerHTML = '<span class="ts-ch-ico" aria-hidden="true">' + icon + '</span> ' + label;
      grid.appendChild(a); return a;
    }
    function copyAndOpen(url, appName, extra) {
      return function (e) {
        e.preventDefault();
        copyText(msg).then(function (ok) {
          toast.hidden = false;
          toast.textContent = (ok
            ? window.tsT('Message copied — paste it in {app} to confirm.', { app: appName })
            : window.tsT('Please copy your booking details and send them in {app}.', { app: appName })) + (extra || '');
          if (window.tsTrack) tsTrack('booking_confirm_channel', { channel: appName });
          if (url) window.open(url, '_blank', 'noopener');
        });
      };
    }
    var wa = btn('ts-confirm-wa', '💬', 'WhatsApp');
    wa.href = ch.whatsapp + '?text=' + encodeURIComponent(msg);
    wa.target = '_blank'; wa.rel = 'noopener';
    wa.addEventListener('click', function () { if (window.tsTrack) tsTrack('booking_confirm_channel', { channel: 'WhatsApp' }); });
    var ms = btn('ts-confirm-ms', '⚡', 'Messenger');
    ms.addEventListener('click', copyAndOpen(ch.messenger, 'Messenger'));
    var zl = btn('ts-confirm-zalo', '💙', 'Zalo');
    zl.addEventListener('click', copyAndOpen(ch.zalo, 'Zalo'));
    var ln = btn('ts-confirm-line', '🟢', 'LINE');
    ln.addEventListener('click', copyAndOpen(ch.line, 'LINE', ''));
    var kk = btn('ts-confirm-kakao', '💛', 'KakaoTalk');
    kk.addEventListener('click', copyAndOpen(ch.kakao, 'KakaoTalk',
      ch.kakao ? '' : ' (KakaoTalk ID: ' + ch.kakaoId + ')'));
    links.appendChild(grid);
    links.appendChild(toast);
    if (current.fresha) {
      var fr = document.createElement('a');
      fr.className = 'ts-confirm-alt';
      fr.href = current.fresha; fr.target = '_blank'; fr.rel = 'noopener';
      fr.textContent = window.tsT('Book Now');
      links.appendChild(fr);
    }
    succ.hidden = false;
    succ.scrollIntoView({ block: 'center' });
  }
  /* Primary: own booking engine (request number + email to the spa). */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    var v = formVals();
    var submitBtn = form.querySelector('.ts-drawer-submit');
    if (window.TS_DEMO) {
      var demoNum = 'TS' + String(Math.floor(100000 + Math.random() * 900000));
      showSuccess(demoNum, current.service + ' · ' + current.duration + ' · ' +
        v.date + ' ' + v.time + ' · ' + window.tsT('{n} guest(s)', { n: v.guests }) + (current.unitPrice ? ' · ' + money(totalPrice()) : ''), true);
      return;
    }
    var cfg = window.TS_BOOK || {};
    if (!cfg.ajaxUrl) { status.textContent = window.tsT('Online booking is unavailable — please confirm via WhatsApp, Messenger, Zalo, the LINE app or KakaoTalk.'); return; }
    submitBtn.disabled = true; status.textContent = window.tsT('Prepare My Request');
    var data = new FormData();
    data.append('action', 'ts_book'); data.append('nonce', cfg.nonce || '');
    data.append('service', current.service); data.append('duration', current.duration);
    data.append('price', current.unitPrice ? money(totalPrice()) : current.price);
    data.append('original_price', current.originalUnit ? money(totalOriginal()) : (current.original || ''));
    data.append('discount_percent', current.percent || '');
    data.append('your-name', v.name); data.append('your-phone', v.phone);
    data.append('your-email', form['your-email'] ? form['your-email'].value.trim() : '');
    data.append('booking-date', v.date); data.append('booking-time', v.time);
    data.append('guests', v.guests); data.append('your-note', v.note);
    data.append('ts-qx7v9', form['ts-qx7v9'] ? form['ts-qx7v9'].value : '');
    fetch(cfg.ajaxUrl, { method: 'POST', body: data, credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        submitBtn.disabled = false;
        if (res && res.success) showSuccess(res.data.confirmation, res.data.summary, false);
        else status.textContent = (res && res.data && res.data.message) ||
          window.tsT('Could not send your booking — please confirm via WhatsApp, Messenger, Zalo, the LINE app or KakaoTalk.');
      })
      .catch(function () {
        submitBtn.disabled = false;
        status.textContent = window.tsT('Could not send your booking — please confirm via WhatsApp, Messenger, Zalo, the LINE app or KakaoTalk.');
      });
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
    var PROMO = parseInt(menu.getAttribute('data-promo-percent'), 10) || 0;
    var PROMO_LABEL = menu.getAttribute('data-promo-label') || (PROMO + '% OFF');
    function discPrice(price, exclude) {
      if (!PROMO || exclude) return price;
      return Math.round(price * (100 - PROMO) / 100 / 1000) * 1000;
    }
    function usd(vnd) { return window.TreesSpaCurrency ? TreesSpaCurrency.format(vnd) : ''; }
    function setUsd(el, vnd) { el.setAttribute('data-vnd', vnd); el.textContent = usd(vnd);
      el.style.display = el.textContent ? '' : 'none'; }
    var list = menu.querySelector('.ts-menu2-list'),
        panel = menu.querySelector('.ts-panel'),
        services = Array.prototype.slice.call(menu.querySelectorAll('.ts-svc'));
    if (!list || !panel || !services.length) return;
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', window.tsT('Trees Spa treatments — choose one to see details'));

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
      svc._tsData = d; /* v13.36: English source cached before translation */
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
      svc.dataset.tsAriaName = d.name;
      svc.dataset.tsAriaPrice = d.options.length ? fmt(discPrice(Math.min.apply(null, d.options.map(function(o){return o.price;})), d.exclude)) : '';
      svc.setAttribute('aria-label', svc.dataset.tsAriaPrice ? window.tsT('{service}, from {price} VND', {service: window.TreesSpaI18n ? TreesSpaI18n.t(d.name) : d.name, price: svc.dataset.tsAriaPrice}) : d.name);
      if (d.options.length && !svc.querySelector('.ts-svc-from')) {
        var from = document.createElement('div'); from.className = 'ts-svc-from';
        var durs = d.options.map(function (o) { return parseInt(o.dur, 10); });
        var durLabel = durs.length > 1 ? Math.min.apply(null, durs) + '–' + Math.max.apply(null, durs) + ' min'
                                       : d.options[0].dur;
        var fromOrig = Math.min.apply(null, d.options.map(function (o) { return o.price; }));
        var fromDisc = discPrice(fromOrig, d.exclude);
        from.innerHTML = '<span class="ts-from-dur"></span>' +
          (fromDisc < fromOrig ? '<span class="ts-from-was"><s>' + fmt(fromOrig) + '</s></span>' : '') +
          '<span class="ts-from-price"></span>' +
          (fromDisc < fromOrig ? '<span class="ts-off-badge' + (PROMO===40?' ts-badge-hh':'') + '" data-pct="' + PROMO + '">' + (window.tsT?window.tsT(PROMO+'% OFF'):(PROMO+'% OFF')) + '</span>' : '') +
          '<span class="ts-from-usd"></span>';
        from.querySelector('.ts-from-dur').textContent = durLabel;
        var fpEl = from.querySelector('.ts-from-price');
        if (d.options.length > 1) fpEl.dataset.fromPrice = fmt(fromDisc);
        fpEl.textContent = d.options.length > 1 ? window.tsT('from {price} VND', { price: fmt(fromDisc) }) : fmt(fromDisc) + ' VND';
        setUsd(from.querySelector('.ts-from-usd'), fromDisc);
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
      pChips.setAttribute('aria-label', window.tsT('Duration and price options'));
      pChips.innerHTML = '';
      current.options.forEach(function (o, j) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ts-price-chip' + (j === current.selected ? ' ts-chip-selected' : '');
        var disc = discPrice(o.price, current.exclude);
        b.setAttribute('aria-label', disc < o.price ? window.tsT('Book {service}, {d} min, {price} VND after 40% OFF promotion', {service: window.TreesSpaI18n ? TreesSpaI18n.t(current.name) : current.name, d: parseInt(o.dur,10), price: fmt(disc)}) : window.tsT('Book {service} {d} min on Fresha', {service: window.TreesSpaI18n ? TreesSpaI18n.t(current.name) : current.name, d: parseInt(o.dur,10)}));
        b.innerHTML = '<span class="ts-chip-dur"></span>' +
          (disc < o.price ? '<span class="ts-chip-was"><s>' + fmt(o.price) + '</s></span>' : '') +
          '<span class="ts-chip-price"></span><span class="ts-chip-usd"></span>';
        b.querySelector('.ts-chip-dur').textContent = window.tsT('{d} min', { d: parseInt(o.dur, 10) });
        b.querySelector('.ts-chip-price').textContent = fmt(disc) + ' VND';
        setUsd(b.querySelector('.ts-chip-usd'), disc);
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
      pSelected.innerHTML = window.tsT('Selected:') + ' <strong></strong> ' +
        (disc < o.price ? '<s>' + fmt(o.price) + '</s> ' : '') +
        '<strong>' + fmt(disc) + ' VND</strong> ' +
        (disc < o.price ? '<span class="ts-off-badge' + (PROMO===40?' ts-badge-hh':'') + '" data-pct="' + PROMO + '">' + (window.tsT?window.tsT(PROMO+'% OFF'):(PROMO+'% OFF')) + '</span> ' : '') +
        '<span class="ts-from-usd notranslate" data-vnd="' + disc + '">' + usd(disc) + '</span>';
      pSelected.querySelector('strong').textContent = window.tsT('{d} min', { d: parseInt(o.dur, 10) });
      if (pRequest) pRequest.textContent = window.tsT('Check Availability · {d} min · {price} VND', { d: parseInt(o.dur, 10), price: fmt(disc) });
      var tap = panel.querySelector('.ts-panel-tap');
      if (tap) tap.textContent = window.tsT('Choose a duration — price updates instantly');
      /* Menu row price follows the selected duration too. */
      var row = services.filter(function (x) { return x.classList.contains('ts-selected'); })[0];
      if (row) {
        var fd = row.querySelector('.ts-from-dur'), fw = row.querySelector('.ts-from-was s'),
            fp = row.querySelector('.ts-from-price'), fu = row.querySelector('.ts-from-usd');
        if (fd) fd.textContent = window.tsT('{d} min', { d: parseInt(o.dur, 10) });
        if (fw) fw.textContent = fmt(o.price);
        if (fp) { delete fp.dataset.fromPrice; fp.textContent = fmt(disc) + ' VND'; }
        if (fu) setUsd(fu, disc);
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
      var svc = services[i], d = svc._tsData || dataOf(svc);
      /* default duration: middle option (90 min treatment), else first */
      current = { name: d.name, options: d.options, fresha: d.fresha, exclude: d.exclude,
                  selected: d.options.length > 1 ? 1 : 0 };
      services.forEach(function (s, j) {
        s.classList.toggle('ts-selected', j === i);
        s.setAttribute('aria-selected', j === i ? 'true' : 'false');
        s.setAttribute('tabindex', j === i ? '0' : '-1');
      });
      if (pImg && d.imgSrc) { pImg.removeAttribute('srcset'); pImg.removeAttribute('sizes');
        pImg.loading = 'eager'; pImg.alt = window.TreesSpaI18n ? TreesSpaI18n.t(d.imgAlt) : d.imgAlt; pImg.src = d.imgSrc; }
      /* v13.36: panel text is repainted per service — translate the
         cached English source directly and keep the generic phrase
         translator away from these dynamic elements. */
      var tr = function (s) { return window.TreesSpaI18n ? TreesSpaI18n.t(s) : s; };
      [pBadge, pName, pDetail, pGood].forEach(function (el) { if (el) el.classList.add('notranslate'); });
      if (pBadge) pBadge.textContent = tr(d.badge);
      if (pName) pName.textContent = tr(d.name);
      if (pDetail) pDetail.textContent = tr(d.detail);
      if (pGood) pGood.textContent = tr(d.good);
      if (pPromo) {
        if (PROMO && !d.exclude) { pPromo.hidden = false;
          pPromo.textContent = window.tsT('{pct}% OFF applied — prices below are after discount', { pct: PROMO }); }
        else { pPromo.hidden = !d.promo;
          pPromo.textContent = d.promo ? window.tsT('Promotion: {x} VND', { x: d.promo }) : ''; }
      }
      if (pCouple) { pCouple.hidden = !d.couple;
        pCouple.textContent = d.couple ? window.tsT('Couple price: {x} VND', { x: d.couple }) : ''; }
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
    var curSvcIdx = 0;
    var _select = select;
    select = function (i, openSheet) { curSvcIdx = i; _select(i, openSheet); };
    document.addEventListener('ts:langchange', function () { list.setAttribute('aria-label', window.tsT('Trees Spa treatments — choose one to see details'));
      if (pChips) pChips.setAttribute('aria-label', window.tsT('Duration and price options'));
      services.forEach(function(svc){ var n=svc.dataset.tsAriaName, pr=svc.dataset.tsAriaPrice;
        if(n) svc.setAttribute('aria-label', pr ? window.tsT('{service}, from {price} VND', {service: window.TreesSpaI18n ? TreesSpaI18n.t(n) : n, price: pr}) : n); });
      if (current) _select(curSvcIdx, false); }); /* v13.31 */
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
   Spans are notranslate; language read via window.tsSiteLang (v8.4:
   GTranslate localStorage, not the old googtrans cookie). ===== */
(function () {
  'use strict';
  function termLang() {
    var target = window.tsSiteLang ? window.tsSiteLang() : '';
    if (target) return target === 'vi' ? 'vi' : (target === 'en' ? 'en' : 'other');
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
    return String(text).replace(/(\s?)\b(Treatments|Treatment|treatments|treatment)\b/g, function (m, sp, en) {
      var v = variants(en);
      return (sp ? '<span class="notranslate" aria-hidden="true">&nbsp;</span>' : '') + '<span class="ts-term notranslate" data-en="' + v.en + '" data-vi="' + v.vi +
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
      /* v11.3: full service name from dictionary (word order differs
         per language); term-swap only as fallback. */
      var full = window.TreesSpaI18n ? window.TreesSpaI18n.t(opt.dataset.en) : opt.dataset.en;
      opt.textContent = full !== opt.dataset.en ? full :
        opt.dataset.en.replace(/\b(Treatments|Treatment|treatments|treatment)\b/g, function (en) {
          return variants(en)[lang];
        });
    });
    /* v13.36: duration options ("60 min") localized too */
    document.querySelectorAll('select[name="duration"] option').forEach(function (opt) {
      if (!opt.dataset.en) opt.dataset.en = opt.textContent.trim();
      opt.textContent = window.TreesSpaI18n ? window.TreesSpaI18n.t(opt.dataset.en) : opt.dataset.en;
    });
  }
  var lastLang = null;
  window.tsApplyTermLang = function () {
    var lang = termLang();
    document.querySelectorAll('.ts-term').forEach(function (span) {
      /* v8.8: GTranslate eats the space before notranslate spans
         ("ArômeMassage") — restore a non-breaking space once. */
      if (!span.dataset.spaced) {
        span.dataset.spaced = '1';
        var prev = span.previousSibling;
        var prevTxt = prev ? (prev.textContent || '') : '';
        if (prevTxt && (!/[\s(\u00a0]$/.test(prevTxt) || /[ \t]$/.test(prevTxt))) {
          var nbsp = document.createElement('span');
          nbsp.className = 'notranslate'; nbsp.setAttribute('aria-hidden', 'true');
          nbsp.innerHTML = '&nbsp;';
          span.parentNode.insertBefore(nbsp, span);
          if (prev && prev.nodeType === 3) prev.nodeValue = prev.nodeValue.replace(/\s+$/, '');
        }
      }
      var txt = span.getAttribute('data-' + lang) || span.getAttribute('data-en');
      if (span.textContent !== txt) span.textContent = txt;
    });
    swapOptions(lang);
    lastLang = lang;
  };
  function init() {
    /* v11.3: no wrapHeadings() — splitting headings broke word order;
       static dictionaries now translate full phrases. */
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


/* ===== v7.2 analytics events (GA4/dataLayer) + TripAdvisor viewport-lazy ===== */
window.dataLayer = window.dataLayer || [];
window.tsTrack = function (name, params) {
  var payload = Object.assign({ event: name }, params || {});
  window.dataLayer.push(payload);
  if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
};
(function () {
  'use strict';
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.href || '';
    if (href.indexOf('fresha.com') > -1) tsTrack('book_now_click', { method: 'fresha', label: (a.textContent || '').trim().slice(0, 60) });
    else if (href.indexOf('wa.me') > -1 || href.indexOf('whatsapp') > -1) tsTrack('whatsapp_click', {});
    else if (href.indexOf('zalo.me') > -1) tsTrack('zalo_click', {});
    else if (href.indexOf('kakao') > -1) tsTrack('kakao_click', {});
    else if (href.indexOf('tel:') === 0) tsTrack('call_click', {});
  }, true);
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el && (el.classList.contains('ts-lang-select'))) {
      tsTrack('language_switch', { language: el.value || '' });
    }
  }, true);
  document.addEventListener('submit', function (e) {
    if (e.target.classList && e.target.classList.contains('ts-drawer-form')) tsTrack('booking_request_submit', {});
  }, true);
  /* TripAdvisor widget script loads only when its card nears the viewport. */
  var ta = document.querySelector('script.ts-ta-lazy');
  if (ta && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      var sc = document.createElement('script');
      sc.async = true; sc.src = ta.getAttribute('data-src');
      sc.setAttribute('data-loadtrk', ''); sc.onload = function () { sc.loadtrk = true; };
      ta.parentNode.insertBefore(sc, ta); ta.remove();
    }, { rootMargin: '400px 0px' });
    io.observe(ta.parentElement || ta);
  }
})();

/* ===== v7.2 video hero + intro: ONE video element, 20s loop <=1.2MB,
   save-data/2G-3G poster-only, search/social arrivals skip the gate,
   auto-dismiss 7s, See prices path (audit #1 + #5) ===== */
(function () {
  'use strict';
  var hero = document.querySelector('.ts-hero-cover');
  if (!hero) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var conn = navigator.connection || {};
  var saveData = !!conn.saveData || /(^|-)2g$|3g/.test(conn.effectiveType || '');
  var isMobile = window.matchMedia('(max-width: 767px)').matches;
  var src = window.TS_HERO_VIDEO || (location.hostname.indexOf('github.io') > -1
    ? 'https://treesspa.vn/wp-content/uploads/2026/12/trees-spa-hero-loop-v72.mp4'
    : '/wp-content/uploads/2026/12/trees-spa-hero-loop-v72.mp4');
  var posterImg = hero.querySelector('.wp-block-cover__image-background');
  var poster = posterImg ? posterImg.currentSrc || posterImg.src : '';

  /* Single video element: lives in the intro first, then moves into the hero
     (appendChild keeps playback position/state — no second download/decode). */
  var video = document.createElement('video');
  video.className = 'ts-hero-video';
  if (poster) video.poster = poster;
  video.muted = true; video.defaultMuted = true; video.volume = 0.35;
  video.loop = true; video.playsInline = true;
  video.setAttribute('muted', ''); video.setAttribute('playsinline', ''); video.setAttribute('autoplay', ''); video.autoplay = true;
  video.setAttribute('aria-hidden', 'true'); video.tabIndex = -1;
  video.preload = saveData ? 'none' : (isMobile ? 'metadata' : 'auto');
  if (!saveData) video.src = src;

  var soundBtn = document.createElement('button');
  soundBtn.type = 'button'; soundBtn.className = 'ts-sound-btn';
  soundBtn.setAttribute('aria-label', 'Turn music on');
  soundBtn.innerHTML = '<span class="ts-sound-ico" aria-hidden="true">&#128263;</span><span class="ts-sound-label">' + window.tsT('Sound off') + '</span>';
  hero.appendChild(soundBtn);
  function ensureSrc() { if (!video.src) { video.src = src; video.load(); } }
  function setSound(on) {
    if (on) ensureSrc();
    video.muted = !on;
    soundBtn.innerHTML = '<span class="ts-sound-ico" aria-hidden="true">' + (on ? '&#128266;' : '&#128263;') + '</span><span class="ts-sound-label">' + window.tsT(on ? 'Sound on' : 'Sound off') + '</span>';
    soundBtn.classList.toggle('ts-sound-on', !!on);
    soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    soundBtn.setAttribute('aria-label', window.tsT(on ? 'Mute music' : 'Turn music on'));
    if (on) video.play().catch(function () {});
  }
  document.addEventListener('ts:langchange', function () { setSound(!video.muted); });
  soundBtn.addEventListener('click', function () { setSound(video.muted); tsTrack('hero_sound_toggle', { on: video.muted ? 0 : 1 }); });

  function autoplayMuted() {
    if (reduce || saveData) return;
    ensureSrc(); video.muted = true;
    var p = video.play();
    if (p && p.catch) p.catch(function () {
      video.addEventListener('canplay', function once() { video.removeEventListener('canplay', once); video.play().catch(function () {}); });
    });
  }
  /* Try autoplay WITH sound (Shevet pattern); browsers usually block it
     without a gesture, then we start muted and arm tap-anywhere. */
  function autoplayWithSound(onBlocked) {
    if (reduce || saveData) { if (onBlocked) onBlocked(); return; }
    ensureSrc(); video.muted = false; video.removeAttribute('muted');
    var p = video.play();
    if (p && p.catch) p.catch(function () {
      video.muted = true; video.setAttribute('muted', '');
      autoplayMuted();
      if (onBlocked) onBlocked();
    });
  }
  function mountHero() {
    video.className = 'ts-hero-video';
    hero.insertBefore(video, hero.firstChild);
    if (posterImg && !saveData && !reduce) posterImg.style.opacity = '0';
  }

  /* Friction rules: returning-in-session, reduced motion, save-data, and
     search/social/campaign arrivals (Google/Maps/Facebook/TripAdvisor/Fresha
     referrer, UTM/gclid, or a #menu/#prices deep link) skip the intro gate. */
  var seen = false;
  try { seen = sessionStorage.getItem('ts_intro_done') === '1'; } catch (e) {}
  var ref = document.referrer || '';
  var searchArrival = /google\.|bing\.|duckduckgo|facebook\.|instagram\.|tripadvisor\.|fresha\.com|maps\./i.test(ref)
    || /[?&](utm_|gclid|fbclid)/.test(location.search)
    || /^#(menu|prices|packages|book)/i.test(location.hash);
  if (true) { /* v13 enquiry: no mandatory intro, muted video */
    mountHero(); setSound(false);
    if (!reduce && !saveData) autoplayMuted();
    if (searchArrival && !seen) tsTrack('intro_skipped_arrival', { referrer: ref.slice(0, 80) });
    return;
  }

  var intro = document.createElement('div');
  intro.className = 'ts-intro'; intro.setAttribute('role', 'dialog');
  intro.setAttribute('aria-modal', 'true');
  intro.setAttribute('aria-label', 'Trees Spa Da Nang welcome');
  video.className = 'ts-intro-video';
  intro.appendChild(video);
  intro.insertAdjacentHTML('beforeend',
    '<div class="ts-intro-shade"></div><div class="ts-intro-box">' +
    '<div class="ts-intro-eyebrow">Trees Spa Da Nang</div>' +
    '<h2>Calm, green<br>&amp; unhurried</h2>' +
    '<p>Massage &amp; wellness treatments near My Khe Beach — 301 Dương Đình Nghệ, open daily 09:00–22:00.</p>' +
    '<div class="ts-intro-btns">' +
    '<button type="button" class="ts-intro-sound">Enter with sound &#128266;</button>' +
    '<button type="button" class="ts-intro-mute">Mute</button>' +
    '<button type="button" class="ts-intro-prices">See prices</button>' +
    '<button type="button" class="ts-intro-skip">Skip</button>' +
    '</div></div>');
  document.body.appendChild(intro);
  document.body.classList.add('ts-intro-open');
  autoplayWithSound(function () {
    intro.classList.add('ts-intro-needs-sound');
    var b = intro.querySelector('.ts-intro-sound');
    if (b) b.innerHTML = window.tsT('Tap anywhere for sound') + ' &#128266;';
  });
  intro.addEventListener('pointerdown', function (e) {
    if (e.target.closest('.ts-intro-mute,.ts-intro-skip,.ts-intro-prices')) return;
    if (video.muted) { video.muted = false; video.play().catch(function () {}); intro.classList.remove('ts-intro-needs-sound'); }
  });
  var done = false, autoTimer = null;
  function enter(sound, choice) {
    if (done) return; done = true;
    if (autoTimer) clearTimeout(autoTimer);
    try { sessionStorage.setItem('ts_intro_done', '1'); } catch (e) {}
    tsTrack('intro_choice', { choice: choice || (sound ? 'sound' : 'mute') });
    intro.classList.add('ts-intro-out');
    document.body.classList.remove('ts-intro-open');
    mountHero(); /* same element moves — playback continues seamlessly */
    setSound(!!sound);
    if (!sound) autoplayMuted();
    setTimeout(function () { intro.remove(); }, 750);
    if (choice === 'prices') {
      var target = Array.prototype.find.call(document.querySelectorAll('.ts-section h2'), function (h) { return /final prices|honest prices|menu & prices|prices/i.test(h.textContent); }) ||
        document.querySelector('#menu,.ts-menu-section');
      if (target) setTimeout(function () { (target.closest('.ts-section') || target).scrollIntoView({ behavior: 'smooth' }); }, 80);
    }
  }
  intro.querySelector('.ts-intro-sound').addEventListener('click', function () { enter(true, 'sound'); });
  intro.querySelector('.ts-intro-mute').addEventListener('click', function () { enter(false, 'mute'); });
  intro.querySelector('.ts-intro-prices').addEventListener('click', function () { enter(false, 'prices'); });
  intro.querySelector('.ts-intro-skip').addEventListener('click', function () { enter(!video.muted, 'skip'); });
  /* Auto-dismiss after 7s so the gate never traps a guest. */
  autoTimer = setTimeout(function () { enter(!video.muted, 'auto'); }, 7000);
  document.addEventListener('keydown', function esc(e) {
    if (done) return;
    if (e.key === 'Escape') { enter(!video.muted, 'skip'); document.removeEventListener('keydown', esc); }
    if (e.key === 'Tab') { /* focus trap */
      var f = intro.querySelectorAll('button');
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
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
    [/most popular|most loved/i, 'Treatments'], [/confidence/i, 'Why Trees'],
    [/final prices|honest prices/i, 'Prices'], [/complete relaxation/i, 'Packages'],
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
  if (false && chapters.length > 3 && window.innerWidth > 1023) { /* v9.9 rail removed */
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

/* v8.6 Rituals intro value line (factual: packages run 120-150 min) */
(function(){var head=document.querySelector('.ts-rituals-head');if(!head||head.querySelector('.ts-rituals-value'))return;
 var lead=head.querySelector('.ts-lead');if(!lead)return;
 var v=document.createElement('p');v.className='ts-rituals-value has-text-align-center';
 v.textContent='One booking \u00b7 one complete journey \u00b7 120\u2013150 minutes';
 lead.insertAdjacentElement('afterend',v);})();

/* v9.4: GTranslate must not alter treesspa (lowercase, double s) email/Kakao ID */
(function(){function fix(n){if(n.nodeType===3){var v=n.nodeValue.replace(/\btree+s+pa@gmail\.com\b/gi,'treesspa@gmail.com').replace(/(?<![\w@.-])tree+s+pa(?![\w.-])/gi,'treesspa');if(v!==n.nodeValue)n.nodeValue=v;}else if(n.nodeType===1&&!/SCRIPT|STYLE|TEXTAREA/.test(n.tagName)){n.childNodes.forEach(fix);}}
function run(){fix(document.body);}document.addEventListener('DOMContentLoaded',function(){run();new MutationObserver(function(m){m.forEach(function(x){x.addedNodes.forEach(fix);if(x.type==='characterData')fix(x.target);});}).observe(document.body,{childList:true,subtree:true,characterData:true});});})();

/* ===== v9.7 buttery fullpage slides (Shevet feel) =====
   Why v9.6 felt rough: CSS scroll-snap:mandatory fought the browser's own
   smooth-scroll easing, and the dim class toggled opacity in one step.
   v9.7 drops snap entirely and drives ONE rAF animation with a long
   easeInOutCubic curve (the Webflow/fullpage feel Shevet uses), while a
   scroll-linked parallax/crossfade (--tsp, -1..1 per section) makes the
   outgoing slide drift/scale/fade as the next one rises into place.
   Long sections (Treatments/Menu/FAQ) still scroll natively inside;
   only a fresh gesture at their edge advances a slide. Esc exits. */
(function(){
 'use strict';
 var secs=[].slice.call(document.querySelectorAll('.ts-hero-cover,.ts-qb-wrap,.ts-section,.ts-ritual,.ts-footer-legal')); /* v11.8 photo band between hero and Welcome is its own slide, not skipped */
 if(secs.length<4)return;
 var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 var LABELS=[[/green escape/i,'Welcome'],[/most popular|most loved/i,'Treatments'],[/four journeys|ritual/i,'Rituals'],[/confidence/i,'Why Trees'],[/final prices|honest prices|menu/i,'Prices'],[/today at/i,'Today'],[/guests say/i,'Reviews'],[/frequently|questions/i,'FAQ'],[/find your way|visit/i,'Visit']];
 var chapters=[];
 secs.forEach(function(sec,i){
   var label=i===0?'Home':'Section '+(i+1),h=sec.querySelector('h1,h2');
   if(sec.classList.contains('ts-ritual')){var rn=sec.querySelector('.ts-ritual-num');label='Ritual '+(rn?rn.textContent.trim().slice(0,2):'');if(!sec.id)sec.id='slide-ritual-'+label.slice(-2);}
   if(sec.classList.contains('ts-qb-wrap')){label='Inside Trees Spa';sec.id='slide-inside';}
   if(sec.classList.contains('ts-footer-legal')){label='Legal Information';sec.id='legal-information';}
   if(h){for(var k=0;k<LABELS.length;k++)if(LABELS[k][0].test(h.textContent)){label=LABELS[k][1];break;}}
   if(!sec.id)sec.id='slide-'+label.toLowerCase().replace(/[^a-z]+/g,'-');
   chapters.push({sec:sec,label:label});
 });
 document.documentElement.classList.add('ts-slides');
 document.body.classList.add('ts-slides');
 var nav=document.createElement('nav');
 nav.className='ts-slidenav notranslate';nav.setAttribute('translate','no');nav.setAttribute('aria-label','Slide navigation');
 nav.innerHTML='<button type="button" class="ts-slide-prev" aria-label="Previous section"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg></button><button type="button" class="ts-slide-next" aria-label="Next section"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg></button>';
 document.body.appendChild(nav);
 /* v13.35: slide nav simplified to vertical up/down arrows only (no counter, label or picker) */
 var homeBtn=document.createElement('button');homeBtn.type='button';homeBtn.className='ts-slide-home ts-home-corner notranslate';homeBtn.setAttribute('translate','no');homeBtn.setAttribute('aria-label','Home');
 homeBtn.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg>';
 document.body.appendChild(homeBtn);
 var prog=document.createElement('div');prog.className='ts-slide-progress';document.body.appendChild(prog);
 function headerH(){return window.innerWidth<=1023?64:78;}
 function topOf(s){return Math.max(0,s.getBoundingClientRect().top+window.scrollY-headerH());}
 function isLong(s){return s.offsetHeight>window.innerHeight*1.12;}
 function markFull(){secs.forEach(function(s){s.classList.toggle('ts-slide-full',!isLong(s));});}
 function curIdx(){var mid=window.scrollY+window.innerHeight*0.5,idx=0;
   secs.forEach(function(s,i){if(topOf(s)+headerH()<=mid)idx=i;});return idx;}
 function pad(n){return (n<10?'0':'')+n;}
 var cur=curIdx(),off=false,anim=null,lockUntil=0,freeScroll=false; /* v13.7: from the last slide, native slow scroll (no page jump, nothing skipped) */
 function render(){nav.classList.toggle('ts-at-start',cur<=0);
   nav.classList.toggle('ts-at-end',cur>=chapters.length-1);
   /* v12.0: Home only near the end (last 3 slides), when scrolling back up is actually useful */
   var nearEnd=cur>=Math.max(0,chapters.length-3);
   homeBtn.classList.toggle('ts-show',nearEnd);
   homeBtn.setAttribute('aria-hidden',nearEnd?'false':'true');
   homeBtn.tabIndex=nearEnd?0:-1;}
 /* scroll-linked crossfade/parallax: --tsp = -1 (above) .. 0 (centred) .. 1 (below) */
 var ticking=false;
 function paint(){
   ticking=false;if(off)return;
   var vh=window.innerHeight,doc=document.documentElement;
   var max=doc.scrollHeight-vh;
   prog.style.width=(max>0?(window.scrollY/max*100):0)+'%';
   var idx=curIdx();
   if(idx===secs.length-1&&!anim)freeScroll=true; /* not while animating away from last slide */
   if(idx!==cur){cur=idx;render();
     if(window.scrollY>80&&history.replaceState)history.replaceState(null,'','#'+secs[cur].id);}
   if(reduce)return;
   secs.forEach(function(s){
     var r=s.getBoundingClientRect();
     if(r.bottom<-vh*0.2||r.top>vh*1.2)return;
     var p=((r.top+r.height/2)-vh/2)/vh; /* 0 when centred */
     p=Math.max(-1,Math.min(1,p));
     s.style.setProperty('--tsp',p.toFixed(4));
     s.style.setProperty('--tsa',Math.abs(p).toFixed(4));
   });
 }
 function onScroll(){if(!ticking){ticking=true;requestAnimationFrame(paint);}}
 window.addEventListener('scroll',onScroll,{passive:true});
 var rT;window.addEventListener('resize',function(){clearTimeout(rT);
   rT=setTimeout(function(){markFull();paint();},150);});
 function blocked(){return off||document.body.classList.contains('ts-intro-open')||
   !!document.querySelector('.ts-drawer.ts-open');}
 function ease(t){return t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}
 function animateTo(y,done){
   if(reduce){window.scrollTo(0,y);if(done)done();return;}
   if(anim)cancelAnimationFrame(anim.raf);
   var from=window.scrollY,dist=y-from;
   if(Math.abs(dist)<2){window.scrollTo(0,y);if(done)done();return;}
   var dur=Math.min(1150,Math.max(650,Math.abs(dist)*0.85));
   var t0=null;
   document.documentElement.classList.add('ts-animating');
   lockUntil=Date.now()+dur+320; /* swallow trackpad inertia after landing */
   function step(ts){
     if(t0===null)t0=ts;
     var t=Math.min(1,(ts-t0)/dur);
     window.scrollTo(0,from+dist*ease(t));
     if(t<1){anim.raf=requestAnimationFrame(step);}
     else{anim=null;document.documentElement.classList.remove('ts-animating');
       paint();if(done)done();}
   }
   anim={raf:requestAnimationFrame(step)};
 }
 function go(i,fromDir){
   freeScroll=false; /* explicit nav/picker jump re-arms slide mode; landing on last slide re-enables free scroll via paint() */
   i=Math.max(0,Math.min(secs.length-1,i));
   var s=secs[i],y=topOf(s);
   /* coming back up into a long section: land on its bottom edge */
   if(fromDir<0&&isLong(s))y=Math.max(y,topOf(s)+s.offsetHeight-window.innerHeight);
   cur=i;render();
   if(history.replaceState)history.replaceState(null,'','#'+s.id);
   animateTo(y);
 }
 function atEdge(dir){
   var s=secs[curIdx()];
   if(!isLong(s))return true;
   var top=topOf(s),bot=top+s.offsetHeight-window.innerHeight;
   return dir>0?window.scrollY>=bot-6:window.scrollY<=top+6;
 }
 /* v13.8: Home always lands on homepage slide 1 (very top), from any slide/page */
 homeBtn.addEventListener('click',function(){
   if(!document.body.classList.contains('home')){location.href=(window.TS_HOME_URL||(location.hostname.indexOf('github.io')>-1?'/trees-spa-demo/':'/'))+'#slide-home';return;}
   freeScroll=false;cur=0;render();
   if(history.replaceState)history.replaceState(null,'','#'+secs[0].id);
   animateTo(0);});
 if(location.hash==='#'+secs[0].id){cur=0;render();[0,80,350,800,1400].forEach(function(ms){setTimeout(function(){window.scrollTo(0,0);paint();},ms);});}
 document.addEventListener('ts:langchange',function(){render();
   homeBtn.setAttribute('aria-label',window.tsT('Home'));
   nav.setAttribute('aria-label',window.tsT('Slide navigation'));
   nav.querySelector('.ts-slide-prev').setAttribute('aria-label',window.tsT('Previous section'));
   nav.querySelector('.ts-slide-next').setAttribute('aria-label',window.tsT('Next section'));});
 nav.querySelector('.ts-slide-prev').addEventListener('click',function(){if(!blocked())go(curIdx()-1,-1);});
 nav.querySelector('.ts-slide-next').addEventListener('click',function(){if(!blocked())go(curIdx()+1,1);});
 if(!reduce){
   var accum=0,accumT=0;
   window.addEventListener('wheel',function(e){
     if(freeScroll)return; /* last slide: slow native scroll up/down, no jump */
     if(e.target.closest&&e.target.closest('.ts-slide-menu'))return;
     if(blocked()||e.ctrlKey||e.metaKey)return;
     if(anim||Date.now()<lockUntil){e.preventDefault();return;}
     var dy=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?window.innerHeight:1);
     if(Math.abs(dy)<2)return;
     var dir=dy>0?1:-1;
     if(!atEdge(dir)){accum=0;return;} /* long section: native inner scroll */
     e.preventDefault();
     var now=Date.now();
     if(now-accumT>220||(accum>0)!==(dy>0))accum=0;
     accum+=dy;accumT=now;
     if(Math.abs(accum)>=42){accum=0;go(curIdx()+dir,dir);}
   },{passive:false});
   var ty=null,tx=null;
   window.addEventListener('touchstart',function(e){
     if(e.target.closest&&e.target.closest('button,a,input,select,textarea,.ts-drawer,.ts-menu2-side')){ty=tx=null;return;}
     ty=e.touches[0].clientY;tx=e.touches[0].clientX;
   },{passive:true});
   window.addEventListener('touchmove',function(e){
     if(freeScroll)return;
     if(ty===null||blocked())return;
     if(anim||Date.now()<lockUntil){e.preventDefault();return;}
     var dy=ty-e.touches[0].clientY;
     if(Math.abs(dy)>14&&atEdge(dy>0?1:-1))e.preventDefault(); /* no overscroll fight */
   },{passive:false});
   window.addEventListener('touchend',function(e){
     if(freeScroll){ty=tx=null;return;}
     if(ty===null||blocked())return;
     var dy=ty-e.changedTouches[0].clientY;
     var dx=tx-e.changedTouches[0].clientX;ty=tx=null;
     if(anim||Date.now()<lockUntil)return;
     if(Math.abs(dy)<56||Math.abs(dy)<Math.abs(dx)*1.4)return;
     var dir=dy>0?1:-1;
     if(!atEdge(dir))return;
     go(curIdx()+dir,dir);
   },{passive:true});
 }
 document.addEventListener('keydown',function(e){
   if(e.metaKey||e.ctrlKey||e.altKey)return;
   var t=e.target;
   if(t&&(/INPUT|SELECT|TEXTAREA/.test(t.tagName)||t.isContentEditable))return;
   if(e.key==='Escape'&&!off){off=true;
     if(anim){cancelAnimationFrame(anim.raf);anim=null;}
     document.documentElement.classList.remove('ts-slides','ts-animating');
     document.body.classList.remove('ts-slides');
     nav.style.display='none';prog.style.display='none';
     secs.forEach(function(s){s.style.removeProperty('--tsp');s.style.removeProperty('--tsa');});
     return;}
   if(blocked())return;
   if(freeScroll&&(e.key==='ArrowDown'||e.key==='ArrowUp'||e.key==='PageDown'||e.key==='PageUp'))return; /* slow native scroll from last slide */
   if(e.key==='ArrowDown'||e.key==='PageDown'){e.preventDefault();go(curIdx()+1,1);}
   else if(e.key==='ArrowUp'||e.key==='PageUp'){e.preventDefault();go(curIdx()-1,-1);}
   else if(e.key==='Home'){e.preventDefault();go(0,-1);}
   else if(e.key==='End'){e.preventDefault();go(secs.length-1,1);}
 });
 /* in-page chapter links glide instead of jumping */
 document.addEventListener('click',function(e){
   var a=e.target.closest?e.target.closest('a[href^="#slide-"]'):null;
   if(!a||blocked())return;
   var id=a.getAttribute('href').slice(1);
   var i=secs.findIndex(function(s){return s.id===id;});
   if(i<0)return;
   e.preventDefault();go(i,i>curIdx()?1:-1);
 });
 markFull();render();paint();
})();

/* v9.9 one-button contact dock */
(function(){var d=document.querySelector('.ts-floating');if(!d)return;var b=d.querySelector('.ts-float-toggle');if(!b)return;
function set(o){d.classList.toggle('ts-open',o);b.setAttribute('aria-expanded',o?'true':'false');}
b.addEventListener('click',function(e){e.stopPropagation();set(!d.classList.contains('ts-open'));});
document.addEventListener('click',function(e){if(!d.contains(e.target))set(false);});
document.addEventListener('keydown',function(e){if(e.key==='Escape')set(false);});
d.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){set(false);});});
})();

/* v10.0 Google-style review header (real name/avatar via data-reviewer/data-avatar when available) */
(function(){
 var G='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';
 document.querySelectorAll('.ts-review-card').forEach(function(card){
  if(card.querySelector('.ts-review-head'))return;
  var rev=card.querySelector('.ts-reviewer');
  var raw=(card.getAttribute('data-reviewer')||(rev&&rev.getAttribute('data-reviewer'))||'').trim();
  var avatar=(card.getAttribute('data-avatar')||(rev&&rev.getAttribute('data-avatar'))||'').trim();
  var label=rev?rev.textContent.trim():'';
  var summary=/Trees Spa/i.test(label);
  var name=raw||(summary?'Trees Spa Da Nang':'Google guest');
  var sub=summary?'Google rating':'Google review · 5★';
  var head=document.createElement('div');head.className='ts-review-head notranslate';head.setAttribute('translate','no');
  var av=document.createElement('span');av.className='ts-review-avatar';av.setAttribute('aria-hidden','true');
  if(avatar){var img=document.createElement('img');img.src=avatar;img.alt='';img.loading='lazy';av.appendChild(img);}
  else av.textContent=name.charAt(0).toUpperCase();
  var meta=document.createElement('div');meta.className='ts-review-meta';
  var nm=document.createElement('p');nm.className='ts-review-name';nm.textContent=name;
  var sb=document.createElement('p');sb.className='ts-review-sub';sb.textContent=sub;
  meta.appendChild(nm);meta.appendChild(sb);head.appendChild(av);head.appendChild(meta);
  var g=document.createElement('span');g.className='ts-review-g notranslate';g.setAttribute('role','img');g.setAttribute('aria-label','Google');g.innerHTML=G;
  var inner=card.querySelector('.wp-block-group__inner-container')||card;
  inner.insertBefore(head,inner.firstChild);card.appendChild(g);
 });
})();

/* v10.1 real channel reviews: Google / Tripadvisor / Klook (sourced 2026-12-30, initial avatars - no real thumbnails published) */
(function(){
 var wrap=document.querySelector('.ts-reviews .wp-block-group__inner-container')||document.querySelector('.ts-reviews');if(!wrap||wrap.dataset.v101)return;wrap.dataset.v101='1';
 var G='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';
 var TA='<span class="ts-chan-logo ts-chan-ta" aria-label="Tripadvisor" title="Tripadvisor"><img src="data:image/webp;base64,UklGRswIAABXRUJQVlA4IMAIAAAQKgCdASpgAGAAPj0cikQiIaETmgZsIAPEtABlzj4Jt9A/Jn2fKx/R/xPq4PMX8K/Wf+X/Y/yZ7QHmAfpl0gP2q/QD/AfAD9h/2Q93j+5frN7mPQA/of/L6wz0APLd/cj4O/3C/WP//+7L//85u/oHZp/Z+kF9Fy0zDH2k/R/1Pz0/Rbxh4AX4t/I/8p+Vnna7HgAH55/Uf9PxnaTLQA/LXn1/SXoG+iP2Q+Aj9a/+X61Xr2/dL2Yv2qaCiTLUq0x5YSGr5xSjL2MWOwADkdBIs1YabheZznKhSeNSDD1pXIUaGSiTz6r0TUic9Bz+A9Md5bhISVARHjqBZ7G9sOELOJ6KkPiHi8w1JYTRdqPZCgCOHvpLKMOJrNxRRuAYYD1rPTVfPCvur5AOEx3ON/3CZ8x+c8+IArGuzNfXQERq/mloxG6bszCWO69/V7IOLax+J1eMfjEWeMAA/v/MQEM3er/zxChVLnLftENj7tbM1xZ8KPp/mXj7vr0eQJLQC4lCzkDzKjY87ZtSsMdhBJQnn4KfHJ0YFuiSy47YOEYY7MSjQ9q9AIO5H3eT1tUkx8bjeqz9xkYQNbL/JtT5/KkXZ52kkNY/2mpNJeCJUPbomRuRomkM95o3NnX5ZSACjmCJD9+Ys5qz0D+FC/o3vwuQ20H9OMNk3fAaCy5KQIv/AJmaX2G/KN74sGsNjxEpiOvShvVQ009pF8z3oHLm12GWTxoZ9P88iUMt+S2IHL447EsouQ0rHpo4LVTBRkT+VojzRh6wYen2RJyE2CSuIKOKQ5f9S48rJWfso1//DSKtZVUwY1mtsEbsaz4JfPe+qDz7WQDd0NdaoNeuUBa8R+QIjE7/qs+kA+bun4ar4hos69MGvBnGkjO6EmvjnEYv+87lce4B9A6lcX6tpHbPOgO5cJq9ftn/+RHDNQGk4ZbF+y2gS0cYDIZ/a9ZMgFAWVwbDIfqq64bZuZrgni5T7Mslf4ndHe36aqWTPaDIAL0Y+VatNxNo/0qNDZy6oot1fvEFR9OLDu0vsB6Y42rcVs3XHJHVdYscW+dm6FnRwe3OvR7fJN/qiMvU8P+DXtk4JxPOb4zio4eD7O+ssql/2oQ/8q/3b6VPaWPYi0/x/vX+ud5GAabt4v+7QSHiD6gYdin0dl/2DGn8jYx/PP8igm4IlKYW9rSko6OesFGc4D8AKWg27IKvf29JswU5ww3JHjIe169VQ6zaT0ar3jYamvdtv5gHXsoRh/wDI8GrUsovIgvCRXDZFlTyjjJ+NEj+iHU3rgGjhhTizJmjS3iOFppL0DIv0E8d2rCl7ZbLDM5RYyQdtJ66gclEzZqV6J+F75W9auDZwKz/1dDwz2oCsjILAR2ri11hSLC8VdKNkRTCXhlPfB9/feYdfnov+srI9E/vxr8jF776f6lnmKY4srK7JhbEywVICleufgQEgJp9hlOuMbHYKvMi58qpXdn1nTLyfP9aUGpVi6Bx1MkHW83Xs2CkBj8ogr6HFYHQrSH7z4xwiYpUIkb9nM7OVlbdTSxsYvEZVeNBn4GmC/rUy9hGkw9kfRmntmAVueAPdBTuQouHslMjiOuwp3udzrVtk97zTEp8qAGpn+vxe4glQ/zTZkta/R21bPBla6mpBeqFH4JB8a8+KMcoV3QiDLCGdsQfjpll9ruQMK5+zD9XmpiOTNnmFqUc1ynFk3Qw+k+88nLQAT4o6Vi1vzVbVHlsR3WsT1KMFwmk78iOldwW9x58oGTGH4/35lpLB7TKW5VHQg0rrgyhZ7UVELUGp4jOXPo+1DrrTXblDRGHCYarqXlab4CUXUHmYrBP8KnZ8o6XfBMivEqu+2mHkuC/ij2pTXkRKEQWqVwgdGEanx4OCn0OhYvnPP5bUK8RHSLMeu5MpM0pq+fE2ifEEKfjTREqiHkLzH+fAcv2Bm8cQkq8rmquDN/+gNN85o+TbFF4QD4rz+64UzlULgqVxHMh7QMLK9RSNPqNNSNy8KF/0ps+T2/e+zf1Z5FMC7NjDf3lmlrc/Mf+ks/+zIHTvyfSyxjPRmltyK+m3Y5YbIABBLHTHA5ytd8g7HFoVrMPcmsHkstSyoAhcRrhWa/k0+2jvEs5R5P8HuHpOlhtBv6t+MIVDKH9xWRjxJHpOiy8hNt8IdbRf6N2+1l0TjzoX3pWzTH0elV1gZtQJ869U1hPsSw/yJ9MQjjXuazlXfVspEWYEgrnFdOhgxUWCBKOu5iUBRkS1b4R+iKRdgqPbX6FPXU7tO8d76n6KC0oXfL4PUDebxBqKKBjam6JCWwyJvKdS6PrSWdtLHp/aM6O/q5v5B7T5lRMTXDEo3ZzlXnVPlt9yJzvArmJzXMNFvF89W6Tp57K5nKMFopG/p3S2XoAoZMpi8g/sMvfoGD0csrTttrB5WzyoaiyuFLmVSBrcYFcaenbYTcGoVqrXOaPSHBULV7tlGVkg/Sc6T0t6nSgOPDzAtRCPmRUt/7Ok3/wreMd+tO5Dtj7hs+VR8/dJgVeomDTzvLwMEzv4ASN5y5Cy7PdjrwGIOVrOCv7Frt05cTuBxD86Gf0p4cm8LWed5y7/LeY553G2tWZtpdG16/YSqZv8q1WiFSwbRbvFcaQHu1hWWX+Yx6MqBMTvtQXiQz2lupPGnXzZWwF9/aLYC35d+dPL13G8VPp0TJ1ujDriTx8JLYBTEKTdkyE8jEhEabn8k8iebVRu3Ze6P3AL079pM+G1QquIi0RDFAs0sgv2ZAY5+O+tJbf5WLgYYqBetYIQX2n+oLc9b9GD2PWjNmNBH7VuAX2oggtFp0vEmDZKe/S3zqJP3pgycWS9ZQZ7xk4f9evRtK+EXvvu5J2T6Y3MNYp5x6ksM8YYhundFZICjyFhJJafxYE6b/Jb6o2AHyJpj9WAOxsAqMRDNIxk1sbgQtd0RUKWiFXH7f0NVronyJYW0ZSOipMg7zc06vt56XEwHVcyUwQKkNEJ20CfcM3JOrKLPvAAA==" alt="Tripadvisor" width="34" height="34" loading="lazy"></span>';
 var KL='<span class="ts-chan-logo ts-chan-klook" aria-label="Klook" title="Klook"><img src="data:image/webp;base64,UklGRuoHAABXRUJQVlA4IN4HAAAQJgCdASpuAGgAPjkYiUMiIaEaGhXEIAOEtQBnNmGkI9R/FL8r/l3rz88+5/7rf37rd0J+lPsT94+zvtI/bd7gH6Qf4n+lf2jsE+YD9e/+p/dfaG/VX3Ifsb7AH9C/s3WJ+gN+zvpb/tD8Gn7SftN8Cf7Ff9v2AP//wIXlP/I9rP975VuUvYS+x/6bhN2v/81vA8HdIFNH8gf1D7BvSuVgai4d/wuaSos/MhPXaRXQnlUj9PeIJZGkXVZ7fRj4iLcliEGXqoadYwoby8PsRxEOttif9CDmIl4qC/nd5b4JlPR2s76hFj8CgAAhr692P09TcGF6NSYpgIoJ0HUfneZy8W7vt5kdiKpD+HQExHR6gUMszncGp2cXDgb7bWfZeiWq4kqENUzVjtg8CiXyb4AnfY5oPZjtG7eAAP7+3XhSD088YD0jf+ZkqzeUz2HS/2IXvqi35yD7+czRACRF7HLNwbFE/erj9Ne4gZ//89l9nn9BGXKfoQXYH3VQK5+dufrPQ9FNRXJkKyV+j/lBCqRKd6oTv/iuwX8/zibU2t2vLI36XzhwJWKbeWLzlkKvI55Oes09jMtV5d12P3/8Zih/RzKRt1zQfLV8SFRHLKxiYplGJHIpXe+WakXmFLEH6cU1QZi/sMjy4fMe6t7HtHPZUBdPbQQ8Nm38gzOiTE0f+lhcoFlkimz/42CK5Y/iUM/Qo9ozYY/Jdkq/DdSuyQ4SzOal2jKWjqq8PtMkZO2Hf+/l5+AIOFnKPSXQWSbB0V2bewydta2k+29ICGl3qIi31w7kELV9SaBRzle0RQtbEKIzL0IHXEsptxK4POZQgpOjoCNuODHbfpgjqXZysCn47R5E+a3Yk1jxm6VIGM3VERlk9zXwTp8+c1ARw6yxff73j7OypQfs99F5d4N/UIwZ6RrH6SQuKh1deONVx+qKmnX9VCo/zYR/5Hh4NNQkyUHhXyhIpTJwAvVrgynX7XpCAnTPB2T3OtGVkbA3esoyieNMzb+t4vQwtUZyaZpUtPy6cel2xBy+T0Cok8yL92SU38RHHlfAkfUOhSHtnsLYVLP8ECmAIIc826PoHwnFwexlof+K6KSxHw565kdvt9dYjGoyUDCQh1AhnY7p4WDbJbWrOXL+eQmAqiQlgjxJ8/M31uoLhsAW+FwjXU/XAzansTrga9PGr+VQAmMEwc3cjKn5sG5jFZIFU0XgzuNB99Y3kg0+VtnmeYaLg9dUZG5deU6fTvpPBnJFsMKzkNcAjZ5Qyi6E8p7/27CfknGEVkSN1JeFTPzTCy/WNXBarej6Gb8TrNxRsYmRDNzUuZfcW94xQFTw6dSORnZSyb10Leb/HqHIGhKwTQbtnxuYaG8//x1ybuPnLX+oHAnCr7lTgyYAOLPv13vVpt4JS6BadL7YfqoNe8AZ7Pv99FwIWaYjQsYY8Dip22tD2ujX0zHhxUvE+wXhh+hTC6EvjquYhw97krpmg72hhXzweV7T8e9LQTtmAW8iD+Mj5v9E6AMC/pOKvRogGt1BehuhKLJfAm8UvnlMQHLq/CKbVy7e8Th0+vOXveW1jB6rqX/BoCS+f5hUME2siCzXI/eWvT38FwLzsrUgUI3wNr+m/XIyxj4ob/O/HrWb59cnbO0BTkIgrmI/YEe4UUiJMZJ6iX3l/OFxFNhcC/8mA8s9+IaWDZXwUo8s9X2V9zDHk1CU8H0k1+fOlVmKIch0wFRDNf6uMHdGx57Tzf61fZnVCwI1ImcWp/xfpWQij2rK6rUnBb9rY/6s90+VTsJ8AYhnfzq6JjdwzsZA3IJ/1qynkqbYelYLPvbLSFCG4kaWsVB7C96pciQ/R6zYr5xkU2x+Ik4UruFGXsrugcfIc9mWPLfIyOQ4JwwSps0Rsnnk30LsozET3g4L3LshWg81TWJsCxm1ql8oAJkm2Pj1cah6XwwkZaQjfWBvUZ1bH56Sxg5qPdLBqc06FDcQgqG2ozHjG5mtRci/AIDPbbTtQGWm4rh1ag1IBpCg28Xf/zM0c+WkRdhA9YZn/yvG9cD+hvv1koT6ZC4SzrwUR1NkLBsnmCk0GmJpcv4hXASzPldunsMsSftBgqZDdqB4qh7chPaRzyJzzGY1TpXb83fMGaUyc6CHY+EmOOXl/LWJ5Q0Os7wyidH34fPyXR6AjTyhVzyU5w33HbWUqFeUd/feh/DOidI9gagcWX33rklVRe9MGqZCtybBlBaG71FUmevxHQkXuQc/BksKnvs4MwmSZY5H6vqE00H6uLwfoPjHm4ab7tnaZbHnp7RD/nI/Oxv1/1d7u3vnPrafj5zU7Pk31eFrOFtn1DNUVPmeldIU/bGGuyNwjw7XX+VYJoit/956jKFW19b++SFUe3G5luM2bUvBca0wF5TaRaUydD0+Y1jn1tBTHdNWrIqIkSIhI4WE+S/+8XkWGnBBabe63rMjBrn5F4AlL1B2s4K+ouWyZko5S2AkSU6jO+fQTozmDNl0he0qdkg+acOM4PngsNtG2Xf0+WQ+ixNDFB/BRJrBKVXM6uyPwJA1wr6187u+TCxMAaf/q7jf2yZtMNHvZ9x8tLc3TS1ErsABDiuCH+oVFlLhaRIL4VXc3xwQu2LGslhGwjB8QSXCpJaOIAz4PZlUuZd+Sz9K6csD8nkUbZ/+7/UTdjWmFtgD3rfZghxbNlgP5lhnAAAA" alt="Klook" width="36" height="34" loading="lazy"></span>';
 var R=[
  {ch:'google',logo:G,name:'Trees Spa Da Nang',sub:'Google · 4.8 ★ · 632 reviews',stars:'★★★★★',text:'4.8 ★ from 632 Google reviews — read the latest guest reviews on Google Maps.'},
  {ch:'tripadvisor',logo:TA,name:'Victoria Janice Y',sub:'Tripadvisor · May 2026 · 5/5',stars:'★★★★★',text:'“Booked the 90-minute massage and it was exactly what I needed. The therapist was skilled and the pressure was just right… Left feeling loose, relaxed.”'},
  {ch:'tripadvisor',logo:TA,name:'Thina A',sub:'Tripadvisor · Sydney, Australia · Feb 2026',stars:'★★★★★',text:'“Clean and professional spas. Staff are friendly… Worth visiting and great value for money.”'},
  {ch:'klook',logo:KL,name:'Ma ***************',sub:'Klook · 5 Nov 2026 · Fantastic 5.0',stars:'★★★★★',text:'“I had such a wonderful experience at Trees Spa… warmly welcomed by the lovely receptionist Ms. BINH… I would absolutely recommend Trees Spa.”'},
  {ch:'klook',logo:KL,name:'Klook会員',sub:'Klook · 21 May 2026 · Fantastic 5.0',stars:'★★★★★',text:'“The shop was stylish and charming, and all the staff were very kind… The hot stone massage was wonderful… I’m very satisfied!”'},
  {ch:'tripadvisor',logo:TA,name:'Kent H',sub:'Tripadvisor · Sep 2025 · Excellent',stars:'★★★★★',text:'“The therapist are very good and the overall experience are excellent 10 out of 10. I recommend everyone to try especially the body scrub and hair wash.”'}
 ];
 function paintReviews(){wrap.innerHTML=R.map(function(r){
  return '<div class="wp-block-group ts-review-card ts-review-'+r.ch+'"><div class="ts-review-head notranslate" translate="no"><span class="ts-review-avatar" aria-hidden="true">'+r.name.charAt(0).toUpperCase()+'</span><div class="ts-review-meta"><p class="ts-review-name">'+r.name+'</p><p class="ts-review-sub">'+window.tsT(r.sub)+'</p></div><span class="ts-review-g notranslate" role="img">'+r.logo+'</span></div><p class="ts-stars">'+r.stars+'</p><p class="ts-quote">'+window.tsT(r.text)+'</p></div>';
 }).join('');}
 paintReviews();document.addEventListener('ts:langchange',paintReviews); /* v13.31 */
})();

/* v10.4 proper Zalo / KakaoTalk / LINE brand icons in contact dock */
(function(){
 var bubble='M12 3C6.5 3 2 6.6 2 11.1c0 2.9 1.9 5.4 4.7 6.8-.2.8-.8 2.8-1 3.4 0 .1 0 .2.1.3.1.1.2.1.3 0 .4-.2 4.3-2.8 5-3.2.3 0 .6.1.9.1 5.5 0 10-3.6 10-8.1S17.5 3 12 3z';
 function icon(bg,fg,txt,fs){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="'+bg+'" d="'+bubble+'"/><text x="12" y="13.4" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="'+fs+'" font-weight="800" font-style="italic" fill="'+fg+'">'+txt+'</text></svg>';}
 var z=document.querySelector('.ts-float-zalo');if(z)z.innerHTML=icon('#fff','#0068ff','Zalo','7');
 var k=document.querySelector('.ts-float-kakao');if(k)k.innerHTML=icon('#3c1e1e','#fee500','TALK','5.2');
 var menu=document.querySelector('.ts-float-menu');
 if(menu&&!menu.querySelector('.ts-float-line')){
  var a=document.createElement('a');a.className='ts-float-line';a.setAttribute('role','menuitem');
  a.href=((window.TS_BOOK&&TS_BOOK.channels&&TS_BOOK.channels.line)||'https://line.me/ti/p/EKt6MiNYWl');a.target='_blank';a.rel='noopener';
  a.title='LINE';a.setAttribute('aria-label','Chat on LINE');a.innerHTML=icon('#fff','#06c755','LINE','6');
  menu.appendChild(a);
 }
 function paintDock(){var dock=document.querySelector('.ts-floating');if(!dock)return;
  var m=dock.querySelector('.ts-float-menu');if(m)m.setAttribute('aria-label',window.tsT('Quick contact'));
  var t=dock.querySelector('.ts-float-toggle');if(t)t.setAttribute('aria-label',window.tsT('Contact Trees Spa'));
  var map={'.ts-float-call':['Call Trees Spa','Call'],'.ts-float-wa':['Chat on {app}','WhatsApp'],'.ts-float-zalo':['Chat on {app}','Zalo'],'.ts-float-kakao':['Chat on KakaoTalk, ID treesspa','KakaoTalk ID: treesspa'],'.ts-float-line':['Chat on {app}','LINE'],'.ts-float-messenger':['Chat on {app}','Messenger']};
  Object.keys(map).forEach(function(sel){var a=dock.querySelector(sel);if(!a)return;var app=map[sel][1].replace(' ID: treesspa','');
   a.setAttribute('aria-label',window.tsT(map[sel][0],{app:app}));a.title=window.tsT(map[sel][1]);});
  var mb=document.querySelector('.ts-mobile-bar');if(mb)mb.setAttribute('aria-label',window.tsT('Book Trees Spa'));}
 paintDock();document.addEventListener('ts:langchange',paintDock); /* v13.31 */
 if(menu&&!menu.querySelector('.ts-float-messenger')){
  var m=document.createElement('a');m.className='ts-float-messenger';m.setAttribute('role','menuitem');
  m.href=((window.TS_BOOK&&TS_BOOK.channels&&TS_BOOK.channels.messenger)||'https://m.me/treesspadanang');m.target='_blank';m.rel='noopener';
  m.title='Messenger';m.setAttribute('aria-label','Chat on Messenger');
  m.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="'+bubble+'"/><path fill="#a033ff" d="M13.2 6.2 8.6 12.6h2.9l-1 4.2 4.9-6.4h-2.9z"/></svg>';
  menu.appendChild(m);
 }
 paintDock();
})();

/* v10.6 contact card: KakaoTalk, LINE & Email */
(function(){
 document.querySelectorAll('.ts-contact-card').forEach(function(card){
  var h=card.querySelector('h3');if(!h||!/KakaoTalk/i.test(h.textContent)||card.dataset.v106)return;card.dataset.v106='1';
  h.textContent='KakaoTalk, LINE '+window.tsT('& Email');document.addEventListener('ts:langchange',function(){h.textContent='KakaoTalk, LINE '+window.tsT('& Email');});
  var icon=card.querySelector('.ts-icon');if(icon&&/KakaoTalk|treesspa@gmail\.com/i.test(icon.textContent))icon.textContent='✉'; /* v13.34 repair icon overwritten by old selector */
  var p=card.querySelector('p:not(.ts-icon)');if(p)p.innerHTML='<span class="notranslate">KakaoTalk</span> ID: <strong class="notranslate">treesspa</strong><br><a class="notranslate" href="https://line.me/ti/p/EKt6MiNYWl" target="_blank" rel="noopener">LINE</a><br><a class="notranslate" href="mailto:treesspa@gmail.com">treesspa@gmail.com</a>';
 });
})();

/* v13.36: ritual/package names translate like everything else —
   the v10.8 notranslate wrapping left headings/eyebrows in English. */
/* v12.0 home button top-left, only near the end of the page (separate from slide nav) */
(function(){
 'use strict';
 function init(){
  if(document.querySelector('.ts-slidenav')||document.querySelector('.ts-home-btn'))return;
  var a=document.createElement('a');a.className='ts-home-btn notranslate';a.setAttribute('translate','no');
  a.href=(window.TS_HOME_URL||(location.hostname.indexOf('github.io')>-1?'/trees-spa-demo/':'/'))+'#slide-home';a.setAttribute('aria-label',window.tsT?window.tsT('Home'):'Home');
  a.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg>';
  document.body.appendChild(a);
  function onScroll(){var max=document.documentElement.scrollHeight-window.innerHeight;a.classList.toggle('ts-show',max>0&&window.scrollY/max>=0.7);}
  window.addEventListener('scroll',onScroll,{passive:true});onScroll();
  document.addEventListener('ts:langchange',function(){a.setAttribute('aria-label',window.tsT('Home'));});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(init,0);});
 else setTimeout(init,0);
})();

/* ===== v13 Service Enquiry & Availability Request =====
   Client-side only: Request ID in browser, NO booking in DB, NO auto email,
   NO data sent to server. Guest sends via own app. Last start 20:00. */
(function(){'use strict';
var TPL={"en":{"emailBody":"Hello Trees Spa 🌿 Availability?\n{services}\n{preferred_date} {preferred_time} · {guests} guest(s)\nTotal: {estimated_total}\nName: {customer_name}\nPhone: {phone}\nNotes: {notes}\nID: {request_id}","emailSubject":"[{request_id}] {services} · {preferred_date}","message":"Hello Trees Spa 🌿 Availability?\n{services}\n{preferred_date} {preferred_time} · {guests} guest(s)\nTotal: {estimated_total}\nName: {customer_name}\nPhone: {phone}\nNotes: {notes}\nID: {request_id}","ui":{"availabilityDisclaimer":"Availability can change at any time. Your preferred time is only held once Trees Spa confirms it with you directly.","bookOnFresha":"Book Now","checkAvailability":"Check Availability","contactTreesSpa":"Contact Trees Spa","disclaimer":"This is an enquiry, not a confirmed booking. Trees Spa will get back to you to confirm availability and the final total.","enquireNow":"Enquire Now","enquiryDetails":"Enquiry Details","estimatedTotal":"Estimated Total","myEnquiry":"My Enquiry","planYourSpaVisit":"Plan Your Spa Visit","prepareMyRequest":"Prepare My Request","requestId":"Request ID","serviceEnquiry":"Service Enquiry","yourMessageIsReady":"Your booking request is ready!","addService":"+ Add another service","optionEmail":"Option 1 — Send by Email","optionMessage":"Option 2 — Send by Message","sendByEmail":"Send Request by Email","copyMessage":"Copy Message","callUs":"Call Us","copiedPaste":"Message copied — paste it in {app} and press Send.","copied":"Message copied.","service":"Service","duration":"Duration","guests":"Guests","remove":"Remove service","minutes":"{d} min","notYetSubmitted":"Not yet submitted","sendRequestNote":"Please send your request to Trees Spa by Email or your preferred messaging app. Your appointment is not confirmed until our team replies."}},"fr":{"emailBody":"Bonjour Trees Spa 🌿 Disponibilités ?\n{services}\n{preferred_date} {preferred_time} · {guests} pers.\nTotal : {estimated_total}\nNom : {customer_name}\nTél : {phone}\nNotes : {notes}\nN° : {request_id}","emailSubject":"[{request_id}] {services} · {preferred_date}","message":"Bonjour Trees Spa 🌿 Disponibilités ?\n{services}\n{preferred_date} {preferred_time} · {guests} pers.\nTotal : {estimated_total}\nNom : {customer_name}\nTél : {phone}\nNotes : {notes}\nN° : {request_id}","ui":{"availabilityDisclaimer":"Les disponibilités peuvent évoluer à tout moment. Le créneau souhaité n'est réservé qu'une fois confirmé directement par Trees Spa.","bookOnFresha":"Réserver maintenant","checkAvailability":"Voir les disponibilités","contactTreesSpa":"Contacter Trees Spa","disclaimer":"Il s'agit d'une demande, et non d'une réservation confirmée. Trees Spa vous recontactera pour confirmer la disponibilité et le total définitif.","enquireNow":"Faire une demande","enquiryDetails":"Détails de la demande","estimatedTotal":"Total estimé","myEnquiry":"Ma demande","planYourSpaVisit":"Préparez votre moment au spa","prepareMyRequest":"Préparer ma demande","requestId":"N° de demande","serviceEnquiry":"Demande de soin","yourMessageIsReady":"Votre demande de réservation est prête !","addService":"+ Ajouter un soin","optionEmail":"Option 1 — Envoyer par e-mail","optionMessage":"Option 2 — Envoyer par message","sendByEmail":"Envoyer la demande par e-mail","copyMessage":"Copier le message","callUs":"Nous appeler","copiedPaste":"Message copié — collez-le dans {app} puis envoyez.","copied":"Message copié.","service":"Soin","duration":"Durée","guests":"Personnes","remove":"Retirer ce soin","minutes":"{d} min","notYetSubmitted":"Pas encore envoyée","sendRequestNote":"Envoyez votre demande à Trees Spa par e-mail ou via votre application de messagerie préférée. Votre rendez-vous ne sera confirmé qu'après la réponse de notre équipe."}},"hi":{"emailBody":"नमस्ते Trees Spa 🌿 समय उपलब्ध है?\n{services}\n{preferred_date} {preferred_time} · {guests} मेहमान\nकुल: {estimated_total}\nनाम: {customer_name}\nफ़ोन: {phone}\nनोट: {notes}\nनंबर: {request_id}","emailSubject":"[{request_id}] {services} · {preferred_date}","message":"नमस्ते Trees Spa 🌿 समय उपलब्ध है?\n{services}\n{preferred_date} {preferred_time} · {guests} मेहमान\nकुल: {estimated_total}\nनाम: {customer_name}\nफ़ोन: {phone}\nनोट: {notes}\nनंबर: {request_id}","ui":{"availabilityDisclaimer":"उपलब्ध समय कभी भी बदल सकता है। आपका पसंदीदा समय तभी सुरक्षित माना जाएगा जब Trees Spa सीधे आपसे इसकी पुष्टि कर दे।","bookOnFresha":"अभी बुक करें","checkAvailability":"उपलब्ध समय देखें","contactTreesSpa":"Trees Spa से संपर्क करें","disclaimer":"यह केवल एक पूछताछ है, पक्की बुकिंग नहीं। Trees Spa उपलब्ध समय और अंतिम कुल राशि की पुष्टि के लिए आपसे संपर्क करेगा।","enquireNow":"अभी जानकारी लें","enquiryDetails":"पूछताछ का विवरण","estimatedTotal":"अनुमानित कुल राशि","myEnquiry":"मेरी पूछताछ","planYourSpaVisit":"अपने स्पा अनुभव की योजना बनाएं","prepareMyRequest":"मेरा संदेश तैयार करें","requestId":"पूछताछ संख्या","serviceEnquiry":"सेवा संबंधी पूछताछ","yourMessageIsReady":"आपका बुकिंग अनुरोध तैयार है!","addService":"+ सेवा जोड़ें","optionEmail":"विकल्प 1 — ईमेल से भेजें","optionMessage":"विकल्प 2 — संदेश से भेजें","sendByEmail":"ईमेल से पूछताछ भेजें","copyMessage":"संदेश कॉपी करें","callUs":"कॉल करें","copiedPaste":"कॉपी हो गया — {app} में पेस्ट करके भेजें।","copied":"संदेश कॉपी हो गया।","service":"सेवा","duration":"अवधि","guests":"मेहमान","remove":"सेवा हटाएँ","minutes":"{d} मिनट","notYetSubmitted":"अभी भेजा नहीं गया है","sendRequestNote":"कृपया ईमेल या अपने पसंदीदा मैसेजिंग ऐप से Trees Spa को अपना अनुरोध भेजें। आपकी अपॉइंटमेंट तभी पक्की होगी जब हमारी टीम जवाब देगी।"}},"ja":{"emailBody":"Trees Spa様 🌿 空きはありますか？\n{services}\n{preferred_date} {preferred_time} · {guests}名\n合計：{estimated_total}\n名前：{customer_name}\n電話：{phone}\n備考：{notes}\n番号：{request_id}","emailSubject":"[{request_id}] {services} · {preferred_date}","message":"Trees Spa様 🌿 空きはありますか？\n{services}\n{preferred_date} {preferred_time} · {guests}名\n合計：{estimated_total}\n名前：{customer_name}\n電話：{phone}\n備考：{notes}\n番号：{request_id}","ui":{"availabilityDisclaimer":"空き状況は随時変わる場合があります。ご希望の時間は、Trees Spaからの確認をもって確定となります。","bookOnFresha":"今すぐ予約する","checkAvailability":"空き状況を確認","contactTreesSpa":"Trees Spaへ連絡する","disclaimer":"こちらはお問い合わせであり、ご予約が確定したものではありません。空き状況と最終的な合計金額は、Trees Spaよりご連絡いたします。","enquireNow":"問い合わせる","enquiryDetails":"お問い合わせ内容","estimatedTotal":"お見積もり合計","myEnquiry":"私のお問い合わせ","planYourSpaVisit":"スパのご予約相談","prepareMyRequest":"メッセージを作成する","requestId":"受付番号","serviceEnquiry":"メニューのお問い合わせ","yourMessageIsReady":"ご予約リクエストの準備ができました！","addService":"+ メニューを追加","optionEmail":"方法1 — メールで送る","optionMessage":"方法2 — メッセージで送る","sendByEmail":"メールで問い合わせを送る","copyMessage":"内容をコピー","callUs":"電話する","copiedPaste":"コピーしました。{app}に貼り付けて送信してください。","copied":"内容をコピーしました。","service":"メニュー","duration":"時間","guests":"人数","remove":"メニューを削除","minutes":"{d}分","notYetSubmitted":"まだ送信されていません","sendRequestNote":"メールまたはご希望のメッセージアプリから Trees Spa へリクエストを送信してください。ご予約は、スタッフからの返信をもって確定となります。"}},"ko":{"emailBody":"안녕하세요 Trees Spa 🌿 예약 가능할까요?\n{services}\n{preferred_date} {preferred_time} · {guests}명\n합계: {estimated_total}\n이름: {customer_name}\n전화: {phone}\n메모: {notes}\n번호: {request_id}","emailSubject":"[{request_id}] {services} · {preferred_date}","message":"안녕하세요 Trees Spa 🌿 예약 가능할까요?\n{services}\n{preferred_date} {preferred_time} · {guests}명\n합계: {estimated_total}\n이름: {customer_name}\n전화: {phone}\n메모: {notes}\n번호: {request_id}","ui":{"availabilityDisclaimer":"예약 가능 여부는 실시간으로 달라질 수 있습니다. 희망 시간은 Trees Spa의 확인을 받은 뒤에만 확정됩니다.","bookOnFresha":"지금 예약하기","checkAvailability":"예약 가능 여부 확인","contactTreesSpa":"Trees Spa에 문의하기","disclaimer":"이 내용은 예약 확정이 아닌 문의입니다. Trees Spa에서 예약 가능 여부와 최종 금액을 확인한 뒤 연락드리겠습니다.","enquireNow":"문의하기","enquiryDetails":"문의 내용","estimatedTotal":"예상 금액","myEnquiry":"내 문의","planYourSpaVisit":"스파 방문 계획하기","prepareMyRequest":"문의 내용 만들기","requestId":"문의 번호","serviceEnquiry":"서비스 문의","yourMessageIsReady":"예약 요청이 준비됐어요!","addService":"+ 서비스 추가","optionEmail":"방법 1 — 이메일로 보내기","optionMessage":"방법 2 — 메시지로 보내기","sendByEmail":"이메일로 문의 보내기","copyMessage":"내용 복사","callUs":"전화하기","copiedPaste":"복사했어요 — {app}에 붙여넣고 보내기를 눌러 주세요.","copied":"내용을 복사했어요.","service":"서비스","duration":"시간","guests":"인원","remove":"서비스 삭제","minutes":"{d}분","notYetSubmitted":"아직 전송되지 않았어요","sendRequestNote":"이메일 또는 선호하는 메신저 앱으로 Trees Spa에 요청을 보내 주세요. 담당 팀이 답장한 뒤에야 예약이 확정됩니다."}},"ru":{"emailBody":"Здравствуйте, Trees Spa 🌿 Есть свободное время?\n{services}\n{preferred_date} {preferred_time} · гостей: {guests}\nИтого: {estimated_total}\nИмя: {customer_name}\nТел: {phone}\nЗаметки: {notes}\nНомер: {request_id}","emailSubject":"[{request_id}] {services} · {preferred_date}","message":"Здравствуйте, Trees Spa 🌿 Есть свободное время?\n{services}\n{preferred_date} {preferred_time} · гостей: {guests}\nИтого: {estimated_total}\nИмя: {customer_name}\nТел: {phone}\nЗаметки: {notes}\nНомер: {request_id}","ui":{"availabilityDisclaimer":"Свободное время может измениться в любой момент. Желаемое время считается забронированным только после прямого подтверждения от Trees Spa.","bookOnFresha":"Забронировать сейчас","checkAvailability":"Проверить свободное время","contactTreesSpa":"Связаться с Trees Spa","disclaimer":"Это запрос, а не подтверждённая бронь. Trees Spa свяжется с вами, чтобы подтвердить свободное время и итоговую сумму.","enquireNow":"Отправить запрос","enquiryDetails":"Детали запроса","estimatedTotal":"Предварительная сумма","myEnquiry":"Мой запрос","planYourSpaVisit":"Спланируйте визит в спа","prepareMyRequest":"Подготовить мой запрос","requestId":"Номер запроса","serviceEnquiry":"Запрос услуги","yourMessageIsReady":"Ваш запрос на бронирование готов!","addService":"+ Добавить услугу","optionEmail":"Способ 1 — Отправить по email","optionMessage":"Способ 2 — Отправить сообщением","sendByEmail":"Отправить запрос по email","copyMessage":"Скопировать сообщение","callUs":"Позвонить нам","copiedPaste":"Скопировано — вставьте в {app} и нажмите «Отправить».","copied":"Сообщение скопировано.","service":"Услуга","duration":"Длительность","guests":"Гости","remove":"Удалить услугу","minutes":"{d} мин","notYetSubmitted":"Ещё не отправлено","sendRequestNote":"Отправьте запрос в Trees Spa по email или через удобный вам мессенджер. Запись будет подтверждена только после ответа нашей команды."}},"th":{"emailBody":"สวัสดี Trees Spa 🌿 มีเวลาว่างไหมคะ/ครับ\n{services}\n{preferred_date} {preferred_time} · {guests} ท่าน\nรวม: {estimated_total}\nชื่อ: {customer_name}\nโทร: {phone}\nหมายเหตุ: {notes}\nรหัส: {request_id}","emailSubject":"[{request_id}] {services} · {preferred_date}","message":"สวัสดี Trees Spa 🌿 มีเวลาว่างไหมคะ/ครับ\n{services}\n{preferred_date} {preferred_time} · {guests} ท่าน\nรวม: {estimated_total}\nชื่อ: {customer_name}\nโทร: {phone}\nหมายเหตุ: {notes}\nรหัส: {request_id}","ui":{"availabilityDisclaimer":"เวลาว่างอาจเปลี่ยนแปลงได้ตลอดเวลา เวลาที่คุณเลือกจะถือว่าจองสำเร็จก็ต่อเมื่อ Trees Spa ยืนยันกับคุณโดยตรงแล้วเท่านั้น","bookOnFresha":"จองเลย","checkAvailability":"เช็กเวลาว่าง","contactTreesSpa":"ติดต่อ Trees Spa","disclaimer":"นี่เป็นการสอบถามเท่านั้น ยังไม่ใช่การจองที่ยืนยันแล้ว Trees Spa จะติดต่อกลับเพื่อยืนยันเวลาว่างและยอดรวมสุดท้าย","enquireNow":"สอบถามเลย","enquiryDetails":"รายละเอียดที่สอบถาม","estimatedTotal":"ยอดรวมโดยประมาณ","myEnquiry":"รายการที่ฉันสอบถาม","planYourSpaVisit":"วางแผนมาทำสปา","prepareMyRequest":"สร้างข้อความของฉัน","requestId":"รหัสคำขอ","serviceEnquiry":"สอบถามบริการ","yourMessageIsReady":"คำขอจองของคุณพร้อมแล้ว!","addService":"+ เพิ่มบริการ","optionEmail":"วิธีที่ 1 — ส่งทางอีเมล","optionMessage":"วิธีที่ 2 — ส่งทางข้อความ","sendByEmail":"ส่งคำขอทางอีเมล","copyMessage":"คัดลอกข้อความ","callUs":"โทรหาเรา","copiedPaste":"คัดลอกแล้ว วางใน {app} แล้วกดส่งได้เลย","copied":"คัดลอกข้อความแล้ว","service":"บริการ","duration":"ระยะเวลา","guests":"จำนวนท่าน","remove":"ลบบริการ","minutes":"{d} นาที","notYetSubmitted":"ยังไม่ได้ส่ง","sendRequestNote":"โปรดส่งคำขอไปยัง Trees Spa ทางอีเมลหรือแอปข้อความที่คุณสะดวก การนัดหมายจะยืนยันได้ก็ต่อเมื่อทีมงานของเราตอบกลับแล้วเท่านั้น"}},"vi":{"emailBody":"Xin chào Trees Spa 🌿 Còn lịch không ạ?\n{services}\n{preferred_date} {preferred_time} · {guests} khách\nTổng: {estimated_total}\nTên: {customer_name}\nSĐT: {phone}\nGhi chú: {notes}\nMã: {request_id}","emailSubject":"[{request_id}] {services} · {preferred_date}","message":"Xin chào Trees Spa 🌿 Còn lịch không ạ?\n{services}\n{preferred_date} {preferred_time} · {guests} khách\nTổng: {estimated_total}\nTên: {customer_name}\nSĐT: {phone}\nGhi chú: {notes}\nMã: {request_id}","ui":{"availabilityDisclaimer":"Lịch trống có thể thay đổi theo thời gian. Khung giờ bạn chọn chỉ được giữ chỗ sau khi Trees Spa xác nhận trực tiếp với bạn.","bookOnFresha":"Đặt lịch ngay","checkAvailability":"Kiểm tra lịch trống","contactTreesSpa":"Liên hệ Trees Spa","disclaimer":"Đây là yêu cầu hỏi lịch, chưa phải lịch hẹn đã được xác nhận. Trees Spa sẽ liên hệ lại để xác nhận thời gian còn trống và tổng chi phí cuối cùng.","enquireNow":"Hỏi lịch ngay","enquiryDetails":"Chi tiết yêu cầu","estimatedTotal":"Tổng tạm tính","myEnquiry":"Yêu cầu của tôi","planYourSpaVisit":"Chuẩn bị buổi spa của bạn","prepareMyRequest":"Tạo nội dung yêu cầu","requestId":"Mã yêu cầu","serviceEnquiry":"Yêu cầu dịch vụ","yourMessageIsReady":"Yêu cầu đặt lịch của bạn đã sẵn sàng!","addService":"+ Thêm dịch vụ","optionEmail":"Cách 1 — Gửi bằng Email","optionMessage":"Cách 2 — Gửi bằng tin nhắn","sendByEmail":"Gửi yêu cầu bằng Email","copyMessage":"Sao chép nội dung","callUs":"Gọi cho spa","copiedPaste":"Đã sao chép — dán vào {app} rồi nhấn Gửi.","copied":"Đã sao chép nội dung.","service":"Dịch vụ","duration":"Thời lượng","guests":"Số khách","remove":"Xoá dịch vụ","minutes":"{d} phút","notYetSubmitted":"Chưa được gửi","sendRequestNote":"Vui lòng gửi yêu cầu tới Trees Spa qua Email hoặc ứng dụng nhắn tin bạn chọn. Lịch hẹn chỉ được xác nhận khi đội ngũ Trees Spa phản hồi."}},"zh-CN":{"emailBody":"您好 Trees Spa 🌿 可以预约吗？\n{services}\n{preferred_date} {preferred_time} · {guests}位\n总计：{estimated_total}\n姓名：{customer_name}\n电话：{phone}\n备注：{notes}\n编号：{request_id}","emailSubject":"[{request_id}] {services} · {preferred_date}","message":"您好 Trees Spa 🌿 可以预约吗？\n{services}\n{preferred_date} {preferred_time} · {guests}位\n总计：{estimated_total}\n姓名：{customer_name}\n电话：{phone}\n备注：{notes}\n编号：{request_id}","ui":{"availabilityDisclaimer":"可预约时段随时可能变动。您选择的时间需经 Trees Spa 直接确认后，才算预留成功。","bookOnFresha":"立即预约","checkAvailability":"查看可预约时间","contactTreesSpa":"联系 Trees Spa","disclaimer":"这只是咨询信息，并非已确认的预约。Trees Spa 会与您联系，确认是否有空位及最终总价。","enquireNow":"立即咨询","enquiryDetails":"咨询详情","estimatedTotal":"预估总价","myEnquiry":"我的咨询","planYourSpaVisit":"安排您的 SPA 体验","prepareMyRequest":"生成咨询信息","requestId":"咨询编号","serviceEnquiry":"服务咨询","yourMessageIsReady":"您的预约请求已准备好！","addService":"+ 添加服务","optionEmail":"方式一 — 通过邮箱发送","optionMessage":"方式二 — 通过消息发送","sendByEmail":"通过邮箱发送咨询","copyMessage":"复制内容","callUs":"致电我们","copiedPaste":"已复制，请粘贴到 {app} 后发送。","copied":"内容已复制。","service":"服务","duration":"时长","guests":"人数","remove":"删除服务","minutes":"{d} 分钟","notYetSubmitted":"尚未发送","sendRequestNote":"请通过电子邮件或您常用的消息应用将请求发送给 Trees Spa。只有在我们的团队回复后，预约才算确认。"}},"zh-TW":{"emailBody":"您好 Trees Spa 🌿 可以預約嗎？\n{services}\n{preferred_date} {preferred_time} · {guests}位\n總計：{estimated_total}\n姓名：{customer_name}\n電話：{phone}\n備註：{notes}\n編號：{request_id}","emailSubject":"[{request_id}] {services} · {preferred_date}","message":"您好 Trees Spa 🌿 可以預約嗎？\n{services}\n{preferred_date} {preferred_time} · {guests}位\n總計：{estimated_total}\n姓名：{customer_name}\n電話：{phone}\n備註：{notes}\n編號：{request_id}","ui":{"availabilityDisclaimer":"可預約時段隨時可能變動。您選擇的時段須經 Trees Spa 直接確認後，才算保留成功。","bookOnFresha":"立即預約","checkAvailability":"查詢可預約時段","contactTreesSpa":"聯絡 Trees Spa","disclaimer":"這僅是詢問訊息，並非已確認的預約。Trees Spa 將與您聯繫，確認是否有空位及最終總金額。","enquireNow":"立即詢問","enquiryDetails":"詢問內容","estimatedTotal":"預估總金額","myEnquiry":"我的詢問","planYourSpaVisit":"規劃您的 SPA 體驗","prepareMyRequest":"產生詢問訊息","requestId":"詢問編號","serviceEnquiry":"療程詢問","yourMessageIsReady":"您的預約請求已準備好！","addService":"+ 新增療程","optionEmail":"方式一 — 用 Email 傳送","optionMessage":"方式二 — 用訊息傳送","sendByEmail":"用 Email 傳送詢問","copyMessage":"複製內容","callUs":"打電話給我們","copiedPaste":"已複製，請貼到 {app} 後傳送。","copied":"內容已複製。","service":"療程","duration":"時間","guests":"人數","remove":"刪除療程","minutes":"{d} 分鐘","notYetSubmitted":"尚未傳送","sendRequestNote":"請透過 Email 或您常用的訊息應用程式將請求傳送給 Trees Spa。只有在我們的團隊回覆後，預約才算確認。"}},"zh-HK":{"emailBody": "你好 Trees Spa 🌿 想問吓有冇位？\n{services}\n{preferred_date} {preferred_time} · {guests}位\n總計：{estimated_total}\n姓名：{customer_name}\n電話：{phone}\n備註：{notes}\n編號：{request_id}", "emailSubject": "[{request_id}] {services} · {preferred_date}", "message": "你好 Trees Spa 🌿 想問吓有冇位？\n{services}\n{preferred_date} {preferred_time} · {guests}位\n總計：{estimated_total}\n姓名：{customer_name}\n電話：{phone}\n備註：{notes}\n編號：{request_id}", "ui": {"availabilityDisclaimer": "可預約嘅時段隨時會變。您揀嘅時間要等 Trees Spa 直接同您確認，先算留位成功。", "bookOnFresha": "立即預約", "checkAvailability": "查詢可預約時段", "contactTreesSpa": "聯絡 Trees Spa", "disclaimer": "呢個只係查詢，唔係已確認嘅預約。Trees Spa 會聯絡您，確認有冇位同最終總金額。", "enquireNow": "立即查詢", "enquiryDetails": "查詢內容", "estimatedTotal": "預計總金額", "myEnquiry": "我嘅查詢", "planYourSpaVisit": "計劃您嘅 SPA 體驗", "prepareMyRequest": "整好查詢訊息", "requestId": "查詢編號", "serviceEnquiry": "療程查詢", "yourMessageIsReady": "您嘅預約請求已經準備好！", "addService": "+ 加多項療程", "optionEmail": "方法一 — 用 Email 傳送", "optionMessage": "方法二 — 用訊息傳送", "sendByEmail": "用 Email 傳送查詢", "copyMessage": "複製內容", "callUs": "打電話俾我哋", "copiedPaste": "已經複製，請貼去 {app} 再傳送。", "copied": "內容已經複製。", "service": "療程", "duration": "時間", "guests": "人數", "remove": "刪除療程", "minutes": "{d} 分鐘", "notYetSubmitted": "仲未傳送", "sendRequestNote": "請用 Email 或者您常用嘅訊息程式，將請求傳送俾 Trees Spa。要等我哋團隊回覆，預約先算確認。"}}};
function lang(){var l=((window.TreesSpaI18n&&TreesSpaI18n.lang())||'en').toLowerCase();if(l==='zh-cn')return 'zh-CN';if(l==='zh-tw')return 'zh-TW';if(l==='zh-hk')return 'zh-HK';return TPL[l]?l:'en';} /* v13.39: zh enquiry templates incl. Cantonese zh-HK */
function T(){return TPL[lang()]||TPL.en;}
/* v13.3: dropdown items in guest language (natural names from static dictionaries). */
function svcName(n){return (window.TreesSpaI18n&&TreesSpaI18n.t(n))||n;} /* v13.36 package names translate too */
function svcEn(name){var cat=catalog();for(var i=0;i<cat.length;i++){if(cat[i].service===name)return name;}
 for(var j=0;j<cat.length;j++){if(svcName(cat[j].service)===name)return cat[j].service;}return name;}
function money(n){return Math.round(n).toLocaleString('en-US');}
function reqId(){var d=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date()).replace(/-/g,'');
 var c='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',r='',a=new Uint8Array(6);(window.crypto||{}).getRandomValues?crypto.getRandomValues(a):a.forEach(function(_,i){a[i]=Math.random()*256});
 a.forEach(function(x){r+=c[x%c.length]});return 'TS-REQ-'+d+'-'+r;}
var lines=[],rid='',hhActive=false;
var HH_ICON='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#fff" d="M10 1.8h4v2.1h-4zM5.2 3.6l1.7-1.2 1.2 1.7-1.7 1.2zM17.1 4.1l1.2-1.7 1.7 1.2-1.2 1.7z"/><circle cx="12" cy="14" r="8.2" fill="none" stroke="#fff" stroke-width="2.2"/><path fill="#fff" d="M12 14V8.2A5.8 5.8 0 0 1 17.8 14z"/></svg>'; /* v13.22 stopwatch icon */
/* v13.15: Happy Hour — start 09:00-13:00 gets 40% OFF (instead of 30%) */
function effUnit(l){return hhActive?l.unit:Math.round((l.original||Math.round(l.unit/0.6))*0.7/1000)*1000;} /* v13.29: reference unit = Happy Hour 40% OFF; rest of day = 30% OFF original */
function catalog(){var base=[['Aroma Treatment',60,330000,550000],['Aroma Treatment',90,414000,690000],['Aroma Treatment',120,474000,790000],['Shiatsu Treatment',60,330000,550000],['Shiatsu Treatment',90,414000,690000],['Shiatsu Treatment',120,474000,790000],['Hot Stone Treatment',60,330000,550000],['Hot Stone Treatment',90,414000,690000],['Hot Stone Treatment',120,474000,790000],['Back / Neck / Shoulder',60,330000,550000],['Back / Neck / Shoulder',90,414000,690000],['Back / Neck / Shoulder',120,474000,790000],['Foot Reflexology',60,330000,550000],['Foot Reflexology',90,414000,690000],['Foot Reflexology',120,474000,790000],['Herbal Treatment',60,330000,550000],['Herbal Treatment',90,414000,690000],['Herbal Treatment',120,474000,790000],['Candle Treatment',60,330000,550000],['Candle Treatment',90,414000,690000],['Candle Treatment',120,474000,790000],['Relaxing Facial',60,234000,390000],['Anti-Aging Facial',60,390000,650000],['Body Scrub',60,234000,390000],['Body Scrub & Wrap',60,234000,390000],['Nourishing Hairwash',60,234000,390000],['Hairwash',45,114000,190000],['Renewing Package',120,474000,790000],['Charming Package',150,714000,1190000],['Refreshing Package',150,774000,1290000],['Tree Signature Package',150,1014000,1690000]];
 return base.map(function(x){return{service:x[0],duration:x[1],unit:x[2],original:x[3]}});}
function totals(){var o=0,e=0;lines.forEach(function(l){o+=(l.original||l.unit)*l.guests;e+=effUnit(l)*l.guests});return{original:o,estimated:e,discount:o-e};}
function fill(str,v){return str.replace(/\{(\w+)\}/g,function(_,k){return v[k]==null?'':v[k]}).replace(/\n[^\n]*:\s*\n/g,'\n').replace(/\n{3,}/g,'\n\n');}
function buildMsg(email){var f=document.querySelector('.ts-drawer-form');if(!f)return'';
 var v={request_id:rid,customer_name:(f['your-name']||{}).value||'',phone:(f['your-phone']||{}).value||'',email:(f['your-email']||{}).value||'',
 preferred_date:(f['booking-date']||{}).value||'',preferred_time:(f['booking-time']||{}).value||'',
 services:lines.map(function(l){return '- '+svcName(l.service)+' · '+l.duration+' '+fill(T().ui.minutes,{d:''}).trim()+' · x'+l.guests+' · '+money(effUnit(l)*l.guests)+' VND'}).join('\n'),
 guests:lines.reduce(function(a,l){return a+l.guests},0),estimated_total:money(totals().estimated)+' VND'+(hhActive?' (40% OFF Happy Hour)':' (30% OFF)') /* v13.5: message/email VND only — no FX conversion (avoid implying foreign currency accepted) */,notes:(f['your-note']||{}).value||''};
 var out=fill(email?T().emailBody:T().message,v);if(v.email)out+='\nEmail: '+v.email;return out;}
function init(){
 /* wording + mobile bar + policy */
 document.querySelectorAll('a,button').forEach(function(a){var t=a.textContent.trim();
  if(t==='Book instantly!')a.textContent=T().ui.bookOnFresha;
  /* v13.33: Book Now stays Book Now everywhere. */
  if(t==='Booking Terms')a.textContent='Enquiry & Appointment Policy';});
 var mb=document.querySelector('.ts-mobile-bar,.ts-mb-bar'); 
 if(mb){mb.innerHTML='<a href="tel:+84888343779">'+window.tsT('Call')+'</a><a target="_blank" rel="noopener" href="https://wa.me/84888343779">WhatsApp</a><button type="button" class="ts-mb-check" style="background:#c9a45c;color:#123524;font-weight:700">'+T().ui.checkAvailability+'</button>';
  mb.querySelector('.ts-mb-check').addEventListener('click',function(){if(window.TreesSpaBook)TreesSpaBook('Aroma Treatment','90 min','414,000 VND','',{original:'690,000 VND',percent:40});});document.addEventListener('ts:langchange',function(){var a=mb.querySelector('a');if(a)a.textContent=window.tsT('Call');var c=mb.querySelector('.ts-mb-check');if(c)c.textContent=T().ui.checkAvailability;});}
 /* v13.7: enquiry text belongs ONLY on the Enquiry & Appointment Policy page — remove copies elsewhere, keep at most one */
 document.querySelectorAll('.ts-enquiry-policy').forEach(function(el,i){if(!/booking-terms/.test(location.pathname)||i>0)el.remove();});
 if(/booking-terms/.test(location.pathname)&&!document.querySelector('.ts-enquiry-policy')&&document.body.textContent.indexOf('Enquiries and Appointment Confirmation')<0){
  var sec=document.createElement('section');sec.className='ts-enquiry-policy';
  sec.innerHTML='<h2>Enquiries and Appointment Confirmation</h2><p>Our website allows visitors to explore our services, view estimated prices and prepare enquiries for our reception team.</p><p>A Request ID is generated for communication and reference purposes only. Generating a Request ID does not reserve an appointment or guarantee availability.</p><p>Preparing a request on this website does not submit it to Trees Spa. Guests must send their enquiry by Email or their preferred messaging app. Appointments are confirmed directly by Trees Spa following a review of availability, service details and final pricing; a Request ID is not a confirmation number.</p><p>Appointments made through Fresha are subject to the applicable booking terms displayed on that platform.</p><p>Last appointment start: 20:00. Open daily 09:00–22:00.</p>';
  (document.querySelector('.entry-content')||document.body).appendChild(sec);}
 var form=document.querySelector('.ts-drawer-form');if(!form)return;
 /* multi-service UI */
 var box=document.createElement('div');box.className='ts-enquiry-lines';
 box.innerHTML='<strong class="ts-enq-title"></strong><div class="ts-lines"></div><button type="button" class="ts-add-line"></button><p class="ts-est"></p><p class="ts-disc"></p>';
 function boxLabels(){box.querySelector('.ts-enq-title').textContent=T().ui.serviceEnquiry;box.querySelector('.ts-add-line').textContent=T().ui.addService;box.querySelector('.ts-disc').textContent=T().ui.availabilityDisclaimer;var sb=form.querySelector('.ts-drawer-submit');if(sb)sb.textContent=T().ui.prepareMyRequest;}
 boxLabels();document.addEventListener('ts:langchange',function(){boxLabels();render();});
 /* v13.4: ONE total only — enquiry lines are the source of truth.
    Hide summary price (was a second, conflicting Estimated total) and
    the duplicate form Guests field (guests are per service line). */
 var gl=form.guests&&form.guests.closest('label');if(gl)gl.style.display='none';
 var drawerEl=form.closest('.ts-drawer'),wasOpen=false;
 if(drawerEl)new MutationObserver(function(){var open=drawerEl.classList.contains('ts-open');if(open&&!wasOpen){rid='';box.style.display='';if(gl)gl.style.display='none';}wasOpen=open;}).observe(drawerEl,{attributes:true,attributeFilter:['class']});
 form.insertBefore(box,form.querySelector('.ts-drawer-submit'));
 function render(){var ti=form['booking-time'];if(ti&&ti.value){var pp=ti.value.split(':');var mm=(+pp[0])*60+(+pp[1]||0);hhActive=(mm>=9*60&&mm<=13*60);var hn=form.querySelector('.ts-hh-note');if(hn){hn.hidden=!ti.value;hn.style.display=ti.value?'inline-flex':'none';hn.classList.toggle('ts-badge-after',!hhActive);hn.innerHTML=(hhActive?HH_ICON:'')+'<span>'+window.tsT(hhActive?'40% OFF':'30% OFF')+'</span>';hn.title=window.tsT(hhActive?'40% OFF Happy Hour':'30% OFF');hn.setAttribute('aria-label',hn.title);}}var host=box.querySelector('.ts-lines');host.innerHTML='';var cat=catalog();
  var names=[];cat.forEach(function(c){if(names.indexOf(c.service)<0)names.push(c.service)});
  if(lines[0]&&names.indexOf(lines[0].service)<0)names.unshift(lines[0].service);
  lines.forEach(function(l,i){var row=document.createElement('div');row.className='ts-line';
   var sel=document.createElement('select');sel.className='ts-line-service notranslate';sel.setAttribute('aria-label',T().ui.service);
   names.forEach(function(n){var o=document.createElement('option');o.value=n;o.textContent=svcName(n);if(n===l.service)o.selected=true;sel.appendChild(o);});
   var dsel=document.createElement('select');dsel.className='ts-line-dur';dsel.setAttribute('aria-label',T().ui.duration);
   cat.filter(function(c){return c.service===l.service}).forEach(function(c){var o=document.createElement('option');o.value=c.duration;o.textContent=fill(T().ui.minutes,{d:c.duration});if(c.duration===l.duration)o.selected=true;dsel.appendChild(o);});
   if(!dsel.options.length){var o=document.createElement('option');o.value=l.duration;o.textContent=fill(T().ui.minutes,{d:l.duration});dsel.appendChild(o);}
   var gin=document.createElement('input');gin.type='number';gin.min='1';gin.max='5';gin.value=l.guests;gin.setAttribute('aria-label',T().ui.guests);gin.className='ts-line-guests';
   var lab=document.createElement('span');lab.className='ts-line-labels';lab.textContent=T().ui.duration+' · '+T().ui.guests;
   var price=document.createElement('span');price.className='ts-line-price notranslate';price.textContent=money(effUnit(l)*l.guests)+' VND';
   var lb=document.createElement('span');lb.className='ts-hh-price-badge ts-hh-line-badge notranslate'+(hhActive?'':' ts-badge-after');lb.title=window.tsT(hhActive?'40% OFF Happy Hour':'30% OFF');lb.setAttribute('aria-label',lb.title);lb.innerHTML=(hhActive?HH_ICON:'')+'<span>'+window.tsT(hhActive?'40% OFF':'30% OFF')+'</span>'; /* v13.42 compact; clock only during Happy Hour, discount-only after */price.appendChild(lb); /* v13.30 badge beside line price */
   var conv=document.createElement('span');conv.className='ts-usd ts-line-conv notranslate';conv.setAttribute('data-vnd',effUnit(l)*l.guests);price.appendChild(document.createTextNode(' '));price.appendChild(conv);
   row.appendChild(sel);
   var sub=document.createElement('div');sub.className='ts-line-sub';sub.appendChild(dsel);sub.appendChild(gin);sub.appendChild(price);
   if(lines.length>1){var del=document.createElement('button');del.type='button';del.className='ts-line-del';del.textContent='×';del.setAttribute('aria-label',T().ui.remove);del.addEventListener('click',function(){lines.splice(i,1);render()});sub.appendChild(del);}
   row.appendChild(sub);host.appendChild(row);
   sel.addEventListener('change',function(){var c=cat.filter(function(x){return x.service===sel.value})[0];if(c){l.service=c.service;l.duration=c.duration;l.unit=c.unit;l.original=c.original;}render();});
   dsel.addEventListener('change',function(){var c=cat.filter(function(x){return x.service===l.service&&x.duration===+dsel.value})[0];if(c){l.duration=c.duration;l.unit=c.unit;l.original=c.original;}render();});
   gin.addEventListener('change',function(){l.guests=Math.min(5,Math.max(1,+gin.value||1));if(i===0&&form.guests)form.guests.value=String(Math.min(5,l.guests));render();});});
  var t=totals();var est=box.querySelector('.ts-est');
  est.textContent=T().ui.estimatedTotal+': '+money(t.estimated)+' VND ';
  var ec=document.createElement('span');ec.className='ts-usd ts-est-conv notranslate';ec.setAttribute('data-vnd',t.estimated);est.appendChild(ec);
  {var hb=document.createElement('span');hb.className='ts-hh-price-badge notranslate'+(hhActive?'':' ts-badge-after');hb.title=window.tsT(hhActive?'40% OFF Happy Hour':'30% OFF');hb.setAttribute('aria-label',hb.title);hb.innerHTML=(hhActive?HH_ICON:'')+'<span>'+window.tsT(hhActive?'40% OFF':'30% OFF')+'</span>';est.insertBefore(hb,ec);}
  if(window.TreesSpaCurrency)TreesSpaCurrency.render();}
 box.querySelector('.ts-add-line').addEventListener('click',function(){var c=catalog()[0]||{service:'Aroma Treatment',duration:90,unit:414000,original:690000};
  lines.push({service:c.service,duration:c.duration,guests:1,unit:c.unit,original:c.original});render();});
 /* sync first line when drawer opens */
 var lastKey='';
 new MutationObserver(function(){var sm=document.querySelector('.ts-drawer-summary');var st=sm&&sm.querySelector('strong');if(!st)return;
  var price=sm.querySelector('.ts-drawer-price');var vnd=price?price.textContent.match(/([\d,]+)\s*VND/g):null;
  var guests=parseInt((form.guests||{}).value,10)||1;
  var total=vnd?parseInt(vnd[vnd.length-1].replace(/[^\d]/g,''),10):0; /* last VND = estimated total; ignore converted-currency estimate */
  var unit=total?Math.round(total/guests):414000;
  var dm=sm.textContent.match(/(\d+)\s*min/);var dur=dm?+dm[1]:90;
  var name=svcEn(st.textContent.trim());var key=name+'|'+dur+'|'+unit+'|'+guests;
  if(key!==lastKey){lastKey=key;rid='';box.style.display='';var gl2=form.guests&&form.guests.closest('label');if(gl2)gl2.style.display='none';var cat=catalog().filter(function(c){return c.service===name&&c.duration===dur})[0];
   var first=cat?{service:name,duration:dur,guests:guests,unit:cat.unit,original:cat.original}:{service:name,duration:dur,guests:guests,unit:unit,original:Math.round(unit/0.6/1000)*1000};
   if(lines.length)lines[0]=first;else lines=[first];render();}}).observe(document.querySelector('.ts-drawer-summary'),{childList:true,subtree:true});
 if(form.guests)form.guests.addEventListener('change',function(){if(lines[0]){lines[0].guests=parseInt(form.guests.value,10)||1;render();}});
 /* v13.15: Happy Hour note beside Time; 09:00-13:00 start => 40% OFF */
 var timeIn=form['booking-time'],hhNote=document.createElement('span');hhNote.className='ts-hh-note notranslate';hhNote.innerHTML=HH_ICON+'<span>'+window.tsT('40% OFF')+'</span>';hhNote.title=window.tsT('40% OFF Happy Hour');hhNote.setAttribute('aria-label',hhNote.title);hhNote.hidden=true;
 if(timeIn){var hhRow=timeIn.closest('.ts-drawer-row');if(hhRow)hhRow.appendChild(hhNote);else timeIn.insertAdjacentElement('afterend',hhNote);
  var updHH=function(){var p=(timeIn.value||'').split(':');var m=(+p[0])*60+(+p[1]||0);var on=(m>=9*60&&m<=13*60);hhNote.hidden=!timeIn.value;hhNote.style.display=timeIn.value?'inline-flex':'none';hhNote.classList.toggle('ts-badge-after',!on);hhNote.innerHTML=(on?HH_ICON:'')+'<span>'+window.tsT(on?'40% OFF':'30% OFF')+'</span>';hhNote.title=window.tsT(on?'40% OFF Happy Hour':'30% OFF');hhNote.setAttribute('aria-label',hhNote.title);if(on!==hhActive||timeIn.dataset.hhVal!==timeIn.value){timeIn.dataset.hhVal=timeIn.value;hhActive=on;render();}};
  timeIn.addEventListener('input',updHH);timeIn.addEventListener('change',updHH);timeIn.addEventListener('blur',updHH);setInterval(function(){updHH();},400);updHH();} /* v13.30 poll-sync price+badge with Time */
 var submit=form.querySelector('.ts-drawer-submit');if(submit)submit.textContent=T().ui.prepareMyRequest;
 function validTime(){var d=(form['booking-date']||{}).value||'',tm=(form['booking-time']||{}).value||'';var parts=tm.split(':');var start=(+parts[0])*60+(+parts[1]||0);var longest=lines.reduce(function(a,l){return Math.max(a,l.duration||0)},0);
  var today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
  var nowParts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date()).split(':');
  var now=(+nowParts[0])*60+(+nowParts[1]);
  return d>=today && start<=20*60 && start+longest<=22*60 && (d>today || start>now);}
 document.addEventListener('submit',function(e){if(e.target!==form)return;e.preventDefault();e.stopImmediatePropagation();
  if(!validTime()){alert(window.tsT('Please choose a future time. Last start is 20:00 and treatments end by 22:00.'));return;}
  if(!lines.length)lines=[{service:'Aroma Treatment',duration:90,guests:1,unit:414000,original:690000}];
  if(!rid)rid=reqId();
  if(window.tsTrack)tsTrack('enquiry_prepare',{request_id:rid});
  var msg=buildMsg(false),em=buildMsg(true),subj=fill(T().emailSubject,{request_id:rid,preferred_date:(form['booking-date']||{}).value||'',guests:lines.reduce(function(a,l){return a+l.guests},0),services:lines.map(function(l){return svcName(l.service)}).join(', '),customer_name:(form['your-name']||{}).value||''});
  var succ=form.querySelector('.ts-drawer-success');
  form.querySelectorAll('label,.ts-drawer-row,.ts-drawer-submit,.ts-drawer-alt,.ts-enquiry-lines').forEach(function(el){el.style.display='none'});
  succ.hidden=false;
  succ.innerHTML='<h3 class="ts-success-title">'+T().ui.yourMessageIsReady+'</h3><p class="ts-success-label">'+T().ui.requestId+'</p><p class="ts-success-num notranslate">'+rid+'</p><p class="ts-not-submitted">'+T().ui.notYetSubmitted+'</p><p class="ts-success-note">'+T().ui.sendRequestNote+'</p><div class="ts-channels"></div><p class="ts-toast" role="status"></p>'; /* v13.24: ready, not submitted; no review block — guest picks Email/messenger directly */
  var host=succ.querySelector('.ts-channels'),toast=succ.querySelector('.ts-toast');
  function copy(){if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(msg);var ta=document.createElement('textarea');ta.value=msg;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');}catch(e){}ta.remove();return Promise.resolve();}
  var BUB='M12 3C6.5 3 2 6.6 2 11.1c0 2.9 1.9 5.4 4.7 6.8-.2.8-.8 2.8-1 3.4 0 .1 0 .2.1.3.1.1.2.1.3 0 .4-.2 4.3-2.8 5-3.2.3 0 .6.1.9.1 5.5 0 10-3.6 10-8.1S17.5 3 12 3z';
  function blogo(bg,inner){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="'+bg+'" d="'+BUB+'"/>'+inner+'</svg>';}
  function btxt(t,fg,fs){return '<text x="12" y="13.4" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="'+fs+'" font-weight="800" font-style="italic" fill="'+fg+'">'+t+'</text>';}
  var LOGOS={'WhatsApp':blogo('#fff','<path fill="#1faa55" transform="translate(5.4 4.4) scale(.55)" d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>'),
  'KakaoTalk':blogo('#3c1e1e',btxt('TALK','#fee500','5.2')),
  'Zalo':blogo('#fff',btxt('Zalo','#0068ff','7')),
  'LINE':blogo('#fff',btxt('LINE','#06c755','6')),
  'Messenger':blogo('#fff','<path fill="#a033ff" d="M13.2 6.2 8.6 12.6h2.9l-1 4.2 4.9-6.4h-2.9z"/>')};
  var sentTracked={};
  function btn(label,href,cls,copyFirst){var a=document.createElement('a');a.className='ts-confirm-btn '+cls;a.href=href;a.setAttribute('aria-label',label);a.title=label;
   /* v13.37: primary conversion = first send-channel click per Request ID
      (Prepare alone is not a sent enquiry); deduped so re-clicks/other
      channels for the same request do not double-count. */
   if(cls!=='ts-confirm-copy'&&cls!=='ts-confirm-call')a.addEventListener('click',function(){if(sentTracked[rid])return;sentTracked[rid]=1;if(window.tsTrack)tsTrack('enquiry_channel_send',{channel:label,request_id:rid});});
   a.innerHTML=LOGOS[label]?'<span class="ts-brand-logo notranslate" role="img" aria-label="'+label+'">'+LOGOS[label]+'</span>':'<span class="notranslate">'+label+'</span>';
   if(href.indexOf('http')===0){a.target='_blank';a.rel='noopener';}
   if(copyFirst)a.addEventListener('click',function(){copy().then(function(){toast.textContent=fill(T().ui.copiedPaste,{app:label});}).catch(function(){toast.textContent=T().ui.copied;});});
   return a;}
  var h1=document.createElement('p');h1.className='ts-confirm-opt';h1.textContent=T().ui.optionEmail;host.appendChild(h1);
  var emBtn=btn(T().ui.sendByEmail,'mailto:treesspa@gmail.com?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent(em),'ts-confirm-email',false);
  emBtn.querySelector('span').classList.remove('notranslate');host.appendChild(emBtn);
  var h2=document.createElement('p');h2.className='ts-confirm-opt';h2.textContent=T().ui.optionMessage;host.appendChild(h2);
  var grid=document.createElement('div');grid.className='ts-confirm-grid';host.appendChild(grid);
  grid.appendChild(btn('WhatsApp','https://wa.me/84888343779?text='+encodeURIComponent(msg),'ts-confirm-wa',false));
  grid.appendChild(btn('KakaoTalk',((window.TS_BOOK&&TS_BOOK.channels&&TS_BOOK.channels.kakao)||'https://qr.kakao.com/talk/4m14439x5pLZgaRN9StD7gqHPWw-'),'ts-confirm-kakao',true));
  grid.appendChild(btn('Zalo',((window.TS_BOOK&&TS_BOOK.channels&&TS_BOOK.channels.zalo)||'https://zalo.me/0888343779'),'ts-confirm-zalo2',true));
  grid.appendChild(btn('LINE',((window.TS_BOOK&&TS_BOOK.channels&&TS_BOOK.channels.line)||'https://line.me/ti/p/EKt6MiNYWl'),'ts-confirm-line',true));
  grid.appendChild(btn('Messenger',((window.TS_BOOK&&TS_BOOK.channels&&TS_BOOK.channels.messenger)||'https://m.me/treesspadanang'),'ts-confirm-ms',true));
  var cp=btn(T().ui.copyMessage,'#','ts-confirm-copy',false);cp.querySelector('span').classList.remove('notranslate');
  cp.addEventListener('click',function(ev){ev.preventDefault();copy().then(function(){toast.textContent=T().ui.copied;}).catch(function(){toast.textContent=T().ui.copied;});});grid.appendChild(cp);
  var call=btn(T().ui.callUs,'tel:+84888343779','ts-confirm-call',false);call.querySelector('span').classList.remove('notranslate');host.appendChild(call);
 },true);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.TreesSpaEnquiry={requestId:reqId,lines:function(){return lines},totals:totals};
})();

/* v13.14: pin Happy Hour banner for first ~5 seconds of scrolling, then slide away (once per page view) */
(function(){
  function init(){
    var bar=document.querySelector('.ts-announce.ts-happy-hour');
    if(!bar||bar.dataset.tsPinInit)return;
    bar.dataset.tsPinInit='1';
    var started=false;
    function start(){
      if(started)return;
      started=true;
      var spacer=document.createElement('div');
      spacer.className='ts-happy-spacer';
      spacer.style.height=bar.offsetHeight+'px';
      bar.parentNode.insertBefore(spacer,bar);
      bar.classList.add('ts-pinned');
      setTimeout(function(){
        bar.classList.add('ts-pin-leaving');
        setTimeout(function(){
          bar.classList.remove('ts-pinned','ts-pin-leaving');
          if(spacer.parentNode)spacer.parentNode.removeChild(spacer);
        },480);
      },5000);
    }
    window.addEventListener('scroll',function(){if(window.scrollY>0)start();},{passive:true});
    window.addEventListener('wheel',function(e){if(e.deltaY>0)start();},{passive:true});
    window.addEventListener('touchmove',start,{passive:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

/* v13.20: hero Happy Hour price is 190,000 -40% = 114,000 VND (~$4 USD) */
(function(){
  function setHeroPrice(){
    var trust=document.querySelector('.ts-hero-trust');
    if(!trust)return;
    var now=trust.querySelector('.ts-now');
    if(now)now.textContent='114,000';
    var b=trust.querySelector('.ts-off-badge');
    if(b){b.classList.add('ts-badge-hh');b.textContent=window.tsT?window.tsT('UP TO 40% OFF'):'UP TO 40% OFF';b.title=window.tsT?window.tsT('Happy Hour up to 40% OFF'):b.textContent;b.setAttribute('aria-label',b.title);}
    var conv=trust.querySelector('.ts-usd');
    if(conv){
      conv.setAttribute('data-vnd','114000');
      if(window.TreesSpaCurrency&&window.TreesSpaCurrency.format){
        conv.textContent=window.TreesSpaCurrency.format(114000);
        conv.style.display=conv.textContent?'':'none';
      }
    }
  }
  document.addEventListener('ts:langchange',function(){setTimeout(setHeroPrice,0);});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setHeroPrice);else setHeroPrice();
})();
