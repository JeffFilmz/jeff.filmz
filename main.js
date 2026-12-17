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
  function parseVideo(url) {
    url = safe(url); if (!url) return null;
    var m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/);
    if (m) return { type: 'iframe', src: 'https://www.youtube-nocookie.com/embed/' + m[1] + '?autoplay=1&rel=0' };
    m = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([a-z0-9]+))?/i);
    if (m) return { type: 'iframe', src: 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1' + (m[2] ? '&h=' + m[2] : '') };
    if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url)) return { type: 'file', src: url };
    return null;
  }

  /* Shared: header, logo, footer */
  function common() {
    var h = $('#header');
    var onScroll = function () { h.classList.toggle('scrolled', window.scrollY > 40); };
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
    var btn = $('#menuBtn'), nav = $('#nav');
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open'); btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? 'Close' : 'Menu';
    });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.textContent = 'Menu'; }); });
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

    // Work grid + filters
    var grid = $('#grid'), empty = $('#empty'), filter = 'all';
    var thumbs = function (p) { return safe(p.thumbnail); };
    function card(p, i, feat) {
      var t = thumbs(p), meta = [p.subtitle, p.year].filter(Boolean).join(', ');
      return '<button type="button" class="card rv' + (feat ? ' feat' : '') + '" data-slug="' + esc(p.slug) + '" style="--d:' + ((i % 3) * 70) + 'ms">' +
        '<span class="media">' + (t ? '<img src="' + esc(t) + '" alt="" loading="lazy">' : '<span class="ph"></span>') +
        (p.category === 'video' ? '<span class="play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg></span>' : '') + '</span>' +
        '<span class="cap"><span class="t">' + esc(p.title) + '</span><span class="m">' + esc(meta) + '</span></span></button>';
    }
    function render() {
      var list = P.filter(function (p) { return filter === 'all' || p.category === filter; });
      grid.innerHTML = list.map(function (p, i) { return card(p, i, i === 0 && list.length >= 3); }).join('');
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

    // Lightbox
    var dlg = $('#lightbox'), body = $('#lbBody');
    function open(slug) {
      var p = P.filter(function (x) { return x.slug === slug; })[0]; if (!p) return;
      var media = '', isVideo = p.category === 'video' || p.videoUrl, vid = parseVideo(p.videoUrl);
      if (isVideo && vid && vid.type === 'iframe') media = '<div class="frame"><iframe src="' + esc(vid.src) + '" title="' + esc(p.title) + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div>';
      else if (isVideo && vid) media = '<div class="frame"><video src="' + esc(vid.src) + '" controls autoplay playsinline></video></div>';
      else if (isVideo) media = (thumbs(p) ? '<img class="shot" src="' + esc(thumbs(p)) + '" alt="">' : '') + '<p class="lb-note">The video for this project is coming soon.</p>';
      else media = [p.thumbnail].concat(p.gallery || []).map(safe).filter(Boolean).map(function (u) { return '<img class="shot" src="' + esc(u) + '" alt="' + esc(p.title) + '" loading="lazy">'; }).join('') || '<p class="lb-note">Photos for this project are coming soon.</p>';
      body.innerHTML = media + '<div class="lb-text"><h2>' + esc(p.title) + '</h2><p class="lb-meta">' + esc([p.subtitle, p.year].filter(Boolean).join(', ')) + '</p>' + paras(p.description) + paras(p.details) + '</div>';
      document.body.classList.add('lock'); dlg.showModal(); dlg.scrollTop = 0;
    }
    grid.addEventListener('click', function (e) { var c = e.target.closest('.card'); if (c) open(c.dataset.slug); });
    $('#lbClose').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { body.innerHTML = ''; document.body.classList.remove('lock'); });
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
    document.body.dataset.page === 'contact' ? contact() : home();
  } catch (err) {
    console.error(err);
  } finally {
    reveal(document);
  }
})();
