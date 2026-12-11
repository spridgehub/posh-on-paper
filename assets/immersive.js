/* Posh On Paper — immersive layer. Four effects, each only where its element exists, each off for
   prefers-reduced-motion (the plain page underneath always works on its own):
     particle portrait  home hero: every shot charted, as dots that form the wordmark, then fall into place on a pitch
     exploded view      match pages: the pitch pulled apart into stacked layers as you scroll
     spiral gallery     all matches: every game on a helix you drag, swipe or step through
     liquid distortion  chart cards: a short ripple when you hover a graphic */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function onScrollFrame(fn) {  // one rAF per scroll burst
    var queued = false;
    function tick() { queued = false; fn(); }
    window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(tick); } }, {passive: true});
    window.addEventListener('resize', fn);
    fn();
  }

  /* ---------------- particle portrait ---------------- */
  var host = document.getElementById('pp-hero');
  if (host && !reduce) {
    fetch(host.getAttribute('data-src')).then(function (r) { return r.json(); }).then(function (S) { portrait(host, S); })
      .catch(function () {});
  }
  function portrait(host, S) {
    var cv = host.querySelector('canvas'), ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W, H, P = [], logo = [], mouse = {x: -1e4, y: -1e4}, running = false, t0 = performance.now();
    // phones get every other shot: half the dots, same picture, kinder to the battery
    var narrow = window.innerWidth <= 900, stride = narrow ? 2 : 1, n = Math.floor(S.length / 3 / stride);
    // shot positions: [x*10, y*10, flags] — flags 1 = Posh shot, 2 = goal; x is in the shooting team's frame
    function size() {
      var r = host.getBoundingClientRect(); W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function sampleLogo(cb) {  // the wordmark: sample bright pixels of the brand avatar
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas'), k = 200; c.width = k; c.height = k;
        var x = c.getContext('2d'); x.drawImage(img, 0, 0, k, k);
        var d = x.getImageData(0, 0, k, k).data, pts = [];
        for (var yy = 0; yy < k; yy++) for (var xx = 0; xx < k; xx++) {
          var i = (yy * k + xx) * 4, r = d[i], g = d[i + 1], b = d[i + 2];
          if (r + g + b > 300) pts.push([xx / k, yy / k, b > r + 60 ? 1 : 0]);  // blue "on paper" v white "POSH"
        }
        cb(pts);
      };
      img.src = host.getAttribute('data-logo');
    }
    function build(lp) {
      // logo targets: posh shots take the blue strokes first where possible, everything else the white letters
      var blue = lp.filter(function (p) { return p[2]; }), white = lp.filter(function (p) { return !p[2]; });
      var bi = 0, wi = 0;
      for (var i = 0; i < n; i++) {
        var k3 = 3 * i * stride, x = S[k3] / 10, y = S[k3 + 1] / 10, f = S[k3 + 2], posh = f & 1, goal = f & 2;
        var pool = posh && blue.length ? blue : white, j = posh && blue.length ? (bi++ % blue.length) : (wi++ % white.length);
        var L = pool[(j * 7919) % pool.length];
        P.push({px: posh ? x : 105 - x, py: posh ? y : 68 - y, lx: L[0], ly: L[1], lb: L[2], posh: posh, goal: goal,
                x: Math.random(), y: Math.random(), vx: 0, vy: 0, seed: Math.random() * 6.28});
      }
    }
    function frame(now) {
      if (!running) return;
      var t = (now - t0) / 1000;
      // story: scatter -> wordmark (0-1.6s) -> hold -> pitch as the hero scrolls away (or after 5s, on hover leave)
      var r = host.getBoundingClientRect(), scrollP = clamp(-r.top / (r.height * .55), 0, 1);
      var timeP = clamp((t - 4.2) / 1.6, 0, 1), m = ease(Math.max(scrollP, host.classList.contains('hold') ? 0 : timeP));
      var form = ease(clamp(t / 1.6, 0, 1));
      ctx.clearRect(0, 0, W, H);
      // the pitch fades in as the dots settle onto it
      var pad = 14, pw = W - 2 * pad, ph = pw * 68 / 105; if (ph > H - 40) { ph = H - 40; pw = ph * 105 / 68; }
      var ox = (W - pw) / 2, oy = (H - ph) / 2 - 6, sx = pw / 105, sy = ph / 68;
      if (m > .02) {
        ctx.globalAlpha = .55 * m; ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1;
        ctx.strokeRect(ox, oy, pw, ph); ctx.beginPath(); ctx.moveTo(ox + pw / 2, oy); ctx.lineTo(ox + pw / 2, oy + ph); ctx.stroke();
        ctx.beginPath(); ctx.arc(ox + pw / 2, oy + ph / 2, 9.15 * sx, 0, 6.283); ctx.stroke();
        ctx.strokeRect(ox, oy + 13.85 * sy, 16.5 * sx, 40.3 * sy); ctx.strokeRect(ox + pw - 16.5 * sx, oy + 13.85 * sy, 16.5 * sx, 40.3 * sy);
        ctx.globalAlpha = 1;
      }
      var ls = Math.min(W, H) * .92, lx0 = (W - ls) / 2, ly0 = (H - ls) / 2 - 10;
      for (var i = 0; i < P.length; i++) {
        var p = P[i];
        var tx = (lx0 + p.lx * ls) * (1 - m) + (ox + p.px * sx) * m, ty = (ly0 + p.ly * ls) * (1 - m) + (oy + p.py * sy) * m;
        if (form < 1) { tx = p.x * W * (1 - form) + tx * form; ty = p.y * H * (1 - form) + ty * form; }
        // a little breathing, plus the cursor pushes dots aside
        tx += Math.sin(t * 1.3 + p.seed) * .6; ty += Math.cos(t * 1.1 + p.seed) * .6;
        var dx = p.cx - mouse.x, dy = p.cy - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 3600) { var f = (3600 - d2) / 3600 * 2.2, d = Math.sqrt(d2) || 1; p.vx += dx / d * f; p.vy += dy / d * f; }
        p.vx = (p.vx + ((tx - (p.cx || tx)) * .12)) * .78; p.vy = (p.vy + ((ty - (p.cy || ty)) * .12)) * .78;
        p.cx = (p.cx || tx) + p.vx; p.cy = (p.cy || ty) + p.vy;
        // wordmark colours (white POSH, blue "on paper") blend into team colours as the dots land on the pitch
        var a = p.lb ? [47, 123, 255, .95] : [244, 246, 250, .92];
        var b2 = p.goal ? [255, 255, 255, 1] : p.posh ? [47, 123, 255, .9] : [201, 209, 222, .55];
        ctx.fillStyle = 'rgba(' + Math.round(a[0] + (b2[0] - a[0]) * m) + ',' + Math.round(a[1] + (b2[1] - a[1]) * m) + ',' +
          Math.round(a[2] + (b2[2] - a[2]) * m) + ',' + (a[3] + (b2[3] - a[3]) * m).toFixed(2) + ')';
        var rr = (p.goal ? 1.9 : 1.15) * (narrow ? .9 : 1);
        ctx.fillRect(p.cx - rr, p.cy - rr, rr * 2, rr * 2);
      }
      host.querySelector('.pp-cap').classList.toggle('on', m > .6);
      requestAnimationFrame(frame);
    }
    var seen = false;
    // the story starts the first time the hero is on screen (on phones it sits below Season so far)
    function start() { if (!seen) { seen = true; t0 = performance.now(); } if (!running) { running = true; requestAnimationFrame(frame); } }
    function stop() { running = false; }
    window.addEventListener('resize', size);
    sampleLogo(function (lp) {
      if (!lp.length) return;
      build(lp); host.classList.add('live'); size();  // the host only takes its height once it's live
      new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); }).observe(host);
      document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    });
    host.addEventListener('mousemove', function (e) { var r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    host.addEventListener('mouseleave', function () { mouse.x = mouse.y = -1e4; });
    // touch: a finger pushes the dots aside too, without stopping the page scrolling
    host.addEventListener('touchmove', function (e) { var r = cv.getBoundingClientRect(), t = e.touches[0];
      mouse.x = t.clientX - r.left; mouse.y = t.clientY - r.top; }, {passive: true});
    host.addEventListener('touchend', function () { mouse.x = mouse.y = -1e4; }, {passive: true});
    // hovering early keeps the wordmark; the dots fall onto the pitch once you move on or scroll
    host.addEventListener('mouseenter', function () { if ((performance.now() - t0) < 4200) host.classList.add('hold'); });
    host.addEventListener('mouseleave', function () { host.classList.remove('hold'); t0 = Math.min(t0, performance.now() - 4200); });
  }

  /* ---------------- exploded view ---------------- */
  // Scroll in: the stack separates. Scroll on: if the top layer is the average positions, it rises and turns to
  // face you at full size while the rest fade, so it ends as a flat, readable map (Ian, 11 Dec 2026).
  var stage = document.getElementById('xl-stage');
  if (stage && !reduce) {
    stage.classList.add('live');
    var layersEls = stage.querySelectorAll('.xl-layer'), N = layersEls.length;
    var top = stage.querySelector('.xl-pos-top');
    if (top) stage.classList.add('has-flat');
    var caps = document.createElement('div'); caps.className = 'xl-caps'; caps.setAttribute('aria-hidden', 'true');
    var capEls = [];
    layersEls.forEach(function (el) {
      var c = document.createElement('div'); c.className = 'xl-cap';
      var fc = el.querySelector('figcaption'); c.innerHTML = fc ? fc.innerHTML : '';
      caps.appendChild(c); capEls.push(c);
    });
    var pin = stage.querySelector('.xl-pin') || stage;
    pin.appendChild(caps);
    onScrollFrame(function () {
      // the stack is pinned (sticky) while the stage scrolls past; p runs 0 -> 1 over that pinned stretch
      var r = stage.getBoundingClientRect(), vh = window.innerHeight, ph = pin.getBoundingClientRect().height;
      var p = clamp((vh * .3 - r.top) / Math.max(r.height - ph + vh * .3 - 64, 1), 0, 1);
      var sep = ease(clamp(p / .45, 0, 1));                   // 0 -> 1: layers pull apart
      var flat = top ? ease(clamp((p - .5) / .35, 0, 1)) : 0; // 0 -> 1: positions layer faces you
      if (!top && p > .55) sep = 1 - .55 * ease((p - .55) / .45);
      var gap = Math.min(120, window.innerWidth * .14), st = pin.getBoundingClientRect(), grow = window.innerWidth < 700 ? .3 : .15;
      layersEls.forEach(function (el, i) {
        var z = (i - (N - 1) / 2) * gap * sep;
        if (el === top) {
          // undo the stage's rotateX(56) rotateZ(-30) progressively, and lift it clear of the others
          el.style.transform = 'translate3d(0,' + (-z * .9 * (1 - flat)) + 'px,' + (z * (1 - flat) + 60 * flat) + 'px) rotateZ(' + (30 * flat) + 'deg) rotateX(' + (-56 * flat) + 'deg) scale(' + (1 + grow * flat) + ')';
        } else {
          el.style.transform = 'translate3d(0,' + (-z * .9) + 'px,' + z + 'px)';
          el.style.opacity = 1 - .85 * flat;
        }
      });
      stage.classList.toggle('flat', flat > .9);
      layersEls.forEach(function (el, i) {  // captions level with their layers; they bow out as the map turns
        var b = el.getBoundingClientRect();
        capEls[i].style.top = (b.top + b.height / 2 - st.top) + 'px';
        capEls[i].style.opacity = clamp(sep * 1.8 - .5, 0, 1) * (1 - flat);
      });
    });
  }

  /* ---------------- spiral gallery ---------------- */
  // A fixed-height panel the page scrolls straight past (it used to take over the page scroll, which buried the
  // filters and table under thousands of pixels: Ian, 11 Dec 2026). Turn it by dragging / swiping, the arrow
  // buttons, the slider, or the arrow keys once it has focus.
  var sp = document.getElementById('spiral');
  if (sp && !reduce) {
    var tiles = sp.querySelectorAll('.sp-tile'), T = tiles.length, track = sp.querySelector('.sp-track');
    var scene = sp.querySelector('.sp-scene'), slider = sp.querySelector('.sp-range'), label = sp.querySelector('.sp-now');
    sp.classList.add('live');
    var narrowS = window.innerWidth < 700;
    var STEP = 360 / (narrowS ? 8 : 14), RISE = narrowS ? 46 : 34;  // games per turn: 14, or 8 on phones
    tiles.forEach(function (el, i) { el.style.setProperty('--a', (i * STEP) + 'deg'); el.style.setProperty('--y', (i * RISE) + 'px'); });
    var k = 0, goal = 0, anim = null, lastFront = -1;
    if (slider) { slider.max = T - 1; slider.value = 0; }
    function draw() {
      track.style.transform = 'translateY(' + (-k * RISE) + 'px) rotateY(' + (-k * STEP) + 'deg)';
      var front = Math.round(k), far = narrowS ? 5 : 9;
      tiles.forEach(function (el, i) {
        var d = Math.abs(i - k);
        el.style.opacity = d > far ? 0 : clamp(1.1 - d / far, .08, 1);
        el.style.pointerEvents = d > 2.5 ? 'none' : '';
        el.tabIndex = i === front ? 0 : -1;
      });
      if (front !== lastFront) {
        if (tiles[lastFront]) tiles[lastFront].classList.remove('front');
        tiles[front].classList.add('front'); lastFront = front;
        if (label) label.textContent = tiles[front].getAttribute('data-l');
        if (slider && document.activeElement !== slider) slider.value = front;
      }
    }
    function go(target) {
      goal = clamp(target, 0, T - 1);
      if (anim) return;
      (function step() {
        k += (goal - k) * .16;
        if (Math.abs(goal - k) < .002) k = goal;
        draw();
        anim = k === goal ? null : requestAnimationFrame(step);
      })();
    }
    // drag / swipe: horizontal movement turns the spiral; a drag never counts as a tap on a tile
    var startX = null, startK = 0, moved = false;
    scene.addEventListener('pointerdown', function (e) { startX = e.clientX; startK = goal; moved = false; });
    window.addEventListener('pointermove', function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 6) moved = true;
      if (moved) go(startK - dx / (narrowS ? 60 : 90));
    });
    window.addEventListener('pointerup', function () {
      if (startX !== null && moved) go(Math.round(goal));
      startX = null;
    });
    scene.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    sp.querySelectorAll('[data-sp]').forEach(function (b) {
      b.addEventListener('click', function () { go(Math.round(goal) + (+b.getAttribute('data-sp'))); });
    });
    if (slider) slider.addEventListener('input', function () { go(+slider.value); });
    sp.addEventListener('keydown', function (e) {
      if (e.target === slider) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); go(Math.round(goal) + 1); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); go(Math.round(goal) - 1); }
    });
    draw();
  }

  /* ---------------- liquid distortion ---------------- */
  if (fine && !reduce) {
    var NS = 'http://www.w3.org/2000/svg';
    var defs = document.createElementNS(NS, 'svg');
    defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.setAttribute('aria-hidden', 'true');
    defs.style.position = 'absolute';
    defs.innerHTML = '<filter id="liquid" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".012 .024" numOctaves="2" seed="3" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>';
    document.body.appendChild(defs);
    var disp = defs.querySelector('feDisplacementMap'), turb = defs.querySelector('feTurbulence'), anim = null;
    document.querySelectorAll('.chart-card img, .gallery img').forEach(function (img) {
      img.parentNode.addEventListener('mouseenter', function () {
        if (anim) cancelAnimationFrame(anim);
        document.querySelectorAll('img.liquid').forEach(function (o) { o.classList.remove('liquid'); });
        img.classList.add('liquid');
        var s = performance.now();
        (function step(now) {
          var k = clamp((now - s) / 900, 0, 1);
          disp.setAttribute('scale', (34 * Math.sin(k * Math.PI) * (1 - k * .35)).toFixed(2));
          turb.setAttribute('baseFrequency', (.012 + .01 * k).toFixed(4) + ' ' + (.024 - .01 * k).toFixed(4));
          if (k < 1) anim = requestAnimationFrame(step); else img.classList.remove('liquid');
        })(s);
      });
    });
  }
})();
