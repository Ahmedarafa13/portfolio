(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');
  var lang = root.getAttribute('data-lang') || 'en';
  var base = root.getAttribute('data-base') || '';
  var rtl = lang === 'ar';
  var osReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var reduce = false; // motion is on by default; only smooth-scroll (Lenis) honours the OS setting
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var app = document.getElementById('app');
  var lenis = null, D = null, T = null, PR = {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safeUrl(u) { return /^(https:\/\/|mailto:)/.test(u) ? u : '#'; }
  function words(t) { return esc(t).split(' ').map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' '); }
  function chars(t) { if (rtl) { return t.split(' ').map(function (w) { return '<span class="wd" aria-hidden="true"><span class="ch">' + esc(w) + '</span></span>'; }).join(' '); } return t.split(' ').map(function (w) { return '<span class="wd" aria-hidden="true">' + Array.from(w).map(function (c) { return '<span class="ch">' + esc(c) + '</span>'; }).join('') + '</span>'; }).join(' '); }
  function L(o) { return o ? (o[lang] || o.en) : ''; }
  function src(s) { return base + String(s || '').replace(/^\/+/, ''); }

  /* Content lives in several small files so the /admin editor (Decap CMS) can edit each one.
     normalize() turns the editor-friendly shapes back into the compact shapes the page code uses. */
  /* Normal (published) use: fetch the JSON files. If that is blocked (the site was double-clicked and opened
     from disk, file://), fall back to data/bundle.js, a copy of all the data files made by tools/make-bundle.py. */
  if (location.protocol === 'file:') { var fl = document.createElement('link'); fl.rel = 'stylesheet'; fl.href = base + 'assets/css/fonts-file.css'; document.head.appendChild(fl); }
  var bundleP = null;
  function bundle() {
    if (window.__SITE_DATA__) return Promise.resolve(window.__SITE_DATA__);
    if (!bundleP) bundleP = new Promise(function (ok, no) { var sc = document.createElement('script'); sc.src = base + 'data/bundle.js'; sc.onload = function () { window.__SITE_DATA__ ? ok(window.__SITE_DATA__) : no(new Error('empty bundle')); }; sc.onerror = function () { no(new Error('bundle missing')); }; document.head.appendChild(sc); });
    return bundleP;
  }
  function getJson(n) {
    return fetch(base + 'data/' + n + '.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(n + ' ' + r.status); return r.json(); })
      .catch(function (e) { return bundle().then(function (b) { if (!b[n]) throw e; return b[n]; }); });
  }
  function pairs(a, k1, k2) { return (a || []).map(function (x) { return Array.isArray(x) ? x : [x[k1], x[k2]]; }); }
  function normalize(r) {
    var inds = { en: {}, ar: {} };
    (r.industries.industries || []).forEach(function (i) { inds.en[i.key] = i.en; inds.ar[i.key] = i.ar || i.en; });
    ['en', 'ar'].forEach(function (l) {
      var t = r[l];
      t.work.inds = inds[l];
      t.about.facts = pairs(t.about.facts, 'label', 'value');
      t.stats = pairs(t.stats, 'value', 'label');
      t.services.items = pairs(t.services.items, 'title', 'text');
      var dd = {}; Object.keys(t.work.discs).forEach(function (k) { var x = t.work.discs[k]; dd[k] = Array.isArray(x) ? x : [x.title, x.text]; }); t.work.discs = dd;
      t.skillsViz.groups.forEach(function (g) { g.tags = pairs(g.tags, 'name', 'level'); });
    });
    var logos = (r.logos.logos || []).map(function (x) { return { name: x.name, id: x.id, image: x.image }; });
    r.projects.projects.forEach(function (p) { if (!p.id) p.id = String(p.client || (p.name && p.name.en) || 'project').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'project'; });
    return { site: r.site, en: r.en, ar: r.ar, projects: r.projects.projects || [], logos: logos };
  }
  function measure(d) {
    var jobs = [];
    d.projects.forEach(function (p) { (p.pieces || []).forEach(function (pc) {
      if (pc.w > 0 && pc.h > 0) return;
      jobs.push(new Promise(function (ok) { var im = new Image(); im.onload = function () { pc.w = im.naturalWidth || 1080; pc.h = im.naturalHeight || 1080; ok(); }; im.onerror = function () { pc.w = 1080; pc.h = 1080; ok(); }; im.src = src(pc.src); }));
    }); });
    return Promise.all(jobs).then(function () { return d; });
  }
  Promise.all([getJson('site'), getJson('en'), getJson('ar'), getJson('projects'), getJson('logos'), getJson('industries')])
    .then(function (a) { return normalize({ site: a[0], en: a[1], ar: a[2], projects: a[3], logos: a[4], industries: a[5] }); })
    .then(measure)
    .then(function (d) { D = d; T = d[lang]; d.projects.forEach(function (p) { PR[p.id] = p; }); render(d); start(); openFromHash(); })
    .catch(function (e) {
      app.innerHTML = '<main id="main" style="padding:2rem"><h1>Ahmed Arafa</h1><p><a href="https://www.behance.net/Ahmedarafa0">Behance</a> · <a href="mailto:ahmedarafa1320@gmail.com">ahmedarafa1320@gmail.com</a></p></main>';
      if (window.console) console.error('site data failed to load', e);
    });

  /* ---------- mockup frames (pure CSS) ---------- */
  function ratio(pc) { return pc.h / pc.w; }
  function frameType(pr, pc) {
    var f = pc.f || pr.frame, r = ratio(pc);
    if (f === 'plain') return 'plain';
    if (f === 'billboard') return r < 0.6 ? 'billboard' : 'poster';
    if (f === 'phone') return r >= 0.95 ? 'phone' : 'browser';
    if (f === 'poster') return r < 0.5 ? 'billboard' : 'poster';
    if (f === 'browser') return r < 0.9 ? 'browser' : 'phone';
    return 'poster';
  }
  function img(pc, alt, eager) {
    return '<img src="' + esc(src(pc.src)) + '" alt="' + esc(alt) + '" width="' + pc.w + '" height="' + pc.h + '" ' + (eager ? '' : 'loading="lazy" ') + 'decoding="async">';
  }
  function frame(pr, pc, alt, eager) {
    var t = frameType(pr, pc), r = ratio(pc), name = L(pr.name);
    if (t === 'phone') {
      var tall = r > 1.55;
      return '<div class="fr phone' + (tall ? ' tall' : '') + '"><span class="ph-btn"></span><div class="scr">' +
        (tall ? '' : '<div class="ig"><b>' + esc(name) + '</b><em>&bull;&bull;&bull;</em></div>') +
        img(pc, alt, eager) +
        (tall ? '' : '<div class="ig2"><i></i><i></i><i></i><u></u></div>') +
        '</div><span class="notch"></span></div>';
    }
    if (t === 'billboard') {
      return '<div class="fr bb"><div class="bb-board"><span class="lamps"></span>' + img(pc, alt, eager) + '</div><span class="pole p1"></span><span class="pole p2"></span></div>';
    }
    if (t === 'browser') {
      return '<div class="fr browser"><div class="bar"><i></i><i></i><i></i><span></span></div><div class="pg">' + img(pc, alt, eager) + '</div></div>';
    }
    if (t === 'plain') return '<div class="fr plain">' + img(pc, alt, eager) + '</div>';
    return '<div class="fr poster" style="--ar:' + pc.w + '/' + pc.h + '"><div class="mat">' + img(pc, alt, eager) + '</div></div>';
  }
  function pick(pr, n) {
    var a = pr.pieces.filter(function (p) { return frameType(pr, p) === frameType(pr, pr.pieces[0]); });
    if (a.length < n) a = pr.pieces;
    return a.slice(0, n);
  }
  function stage(pr) {
    var t = frameType(pr, pr.pieces[0]), n = (t === 'phone' || t === 'poster') ? 3 : (t === 'billboard' ? 2 : 1), ps = pick(pr, n);
    return '<div class="stage st-' + t + '" style="--tint:' + esc(pr.tint) + '">' +
      ps.map(function (p, i) { return '<div class="slot s' + (i + 1) + '">' + frame(pr, p, L(pr.name), false) + '</div>'; }).join('') + '</div>';
  }

  function render(d) {
    var s = d.site, t = T, other = lang === 'en' ? 'ar' : 'en';
    var otherHref = location.protocol === 'file:' ? (lang === 'en' ? 'ar/index.html' : '../index.html') : (lang === 'en' ? 'ar/' : '../');
    var otherLabel = lang === 'en' ? 'العربية' : 'English';
    var arr = '<span class="arr" aria-hidden="true">&rarr;</span>';
    var pieces = d.projects.reduce(function (a, p) { return a + (p.behance ? 0 : p.pieces.length); }, 0);
    var h = '';
    h += '<header class="top"><a class="logo" href="#top" aria-label="' + esc(t.hero.name) + '"><i></i>' + esc(t.hero.name) + '</a>' +
      '<nav aria-label="Main"><ul>' +
      '<li class="hide-s"><a class="l" href="#about">' + esc(t.nav.about) + '</a></li>' +
      '<li class="hide-s"><a class="l" href="#work">' + esc(t.nav.work) + '</a></li>' +
      '<li class="hide-s"><a class="l" href="#services">' + esc(t.nav.services) + '</a></li>' +
      '<li class="hide-s"><a class="l" href="#experience">' + esc(t.nav.experience) + '</a></li>' +
      '<li><a class="l cta-nav" href="#contact">' + esc(t.nav.contact) + '</a></li>' +
      '<li><a class="lang" href="' + otherHref + '" lang="' + other + '" hreflang="' + other + '">' + otherLabel + '</a></li>' +
      '</ul></nav></header>';
    h += '<main id="main">';
    /* hero */
    var heroPhone = PR.brandstack ? frame(PR.brandstack, PR.brandstack.pieces[0], '', true) : '';
    var heroPoster = PR.ded ? frame(PR.ded, PR.ded.pieces[0], '', true) : '';
    h += '<section class="hero" id="top"><div class="silk" aria-hidden="true"><span class="a"></span><span class="b"></span><span class="c"></span></div><div class="wrap hero-grid">' +
      '<div class="hero-art fade" id="ha"><span class="ring" aria-hidden="true"></span><span class="ring r2" aria-hidden="true"></span><span class="blob"><img src="' + (s.heroPhoto ? src(s.heroPhoto) : base + 'assets/img/cutout.webp') + '"' + (s.heroPhoto ? ' class="cust"' : ' width="1600" height="1188"') + ' fetchpriority="high" decoding="async" alt="' + esc(t.hero.name) + '"></span><span class="dot" aria-hidden="true"></span>' +
      '<div class="float f-phone" aria-hidden="true">' + heroPhone + '</div><div class="float f-poster" aria-hidden="true">' + heroPoster + '</div></div>' +
      '<div class="hero-txt"><div class="hero-top fade"><span class="badge"><i></i>' + esc(t.hero.badge) + '</span><span class="rec" aria-hidden="true"><i></i>' + esc(t.hero.rec) + ' <b id="tc">00:00:00:00</b></span></div>' +
      '<p class="kicker fade">' + esc(t.hero.kicker) + '</p>' +
      '<h1 aria-label="' + esc(t.hero.name) + '">' + chars(t.hero.name) + '</h1>' +
      '<p class="role fade">' + esc(t.hero.role) + '</p>' +
      '<p class="hline fade">' + esc(t.hero.line) + '</p>' +
      '<ul class="tools fade">' + t.hero.tools.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<div class="btns fade"><a class="btn primary mag" href="#work">' + esc(t.hero.cta1) + ' ' + arr + '</a><a class="btn mag" href="#contact">' + esc(t.hero.cta2) + '</a></div></div>' +
      '<dl class="stats fade">' + t.stats.map(function (x) {
        var v = x[0], isC = v === 'clients', isP = v === 'pieces';
        var to = isC ? s.clientCount : (isP ? pieces : parseInt(v, 10));
        var suf = isC ? (s.clientCountPlus ? '+' : '') : (isP ? '+' : '');
        var cnt = (isC || isP || /^\d+$/.test(v));
        return '<div><dt>' + (cnt ? '<span class="count" data-to="' + to + '" data-suf="' + suf + '">' + (/^\d+$/.test(v) && !isC && !isP ? '' : '') + to + suf + '</span>' : esc(v)) + '</dt><dd>' + esc(x[1]) + '</dd></div>';
      }).join('') + '</dl>' +
      '</div></section>';
    var tk = t.ticker.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('');
    h += '<div class="ticker" aria-hidden="true"><div class="track" id="tk">' + tk + tk + tk + tk + '</div></div>';
    /* about */
    h += '<section class="about" id="about"><div class="wrap"><p class="sec-label rv">' + esc(t.about.title) + '</p>' +
      '<p class="big" id="bigtext">' + words(t.about.big) + '</p>' +
      '<div class="about-grid"><div class="rv">' + t.about.body.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>' +
      '<div class="rv"><dl class="facts">' +
      t.about.facts.map(function (f) { return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl></div></div></div></section>';
    /* work: type sections, industry groups inside */
    var discs = ['social', 'brand', 'outdoor'];
    var inds = Object.keys(t.work.inds).filter(function (k) { return d.projects.some(function (p) { return p.ind === k; }); });
    var indCount = {}; d.projects.forEach(function (p) { indCount[p.ind] = (indCount[p.ind] || 0) + 1; });
    var gi = 0;
    h += '<section id="work" class="work"><div class="wrap"><p class="sec-label rv">' + esc(t.work.kicker) + '</p>' +
      '<h2 class="h2 rv">' + esc(t.work.title) + '</h2><p class="rv wintro">' + esc(t.work.intro) + '</p>' +
      '<ol class="wmap rv" aria-label="' + esc(t.work.map) + '">' + discs.map(function (k, i) {
        var ps = d.projects.filter(function (p) { return p.disc === k; });
        var n = ps.reduce(function (a, p) { return a + p.pieces.length; }, 0);
        return '<li><a href="#w-' + k + '" class="wm"><span class="n">' + String(i + 1).padStart(2, '0') + '</span><b>' + esc(t.work.discs[k][0]) + '</b><span class="c">' + ps.length + ' ' + esc(t.work.sectionCount) + ' &middot; ' + n + ' ' + esc(t.work.pieces) + '</span><span class="go" aria-hidden="true">&darr;</span></a></li>';
      }).join('') + '</ol>' +
      '<p class="fl rv">' + esc(t.work.byInd) + '</p><div class="chips rv" role="group" aria-label="' + esc(t.work.industry) + '"><button class="chip on" data-cat="all" aria-pressed="true">' + esc(t.work.all) + ' <sup>' + d.projects.length + '</sup></button>' +
      inds.map(function (c) { return '<button class="chip" data-cat="' + c + '" aria-pressed="false">' + esc(t.work.inds[c]) + ' <sup>' + indCount[c] + '</sup></button>'; }).join('') + '</div>' +
      '</div>' +
      discs.map(function (k, i) {
        var ps = d.projects.filter(function (p) { return p.disc === k; });
        var gs = inds.filter(function (x) { return ps.some(function (p) { return p.ind === x; }); });
        return '<div class="disc" id="w-' + k + '" data-disc="' + k + '"><div class="wrap"><header class="dh"><span class="big-n" aria-hidden="true">' + String(i + 1).padStart(2, '0') + '</span><div><h3 class="rv">' + esc(t.work.discs[k][0]) + '</h3><p class="rv">' + esc(t.work.discs[k][1]) + '</p></div></header>' +
          gs.map(function (g) {
            var gp = ps.filter(function (p) { return p.ind === g; });
            return '<div class="grp" data-ind="' + g + '"><div class="gl"><span>' + esc(t.work.inds[g]) + '</span><em>' + gp.length + '</em></div><ul class="projects">' + gp.map(function (p) {
              gi++;
              return '<li class="pcard' + (gp.length % 2 === 1 && p === gp[gp.length - 1] ? ' solo' : '') + '" data-ind="' + p.ind + '" data-id="' + p.id + '"><a class="pc" href="#p-' + p.id + '" data-open="' + p.id + '" aria-label="' + esc(t.work.open + ': ' + L(p.name)) + '">' +
                stage(p) + '<span class="cap"><span class="n">' + String(gi).padStart(2, '0') + '</span><span class="nm">' + esc(L(p.name)) + '</span><span class="ty">' + esc(t.work.inds[p.ind]) + '</span><span class="ct">' + p.pieces.length + ' ' + esc(p.pieces.length === 1 ? t.work.piece : t.work.pieces) + '</span><span class="go" aria-hidden="true">&nearr;</span><span class="dsc">' + esc(L(p.desc)) + '</span></span></a></li>';
            }).join('') + '</ul></div>';
          }).join('') + '</div></div>';
      }).join('') +
      '<div class="wrap"><p class="work-cta rv"><a class="btn primary mag" href="' + esc(safeUrl(s.behance)) + '" target="_blank" rel="noopener noreferrer">' + esc(t.work.cta) + ' ' + arr + '</a></p>';
    if (s.reelVideo) {
      h += '<div class="reel rv"><h3 class="sr-only" style="position:absolute;left:-9999px">' + esc(t.work.reelTitle) + '</h3><video controls preload="none" playsinline' + (s.reelPoster ? ' poster="' + esc(s.reelPoster) + '"' : '') + ' src="' + esc(s.reelVideo) + '"></video></div>';
    }
    h += '</div></section>';
    /* billboard band */
    var ob = PR['d9-outdoor'];
    if (ob) {
      h += '<section class="bbband"><div class="wrap"><p class="sec-label rv">' + esc(t.work.discs.outdoor[0]) + '</p><h2 class="h2 rv">' + esc(t.work.bbTitle) + '</h2><p class="rv wintro">' + esc(t.work.bbText) + '</p></div>' +
        '<div class="bbview"><div class="bbtrack" id="bbt">' + ob.pieces.map(function (p, i) { return '<a class="bbi" href="#p-d9-outdoor" data-open="d9-outdoor" data-idx="' + i + '" aria-label="' + esc(L(ob.name)) + ' ' + (i + 1) + '">' + frame(ob, p, L(ob.name) + ' ' + (i + 1), false) + '</a>'; }).join('') + '</div></div></section>';
    }
    /* logos */
    var hasLogos = d.logos.length > 0;
    function lgItems(arr, alt) { return hasLogos ? arr.map(function (l) { return '<li><img src="' + esc(src(l.image)) + '" alt="' + (alt ? esc(l.name) : '') + '" loading="lazy"></li>'; }).join('') : (t.clients.list || []).slice(arr === d.logos ? 0 : 0).map(function (n) { return '<li class="nm"><span>' + esc(n) + '</span></li>'; }).join(''); }
    var lg = lgItems(d.logos, true);
    var lgRev = hasLogos ? lgItems(d.logos.slice().reverse(), false) : (t.clients.list || []).slice().reverse().map(function (n) { return '<li class="nm"><span>' + esc(n) + '</span></li>'; }).join('');
    h += '<section class="logos"><div class="wrap"><p class="sec-label rv">' + esc(t.logos.title) + '</p></div>' +
      '<div class="lrow"><ul class="ltrack" id="lt1">' + lg + lg + lg + '</ul></div>' +
      '<div class="lrow rev"><ul class="ltrack" id="lt2">' + lgRev.repeat(3) + '</ul></div>' +
      (hasLogos ? '<div class="wrap"><p class="lnote">' + esc(t.logos.note) + '</p></div>' : '') + '</section>';
    /* services */
    h += '<section id="services" class="services"><div class="wrap"><p class="sec-label rv">' + esc(t.nav.services) + '</p><h2 class="h2 rv">' + esc(t.services.title) + '</h2><ul class="svc">' +
      t.services.items.map(function (x, i) { return '<li class="rv"><span class="n">' + String(i + 1).padStart(2, '0') + '</span><h3>' + esc(x[0]) + '</h3><p>' + esc(x[1]) + '</p></li>'; }).join('') + '</ul></div></section>';
    /* experience */
    h += '<section id="experience"><div class="wrap"><p class="sec-label rv">' + esc(t.nav.experience) + '</p><h2 class="h2 rv" style="margin-bottom:3rem">' + esc(t.experience.title) + '</h2>' +
      t.experience.items.map(function (j) {
        return '<article class="job rv"><div class="d">' + esc(j.date) + '</div><div><h3>' + esc(j.role) + '</h3><p class="o">' + esc(j.org) + '</p><ul>' +
          j.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div></article>';
      }).join('') + '</div></section>';
    /* skills viz */
    h += '<section class="skills"><div class="wrap"><p class="sec-label rv">' + esc(t.skillsViz.title) + '</p><div class="sk-grid">' +
      t.skillsViz.groups.map(function (g, gi) {
        return '<div class="sk rv"><h3>' + esc(g.name) + '</h3><ul>' + g.tags.map(function (tg) {
          var dots = ''; for (var k = 1; k <= 5; k++) dots += '<i' + (k <= tg[1] ? ' class="on"' : '') + '></i>';
          return '<li><span>' + esc(tg[0]) + '</span><span class="dots" aria-hidden="true">' + dots + '</span></li>';
        }).join('') + '</ul></div>';
      }).join('') + '</div><p class="lnote">' + esc(t.skillsViz.levelNote) + '</p>' +
      '<div class="cols rv"><div><h3>' + esc(t.skills.coursesTitle) + '</h3><ul>' + t.skills.courses.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div><div><h3>' + esc(t.skills.volTitle) + '</h3><ul>' + t.skills.vol.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></div></div></section>';
    /* side project */
    h += '<section><div class="wrap"><p class="sec-label rv">' + esc(t.project.title) + '</p><div class="proj rv"><h3 dir="ltr" style="text-align:start">' + esc(t.project.name) + '</h3><p class="m">' + esc(t.project.meta) + '</p>' +
      '<p>' + esc(t.project.body[0]) + '</p><p class="note">' + esc(t.project.body[1]) + '</p></div></div></section>';
    /* contact */
    h += '<section class="contact" id="contact"><div class="wrap"><p class="sec-label rv">' + esc(t.contact.title) + '</p><h2 class="mega rv">' + esc(t.contact.big) + '</h2>' +
      '<p class="pickl rv">' + esc(t.contact.pick) + '</p><div class="pick rv" id="pick">' + t.contact.chips.map(function (c, i) { return '<a class="chip" href="mailto:' + esc(s.email) + '?subject=' + encodeURIComponent(t.contact.subject + ': ' + c) + '">' + esc(c) + '</a>'; }).join('') + '</div><p class="hint rv">' + esc(t.contact.hint) + '</p>' +
      '<a class="mail rv" href="mailto:' + esc(s.email) + '">' + esc(s.email) + '</a>' +
      '<div class="social rv"><a class="btn mag" href="' + esc(safeUrl(s.behance)) + '" target="_blank" rel="noopener noreferrer">Behance</a>' +
      '<a class="btn mag" href="' + esc(safeUrl(s.linkedin)) + '" target="_blank" rel="noopener noreferrer">LinkedIn</a>' +
      '<a class="btn mag" href="https://wa.me/201063860399" target="_blank" rel="noopener noreferrer">WhatsApp</a>' +
      '<a class="btn mag" href="https://www.facebook.com/Ahmed.Elboss.13" target="_blank" rel="noopener noreferrer">Facebook</a>' +
      '<a class="btn mag" href="' + esc(safeUrl(s.instagram)) + '" target="_blank" rel="noopener noreferrer">Instagram</a></div>' +
      '<form class="cf rv" id="cf" ' + (s.formEndpoint ? '' : 'hidden') + ' novalidate><label>' + esc(t.contact.formName) + '<input name="name" required autocomplete="name" maxlength="120"></label>' +
      '<label>' + esc(t.contact.formEmail) + '<input name="email" type="email" required autocomplete="email" maxlength="160"></label>' +
      '<label>' + esc(t.contact.formMsg) + '<textarea name="message" required maxlength="3000"></textarea></label>' +
      '<label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>' +
      '<button class="btn primary" type="submit">' + esc(t.contact.formSend) + '</button><p class="status" role="status" aria-live="polite"></p></form>' +
      '</div></section>';
    h += '</main><footer><span>&copy; ' + new Date().getFullYear() + ' ' + esc(t.hero.name) + '. ' + esc(t.footer) + '</span><a href="#top">' + esc(t.top) + ' &uarr;</a></footer><div class="cursor" id="cur" aria-hidden="true"></div>' +
      '<div class="viewer" id="vw" role="dialog" aria-modal="true" aria-hidden="true" data-lenis-prevent></div>';
    app.innerHTML = h;

    var f = document.getElementById('cf');
    if (f && s.formEndpoint) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var st = f.querySelector('.status');
        if (f.website.value) return;
        if (!f.name.value.trim() || !/^\S+@\S+\.\S+$/.test(f.email.value) || !f.message.value.trim()) { st.textContent = t.contact.formErr; return; }
        var body = new URLSearchParams({ name: f.name.value, email: f.email.value, message: f.message.value, lang: lang });
        fetch(s.formEndpoint, { method: 'POST', body: body, mode: 'no-cors' })
          .then(function () { st.textContent = t.contact.formOk; f.reset(); })
          .catch(function () { st.textContent = t.contact.formErr; });
      });
    }
    bindWork();
  }

  /* ---------- filter ---------- */
  function bindWork() {
    var grid = document.getElementById('work');
    var chips = document.querySelectorAll('.chip[data-cat]');
    var busy = false;
    function sync(cat) {
      document.querySelectorAll('.grp').forEach(function (g) {
        var any = Array.prototype.some.call(g.querySelectorAll('.pcard'), function (c) { return cat === 'all' || c.getAttribute('data-ind') === cat; });
        g.hidden = !any;
        g.querySelectorAll('.pcard').forEach(function (c) { c.hidden = !(cat === 'all' || c.getAttribute('data-ind') === cat); });
      });
      document.querySelectorAll('.disc').forEach(function (s2) { s2.hidden = !s2.querySelector('.grp:not([hidden])'); });
    }
    chips.forEach(function (ch) {
      ch.addEventListener('click', function () {
        if (busy || ch.classList.contains('on')) return;
        chips.forEach(function (c) { c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); });
        ch.classList.add('on'); ch.setAttribute('aria-pressed', 'true');
        var cat = ch.getAttribute('data-cat');
        var cards = Array.prototype.slice.call(document.querySelectorAll('.pcard'));
        var vis = cards.filter(function (c) { return !c.hidden; });
        var show = cards.filter(function (c) { return cat === 'all' || c.getAttribute('data-ind') === cat; });
        var out = vis.filter(function (c) { return show.indexOf(c) < 0; });
        function swap() {
          var first = {};
          vis.forEach(function (c) { first[c.getAttribute('data-id')] = c.getBoundingClientRect(); });
          sync(cat);
          if (reduce || !window.gsap) return;
          show.forEach(function (c, i) {
            var id = c.getAttribute('data-id'), r = c.getBoundingClientRect();
            if (first[id]) gsap.fromTo(c, { x: first[id].left - r.left, y: first[id].top - r.top }, { x: 0, y: 0, duration: 0.8, ease: 'power3.inOut', clearProps: 'transform,opacity' });
            else gsap.fromTo(c, { opacity: 0, y: 50, scale: 0.88 }, { opacity: 1, y: 0, scale: 1, duration: 0.8, delay: 0.06 * i, ease: 'back.out(1.4)', clearProps: 'transform,opacity' });
          });
          gsap.fromTo('.grp:not([hidden]) .gl', { x: rtl ? 30 : -30, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, stagger: 0.05, ease: 'power3.out', clearProps: 'all' });
          if (window.ScrollTrigger) setTimeout(function () { ScrollTrigger.refresh(); }, 900);
        }
        if (reduce || !window.gsap || !out.length) { swap(); return; }
        busy = true;
        gsap.to(out, { opacity: 0, scale: 0.85, y: 20, duration: 0.3, stagger: 0.03, ease: 'power2.in', onComplete: function () { gsap.set(out, { clearProps: 'all' }); swap(); busy = false; } });
      });
    });
    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('[data-open]') : null;
      if (!a) return;
      e.preventDefault();
      openProject(a.getAttribute('data-open'), +(a.getAttribute('data-idx') || 0), e.clientX, e.clientY, a);
    });
    if (fine) {
      grid.addEventListener('pointermove', function (e) {
        var pc = e.target.closest ? e.target.closest('.pc') : null;
        if (!pc) return;
        var r = pc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        pc.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg');
        pc.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg');
        pc.style.setProperty('--mx', (x * 100 + 50).toFixed(0) + '%');
        pc.style.setProperty('--my', (y * 100 + 50).toFixed(0) + '%');
      });
      grid.addEventListener('pointerout', function (e) {
        var pc = e.target.closest ? e.target.closest('.pc') : null;
        if (pc) { pc.style.setProperty('--rx', '0deg'); pc.style.setProperty('--ry', '0deg'); }
      });
    }
  }

  /* ---------- project viewer ---------- */
  var vw, cur = null, curIdx = 0, lastFocus = null;
  function openFromHash() {
    var m = /^#p-([\w-]+)$/.exec(location.hash || '');
    if (m && PR[m[1]]) openProject(m[1], 0, window.innerWidth / 2, window.innerHeight / 2, null);
  }
  window.addEventListener('hashchange', function () { var m = /^#p-([\w-]+)$/.exec(location.hash || ''); if (!m && cur) closeViewer(true); });
  function openProject(id, idx, x, y, from) {
    var pr = PR[id]; if (!pr) return;
    vw = document.getElementById('vw'); cur = pr; curIdx = idx || 0; lastFocus = from || document.activeElement;
    var w = T.work, b = pr.brief ? pr.brief[lang] : null;
    var drive = pr.folder ? '<a class="btn" href="' + esc(safeUrl(pr.folder)) + '" target="_blank" rel="noopener noreferrer">' + esc(w.moreDrive) + ' <span class="arr">&rarr;</span></a>' : '';
    var beh = '<a class="btn" href="' + esc(safeUrl(D.site.behance)) + '" target="_blank" rel="noopener noreferrer">' + esc(w.moreBehance) + ' <span class="arr">&rarr;</span></a>';
    var multi = pr.pieces.length > 1;
    vw.innerHTML = '<div class="vw-in" style="--tint:' + esc(pr.tint) + '">' +
      '<div class="vw-top"><span class="vw-k">' + esc(w.discs[pr.disc][0]) + ' · ' + esc(w.inds[pr.ind]) + '</span><button class="vw-x" id="vx" aria-label="' + esc(w.close) + '"><span></span><span></span></button></div>' +
      '<div class="vw-grid"><div class="vw-main"><h2 class="vw-h" id="vh">' + esc(L(pr.name)) + '</h2>' +
      '<div class="vw-stage" id="vs"><div class="vw-slot" id="vslot"></div>' +
      (multi ? '<button class="vw-nav pv" id="vp" aria-label="' + esc(w.prev) + '"><span>&larr;</span></button><button class="vw-nav nx" id="vn" aria-label="' + esc(w.next) + '"><span>&rarr;</span></button>' : '') + '</div>' +
      '<div class="vw-meta"><span id="vc"></span><span id="vf"></span></div>' +
      (multi ? '<div class="vw-rail" id="vr">' + pr.pieces.map(function (p, i) { return '<button class="th" data-i="' + i + '" aria-label="' + (i + 1) + '"><img src="' + esc(src(p.src)) + '" alt="" loading="lazy" width="' + p.w + '" height="' + p.h + '"></button>'; }).join('') + '</div>' : '') + '</div>' +
      '<aside class="vw-side"><p class="vw-d">' + esc(L(pr.desc)) + '</p>' +
      (b ? '<h3>' + esc(w.challenge) + '</h3><p>' + esc(b.challenge) + '</p><h3>' + esc(w.approach) + '</h3><p>' + esc(b.approach) + '</p><h3>' + esc(w.result) + '</h3><p>' + esc(b.result) + '</p>' : '') +
      '<dl class="vw-f"><div><dt>' + esc(w.deliverables) + '</dt><dd>' + pr.pieces.length + '</dd></div><div><dt>' + esc(w.category) + '</dt><dd>' + esc(w.discs[pr.disc][0]) + '</dd></div><div><dt>' + esc(w.industry) + '</dt><dd>' + esc(w.inds[pr.ind]) + '</dd></div></dl>' +
      '<div class="vw-b">' + drive + (pr.behance || !pr.folder ? beh : '') + '</div></aside></div></div>';
    vw.setAttribute('aria-hidden', 'false'); vw.setAttribute('aria-labelledby', 'vh');
    document.body.classList.add('vw-open');
    if (lenis) lenis.stop();
    if (history.replaceState) history.replaceState(null, '', '#p-' + id);
    show(0, true);
    document.getElementById('vx').addEventListener('click', function () { closeViewer(); });
    var vp = document.getElementById('vp'), vn = document.getElementById('vn');
    if (vp) { vp.addEventListener('click', function () { go(rtl ? 1 : -1); }); vn.addEventListener('click', function () { go(rtl ? -1 : 1); }); }
    // arrows: visual left/right
    if (vp) { vp.addEventListener('click', function () { }, { passive: true }); }
    var rail = document.getElementById('vr');
    if (rail) rail.addEventListener('click', function (e) { var b2 = e.target.closest('.th'); if (b2) goTo(+b2.getAttribute('data-i')); });
    var st = document.getElementById('vs'), sx = null;
    st.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    st.addEventListener('touchend', function (e) { if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); sx = null; });
    vw.scrollTop = 0;
    if (!reduce && window.gsap) {
      gsap.set(vw, { visibility: 'visible' });
      gsap.fromTo(vw, { clipPath: 'circle(0px at ' + x + 'px ' + y + 'px)' }, { clipPath: 'circle(150% at ' + x + 'px ' + y + 'px)', duration: 0.9, ease: 'power3.inOut', clearProps: 'clipPath' });
      gsap.from(['.vw-top', '.vw-h', '.vw-stage', '.vw-meta', '.vw-rail', '.vw-side > *'].join(','), { y: 40, opacity: 0, duration: 0.8, stagger: 0.06, delay: 0.35, ease: 'power3.out', clearProps: 'all' });
    } else { vw.style.visibility = 'visible'; }
    vw.classList.add('on');
    setTimeout(function () { var x2 = document.getElementById('vx'); if (x2) x2.focus({ preventScroll: true }); }, 50);
  }
  function show(dir, first) {
    var pr = cur, pc = pr.pieces[curIdx], slot = document.getElementById('vslot');
    var html = frame(pr, pc, L(pr.name) + ' ' + (curIdx + 1), true);
    var ft = frameType(pr, pc);
    function put() {
      slot.innerHTML = html; slot.setAttribute('data-t', ft);
      document.getElementById('vc').textContent = (curIdx + 1) + ' ' + T.work.of + ' ' + pr.pieces.length;
      document.getElementById('vf').textContent = T.work.frames[ft] || '';
      var th = document.querySelectorAll('#vr .th');
      th.forEach(function (b, i) { b.classList.toggle('on', i === curIdx); });
      var a = th[curIdx], r = document.getElementById('vr');
      if (a && r) { r.scrollTo({ left: a.offsetLeft - r.clientWidth / 2 + a.clientWidth / 2 - (rtl ? 0 : 0), behavior: reduce ? 'auto' : 'smooth' }); }
      var im = slot.querySelector('img');
      if (im && !first && window.gsap && !reduce) gsap.fromTo(slot, { x: dir * 80, opacity: 0, rotate: dir * 2 }, { x: 0, opacity: 1, rotate: 0, duration: 0.55, ease: 'power3.out' });
      var n = pr.pieces[curIdx + 1]; if (n) { var pre = new Image(); pre.src = src(n.src); }
    }
    if (!first && window.gsap && !reduce) gsap.to(slot, { x: -dir * 80, opacity: 0, duration: 0.2, ease: 'power2.in', onComplete: put }); else put();
  }
  function go(d) { goTo((curIdx + d + cur.pieces.length) % cur.pieces.length, d); }
  function goTo(i, d) { if (i === curIdx) return; var dir = d || (i > curIdx ? 1 : -1); curIdx = i; show(dir); }
  function closeViewer(fromHash) {
    if (!cur) return; var v = document.getElementById('vw');
    function done() {
      v.classList.remove('on'); v.setAttribute('aria-hidden', 'true'); v.style.visibility = ''; v.innerHTML = '';
      document.body.classList.remove('vw-open'); if (lenis) lenis.start();
      cur = null; if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }
    if (history.replaceState && !fromHash) history.replaceState(null, '', location.pathname + location.search);
    if (!reduce && window.gsap) gsap.to(v, { clipPath: 'circle(0% at 50% 50%)', duration: 0.6, ease: 'power3.inOut', onComplete: function () { gsap.set(v, { clearProps: 'clipPath' }); done(); } }); else done();
  }
  document.addEventListener('keydown', function (e) {
    if (!cur) return;
    if (e.key === 'Escape') closeViewer();
    else if (e.key === 'ArrowRight') go(rtl ? -1 : 1);
    else if (e.key === 'ArrowLeft') go(rtl ? 1 : -1);
    else if (e.key === 'Tab') {
      var f = vw.querySelectorAll('button,a[href]'); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- motion ---------- */
  function start() {
    var hp = document.querySelector('#ha img.cust');
    if (hp) hp.addEventListener('error', function () { hp.className = ''; hp.width = 1600; hp.height = 1188; hp.src = base + 'assets/img/cutout.webp'; }, { once: true });
    // timecode runs even for reduced motion (tiny, not a transform)
    var tc = document.getElementById('tc');
    if (tc && !reduce) {
      var t0 = performance.now();
      (function tick() {
        var ms = performance.now() - t0, f = Math.floor(ms / 40) % 25, s = Math.floor(ms / 1000);
        function p(n) { return String(n).padStart(2, '0'); }
        tc.textContent = p(Math.floor(s / 3600)) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60) + ':' + p(f);
        requestAnimationFrame(tick);
      })();
    }
    if (reduce || !window.gsap) return;
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis && !osReduce) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
      document.querySelectorAll('a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function (e) {
          var id = a.getAttribute('href');
          if (/^#p-/.test(id)) return;
          var el = id.length > 1 ? document.querySelector(id) : null;
          if (id === '#top') { e.preventDefault(); lenis.scrollTo(0); }
          else if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -20 }); }
        });
      });
    }
    var tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    gsap.set('.hero h1 .ch', { yPercent: 110 });
    tl.to('.hero h1 .ch', { yPercent: 0, duration: 1.1, stagger: 0.045 }, 0.1)
      .to('.hero .fade', { opacity: 1, y: 0, duration: 0.9, stagger: 0.1 }, 0.4);

    gsap.utils.toArray('.rv').forEach(function (el) {
      gsap.to(el, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    });
    // project cards: staggered reveal with the mockups rising in
    ScrollTrigger.batch('.pcard', { start: 'top 92%', once: true,
      onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, scale: 1, duration: 1, stagger: 0.12, ease: 'power3.out' }); } });
    gsap.utils.toArray('.pcard .slot').forEach(function (sl, i) {
      gsap.to(sl, { yPercent: (i % 3 === 1 ? -6 : 5), ease: 'none', scrollTrigger: { trigger: sl, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    // counters
    document.querySelectorAll('.count').forEach(function (el) {
      var to = +el.getAttribute('data-to'), suf = el.getAttribute('data-suf') || '', o = { v: 0 };
      el.textContent = '0' + suf;
      ScrollTrigger.create({ trigger: el, start: 'top 95%', once: true, onEnter: function () {
        gsap.to(o, { v: to, duration: 2.2, delay: 0.3, ease: 'power2.out', onUpdate: function () { el.textContent = Math.round(o.v) + suf; } });
      } });
    });
    gsap.to('#bigtext .w', { opacity: 1, ease: 'none', stagger: 0.08,
      scrollTrigger: { trigger: '#bigtext', start: 'top 80%', end: 'bottom 40%', scrub: true } });
    // billboards slide sideways as you scroll
    var bt = document.getElementById('bbt');
    if (bt) {
      document.querySelector('.bbview').classList.add('anim');
      var dist = function () { return Math.max(0, bt.scrollWidth - document.querySelector('.bbview').clientWidth); };
      gsap.fromTo(bt, { x: function () { return rtl ? dist() : 0; } }, { x: function () { return rtl ? 0 : -dist(); }, ease: 'none',
        scrollTrigger: { trigger: '.bbband', start: 'top 85%', end: 'bottom 15%', scrub: 0.6, invalidateOnRefresh: true } });
    }
    // skills: dots fill in as each card enters
    gsap.utils.toArray('.sk').forEach(function (card) {
      var li = card.querySelectorAll('li');
      gsap.set(card.querySelectorAll('.dots i.on'), { scale: 0 });
      gsap.set(li, { opacity: 0, x: rtl ? 24 : -24 });
      ScrollTrigger.create({ trigger: card, start: 'top 85%', once: true, onEnter: function () {
        gsap.to(li, { opacity: 1, x: 0, duration: 0.6, stagger: 0.09, ease: 'power3.out' });
        gsap.to(card.querySelectorAll('.dots i.on'), { scale: 1, duration: 0.4, stagger: 0.025, delay: 0.3, ease: 'back.out(3)' });
      } });
    });
    gsap.utils.toArray('.svc li').forEach(function (li) {
      li.addEventListener('pointerenter', function () { gsap.to(li, { y: -8, duration: 0.3 }); });
      li.addEventListener('pointerleave', function () { gsap.to(li, { y: 0, duration: 0.4 }); });
    });
    var tk = document.getElementById('tk');
    if (tk) {
      var loop = gsap.to(tk, { xPercent: -25, duration: 22, ease: 'none', repeat: -1 });
      ScrollTrigger.create({ onUpdate: function (self) {
        loop.timeScale(1 + Math.min(Math.abs(self.getVelocity()) / 300, 5));
        gsap.to(loop, { timeScale: 1, duration: 0.6, overwrite: true });
      } });
    }
    gsap.to('.hero .silk', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    if (fine) {
      var ha = document.getElementById('ha');
      if (ha) {
        var fp = ha.querySelector('.f-phone'), fo = ha.querySelector('.f-poster');
        window.addEventListener('pointermove', function (e) {
          var x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5;
          gsap.to(fp, { x: x * -40, y: y * -30, duration: 0.8, ease: 'power3' });
          gsap.to(fo, { x: x * 50, y: y * 36, duration: 0.8, ease: 'power3' });
        }, { passive: true });
      }
      document.querySelectorAll('.mag').forEach(function (b) {
        var xTo = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3' });
        var yTo = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
        b.addEventListener('pointermove', function (e) {
          var r = b.getBoundingClientRect();
          xTo((e.clientX - (r.left + r.width / 2)) * 0.3);
          yTo((e.clientY - (r.top + r.height / 2)) * 0.3);
        });
        b.addEventListener('pointerleave', function () { xTo(0); yTo(0); });
      });
      var cu = document.getElementById('cur');
      if (cu) {
        var cx = gsap.quickTo(cu, 'x', { duration: 0.25, ease: 'power3' });
        var cy = gsap.quickTo(cu, 'y', { duration: 0.25, ease: 'power3' });
        window.addEventListener('pointermove', function (e) { cu.classList.add('on'); cx(e.clientX); cy(e.clientY); }, { passive: true });
        document.addEventListener('pointerover', function (e) { if (e.target.closest && e.target.closest('a,button')) cu.classList.add('big'); });
        document.addEventListener('pointerout', function (e) { if (e.target.closest && e.target.closest('a,button')) cu.classList.remove('big'); });
      }
    }
    setTimeout(function () { ScrollTrigger.refresh(); }, 600);
  }
})();
