// The look of every page: the app's 13 palettes, light or dark, for the whole site and the phone,
// and the lamp that switches light and dark. The page head has already applied the saved look
// (localStorage "look") before first paint; a first visit gets Sophisticated, light.
(() => {
  const html = document.documentElement;

  // id, name, light, dark, from reference/palettes.json. Colours in PHONE order: bg, onBg, surface,
  // primary, onPrimary, secondary, surfaceVariant, onSurfaceVariant, tertiary.
  const PAL = [
    ['sophisticated', 'Sophisticated', '#FAF9F6 #191D24 #F4F3EE #8A6E32 #FFFFFF #5D6672 #EBEAE4 #47515F #386361', '#090B10 #E2E8F0 #131722 #E2C074 #090B10 #8A99AD #1B2030 #CBD5E1 #53948F'],
    ['material_you', 'Material You', '#F6F7FA #161B24 #FFFFFF #4064B9 #FAFCFF #E7EBF4 #E9EDF4 #60697B #D1DEF9', '#0E141F #ECEEF4 #1A202E #95B6FE #0D1528 #242B3B #242B3B #9DA5B5 #2C3850'],
    ['catppuccin', 'Catppuccin', '#EFF1F5 #4C4F69 #E6E9EF #8839EF #EFF1F5 #DCE0E8 #DCE0E8 #6C6F85 #DCD0F5', '#1E1E2E #CDD6F4 #313244 #CBA6F7 #1E1E2E #45475A #45475A #A6ADC8 #4A3F66'],
    ['tokyo_night', 'Tokyo Night', '#E1E2E7 #373C4B #D5D6DB #2E52D0 #E1E2E7 #CBCCD1 #CBCCD1 #5A607D #C3CDF0', '#1A1B26 #A9B1D6 #24283B #7AA2F7 #1A1B26 #2F334D #2F334D #8189AF #33406B'],
    ['nord', 'Nord', '#ECEFF4 #2E3440 #E5E9F0 #5E81AC #ECEFF4 #DFE4EC #DFE4EC #4C566A #CFDCEA', '#2E3440 #ECEFF4 #3B4252 #88C0D0 #2E3440 #434C5E #434C5E #B3BCCB #4C5A6E'],
    ['dracula', 'Dracula', '#F8F8F2 #282A36 #E2E2DC #9547B7 #F8F8F2 #EBEBE4 #EBEBE4 #5B5D69 #E5D3EF', '#282A36 #F8F8F2 #44475A #BD93F9 #282A36 #4D5066 #4D5066 #BCC0D4 #5A4A7A'],
    ['gruvbox', 'Gruvbox', '#FBF1C7 #3C3836 #F2E5BC #AF3A03 #FBF1C7 #EBDBB2 #EBDBB2 #7C6F64 #F3D5A5', '#282828 #EBDBB2 #3C3836 #FE8019 #282828 #504945 #504945 #BDAE93 #5C4A32'],
    ['amoled', 'Pure AMOLED', '#FFFFFF #0D0D0D #1B1B1B #121212 #FFFFFF #EEEEEE #F2F2F2 #5D5D5D #E4E4E4', '#000000 #FFFFFF #090909 #FFFFFF #000000 #121212 #0F0F0F #A4A4A4 #1F1F1F'],
    ['nordic_slate', 'Nordic Slate', '#F1F5F9 #182437 #FFFFFF #0083C4 #F9FCFF #E2E9F0 #E5ECF3 #5A6B7D #C5E3F4', '#0D1528 #E9EFF5 #192436 #45BFF4 #070E21 #222E42 #222E42 #9AAABA #1C4159'],
    ['forest_sage', 'Forest & Sage', '#EEFCF2 #15291A #FFFFFF #1B9247 #F7FEF8 #DFF0E4 #E2F1E6 #556959 #C6E8CE', '#091D15 #E4EEE6 #192B20 #65E287 #01190D #21362A #21362A #9BAD9E #264531'],
    ['warm_paper', 'Warm Paper', '#FBFAF7 #2A221D #FFFFFE #DB4E00 #FDFCF8 #F1EEE9 #F3F0EA #6C6158 #F6E0CD', '#171310 #EFEBE4 #27201B #F8A823 #1D140D #312A23 #312A23 #AFA69A #433528'],
    ['dusty_rose', 'Dusty Rose', '#FFF8F8 #211A1B #FFF8F8 #8A5E63 #FFFFFF #795A5D #F4E1E2 #514345 #79624E', '#211A1B #F0DEE0 #211A1B #E5BFC4 #43272C #E5BEC3 #4F4143 #D7C1C4 #E7C3A3'],
    ['midnight_amber', 'Midnight Amber', '#FFF8F1 #211A14 #FFF8F1 #8A6336 #FFFFFF #75604A #F2E4D1 #514537 #746044', '#191614 #ECE1D8 #191614 #EBC18F #432B0D #D9C1A5 #4A4035 #D1C1AE #DCC69A']
  ];
  const PHONE = ['--p-bg', '--p-text', '--p-surface', '--p-primary', '--p-on-primary', '--p-secondary', '--p-sv', '--p-muted', '--p-tertiary'];
  const pal = id => PAL.find(p => p[0] === id) || PAL[0];

  // Contrast (WCAG AA): a few palettes' accents are too pale for small text on a page, so the site
  // nudges them darker (or lighter) just enough. The phone keeps the app's exact colours.
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const lum = h => {
    const [r, g, b] = rgb(h).map(c => (c /= 255) <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
    return .2126 * r + .7152 * g + .0722 * b;
  };
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05);
  const mix = (a, b, t) => '#' + rgb(a).map((c, i) => Math.round(c + (rgb(b)[i] - c) * t).toString(16).padStart(2, '0')).join('');
  const fit = (c, against, min) => {
    const to = lum(against) > .4 ? '#000000' : '#ffffff';
    let out = c;
    for (let t = .05; ratio(out, against) < min && t <= 1; t += .05) out = mix(c, to, t);
    return out;
  };

  function cssFor(id, mode) {
    const c = pal(id)[mode === 'light' ? 2 : 3].split(' ');
    const [bg, text, surface, primary, onPrimary, , sv, muted] = c;
    const v = {
      '--bg': bg, '--text': text, '--muted': fit(muted, bg, 4.5),
      // Pure AMOLED's light surface is near-black: on a page it would turn every card black.
      '--surface': Math.abs(lum(surface) - lum(bg)) > .3 ? sv : surface, '--surface-2': sv,
      '--accent': fit(primary, onPrimary, 4.5), '--on-accent': onPrimary, '--accent-text': fit(primary, bg, 4.5)
    };
    PHONE.forEach((k, i) => { v[k] = c[i]; });
    return Object.entries(v).map(([k, x]) => k + ':' + x).join(';');
  }

  let look = { id: 'sophisticated', mode: 'light' };
  try { Object.assign(look, JSON.parse(localStorage.getItem('look'))); } catch (e) { /* nothing saved */ }

  function apply() {
    const css = cssFor(look.id, look.mode);
    html.dataset.theme = look.mode;
    css.split(';').forEach(d => { const [k, x] = d.split(':'); html.style.setProperty(k, x); });
    try { localStorage.setItem('look', JSON.stringify({ id: look.id, mode: look.mode, css })); } catch (e) { /* private mode */ }
    sync();
  }

  // Pickers, the light/dark buttons and the lamp show the current look.
  function sync() {
    const m = look.mode === 'light' ? 2 : 3;
    document.querySelectorAll('[data-picker]').forEach(box => {
      if (!box.children.length) box.innerHTML = PAL.map(p => `<button type="button" class="sw" data-id="${p[0]}"><i></i>${p[1]}</button>`).join('');
      box.querySelectorAll('.sw').forEach(b => {
        const c = pal(b.dataset.id)[m].split(' ');
        b.style.cssText = `--a:${c[0]};--b:${c[3]};--c:${c[7]}`; // a tiny note in that palette
        b.setAttribute('aria-pressed', String(b.dataset.id === look.id));
      });
    });
    document.querySelectorAll('[data-theme-name]').forEach(el => { el.textContent = pal(look.id)[1]; });
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === look.mode)));
    const on = look.mode === 'light';
    document.querySelectorAll('[data-lamp]').forEach(b => {
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', on ? 'Turn the light off (dark theme)' : 'Turn the light on (light theme)');
    });
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(html).getPropertyValue('--bg').trim());
  }

  // The new look spreads in a circle from where it was picked (the lamp, a theme). The browser
  // animates one snapshot of the page, so it stays cheap; lite and reduced motion just switch.
  function change(next, x, y) {
    Object.assign(look, next);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || html.dataset.motion === 'lite';
    if (!document.startViewTransition || calm) { apply(); return; }
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(apply).ready.then(() => html.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' }));
  }
  const centre = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  document.addEventListener('click', e => {
    const sw = e.target.closest('.sw'), mode = e.target.closest('[data-mode]'), open = e.target.closest('[data-open]');
    if (sw) change({ id: sw.dataset.id }, ...centre(sw));
    else if (mode && mode.dataset.mode !== look.mode) change({ mode: mode.dataset.mode }, ...centre(mode));
    else if (open) document.getElementById(open.dataset.open)?.showModal();
  });
  // A click on a sheet's dimmed backdrop closes it.
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

  // The lamp, like the one over the notebook in the app icon: pull its cord (tap it, or drag it down)
  // to switch. Lamp on is the light theme.
  // It always sways a little (CSS), so it looks like something to touch. Until its first pull on this
  // device the cord also bobs, with a "Pull me" under it.
  let pulled = false;
  try { pulled = !!localStorage.getItem('pulled'); } catch (e) { /* private mode */ }
  document.querySelectorAll('[data-lamp]').forEach(lamp => {
    let x0 = null, y0 = 0, dx = 0, dy = 0;
    lamp.classList.toggle('hint', !pulled);
    // A free swing that dies down; the idle sway comes back when it ends.
    const swing = () => { lamp.classList.remove('tug'); void lamp.offsetWidth; lamp.classList.add('tug'); };
    lamp.addEventListener('animationend', e => { if (e.animationName === 'swing') lamp.classList.remove('tug'); });
    const pull = () => {
      swing();
      lamp.classList.remove('hint');
      try { localStorage.setItem('pulled', '1'); } catch (e) { /* private mode */ }
      change({ mode: look.mode === 'light' ? 'dark' : 'light' }, ...centre(lamp.querySelector('.bead')));
    };
    const letGo = () => { x0 = null; lamp.style.removeProperty('--pull'); };
    lamp.addEventListener('pointerdown', e => {
      x0 = e.clientX; y0 = e.clientY; dx = dy = 0;
      try { lamp.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
    });
    lamp.addEventListener('pointermove', e => {
      if (x0 === null) return;
      dx = e.clientX - x0;
      dy = Math.max(0, Math.min(22, e.clientY - y0));
      lamp.style.setProperty('--pull', dy + 'px');
    });
    // A sideways flick only swings it. A tap (under 4px) or a real pull (over 10px) switches; a half
    // pull just springs back.
    lamp.addEventListener('pointerup', () => {
      if (x0 === null) return;
      letGo();
      if (Math.abs(dx) > 12 && dy <= 10) swing(); else if (dy < 4 || dy > 10) pull();
    });
    lamp.addEventListener('pointercancel', letGo);
    lamp.addEventListener('click', e => { if (e.detail === 0) pull(); }); // keyboard
  });

  sync();
})();
