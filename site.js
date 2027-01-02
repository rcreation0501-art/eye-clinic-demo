/* Sample eye clinic site. ?clinic=<name>&lang=en|bn|hi, or #for-clinic-name. Booking panel = ../clinic-demo/. Sends and saves nothing. */
(() => {
  const $ = (i) => document.getElementById(i), P = new URLSearchParams(location.search), tag = location.hash.match(/^#for-([\w-]{2,60})$/);
  const name = (tag ? tag[1].split('-').filter(Boolean).map((w) => w === 'dr' ? 'Dr.' : w === 'and' ? '&' : w[0].toUpperCase() + w.slice(1)).join(' ') : (P.get('clinic') || '').trim()).slice(0, 40) || 'Clear Sight Eye Clinic';
  document.title = name + ': eye clinic (sample)';
  document.querySelectorAll('[data-name]').forEach((e) => { e.textContent = name; });

  const T = [
    ['sight', 'Cataract', 'When everything looks hazy', '1742627541273-33ebe14bf1f3', '45% 50%', 1],
    ['sight', 'Laser vision correction', 'For glasses numbers, if your eyes suit it', '1560177136-faafc0aa667e', '50% 40%'],
    ['care', 'Diabetic eye check', 'Once a year if you have sugar', '1633692389064-34103a2b037c', '55% 50%'],
    ['glass', 'Children\'s eyes', 'Squint, lazy eye and trouble seeing the board', '1760420957123-08a562e52940', '50% 45%'],
    ['care', 'Glaucoma check', 'Eye pressure, before sight is lost', '1565428744974-f41cf79c05fa', '45% 50%'],
    ['check', 'Eye check-up', 'Number, pressure and retina in one visit', '1612349317150-e413f6a5b16d', '50% 30%', 1],
    ['glass', 'Glasses and contact lenses', 'Right number, right fit', '1486250944723-86bca2b15b06', '50% 50%'],
    ['care', 'Red or painful eye', 'Dust, pollen or infection', '1628771065117-74ccb5690668', '75% 50%'],
    ['sight', 'Blurred vision', 'Find out why, then correct it', '1517948430535-1e2469d314fe', '50% 50%'],
    ['check', 'Follow-up visit', 'After surgery or a change of drops', '1659353888906-adb3e0041693', '50% 25%'],
  ];
  const kinds = { all: 'All', sight: 'Blurred or hazy sight', care: 'Sugar, pressure, red eye', glass: 'Glasses and children', check: 'Check-up' }; let kind = 'all';
  const about = {
    sight: ['First find out why it is blurred', 'It may be a simple glasses number or a cataract. The doctor checks both eyes and shows you the reason on the screen.', [['At the first visit', 'Glasses number, eye pressure and a look at the lens'], ['If surgery is needed', 'Lens choices, dates and the cost, in writing'], ['Good to know', 'Laser does not suit every eye. Tests come first']], 'Book an eye check-up', 'Blurred vision'],
    care: ['Some eye problems give no early warning', 'Diabetes and high eye pressure can harm sight quietly. Regular tests find them while sight can still be protected.', [['If you have diabetes', 'A retina check at least once a year'], ['If someone at home has glaucoma', 'Tell the doctor, and get your own pressure checked'], ['Please do not', 'Use leftover drops or buy steroid drops on your own']], 'Book a check', 'Diabetic eye check'],
    glass: ['Can your child read the blackboard?', 'Children often do not say that they cannot see well. Sitting close to the TV or holding a book very near are reasons to check.', [['For children', 'Number, squint and lazy eye checked with patience'], ['For adults', 'Reading glasses, computer use and contact lenses'], ['Good to bring', 'The old glasses, even if they are broken']], 'Book for a child', 'Children\'s eyes'],
    check: ['One visit, and a clear answer', 'Tests first, then the doctor, on the same day. You go home knowing what was found and what to do next.', [['Keep free', 'About two hours, if drops are needed'], ['Bring along', 'A family member, as sight may stay blurred for a while'], ['You take home', 'A written plan and your next date']], 'Book an eye check-up', 'Eye check-up'],
  };
  const treat = () => {
    $('chips').innerHTML = Object.entries(kinds).map(([k, v]) => `<button type="button" data-k="${k}" aria-pressed="${k === kind}">${v}</button>`).join('');
    $('treat').className = 'treat ' + (kind === 'all' ? 'all' : 'split');
    $('treat').innerHTML = T.filter((t) => kind === 'all' || t[0] === kind).map((t) => `<button type="button" class="${t[5] ? 'big' : ''}" data-chat="${t[1]}"><img loading="lazy" src="https://images.unsplash.com/photo-${t[3]}?w=${t[5] ? 1000 : 700}&q=78&auto=format" alt="" style="object-position:${t[4]}"><span><b>${t[1]}</b><small>${t[2]}</small><em>Book this</em></span></button>`).join('');
    if (about[kind]) { const [h, lead, points, label, want] = about[kind]; $('treat').innerHTML = `<div class="blocks n${$('treat').children.length}">${$('treat').innerHTML}</div><div class="about"><h3>${h}</h3><p>${lead}</p><dl>${points.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><button type="button" class="btn" data-chat="${want}">${label}</button></div>`; }
  };
  $('chips').onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { kind = b.dataset.k; treat(); $('chips').querySelector('[aria-pressed=true]').focus(); } };
  treat();

  /* top section: photo, heading and booking button move through the treatments */
  const H = [
    ['Cataract', 'Cloudy sight can become clear again', 'Cataract care, explained to you and your family in your own language.', '1742627541273-33ebe14bf1f3', '50% 40%', 22],
    ['Eye check-up', 'See every face clearly again', 'Number, eye pressure and retina checked in one visit.', '1797803337687-2fb8f421a73a', '60% 30%', 24],
    ['Laser vision correction', 'Thinking of life without glasses?', 'A few tests first show whether laser suits your eyes.', '1560177136-faafc0aa667e', '50% 40%', 26],
    ['Children\'s eyes', 'Can your child read the blackboard?', 'Children often do not tell you. A short check will.', '1760420957123-08a562e52940', '50% 40%', 28, '&ar=5:4&fit=crop&crop=left'],
    ['Diabetic eye check', 'Sugar can harm your eyes quietly', 'With diabetes, get your retina checked at least once a year.', '1633692389064-34103a2b037c', '55% 50%', 26],
    ['Glaucoma check', 'Eye pressure can rise silently', 'A quick pressure test can find it early.', '1565428744974-f41cf79c05fa', '45% 50%', 30],
  ].map((s) => ({ name: s[0], head: s[1], sub: s[2], t: T.find((t) => t[1] === s[0]), pic: s[3], pos: s[4], shift: s[5] || 0, crop: s[6] }));
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches; let at = 0, asked = 0, miss = 0, held = still;
  H.forEach((s, i) => { if (i) { [['hh', s.head], ['hp', s.sub]].forEach(([id, x]) => { const e = document.createElement('span'); e.textContent = x; $(id).append(e); }); } else s.img = $('hf').querySelector('img'); });
  $('hs').innerHTML = H.map((s, i) => `<button type="button" data-s="${i}" aria-label="${s.name}" aria-pressed="${!i}"></button>`).join('');
  const photo = (i) => { const s = H[i]; if (!s.img) { s.img = new Image(); s.img.alt = s.name; s.img.style.objectPosition = s.pos || s.t[4]; s.img.style.setProperty('--s', s.shift + '%'); s.img.src = 'https://images.unsplash.com/photo-' + (s.pic || s.t[3]) + '?w=' + (innerWidth < 760 ? 1100 : 2200) + (s.crop || '') + '&q=78&auto=format'; $('hf').prepend(s.img); } return s.img.decode(); };
  let runs = [];
  const move = (e, from, to) => { if (e && !still) runs.push(e.animate([{ transform: `translateX(${from}px)`, visibility: 'visible' }, { transform: `translateX(${to}px)`, visibility: 'visible' }], { duration: 750, easing: 'cubic-bezier(.6,0,.2,1)' })); };
  const slide = async (i, way = 1) => {
    const mine = ++asked; try { await photo(i); } catch { if (H[i].img) { H[i].img.remove(); H[i].img = null; } miss++; return; }
    if (mine !== asked) return; const old = at; at = i; miss = 0; if (old === i) return;
    runs.forEach((a) => a.cancel()); runs = [];
    H.forEach((s, k) => { s.img?.classList.toggle('on', k === i); $('hh').children[k].classList.toggle('on', k === i); $('hp').children[k].classList.toggle('on', k === i); $('hs').children[k].setAttribute('aria-pressed', k === i); });
    $('hn').textContent = H[i].name; $('hb').dataset.chat = H[i].name; photo((i + 1) % H.length).catch(() => {});
    const pw = $('hf').offsetWidth * way, tw = pw;
    move(H[old].img, 0, -pw); move(H[i].img, pw, 0); ['hh', 'hp'].forEach((id) => { move($(id).children[old], 0, -tw); move($(id).children[i], tw, 0); });
  };
  const label = () => { $('hold').textContent = held ? 'Play' : 'Pause'; }; label();
  $('hold').onclick = () => { held = !held; label(); if (!held) slide((at + 1) % H.length); };
  $('hs').onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) { held = true; label(); const i = +b.dataset.s; slide(i, i < at ? -1 : 1); } };
  const top = $('hf').parentElement; let x0 = null; top.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  top.addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientX - x0; if (x0 === null || Math.abs(d) < 45) return; x0 = null; held = true; label(); const way = d < 0 ? 1 : -1; slide((at + way + H.length) % H.length, way); });
  const tick = async () => { if (!(held || document.hidden || document.querySelector('dialog[open]') || $('hf').closest('.hero').getBoundingClientRect().bottom < 80)) await slide((at + 1 + miss) % H.length); setTimeout(tick, 3000); };
  if (H[+P.get('slide') - 1]) { held = true; label(); slide(P.get('slide') - 1); } /* ?slide=3 opens on that photo and stays */
  setTimeout(tick, 2000);
  if (!still) addEventListener("load", async () => { for (let i = 1; i < H.length; i++) await photo(i).catch(() => {}); });

  /* booking panel, the same one as the other clinic samples */
  const L = { en: 'English', bn: 'বাংলা', hi: 'हिन्दी' }; let lang = L[P.get('lang')] ? P.get('lang') : 'en';
  const frame = (service) => { const f = document.createElement('iframe'); f.title = 'Booking sample: patient and clinic side by side'; f.src = '../clinic-demo/?' + new URLSearchParams({ embed: 1, type: 'eye', name, lang, ...(service ? { service } : {}) }); return f; };
  let inline;
  const panel = () => { inline = frame(); inline.loading = 'lazy'; $('panel').replaceChildren(inline); $('lang').innerHTML = Object.entries(L).map(([k, v]) => `<button type="button" lang="${k}" data-l="${k}" aria-pressed="${k === lang}">${v}</button>`).join(''); };
  $('lang').onclick = (e) => { const b = e.target.closest('[data-l]'); if (b) { lang = b.dataset.l; panel(); $('lang').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); } };
  panel();
  addEventListener('message', (e) => { const h = e.source === inline.contentWindow && e.origin === location.origin && Number(e.data && e.data.clinicPanel); if (h > 300 && h < 4000) inline.style.height = h + 'px'; });
  const pop = document.createElement('dialog'); pop.className = 'pop'; pop.setAttribute('aria-label', 'Booking sample'); pop.innerHTML = '<div class="pbar"><strong></strong><button type="button">Close</button></div>'; document.body.append(pop);
  pop.querySelector('strong').textContent = 'Booking at ' + name; pop.querySelector('button').onclick = () => pop.close();
  pop.addEventListener('close', () => { if (pop.open) return; pop.querySelector('iframe')?.remove(); document.documentElement.style.overflow = ''; });
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]'); if (g) { $(g.dataset.go).scrollIntoView(); return; }
    const c = e.target.closest('[data-chat]'); if (!c) return;
    pop.querySelector('iframe')?.remove(); pop.append(frame(c.dataset.chat)); document.documentElement.style.overflow = 'hidden'; pop.showModal();
  });

  /* the 3D treatment player */
  const draw = (i, a, f) => { $(i).innerHTML = a.map(f).join(''); };
