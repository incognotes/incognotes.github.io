// IncogNotes home page: the phone story, the feature cards and the motion levels. (Themes and the
// lamp are in theme.js, shared with the other pages.)
(() => {
  'use strict';

  // The one place the tester link lives. Swap it for the Google Group or Play opt-in link later.
  const TESTER_URL = 'mailto:incognotes.support@gmail.com?subject=IncogNotes%20tester';
  document.querySelectorAll('[data-tester]').forEach(a => { a.href = TESTER_URL; });

  const html = document.documentElement;

  /* ---------- Motion level (BRIEF: Performance) ---------- */
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const conn = navigator.connection;
  // Lite: 2 GB of memory or less, or Data Saver; probe() below also switches to it if frames drop. Core counts
  // aren't used: iPhones and Brave report made-up ones for privacy, and Brave makes up its memory figure too.
  const mem = navigator.deviceMemory;
  let lite = !!(mem && mem <= 2 && !navigator.brave) || !!(conn && conn.saveData);
  const level = () => reduceMQ.matches ? 'reduced' : lite ? 'lite' : 'full';
  html.dataset.motion = level();

  // Small screens: refit only when the width changes, not when the address bar hides (no jumps).
  let lastW = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth !== lastW || innerWidth >= 1024) { lastW = innerWidth; window.fitPhone(); }
  });

  /* ---------- Feature loops: run only while on screen ---------- */
  const featIO = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('in', e.isIntersecting)));
  document.querySelectorAll('.feat').forEach(f => featIO.observe(f));

  /* ---------- Sketch card: a small pad with the app's three tools ---------- */
  (() => {
    const box = document.querySelector('.a-sketch'), pad = box.querySelector('canvas'), b = pad.getContext('2d');
    let tool = 'pen', last = null, kit = null;
    const size = () => {
      const r = devicePixelRatio || 1;
      pad.width = pad.clientWidth * r; pad.height = pad.clientHeight * r; b.setTransform(r, 0, 0, r, 0, 0);
    };
    size();
    let w0 = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== w0) { w0 = innerWidth; size(); } }); // a new size starts a clean pad
    const at = e => { const r = pad.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    // Every tool draws straight onto the one pad, a piece per move (Safari mishandled a second layer).
    // The highlighter blends with "darken" ("lighten" on a dark pad): where strokes overlap they stay one
    // even colour, and ink under it stays readable. [width, colour, blend]
    const kitFor = () => {
      const dark = document.documentElement.dataset.theme === 'dark';
      return tool === 'er' ? [22, '#000', 'destination-out']
        : tool === 'hl' ? [16, dark ? '#6B5A1E' : '#FFE38A', dark ? 'lighten' : 'darken']
        : [2.6, getComputedStyle(pad).color, 'source-over'];
    };
    const draw = p => {
      const [w, colour, blend] = kit;
      b.globalCompositeOperation = blend; b.lineCap = b.lineJoin = 'round'; b.lineWidth = w; b.strokeStyle = b.fillStyle = colour;
      b.beginPath();
      // A tap is a dot: Safari draws nothing for a line of no length.
      if (last) { b.moveTo(...last); b.lineTo(...p); b.stroke(); } else { b.arc(...p, w / 2, 0, 7); b.fill(); }
      last = p;
    };
    pad.addEventListener('pointerdown', e => {
      kit = kitFor(); last = null;
      box.classList.add('inked'); // not "drawn": that class hides the phone's maths
      try { pad.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
      draw(at(e));
    });
    pad.addEventListener('pointermove', e => { if (kit) draw(at(e)); });
    const end = () => { kit = null; };
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);
    box.querySelector('.sk-bar').addEventListener('click', e => {
      const t = e.target.closest('[data-tool]');
      if (t) {
        tool = t.dataset.tool;
        box.querySelectorAll('[data-tool]').forEach(x => x.setAttribute('aria-pressed', String(x === t)));
      } else if (e.target.closest('[data-clear]')) {
        b.clearRect(0, 0, pad.width, pad.height);
        box.classList.remove('inked');
      }
    });
  })();

  /* ---------- Maths card: a small copy of the app's maths (InlineMath.kt) ---------- */
  // Text between $ signs is drawn: a/b is a fraction, ^ raises and _ lowers the next number or word
  // (or a {group}), and \alpha and friends are symbols. The app understands more than this.
  (() => {
    const input = document.getElementById('math-in'), out = document.querySelector('.math-out');
    const SYM = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', theta: 'θ', lambda: 'λ', mu: 'μ', pi: 'π',
      sigma: 'σ', omega: 'ω', Omega: 'Ω', times: '×', cdot: '·', pm: '±', to: '→', le: '≤', ge: '≥', ne: '≠', approx: '≈', infty: '∞' };
    const SCRIPT = '\\{[^{}]+\\}|[+-]?(?:[0-9.]+|[A-Za-zΑ-Ωα-ω]+)'; // digits or letters, not both: H_2O is H₂O
    const TERM = `[A-Za-z0-9.Α-Ωα-ω]+(?:[\\^_](?:${SCRIPT}))?`;    // so GM/R^2 has R² below the line
    const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const scripts = t => t.replace(new RegExp(`([\\^_])(${SCRIPT})`, 'g'),
      (m, k, x) => { const tag = k === '^' ? 'sup' : 'sub'; return `<${tag}>${x.replace(/^\{|\}$/g, '')}</${tag}>`; });
    const maths = t => scripts(t.replace(/\\([A-Za-z]+)/g, (m, w) => SYM[w] || m)
      .replace(new RegExp(`(${TERM})/(${TERM})`, 'g'), (m, a, z) => `<span class="frac"><span>${scripts(a)}</span><span>${scripts(z)}</span></span>`));
    // Escaped first, so whatever is typed can only ever show as text.
    const show = () => { out.innerHTML = esc(input.value).replace(/\$([^$\n]+)\$/g, (m, x) => maths(x)); };
    input.addEventListener('input', show);
    document.querySelector('.math-eg').addEventListener('click', e => {
      const eg = e.target.closest('button');
      if (eg) { input.value = eg.textContent; show(); }
    });
    show();
  })();

  /* ---------- PDF maker: the app's PDF Export switches, laid out as PdfExporter.kt lays out a PDF ---------- */
  (() => {
    const box = document.querySelector('.pdfm'), on = k => box.querySelector(`[data-part="${k}"]`).checked;
    // A switched-off part leaves no gap, so it's hidden, not just emptied.
    const put = (sel, text) => { const el = box.querySelector(sel); el.textContent = text; el.hidden = !text; };
    // "IncogNotes - Page 2", or the half of it that is on, or nothing.
    const foot = n => [on('app') && 'IncogNotes', on('num') && 'Page ' + n].filter(Boolean).join(' - ');
    const draw = () => {
      const when = [on('date') && 'Dec 07, 2026', on('time') && '06:26 PM'].filter(Boolean).join(' - ');
      put('.p-title', on('title') ? 'Trip to Goa' : '');
      put('.p-meta', when && 'Updated: ' + when);
      box.querySelector('.p-head').hidden = !on('title') && !when;
      put('.p-label', on('pdf') ? 'Attached: tickets.pdf (Page 1/1)' : '');
      put('.f1', foot(1));
      put('.f2', foot(2));
      box.querySelector('.strip').hidden = !on('pdf') && !foot(2);
      box.querySelector('.p-file span').textContent = (on('title') ? 'Trip to Goa' : 'Untitled Note') + '.pdf';
      box.classList.toggle('hi', on('hi'));
    };
    box.addEventListener('change', draw);
    draw();
  })();

  /* ---------- Study Sheet card: each tick moves the progress chip; all ticked turns it green ---------- */
  (() => {
    const boxes = [...document.querySelectorAll('.sh-list input')], chip = document.querySelector('.st-prog');
    const count = () => {
      const n = boxes.filter(b => b.checked).length;
      chip.querySelector('output').textContent = n + '/' + boxes.length;
      chip.classList.toggle('all', n === boxes.length);
    };
    boxes.forEach(b => b.addEventListener('change', count));
    // A flag cycles as in the app (ChecklistBlockWidget.kt): none, high, medium, low, none. Its words are the app's.
    const NEXT = { '': 'high', high: 'medium', medium: 'low', low: '' };
    const SAY = { '': 'No priority set - tap to set', high: 'High priority - tap to change',
      medium: 'Medium priority - tap to change', low: 'Low priority - tap to change' };
    document.querySelector('.sh-list').addEventListener('click', e => {
      const f = e.target.closest('.prio');
      if (f) { f.dataset.p = NEXT[f.dataset.p]; f.setAttribute('aria-label', SAY[f.dataset.p]); }
    });
  })();

  /* ---------- Expenses card: a currency per amount and a total per currency, as in the app ---------- */
  (() => {
    const form = document.querySelector('.mo-add'), list = document.querySelector('.mo-list'), tot = document.querySelector('.mo-tot');
    const rows = [['Train to Goa', 1450, '₹'], ['Hostel, 2 nights', 30, '$']];
    const fmt = (n, c) => c + ' ' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
    const show = () => {
      // textContent, not HTML: whatever is typed only ever shows as text.
      list.replaceChildren(...rows.slice(-4).map(([what, n, c]) => {
        const li = document.createElement('li'), b = document.createElement('b');
        b.textContent = fmt(n, c); li.append(what, b); return li;
      }));
      const sums = {};
      rows.forEach(([, n, c]) => { sums[c] = (sums[c] || 0) + n; });
      tot.textContent = 'Total: ' + Object.entries(sums).map(([c, n]) => fmt(n, c)).join('  ·  ');
    };
    form.addEventListener('submit', e => {
      e.preventDefault();
      const n = parseFloat(form.amt.value);
      if (n > 0) { rows.push([form.what.value.trim() || 'Item', n, form.cur.value]); form.reset(); show(); }
    });
    show();
  })();

  // Laptops often have no email app, so "Become a tester" does nothing there: the address can be copied.
  document.querySelectorAll('[data-copy]').forEach(btn => btn.addEventListener('click', () =>
    navigator.clipboard.writeText(btn.dataset.copy).then(() => {
      btn.textContent = 'Copied';
      setTimeout(() => { btn.textContent = 'Copy'; }, 2000);
    })));

  /* ---------- Lights off: the lamp's light shows the words ---------- */
  // A mouse moves the light. Otherwise (phones) it drifts by itself, only while the strip is on screen.
  // Reduced motion and lite: everything lit, nothing moving.
  (() => {
    const room = document.querySelector('.dark-room'), dim = room.querySelector('.dr-in'), lit = dim.cloneNode(true);
    lit.classList.add('lit'); lit.setAttribute('aria-hidden', 'true'); dim.append(lit);
    if (reduceMQ.matches || lite) { room.classList.add('on'); return; }
    // With a mouse the light is off until you point at the words; touch screens get a light that drifts.
    const touch = matchMedia('(hover: none)').matches;
    let mouse = false, seen = false, running = false, t = 0, hold = 0;
    const put = (x, y) => { // x, y: inside the room; the lit copy needs them inside itself
      const r = room.getBoundingClientRect(), d = dim.getBoundingClientRect();
      room.style.setProperty('--gx', x + 'px'); room.style.setProperty('--gy', y + 'px');
      lit.style.setProperty('--x', x - (d.left - r.left) + 'px'); lit.style.setProperty('--y', y - (d.top - r.top) + 'px');
    };
    room.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      mouse = true; const r = room.getBoundingClientRect(); put(e.clientX - r.left, e.clientY - r.top);
    });
    room.addEventListener('pointerleave', () => { mouse = false; if (!touch) put(-999, -999); });
    // A finger on a phone: the light jumps to where you touch, stays a moment, then drifts on.
    room.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return;
      const r = room.getBoundingClientRect(); put(e.clientX - r.left, e.clientY - r.top); hold = performance.now() + 2500;
    });
    const drift = () => {
      if (!seen) { running = false; return; }
      if (!mouse && performance.now() > hold) { t += .006; put(room.clientWidth * (.5 + .4 * Math.sin(t)), room.clientHeight * (.5 + .3 * Math.sin(t * 1.7))); }
      requestAnimationFrame(drift);
    };
    new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen && !running && touch) { running = true; requestAnimationFrame(drift); }
    }).observe(room);
  })();

  /* ---------- Everyday cards: a locked cover, then a wallet of cards; a tapped card is pulled up and opens in place ---------- */
  (() => {
    const stack = document.querySelector('.wstack'), cards = [...stack.querySelectorAll('.wcard')];
    stack.querySelector('.wcover').addEventListener('click', () => stack.classList.remove('shut'));
    const LIFT = 46; // how far a card is pulled up out of the wallet before it settles
    stack.addEventListener('click', e => {
      const head = e.target.closest('.wc-head');
      if (!head) return;
      const card = head.parentElement, opening = !card.classList.contains('open'), at = cards.indexOf(card), calm = reduceMQ.matches || lite;
      const before = cards.map(c => c.getBoundingClientRect());
      cards.forEach(c => { c.classList.remove('open'); c.lastElementChild.inert = true; c.firstElementChild.setAttribute('aria-expanded', 'false'); });
      if (opening) { card.classList.add('open'); card.lastElementChild.inert = false; head.setAttribute('aria-expanded', 'true'); }
      // FLIP: each card glides from where it was to where it is now. Opening, the card and the ones above it rise
      // first (pulled up out of the wallet), then everything settles; the ones below wait, then slide down.
      if (!calm) cards.forEach((c, i) => {
        const now = c.getBoundingClientRect(), dy = before[i].top - now.top, up = opening && i <= at ? LIFT : 0;
        if (!dy && !up && before[i].height === now.height) return;
        c.animate([
          { transform: `translateY(${dy}px)`, height: before[i].height + 'px' },
          { transform: `translateY(${dy - up}px)`, height: before[i].height + 'px', offset: .35 },
          { transform: 'none', height: now.height + 'px' }
        ], { duration: 650, easing: 'cubic-bezier(.3, .8, .3, 1)' });
      });
      // Then bring the open card fully onto the screen.
      if (opening) setTimeout(() => card.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest' }), calm ? 0 : 650);
    });
    // Trash: the notes drop into the bin, then it goes grey and says so. Tap again to fill it back up.
    const bin = document.querySelector('[data-bin]');
    bin.addEventListener('click', () => {
      const empty = bin.parentElement.classList.toggle('empty');
      bin.nextElementSibling.textContent = empty ? 'Trash emptied' : '';
    });
  })();

  /* ---------- The comparison table: each IncogNotes answer shows as password dots until you point at it (or tap it) ---------- */
  (() => {
    const vs = document.querySelector('.vs');
    if (reduceMQ.matches) return; // shown plainly
    const cells = [...vs.querySelectorAll('tbody td:last-child')], hint = document.createElement('p'), GLYPHS = '•*#%&@$?';
    const say = () => {
      const n = cells.filter(c => c.classList.contains('vs-on')).length;
      hint.textContent = n === cells.length ? `All ${n} revealed.`
        : `${matchMedia('(hover: hover)').matches ? 'Point at' : 'Tap'} each hidden answer to see it. ${n} of ${cells.length}.`;
    };
    // Decrypting: random characters settle into the answer, left to right, then the real text takes over.
    const show = c => {
      if (c.classList.contains('vs-on')) return;
      c.classList.add('vs-on'); say();
      const mask = c.querySelector('.vs-mask'), text = c.querySelector('.vs-real').textContent, STEPS = 18;
      let f = 0;
      const step = () => {
        const done = Math.floor(text.length * f / STEPS);
        mask.textContent = text.slice(0, done) + [...text.slice(done)].map(ch => ch === ' ' ? ' ' : GLYPHS[Math.random() * GLYPHS.length | 0]).join('');
        if (++f <= STEPS) setTimeout(step, 45); else { mask.remove(); c.classList.add('vs-done'); }
      };
      step();
    };
    cells.forEach(c => {
      // The real words stay in the page (screen readers read them); the dots only sit on top.
      const real = document.createElement('span'), mask = document.createElement('span');
      real.className = 'vs-real'; real.append(...c.childNodes);
      mask.className = 'vs-mask'; mask.setAttribute('aria-hidden', 'true'); mask.textContent = '•'.repeat(Math.min(real.textContent.length, 22));
      c.append(real, mask);
      c.tabIndex = 0;
      ['pointerenter', 'focus', 'click'].forEach(t => c.addEventListener(t, () => show(c)));
    });
    hint.className = 'vs-hint';
    vs.after(hint);
    vs.classList.add('armed');
    say();
  })();
  const device = document.getElementById('device');

  /* ---------- The phone story ---------- */
  const story = document.querySelector('.story');
  if (!window.gsap || !window.ScrollTrigger) {
    // Animation library missing: show the captions as plain text instead of a player.
    html.classList.remove('js', 'intro');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Folders and chips: the chips change places, and visitors can drag them ---------- */
  // As in the app (ChipRow.kt): the carried chip is a little larger and on top, the others glide to
  // their new places, and All Notes never moves.
  (() => {
    const card = document.querySelector('.a-chips'), row = card.querySelector('.crow');
    const movable = () => [...row.querySelectorAll('.mv')];
    const glide = level() === 'reduced' ? 0 : .35;
    let held = null, ox = 0, oy = 0, touched = false, seen = false;

    // Puts the chips in a new order, then slides each from where it was (FLIP).
    function reorder(order) {
      const was = new Map(order.map(el => [el, el.getBoundingClientRect()]));
      order.forEach(el => row.append(el));
      order.forEach(el => {
        const a = was.get(el), b = el.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
        if (!dx && !dy) return;
        if (el === held) gsap.set(el, { x: '+=' + dx, y: '+=' + dy }); // stays under the finger
        else gsap.fromTo(el, { x: '+=' + dx, y: '+=' + dy }, { x: 0, y: 0, duration: glide, ease: 'power2.out', overwrite: 'auto' });
      });
    }
    const lift = (el, up) => { el.classList.toggle('up', up); gsap.to(el, { scale: up ? 1.06 : 1, duration: .15 }); };

    // Left alone and on screen, one chip moves every few seconds. Not in lite or reduced motion.
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(card);
    if (level() === 'full') setInterval(() => {
      if (touched || !seen) return;
      const els = movable(), el = els[Math.floor(Math.random() * els.length)], order = els.filter(c => c !== el);
      order.splice((els.indexOf(el) + 1 + Math.floor(Math.random() * (els.length - 1))) % els.length, 0, el);
      lift(el, true);
      reorder(order);
      setTimeout(() => lift(el, false), 450);
    }, 2600);

    row.addEventListener('pointerdown', e => {
      const el = e.target.closest('.mv');
      if (!el) return;
      touched = true; held = el;
      const r = el.getBoundingClientRect();
      ox = e.clientX - r.left; oy = e.clientY - r.top;
      lift(el, true);
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
    });
    row.addEventListener('pointermove', e => {
      if (!held) return;
      const r = held.getBoundingClientRect();
      gsap.set(held, { x: gsap.getProperty(held, 'x') + e.clientX - ox - r.left, y: gsap.getProperty(held, 'y') + e.clientY - oy - r.top });
      const els = movable(), over = els.find(c => {
        if (c === held) return false;
        const b = c.getBoundingClientRect();
        return e.clientX > b.left && e.clientX < b.right && e.clientY > b.top && e.clientY < b.bottom;
      });
      if (!over) return;
      const order = els.filter(c => c !== held);
      order.splice(els.indexOf(over), 0, held);
      reorder(order);
    });
    const drop = () => {
      if (!held) return;
      const el = held;
      held = null;
      gsap.to(el, { x: 0, y: 0, duration: glide || .01, ease: 'power2.out', onComplete: () => lift(el, false) });
    };
    row.addEventListener('pointerup', drop);
    row.addEventListener('pointercancel', drop);
  })();

  const screen = document.getElementById('screen');
  const $ = s => screen.querySelector(s);
  const $$ = s => [...screen.querySelectorAll(s)];
  const typed = $$('[data-t]');
  const flyPhoto = device.querySelector('.fly-photo');
  const flyPdf = device.querySelector('.fly-pdf');
  const header = document.querySelector('.top');
  // Player scene k plays S[k] to S[k + 1]. When pinned, caption k is centred at time k (one screen of scroll each).
  const S = [0, 1.42, 2.42, 3.42, 4.42, 5.42, 6.42, 7.42, 8];
  const inr = v => '₹' + Math.round(v).toLocaleString('en-IN');

  function buildStory(withFlyers, wide) {
    typed.forEach(el => { el.textContent = ''; });
    const tl = gsap.timeline({ paused: true, defaults: { duration: .1, ease: 'power2.out' } });
    // Text typing and counters write textContent from a tweened number, so scrubbing back works too.
    const type = (el, at, dur) => {
      const text = el.dataset.t, o = { n: 0 };
      tl.to(o, { n: text.length, duration: dur, ease: 'none', onUpdate: () => { el.textContent = text.slice(0, Math.round(o.n)); } }, at);
      return at + dur;
    };
    const tap = (el, at) => tl.to(el, { opacity: 1, duration: .03, yoyo: true, repeat: 1 }, at);
    const draw = (el, at, dur) => tl.to(el, { strokeDashoffset: 0, duration: dur, ease: 'none' }, at);

    const home = $('.home'), editor = $('.editor'), sheet = $('.sheet'), scrim = $('.scrim');
    const newCard = $('.card-new'), rest = $('.col-rest'), doc = $('.doc'), kbw = $('.kbw');
    const [photo, pdf, check, ex, sk] = ['.blk-photo', '.blk-pdf', '.blk-check', '.blk-ex', '.blk-sk'].map($);
    const carets = { ttl: $('.c-ttl'), t1: $('.c-t1'), m1: $('.c-m1'), m2: $('.c-m2') };
    const strokes = $$('.pen path, .sk-c path');
    gsap.set(newCard, { opacity: 0 });
    gsap.set(rest, { y: -128 });
    gsap.set(sheet, { yPercent: 105, autoAlpha: 1 });
    gsap.set(editor, { autoAlpha: 0, y: 40, scale: .97 });
    gsap.set(kbw, { yPercent: 102 });
    gsap.set($$('.drawn'), { opacity: 0, scale: .85, transformOrigin: '0 50%' });
    gsap.set([photo, pdf], { autoAlpha: 0, scale: .92 });
    gsap.set([check, ex, sk], { autoAlpha: 0, y: 14 });
    gsap.set(strokes, { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap.set($$('.press, .fc .on, .pin-on, .green, .pins i, .locked, .sk-label'), { opacity: 0 });

    /* 0 · Home: + opens the new-note sheet, Study Sheet opens the editor */
    tl.to($('.fab'), { scale: .88, duration: .04, yoyo: true, repeat: 1 }, .05)
      .to(scrim, { autoAlpha: 1, duration: .08 }, .12)
      .to(sheet, { yPercent: 0, duration: .12, ease: 'power3.out' }, .12);
    tap($('.opt-study .press'), .26);
    tl.to(editor, { autoAlpha: 1, y: 0, scale: 1, duration: .12 }, .32)
      .to([sheet, scrim], { autoAlpha: 0, duration: .04 }, .4)
      .to(home, { autoAlpha: 0, duration: .04 }, .4);

    /* 1 · Typing, with the format bar lighting what's used */
    tl.to(kbw, { yPercent: 0, duration: .1, ease: 'power3.out' }, .44)
      .set(carets.ttl, { autoAlpha: 1 }, .47)
      .set($('.ph'), { display: 'none' }, .5);
    type($('.ttl [data-t]'), .5, .26);
    tl.set(carets.ttl, { autoAlpha: 0 }, .8).set(carets.t1, { autoAlpha: 1 }, .8);
    const [sB, s1, sI, s2, sH] = $$('.t1 [data-t]');
    const fc = n => $('.fc-' + n + ' .on');
    let t = .82;
    tl.to(fc('b'), { opacity: 1, duration: .02 }, t); t = type(sB, t, .07); tl.to(fc('b'), { opacity: 0, duration: .02 }, t);
    t = type(s1, t + .01, .17);
    tl.to(fc('i'), { opacity: 1, duration: .02 }, t); t = type(sI, t, .11); tl.to(fc('i'), { opacity: 0, duration: .02 }, t);
    t = type(s2, t, .01);
    tl.to(fc('hl'), { opacity: 1, duration: .02 }, t); t = type(sH, t, .1); tl.to(fc('hl'), { opacity: 0, duration: .02 }, t);
    tl.to($('.pin-on'), { opacity: 1, duration: .04 }, 1.33);

    /* 2 · Maths: typed raw, then drawn */
    const [raw1, raw2] = $$('.raw'), [d1, d2] = $$('.drawn');
    tl.set(carets.t1, { autoAlpha: 0 }, 1.45).set(carets.m1, { autoAlpha: 1 }, 1.45);
    type(raw1, 1.47, .3);
    tl.to(raw1, { autoAlpha: 0, duration: .05 }, 1.82).to(d1, { opacity: 1, scale: 1, duration: .1 }, 1.83);
    tl.set(carets.m1, { autoAlpha: 0 }, 1.96).set(carets.m2, { autoAlpha: 1 }, 1.96);
    type($('.m2 > [data-t]'), 1.97, .1);
    type(raw2, 2.08, .12);
    tl.to(raw2, { autoAlpha: 0, duration: .05 }, 2.23).to(d2, { opacity: 1, scale: 1, duration: .08 }, 2.24);

    /* 3 · A photo and a PDF fly in; pen marks on the PDF */
    tl.set(carets.m2, { autoAlpha: 0 }, 2.45)
      .to(kbw, { yPercent: 102, duration: .08, ease: 'power2.in' }, 2.45)
      .to(doc, { y: -(photo.offsetTop - 110), duration: .12 }, 2.5);
    if (withFlyers) {
      // From the left, beside the centred phone, on wide screens (scene 3's caption is on the right);
      // otherwise in from the right edge.
      // Only wide screens have room for the PDF to wait beside the phone to be dragged.
      const from = wide ? -(device.offsetWidth / 2 + 190) : device.offsetWidth / 2 + 260;
      gsap.set([flyPhoto, flyPdf], { x: from, y: 0, scale: 1, autoAlpha: 0 });
      tl.to(flyPhoto, { autoAlpha: 1, duration: .04 }, 2.5)
        .to(flyPhoto, { x: 0, y: -40, scale: .5, duration: .16, ease: 'power2.inOut' }, 2.54)
        .to(flyPhoto, { autoAlpha: 0, duration: .04 }, 2.67)
        .to(flyPdf, { autoAlpha: 1, duration: .04 }, wide ? 2.58 : 2.92)
        .to(flyPdf, { x: 0, y: 10, scale: .5, duration: .14, ease: 'power2.inOut' }, 2.96)
        .to(flyPdf, { autoAlpha: 0, duration: .04 }, 3.07);
    }
    tl.to(photo, { autoAlpha: 1, scale: 1, duration: .08 }, 2.66)
      .to(pdf, { autoAlpha: 1, scale: 1, duration: .08 }, 3.06);
    draw($('.pen1'), 3.15, .1); draw($('.pen2'), 3.26, .07);

    /* 4 · Checklist: a flag, two ticks, the progress chip 3/5 to 5/5 and green */
    const chipsV = $('.schips-v'), chips = $('.schips'), prog = $('.prog');
    tl.to(doc, { y: -(chipsV.offsetTop - 4), duration: .1 }, 3.45)
      .to(check, { autoAlpha: 1, y: 0, duration: .08 }, 3.5)
      .to($('.sc-prog'), { opacity: 1, duration: .06 }, 3.52)
      // The chip row scrolls sideways in the app too when four chips don't fit.
      .to(chips, { x: -Math.max(0, chips.scrollWidth - (chipsV.clientWidth - 32)), duration: .1 }, 3.56);
    const hi = $('.ci4 .f-high');
    gsap.set(hi, { opacity: 0, scale: .3 });
    prog.textContent = '3/5';
    tl.to(hi, { opacity: 1, scale: 1, duration: .06, ease: 'back.out(3)' }, 3.68).to($('.ci4 .f-none'), { opacity: 0, duration: .03 }, 3.68);
    [['.ci4', 3.82, 4], ['.ci5', 4.0, 5]].forEach(([sel, at, n]) => {
      const row = $(sel), fill = row.querySelector('.fill'), txt = row.querySelector('.ci-t');
      gsap.set(fill, { opacity: 0 });
      gsap.set(fill.firstElementChild, { scale: 0 });
      gsap.set(txt, { '--x': 0 });
      tl.to(fill, { opacity: 1, duration: .04 }, at)
        .to(fill.firstElementChild, { scale: 1, duration: .05, ease: 'back.out(2)' }, at + .01)
        .to(txt, { '--x': 1, opacity: .5, duration: .06 }, at + .03);
      const c = { n: n - 1 };
      tl.to(c, { n, duration: .01, ease: 'none', onUpdate: () => { prog.textContent = Math.round(c.n) + '/5'; } }, at + .02);
    });
    tl.to($('.green'), { opacity: 1, duration: .06 }, 4.12);

    /* 5 · Expenses: rows slide in, totals count up in two currencies, November folds away */
    const exKids = [...ex.children];
    const decLines = exKids.slice(1, 7), nov = $('.ex-nov');
    gsap.set(decLines, { autoAlpha: 0, x: 24 });
    const money = [[$('.t-dec'), 0, 1260], [$('.t-today'), 0, 1060], [$('.t-all'), 1850, 3110]].map(([el, from, to]) => {
      const o = { r: from, d: 0 }, show = () => { el.textContent = inr(o.r) + (o.d >= 1 ? ' + $' + Math.round(o.d) : ''); };
      show();
      return { o, to, show };
    });
    tl.to(doc, { y: -(ex.offsetTop - 70), duration: .1 }, 4.45)
      .to(ex, { autoAlpha: 1, y: 0, duration: .06 }, 4.5)
      .to(decLines, { autoAlpha: 1, x: 0, duration: .06, stagger: .05 }, 4.56);
    money.forEach(m => {
      tl.to(m.o, { r: m.to, duration: .3, ease: 'none', onUpdate: m.show }, 4.6)
        .to(m.o, { d: 12, duration: .05, ease: 'none', onUpdate: m.show }, 4.71);
    });
    tl.to(nov, { scaleY: 0, autoAlpha: 0, duration: .1, ease: 'power2.inOut' }, 5.08)
      .to($('.nov-ic'), { rotation: 0, duration: .1 }, 5.08)
      .to([$('.ex-tot'), sk], { y: -nov.offsetHeight, duration: .1, ease: 'power2.inOut' }, 5.08);

    /* 6 · Sketch: pen, then highlighter, then the eraser cuts a stroke */
    const tools = ['.tool-pen', '.tool-hl', '.tool-er'].map(s => $(s + ' .press'));
    const eraser = $('.eraser');
    gsap.set(eraser, { x: 177, y: 27, opacity: 0 });
    tl.to(doc, { y: -(sk.offsetTop - nov.offsetHeight + 102 - 319), duration: .1 }, 5.45)
      .to(sk, { autoAlpha: 1, y: -nov.offsetHeight, duration: .06 }, 5.5)
      .to(tools[0], { opacity: 1, duration: .03 }, 5.52);
    draw($('.sk1'), 5.56, .14); draw($('.sk2'), 5.71, .07); draw($('.sk3'), 5.79, .04); draw($('.sk4'), 5.84, .05);
    tl.to($('.sk-label'), { opacity: 1, duration: .04 }, 5.86)
      .to(tools[0], { opacity: 0, duration: .02 }, 5.9).to(tools[1], { opacity: 1, duration: .02 }, 5.9);
    draw($('.sk-hl'), 5.93, .1);
    tl.to(tools[1], { opacity: 0, duration: .02 }, 6.05).to(tools[2], { opacity: 1, duration: .02 }, 6.05)
      .to(eraser, { opacity: 1, duration: .03 }, 6.08)
      .to(eraser, { x: 287, duration: .2, ease: 'none' }, 6.1);
    draw($('.er-trail'), 6.1, .2);
    tl.to(eraser, { opacity: 0, duration: .03 }, 6.31);

    /* 7 · Lock: back to the list, a PIN for this note, the padlock snaps shut */
    const lockpad = $('.lockpad'), shackle = $('.shackle');
    gsap.set(lockpad, { autoAlpha: 0, y: 30 });
    gsap.set(shackle, { y: -9 });
    tl.set(newCard, { opacity: 1 }, 6.44).set(rest, { y: 0 }, 6.44)
      .to(home, { autoAlpha: 1, duration: .08 }, 6.45)
      .to(editor, { autoAlpha: 0, scale: .97, duration: .08 }, 6.45)
      .to(newCard, { scale: .96, duration: .04, yoyo: true, repeat: 1 }, 6.57)
      .to(lockpad, { autoAlpha: 1, y: 0, duration: .08 }, 6.66);
    const keyPress = $$('.keys .press'), dots = $$('.pins i');
    [1, 4, 7, 9, 0, 3].forEach((k, i) => { const at = 6.78 + i * .045; tap(keyPress[k], at); tl.to(dots[i], { opacity: 1, duration: .02 }, at + .01); });
    tl.to(shackle, { y: 0, duration: .07, ease: 'back.out(3)' }, 7.06)
      .to(lockpad, { autoAlpha: 0, duration: .07 }, 7.18)
      .to($('.open-v > :first-child'), { opacity: 0, duration: .05 }, 7.24)
      .to($('.locked'), { opacity: 1, duration: .05 }, 7.26);

    /* 8 · Offline: data tries to leave and stops at the wall */
    const [dA, dB] = $$('.dot-out'), wall = $('.wall'), label = $('.noinet');
    gsap.set([dA, dB], { transformOrigin: '100% 50%' });
    gsap.set(label, { y: 12 });
    tl.to(dA, { autoAlpha: 1, duration: .02 }, 7.45)
      .to(dA, { x: 246, duration: .12, ease: 'power1.in' }, 7.46)
      .to(wall, { autoAlpha: 1, duration: .02 }, 7.57)
      .to(dA, { scaleX: .5, duration: .02 }, 7.58)
      .to(dA, { x: 196, scaleX: 1, autoAlpha: 0, duration: .08 }, 7.6)
      .to(label, { autoAlpha: 1, y: 0, duration: .06 }, 7.62)
      .to(wall, { opacity: .35, duration: .06 }, 7.65)
      .to(dB, { autoAlpha: 1, duration: .02 }, 7.7)
      .to(dB, { x: 246, duration: .1, ease: 'power1.in' }, 7.71)
      .to(wall, { opacity: 1, duration: .02 }, 7.8)
      .to(dB, { scaleX: .5, duration: .02 }, 7.81)
      .to(dB, { x: 204, scaleX: 1, autoAlpha: 0, duration: .08 }, 7.83)
      .set({}, {}, 8);
    return tl;
  }

  // Wide screens: the timeline follows the scroll; reduced motion jumps to each scene's last frame.
  function drivePinned(tl, lvl, wide) {
    if (lvl === 'reduced') {
      [story.querySelector('.hero'), ...story.querySelectorAll('.steps .step')].forEach((el, i) => ScrollTrigger.create({
        trigger: el, start: 'top center', end: 'bottom center',
        onToggle: s => { if (s.isActive) tl.seek(S[i], false); }
      }));
      return null;
    }
    const st = ScrollTrigger.create({
      trigger: story, start: () => 'top ' + header.offsetHeight, end: 'bottom bottom',
      animation: tl, scrub: lvl === 'full' ? .5 : true,
      // A dropped PDF stays gone until the visitor scrolls back above the point where it appears.
      onUpdate: () => { if (tl.time() < 2.5) flyPdf.classList.remove('gone'); }
    });
    return lvl === 'full' && wide ? dragPdf(st) : null;
  }

  // Scene 3 on desktop: the visitor can drag the sample PDF into the phone (or press it).
  function dragPdf(st) {
    const card = flyPdf.querySelector('.fly-card'), ac = new AbortController(), opt = { signal: ac.signal };
    let x0 = 0, y0 = 0, dx = 0, dy = 0, held = false;
    const drop = () => {
      flyPdf.classList.add('gone');
      gsap.set(card, { x: 0, y: 0 });
      // Scroll on to where the PDF has landed; the scrubbed timeline does the rest.
      const y = st.start + (st.end - st.start) * (3.16 / 8);
      if (scrollY < y) scrollTo({ top: y, behavior: 'smooth' });
    };
    card.addEventListener('pointerdown', e => {
      held = true; x0 = e.clientX; y0 = e.clientY;
      try { card.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone: the drag still works */ }
    }, opt);
    card.addEventListener('pointermove', e => { if (held) { dx = e.clientX - x0; dy = e.clientY - y0; gsap.set(card, { x: dx, y: dy }); } }, opt);
    card.addEventListener('pointerup', e => {
      if (!held) return;
      held = false;
      const r = device.getBoundingClientRect();
      const inside = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
      if (inside || Math.hypot(dx, dy) < 6) drop(); else gsap.to(card, { x: 0, y: 0, duration: .3 });
      dx = dy = 0;
    }, opt);
    card.addEventListener('click', e => { if (e.detail === 0) drop(); }, opt); // keyboard (Enter/Space)
    card.tabIndex = 0;
    return () => { ac.abort(); card.tabIndex = -1; gsap.set(card, { x: 0, y: 0 }); flyPdf.classList.remove('gone'); };
  }

  // Phones and tablets: the phone stays in the page and plays its scenes while it is on screen.
  function drivePlayer(tl, lvl) {
    const ctrl = story.querySelector('.ctrl'), steps = [...story.querySelectorAll('.steps .step')];
    const dotBtns = [...ctrl.querySelectorAll('.dot')], playBtn = ctrl.querySelector('.playpause');
    const ac = new AbortController(), on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: ac.signal });
    let k = 0, tw = null, timer = 0, seen = false, auto = lvl !== 'reduced';
    const mark = () => {
      steps.forEach((s, i) => s.classList.toggle('on', i === k));
      dotBtns.forEach((d, i) => d.setAttribute('aria-current', String(i === k)));
      ctrl.dataset.playing = String(auto);
      playBtn.setAttribute('aria-label', auto ? 'Pause' : 'Play');
    };
    function go(i) {
      k = (i + 8) % 8;
      clearTimeout(timer);
      if (tw) tw.kill();
      tw = null;
      mark();
      if (!auto) { tl.seek(S[k + 1], false); return; }
      tl.seek(S[k], false);
      tw = tl.tweenFromTo(S[k], S[k + 1], {
        duration: (S[k + 1] - S[k]) * 4, ease: 'none',
        onComplete: () => { timer = setTimeout(() => go(k + 1), 1800); }
      });
      if (!seen) tw.pause();
    }
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (tw && auto) seen ? tw.resume() : tw.pause();
    }, { threshold: .5 });
    io.observe(device);
    on(ctrl.querySelector('.prev'), 'click', () => go(k - 1));
    on(ctrl.querySelector('.next'), 'click', () => go(k + 1));
    dotBtns.forEach((d, i) => on(d, 'click', () => go(i)));
    on(playBtn, 'click', () => {
      auto = !auto;
      if (!auto) { clearTimeout(timer); if (tw) tw.pause(); mark(); }
      else if (tw && tw.progress() < 1) { tw.resume(); mark(); }
      else go(k + 1);
    });
    go(0);
    return () => { ac.abort(); io.disconnect(); clearTimeout(timer); if (tw) tw.kill(); steps.forEach(s => s.classList.remove('on')); };
  }

  // gsap.matchMedia rebuilds everything (and undoes every inline style) when the layout or motion setting changes.
  let mm = null;
  function setupStory() {
    if (mm) mm.revert();
    mm = gsap.matchMedia();
    mm.add({
      any: 'all', // matchMedia runs this only while some condition matches: this one always does
      pinned: '(min-width: 1024px) and (min-height: 600px)',
      wide: '(min-width: 1280px) and (min-height: 600px)', // phone in the middle, room beside it for the PDF
      reduce: '(prefers-reduced-motion: reduce)'
    }, ctx => {
      const lvl = level(), { pinned, wide } = ctx.conditions;
      html.dataset.motion = lvl;
      story.classList.toggle('wide', wide);
      const tl = buildStory(lvl === 'full', wide);
      const stop = pinned ? drivePinned(tl, lvl, wide) : drivePlayer(tl, lvl);
      return () => { if (stop) stop(); story.classList.remove('wide'); };
    });
  }
  setupStory();

  // First load: the list fades in. Its first second doubles as a frame-rate check: if over a quarter
  // of the frames are late (under 30 fps), switch to lite.
  if (html.classList.contains('intro') && level() === 'full') {
    gsap.fromTo($$('.col-rest .card, .notes > .col:last-child .card'), { autoAlpha: 0, y: 18 }, {
      autoAlpha: 1, y: 0, duration: .5, stagger: .07, delay: .15, clearProps: 'all', onComplete: () => html.classList.remove('intro')
    });
    let last = 0, frames = 0, late = 0;
    const t0 = performance.now();
    requestAnimationFrame(function probe(now) {
      if (last) { frames++; if (now - last > 34) late++; }
      last = now;
      if (now - t0 < 1000) { requestAnimationFrame(probe); return; }
      if (frames > 10 && late / frames > .25) { lite = true; setupStory(); }
    });
  } else {
    html.classList.remove('intro');
  }
})();
