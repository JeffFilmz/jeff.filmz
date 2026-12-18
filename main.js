(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');
  var D = { settings: {}, projects: [] };
  try { D = JSON.parse(document.getElementById('site-data').textContent); } catch (e) { console.warn('Site data missing', e); }
  var S = D.settings || {}, P = D.projects || [];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var safe = function (u) { u = String(u || '').trim(); return /^(https?:\/\/|mailto:|tel:|\/)/i.test(u) ? u : ''; };
  var paras = function (t) { return String(t || '').split(/\n{2,}/).filter(function (x) { return x.trim(); }).map(function (x) { return '<p>' + esc(x.trim()) + '</p>'; }).join(''); };
  var setText = function (sel, v) { var el = $(sel); if (el && v) el.textContent = v; };
  var name = S.siteName || 'Jeff Filmz';

  /* Scroll reveal */
  var io = ('IntersectionObserver' in window && !reduced) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }) : null;
  function reveal(scope) {
    $$('.rv:not(.in)', scope).forEach(function (el) { io ? io.observe(el) : el.classList.add('in'); });
  }

  /* Video link parsing (YouTube, Vimeo, or a direct file) */
  function parseVideo(url, auto) {
    url = safe(url); if (!url) return null;
    var m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/);
    if (m) return { type: 'iframe', src: 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0' + (auto ? '&autoplay=1' : '') };
    m = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([a-z0-9]+))?/i);
    if (m) { var q = [m[2] ? 'h=' + m[2] : '', auto ? 'autoplay=1' : ''].filter(Boolean).join('&'); return { type: 'iframe', src: 'https://player.vimeo.com/video/' + m[1] + (q ? '?' + q : '') }; }
    if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url)) return { type: 'file', src: url };
    return null;
  }

  /* Shared: header, logo, footer */
  function common() {
    var h = $('#header');
    var onScroll = function () { h.classList.toggle('scrolled', window.scrollY > 40); };
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
    var btn = $('#menuBtn'), menu = $('#menu'), nav = $('#nav');
    function setMenu(open) {
      menu.classList.toggle('open', open); menu.inert = !open;
      document.body.classList.toggle('menu-open', open); document.body.classList.toggle('lock', open);
      btn.setAttribute('aria-expanded', String(open)); btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    btn.addEventListener('click', function () { var open = !menu.classList.contains('open'); setMenu(open); if (open) $('a', nav).focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); btn.focus(); } });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    var mc = '';
    if (S.contactEmail) mc += '<a href="mailto:' + esc(S.contactEmail) + '">' + esc(S.contactEmail) + '</a>';
    if (S.contactPhone) mc += '<a href="tel:' + esc(String(S.contactPhone).replace(/[^\d+]/g, '')) + '">' + esc(S.contactPhone) + '</a>';
    $('#menuContact').innerHTML = mc || '<a href="/contact">Start a project</a>';
    if (document.body.dataset.page === 'contact') { var c = $('[data-nav="contact"]'); if (c) c.setAttribute('aria-current', 'page'); }

    $('#wordmark').textContent = name;
    $$('[data-site-name]').forEach(function (el) { el.textContent = name; });
    if (S.logoMaxHeight) root.style.setProperty('--logo-h', Number(S.logoMaxHeight) + 'px');
    var logo = $('#logo'), src = safe(S.logo);
    if (src) {
      logo.onload = function () { logo.hidden = false; logo.alt = name; $('#wordmark').hidden = true; };
      logo.onerror = function () { logo.hidden = true; };
      logo.src = src;
    }
    $('#year').textContent = new Date().getFullYear();
    var socials = (S.socials || []).filter(function (s) { return s && safe(s.url) && s.label; })
      .map(function (s) { return '<li><a href="' + esc(safe(s.url)) + '" target="_blank" rel="noopener">' + esc(s.label) + '</a></li>'; }).join('');
    $$('.socials').forEach(function (ul) { ul.innerHTML = socials; });
  }

  /* Home page */
  function home() {
    document.title = name + ' | ' + (S.heroTagline || 'Film, photography, and creative content');
    setText('#heroTitle', S.heroTitle || name); setText('#heroTagline', S.heroTagline);

    // Hero video
    var hero = $('#top'), v = $('#heroVideo'), poster = safe(S.heroPoster), pv = parseVideo(S.heroVideoUrl);
    if (poster) $('#heroBg').style.backgroundImage = 'url("' + poster + '")';
    if (pv && pv.type === 'file') {
      v.src = pv.src; if (poster) v.poster = poster;
      v.addEventListener('loadeddata', function () { hero.classList.add('has-video'); });
      v.addEventListener('error', function () { hero.classList.remove('has-video'); });
      var pb = $('#playBtn'), mb = $('#muteBtn');
      var sync = function () {
        pb.dataset.state = v.paused ? 'paused' : 'playing'; pb.setAttribute('aria-label', v.paused ? 'Play video' : 'Pause video');
        mb.dataset.state = v.muted ? 'muted' : 'sound'; mb.setAttribute('aria-label', v.muted ? 'Turn sound on' : 'Turn sound off');
      };
      pb.addEventListener('click', function () { if (v.paused) { v.play().catch(function () {}); } else { v.pause(); } });
      mb.addEventListener('click', function () { v.muted = !v.muted; if (!v.muted) v.volume = 1; sync(); });
      ['play', 'pause', 'volumechange'].forEach(function (ev) { v.addEventListener(ev, sync); });
      sync();
      if (!reduced) { var p = v.play(); if (p && p.catch) p.catch(function () { sync(); }); }
    }

    // About
    setText('#aboutHeading', S.aboutHeading);
    $('#aboutText').innerHTML = paras(S.aboutText);
    var ai = safe(S.aboutImage);
    if (ai) { var im = $('#aboutImg'); im.onload = function () { $('#aboutImgWrap').hidden = false; }; im.src = ai; }

    // Services + CTA
    setText('#workHeading', S.workHeading); setText('#servicesHeading', S.servicesHeading); setText('#servicesIntro', S.servicesIntro);
    $('#svcGrid').innerHTML = (S.services || []).map(function (s, i) {
      return '<article class="svc rv" style="--d:' + (i * 80) + 'ms"><h3>' + esc(s.title) + '</h3><p>' + esc(s.description) + '</p></article>';
    }).join('');
    setText('#ctaHeading', S.contactHeading); setText('#ctaIntro', S.contactIntro);

    mountWork({ limit: Number(S.homeWorkCount) > 0 ? Number(S.homeWorkCount) : 6, feat: true, tags: false });
  }

  /* Work grid with filters (home page shows a few, the Work page shows all) */
  function card(p, i, feat, showTags) {
    var t = safe(p.thumbnail), meta = [p.subtitle, p.year].filter(Boolean).join(', '), tg = (p.tags || []).filter(Boolean).slice(0, 4).join(', ');
    return '<a class="card rv' + (feat ? ' feat' : '') + '" href="/work/' + esc(p.slug) + '" style="--d:' + ((i % 3) * 70) + 'ms">' +
      '<span class="media">' + (t ? '<img src="' + esc(t) + '" alt="" loading="lazy">' : '<span class="ph"></span>') +
      (p.category === 'video' ? '<span class="play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg></span>' : '') + '</span>' +
      '<span class="cap"><span class="t">' + esc(p.title) + '</span><span class="m">' + esc(meta) + '</span>' +
      (showTags && tg ? '<span class="tg">' + esc(tg) + '</span>' : '') + '</span></a>';
  }
  function mountWork(o) {
    var grid = $('#grid'), empty = $('#empty'), filter = 'all';
    function render() {
      var list = P.filter(function (p) { return filter === 'all' || p.category === filter; });
      if (o.limit) list = list.slice(0, o.limit);
      grid.innerHTML = list.map(function (p, i) { return card(p, i, o.feat && i === 0 && list.length >= 3, o.tags); }).join('');
      grid.hidden = !list.length; empty.hidden = list.length > 0;
      $$('.media img', grid).forEach(function (img) { img.addEventListener('error', function () { var ph = document.createElement('span'); ph.className = 'ph'; img.replaceWith(ph); }); });
      reveal(grid);
    }
    $$('.tab').forEach(function (t) {
      t.addEventListener('click', function () {
        filter = t.dataset.filter;
        $$('.tab').forEach(function (x) { x.setAttribute('aria-pressed', String(x === t)); });
        render();
      });
    });
    render();
  }

  /* Work page */
  function work() {
    document.title = 'Work | ' + name;
    setText('#wHeading', S.workPageHeading); setText('#wIntro', S.workPageIntro);
    setText('#ctaHeading', S.contactHeading); setText('#ctaIntro', S.contactIntro);
    mountWork({ limit: 0, feat: false, tags: true });
  }

  /* Project page */
  function project() {
    var idx = -1; P.forEach(function (x, i) { if (x.slug === D.current) idx = i; });
    var p = P[idx]; if (!p) { location.replace('/work'); return; }
    document.title = p.title + ' | ' + name;
    $('#pTitle').textContent = p.title;
    $('#pSub').textContent = [p.subtitle, p.year].filter(Boolean).join(', ');
    var isVideo = p.category === 'video' || !!p.videoUrl, vid = parseVideo(p.videoUrl), th = safe(p.thumbnail);
    var frame = function (v, title) {
      return v.type === 'iframe'
        ? '<div class="frame"><iframe src="' + esc(v.src) + '" title="' + esc(title) + '" loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div>'
        : '<div class="frame"><video src="' + esc(v.src) + '"' + (th ? ' poster="' + esc(th) + '"' : '') + ' controls playsinline preload="metadata"></video></div>';
    };
    var lead = '';
    if (isVideo && vid) lead = frame(vid, p.title);
    else if (th) lead = '<img src="' + esc(th) + '" alt="' + esc(p.title) + '">' + (isVideo ? '<p class="lb-note">The video for this project is coming soon.</p>' : '');
    else if (isVideo) lead = '<p class="lb-note">The video for this project is coming soon.</p>';
    if (lead) $('#pMedia').innerHTML = lead; else $('#pMedia').hidden = true;

    var meta = [['Year', p.year], ['Type', p.category === 'photo' ? 'Photography' : 'Video'], ['Client', p.client], ['Role', p.role]]
      .filter(function (r) { return r[1]; }).map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('');
    $('#pMeta').innerHTML = meta; if (!meta) $('#pMeta').hidden = true;
    var tags = (p.tags || []).filter(Boolean);
    $('#pText').innerHTML = (p.description ? '<h2>Project overview</h2>' + paras(p.description) : '') +
      (tags.length ? '<h3 class="p-tags-title">Services</h3><ul class="tags">' + tags.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') +
      '<a class="btn" href="/contact">Get in touch</a>' +
      (p.details ? '<h2>Behind the project</h2>' + paras(p.details) : '');

    // Free-form story: sections appear in the order they are added in the dashboard
    $('#pStory').innerHTML = (p.sections || []).map(function (s) {
      if (!s) return '';
      var h = '', imgs = [s.image, s.image2].map(safe).filter(Boolean), v = parseVideo(s.video);
      if (s.heading || s.text) h += '<div class="story-text rv">' + (s.heading ? '<h2>' + esc(s.heading) + '</h2>' : '') + paras(s.text) + '</div>';
      if (imgs.length) h += '<div class="story-media rv n' + imgs.length + '">' + imgs.map(function (u) { return '<img src="' + esc(u) + '" alt="" loading="lazy">'; }).join('') + '</div>';
      if (v) h += '<div class="story-media rv n1">' + frame(v, p.title) + '</div>';
      return h;
    }).join('');

    var more = (p.moreVideos || []).map(function (u) { return parseVideo(u); }).filter(Boolean).map(function (v) { return frame(v, p.title); }).join('');
    var shots = (p.gallery || []).map(safe).filter(Boolean).map(function (u) { return '<figure class="shot rv"><img src="' + esc(u) + '" alt="" loading="lazy"></figure>'; }).join('');
    $('#pMore').innerHTML = more + (shots ? '<div class="gallery' + ((p.gallery || []).length === 1 ? ' one' : '') + '">' + shots + '</div>' : '');
    $$('#pMore img, #pMedia > img, #pStory img').forEach(function (im) { im.addEventListener('error', function () { var f = im.closest('figure'); (f || im).remove(); }); });

    var credits = (p.credits || []).filter(function (c) { return c && c.name; });
    if (credits.length) {
      $('#pCredits').innerHTML = '<h2>Credits</h2><dl class="credit-list">' + credits.map(function (c) { return '<div><dt>' + esc(c.role) + '</dt><dd>' + esc(c.name) + '</dd></div>'; }).join('') + '</dl>';
      $('#pCredits').hidden = false;
    }
    $('#pCta').innerHTML = '<h2>' + esc(S.contactHeading || 'Have a project in mind?') + '</h2><a class="btn btn-solid" href="/contact">Start a project</a>';
    if (P.length > 1) {
      var nx = P[(idx + 1) % P.length];
      $('#pNext').innerHTML = '<span>Next project</span><a href="/work/' + esc(nx.slug) + '">' + esc(nx.title) + '</a>';
      $('#pNext').hidden = false;
    }
  }

  /* Contact page */
  function contact() {
    document.title = 'Contact | ' + name;
    setText('#cHeading', S.contactHeading); setText('#cIntro', S.contactIntro);
    var info = '';
    if (S.contactEmail) info += '<li><span>Email</span><a href="mailto:' + esc(S.contactEmail) + '">' + esc(S.contactEmail) + '</a></li>';
    if (S.contactPhone) info += '<li><span>Phone</span><a href="tel:' + esc(String(S.contactPhone).replace(/[^\d+]/g, '')) + '">' + esc(S.contactPhone) + '</a></li>';
    $('#cInfo').innerHTML = info; if (!info) $('#cInfo').hidden = true;
    var opts = function (arr, ph) { return '<option value="" disabled selected>' + ph + '</option>' + (arr || []).map(function (o) { return '<option>' + esc(o) + '</option>'; }).join(''); };
    $('#f-type').innerHTML = opts(S.projectTypes, 'Select a project type');
    $('#f-budget').innerHTML = opts(S.budgetRanges, 'Select a budget range');

    var form = $('#form'), status = $('#formStatus'), btn = $('#sendBtn');
    var say = function (cls, html) { status.className = 'status ' + cls; status.innerHTML = html; };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = $$('input,select,textarea', form).filter(function (f) { return f.name !== 'botcheck' && !f.checkValidity(); });
      $$('.bad', form).forEach(function (f) { f.classList.remove('bad'); });
      if (bad.length) { bad.forEach(function (f) { f.classList.add('bad'); }); bad[0].focus(); say('err', 'Please fill in every field with a valid answer.'); return; }
      var mail = S.contactEmail ? ' You can also email <a href="mailto:' + esc(S.contactEmail) + '">' + esc(S.contactEmail) + '</a>.' : '';
      if (!S.formAccessKey) { say('err', 'This form is not connected yet, so nothing was sent.' + mail); return; }
      var data = {}; new FormData(form).forEach(function (v, k) { data[k] = v; });
      data.access_key = S.formAccessKey; data.from_name = name; data.subject = 'New inquiry from ' + data.name + ' (' + name + ')';
      btn.disabled = true; btn.textContent = 'Sending'; say('', '');
      fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok && j.success, j: j }; }); })
        .then(function (res) {
          if (!res.ok) throw new Error(res.j && res.j.message);
          form.reset(); say('ok', 'Inquiry sent. I will reply by email soon.');
        })
        .catch(function () { say('err', 'Your inquiry did not send. Check your connection and try again.' + mail); })
        .then(function () { btn.disabled = false; btn.textContent = 'Send inquiry'; });
    });
  }

  try {
    common();
    var pg = document.body.dataset.page; pg === 'contact' ? contact() : pg === 'project' ? project() : pg === 'work' ? work() : home();
  } catch (err) {
    console.error(err);
  } finally {
    reveal(document);
  }
})();