const CARE = {
  cataract: ['Cataract surgery', 'The cloudy natural lens is broken up, gently removed and replaced with a clear artificial lens.', 'Surgery within about an hour, home the same day', 'Numbing drops are used; most people are awake and feel little', 'Eye drops for some weeks. Healing is usually complete by 8 weeks', 'Cataract', 'Book a cataract check',
    [[0, 'A cloudy lens scatters the light before it reaches the back of the eye'], [.16, 'A thin probe goes in through a tiny opening'], [.3, 'The cloudy lens is broken up and drawn out'], [.55, 'A clear, folded lens slides in and opens'], [.8, 'Light meets at one sharp point again']]],
  laser: ['Laser vision correction', 'For glasses numbers. A thin flap is lifted, a laser reshapes the front of the eye, and the flap goes back.', 'Usually under 30 minutes for the surgery', 'Pressure for a short time; it may burn or itch afterwards', 'Not for everyone. An eye test first shows if you are suitable', 'Laser vision correction', 'Ask if laser suits you',
    [[0, 'In short sight, light meets too early, in front of the retina'], [.16, 'A thin flap on the front of the eye is lifted'], [.34, 'The laser reshapes the surface underneath'], [.62, 'The flap is laid back in place, without stitches'], [.8, 'Light now meets exactly on the retina']]],
  retina: ['Diabetic eye care', 'High sugar can make tiny vessels at the back of the eye leak. Medicine placed in the eye can calm the leaks and the swelling.', 'The injection takes a few minutes; more than one is often needed', 'The eye is numbed first; it may feel gritty that day', 'With diabetes, check your eyes at least once a year, even if you see well', 'Diabetic eye check', 'Book a diabetic eye check',
    [[0, 'Weak vessels leak, and the centre of sight swells'], [.22, 'After numbing, a very fine needle goes in at the white of the eye'], [.4, 'Medicine spreads to the back of the eye'], [.65, 'Leaks dry up and the swelling goes down']]],
  glaucoma: ['Glaucoma care', 'Fluid that cannot drain raises the pressure and harms the nerve of sight. Drops, laser or surgery bring the pressure down.', 'A long-term condition, with regular check-ups', 'Usually no pain and no early signs, so tests matter', 'Lost sight does not come back. Early treatment protects what you have', 'Glaucoma check', 'Book a glaucoma check',
    [[0, 'The drain is blocked, so fluid builds up inside the eye'], [.22, 'Pressure pushes on the nerve at the back'], [.42, 'Daily eye drops help the fluid drain'], [.68, 'Pressure falls, and the healthy part of the nerve is protected']]],
};
draw('tabs', Object.entries(CARE), ([k, c]) => `<button role="tab" data-k="${k}">${c[0]}</button>`);
const ui = window.clinic3d = { tab: 'cataract', v: 0, play: !matchMedia('(prefers-reduced-motion: reduce)').matches }, step = $('step'), play = $('play');
const icon = () => { play.innerHTML = ui.play ? '<svg width="18" height="18" fill="#fff"><path d="M3 2h4v14H3zM11 2h4v14h-4z"/></svg>' : '<svg width="18" height="18" fill="#fff"><path d="M4 1l13 8-13 8z"/></svg>'; play.setAttribute('aria-label', ui.play ? 'Pause' : 'Play'); };
ui.show = () => { step.value = ui.v * 100; step.style.setProperty('--p', ui.v * 100 + '%'); const t = CARE[ui.tab][7].filter((s) => ui.v >= s[0]).pop()[1]; if ($('now').textContent !== t) { $('now').textContent = t; step.setAttribute('aria-valuetext', t); } };
const pick = (k) => { ui.tab = k; ui.v = 0; ui.show(); const c = CARE[k]; $('cT').textContent = c[0]; $('cP').textContent = c[1]; $('cW').textContent = c[2]; $('cF').textContent = c[3]; $('cG').textContent = c[4]; $('cB').textContent = c[6]; $('cB').dataset.chat = c[5]; document.querySelectorAll('#tabs button').forEach((b) => { b.setAttribute('aria-selected', b.dataset.k === k); }); };
$('tabs').onclick = (e) => { const k = e.target.dataset.k; if (k) { pick(k); ui.play = !matchMedia('(prefers-reduced-motion: reduce)').matches; icon(); } };
$('tabs').onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const l = [...$('tabs').children], n = l[(l.indexOf(document.activeElement) + d + l.length) % l.length]; n.focus(); n.click(); };
step.oninput = () => { ui.play = false; ui.v = step.value / 100; ui.show(); icon(); }; play.onclick = () => { ui.play = !ui.play; if (ui.play && ui.v >= 1) ui.v = 0; icon(); };
  pick('cataract'); icon();
  const byName = { Cataract: 'cataract', 'Laser vision correction': 'laser', 'Diabetic eye check': 'retina', 'Glaucoma check': 'glaucoma' };
  document.addEventListener('click', (e) => { if (e.target.closest('[data-go=care]') && byName[H[at].name]) { pick(byName[H[at].name]); icon(); } }, true);

  /* the same street through a healthy eye and a troubled one */
const KIND = { cataract: ['Cataract', 'Everything looks hazy, dull and a little yellow, and lights glare at night. Surgery can clear it.', 'Cataract', 'Book a cataract check'], glaucoma: ['Glaucoma', 'Sight is lost slowly from the sides, so many people do not notice. Lost sight does not return, which is why early tests matter.', 'Glaucoma check', 'Book a glaucoma check'], diabetic: ['Diabetic eye', 'Dark spots or patches appear when vessels at the back of the eye leak or bleed. In the early stage there may be no sign at all.', 'Diabetic eye check', 'Book a diabetic eye check'], short: ['Short sight', 'Near things are clear and far things are blurred. Glasses, contact lenses or laser can correct it.', 'Eye check-up', 'Book an eye check-up'] };
draw('kinds', Object.entries(KIND), ([k, c]) => `<button data-k="${k}">${c[0]}</button>`);
const look = (k) => { const c = KIND[k]; $('fx').dataset.k = k; $('kL').textContent = c[0]; $('kP').textContent = c[1]; $('kB').dataset.chat = c[2]; $('kB').textContent = c[3]; for (const b of $('kinds').children) b.setAttribute('aria-pressed', b.dataset.k === k); };
$('kinds').onclick = (e) => { if (e.target.dataset.k) look(e.target.dataset.k); }; look('cataract'); $('wipe').oninput = (e) => $('cmp').style.setProperty('--x', e.target.value + '%');

  /* the talking doctor: moves silently while on screen; a tap plays him with sound, another tap stops */
  {
const b = document.getElementById('hear'), t = b.querySelector('span'), c = document.getElementById('says'), v = document.getElementById('doc-video'), face = b.closest('.face'), label = c.textContent;
const lines = [[0, 'Hello!'], [1.75, 'First, I\'ll show you the problem.'], [3.9, 'Then I\'ll explain your choices,'], [5.7, 'and tell you the cost, before we begin.']];
const from = 0; /* this clip says no clinic name, so it suits every name */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let on = false, since = 0, seen = false;
const text = (s) => { if (c.textContent !== s) c.textContent = s; };
const quiet = () => { v.muted = true; v.loop = true; if (seen && !calm) v.play().catch(() => {}); else v.pause(); };
const off = (msg) => { on = false; face.classList.remove('talking'); t.textContent = msg || 'Hear the doctor'; text(label); quiet(); };
const start = async () => {
  on = true; since = Date.now(); t.textContent = 'Starting...'; v.loop = false; v.muted = false; v.volume = 1;
  for (let n = 0; n < 2 && on; n++) { /* one quiet second try if the network drops the file */
    try { if (n) v.load(); v.currentTime = from; await v.play(); if (on) { face.classList.add('talking'); t.textContent = 'Stop'; } return; }
    catch (e) { if (e.name === 'AbortError' && !on) return; }
  }
  if (on) off('Tap once more');
};
b.onclick = () => { if (!on) start(); else if (Date.now() - since > 700) off(); }; /* a double tap must not stop it */
v.ontimeupdate = () => { if (on && !v.paused) text(lines.filter((l) => l[0] <= v.currentTime + .1).pop()[1]); };
v.onended = () => off();
new IntersectionObserver((l, o) => { if (l.at(-1).isIntersecting) { v.preload = 'auto'; o.disconnect(); } }, { rootMargin: '900px' }).observe(face); /* ready before the tap */
new IntersectionObserver((l) => { seen = l.at(-1).isIntersecting; if (on) { if (!seen) off(); } else quiet(); }, { threshold: .15 }).observe(face);
  }
})();
