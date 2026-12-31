/* WhatsApp-style booking chat, DEMO ONLY: runs inside the page, sends and saves nothing.
   Shows in <div data-wa-chat></div>; every [data-chat] opens it in a pop-up. */
(() => {
  const name = () => window.clinicName || 'Clear Sight Eye Clinic';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const clock = () => new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const REASONS = ['Eye check-up', 'Blurred vision', 'Cataract', 'Laser vision correction', 'Diabetic eye check', 'Glaucoma check', 'Red or painful eye'];
  // Sample doctors: change the names here. 'key' is what a patient may type.
  const DOCTORS = [{ name: 'Dr. A. Sen', key: 'sen' }, { name: 'Dr. R. Das', key: 'das' }, { name: 'Dr. P. Roy', key: 'roy' }];
  const ANY = 'Any available doctor';
  const SLOTS = ['10:30 am', '11:30 am', '12:30 pm', '5:30 pm', '6:30 pm', '7:30 pm'];
  // Three weeks of dates. Each sample doctor sits on some weekdays (1 = Monday), and a few days are full.
  const SITS = { 'Dr. A. Sen': [1, 2, 3, 4, 5, 6], 'Dr. R. Das': [2, 4, 6], 'Dr. P. Roy': [1, 3, 5] };
  const sits = (n, d) => (SITS[n] || SITS['Dr. A. Sen']).includes(d.getDay());
  const isFree = (n, d) => sits(n, d) && (d.getDate() * 2 + DOCTORS.findIndex((x) => x.name === n) * 3) % 5 !== 3;
  const label = (d) => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const weeks = (b) => {
    const who = b.any ? DOCTORS.map((x) => x.name) : [b.doctor], out = [], now = new Date(), mon = (now.getDay() + 6) % 7;
    for (let n = 1; n <= 28; n++) { const d = new Date(now); d.setDate(d.getDate() + n); if (!who.some((w) => sits(w, d))) continue; const w = Math.floor((mon + n) / 7); (out[w] = out[w] || []).push({ d, text: label(d), doctor: who.find((w2) => isFree(w2, d)) }); }
    return out.map((days, w) => days && { days, text: w === 0 ? 'This week' : w === 1 ? 'Next week' : 'From ' + days[0].d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) }).filter((w) => w && w.days.some((x) => x.doctor)).slice(0, 3);
  };
  const slotsOn = (d) => SLOTS.filter((t, k) => k === 1 || (d.getDate() + k) % 4 !== 0);
  const PHONE = '98765 43210';

  // Times still open today, at least 30 minutes from now; none on Sunday.
  const mins = (t) => { const [h, m] = t.split(/[: ]/).map(Number); return (h % 12 + (t.endsWith('pm') ? 12 : 0)) * 60 + m; };
  const leftToday = () => { const d = new Date(); return d.getDay() ? SLOTS.filter((t) => mins(t) >= d.getHours() * 60 + d.getMinutes() + 30) : []; };
  const URGENT = 'Today, urgent';

  function mount(box, onClose, first) {
    box.textContent = ''; box.classList.add('wa');
    const head = el('div', 'wa-head'), who = el('div', 'wa-who');
    who.append(el('strong', '', name()), el('span', '', 'Demo chat, nothing is sent'));
    const again = el('button', 'wa-x', '↻'); again.type = 'button'; again.setAttribute('aria-label', 'Start the chat again');
    head.append(el('div', 'wa-pic'), who, again);
    if (onClose) { const x = el('button', 'wa-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close chat'); x.onclick = onClose; head.append(x); }
    const log = el('div', 'wa-log'); log.setAttribute('role', 'log'); log.setAttribute('aria-live', 'polite');
    const quick = el('div', 'wa-quick'), form = el('form', 'wa-form'), input = el('input'), send = el('button', '', '➤');
    input.placeholder = 'Type a message'; input.maxLength = 120; input.autocomplete = 'off'; input.setAttribute('aria-label', 'Type a message'); send.setAttribute('aria-label', 'Send');
    form.append(input, send); box.append(head, log, quick, form);

    let step = '', run = 0, b = {};
    const down = () => { log.scrollTop = log.scrollHeight; };
    const bubble = (text, mine) => { const m = el('div', 'wa-msg' + (mine ? ' me' : '')); m.append(el('span', '', text), el('time', '', clock() + (mine ? ' ✓✓' : ''))); log.append(m); down(); };
    const options = (list) => { quick.textContent = ''; list.forEach((o) => { const c = el('button', '', o); c.type = 'button'; c.onclick = () => answer(o); quick.append(c); }); down(); };
    const showWeek = (k) => {
      const ws = weeks(b), row = el('div', 'wa-weeks'); options(urgent() ? [URGENT] : []); quick.prepend(row);
      ws.forEach((w, n) => { const t = el('button', '', w.text); t.type = 'button'; t.setAttribute('aria-pressed', n === k); t.onclick = () => showWeek(n); row.append(t); });
      ws[k].days.forEach((x) => { const c = el('button', 'wa-date', x.doctor ? x.text : x.text + ' (full)'); c.type = 'button'; c.disabled = !x.doctor; c.onclick = () => answer(x.text); quick.append(c); }); down();
    };
    const say = async (text, list = []) => {
      const id = run; quick.textContent = ''; const dots = el('div', 'wa-msg wa-dots'); dots.append(el('i'), el('i'), el('i')); log.append(dots); down();
      await wait(650); dots.remove(); if (id !== run) return false; bubble(text); options(list); return true;
    };
    const urgent = () => /pain|\bred\b/i.test(b.reason);
    const ask = {
      reason: () => say('What would you like to come for?', REASONS),
      doctor: () => say('Which doctor would you like to see?', [...DOCTORS.map((d) => d.name), ANY]),
      day: async () => { const id = run; if (await say('Which day suits you?') && id === run) showWeek(0); },
      time: () => say(b.day === 'Today' ? 'Urgent visit. Free times today:' : `Free times on ${b.day}:`, b.day === 'Today' ? leftToday() : slotsOn(b.date)),
      name: () => say('May I have the patient\'s name?'),
      sure: () => say(`Please check your booking:\n${b.name}\n${b.reason}\nWith ${b.doctor}${b.any ? ' (first available)' : ''}\n${b.day}, ${b.time}\nReminders go to ${b.phone}`, ['Confirm booking', 'Change the time', 'Change the doctor', 'Use another number']),
      phone: () => say('Which mobile number should get the reminders?'),
      done: () => say('Anything else?', !b.time ? ['Clinic timings', 'Clinic address', 'Start again'] : ['What should I bring?', 'Clinic timings', 'Clinic address', 'Change the time', 'Change the doctor', 'Start again']),
    };
    const to = (s) => { step = s; return ask[s](); };
    const start = (pick) => { run++; b = { phone: PHONE }; log.textContent = ''; log.append(el('div', 'wa-note', 'Demo of a WhatsApp booking assistant')); step = 'reason'; const id = run; say(`Hello! 👋 Welcome to ${name()}. I can book your visit, day or night.`).then((ok) => { if (!ok || id !== run) return; if (REASONS.includes(pick)) answer(pick); else ask.reason(); }); };

    async function answer(raw) {
      const text = raw.trim(); if (!text) return; const id = run, low = text.toLowerCase(); bubble(text, true); quick.textContent = '';
      const then = async (reply, next) => { if (await say(reply) && id === run) await to(next); };
      if (/start again|restart/.test(low)) return start();
      if (/cancel/.test(low) && !/not|don.?t/.test(low) && b.time) { b.time = ''; return then('Your visit is cancelled. You can book again here any time.', 'done'); }
      if (/change|different|another/.test(low) && /doctor/.test(low) && b.time) return then('Sure, let\'s pick another doctor.', 'doctor');
      if (/change|resched/.test(low) && b.time) return then('No problem, let\'s pick a new time.', 'day');
      if (/timing|open|hours|sunday/.test(low)) return then('We are open Mon–Sat, 10 am–1 pm and 5–8 pm. Sunday closed. (Sample timings)', step);
      if (/address|where|location|\bmap|direction/.test(low)) {
        if (!await say(`${window.clinicPlace?.line || '12 Sample Road, City Centre, Durgapur 713216'} (sample address)`) || id !== run) return;
        const a = el('a', '', 'Open in Google Maps'); a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(window.clinicPlace?.query || 'City Centre, Durgapur, West Bengal'); a.target = '_blank'; a.rel = 'noopener'; a.style.cssText = 'display:block;padding:8px 0;color:#075e54;font-weight:600'; log.lastChild.append(a); down();
        return step === 'remind' ? to('done') : to(step);
      }
      if (/price|cost|fee|charge|how much/.test(low)) return then('The doctor will tell you the cost after seeing you. Nothing starts without your yes.', step);
      if (/chemical|acid|splash|lime|chuna/.test(low)) return then('Please wash the eye with clean running water now, for at least 15 minutes, then go straight to the nearest eye hospital. Do not wait for a booking.', step);
      if (/sudden|flash|curtain|injur|accident|emergency|severe|can.?t see|lost (my )?(sight|vision)/.test(low)) return then('That sounds urgent. Please call the clinic now, or go to the nearest eye hospital. Do not wait for a booking.', step);
      if (/bring|prepare|drive|dilat/.test(low)) return then('Bring your glasses, old prescriptions and the names of your medicines. Eye drops may blur your sight for a few hours, so please do not drive yourself.', step === 'remind' ? 'done' : step);
      if (step === 'reason') { b.reason = text; return /pain|\bred\b/.test(low) ? then('Sorry to hear that. Let\'s get you seen soon. If your sight has dropped suddenly, or something hit or splashed the eye, please call the clinic right away.', 'doctor') : to('doctor'); }
      if (step === 'doctor') {
        const d = DOCTORS.find((x) => low.split(/[^a-z]+/).includes(x.key));
        b.any = !d && /\bany|available|no preference/.test(low);
        if (!d && !b.any) return then('Please pick a doctor, or choose any available doctor.', 'doctor');
        b.doctor = d ? d.name : ''; return to('day');
      }
      if (step === 'day') {
        if (/today|urgent|right now|asap/.test(low)) {
          if (!leftToday().length) return then('There are no more visits today. If it is getting worse, please call the clinic now. Or pick the first free day here.', 'day');
          b.day = 'Today'; if (b.any) b.doctor = DOCTORS[0].name; return to('time');
        }
        const ws = weeks(b), wk = ws.findIndex((w) => w.text.toLowerCase() === low); if (wk >= 0) return showWeek(wk);
        const all = ws.flatMap((w) => w.days), num = low.match(/\b\d{1,2}\b/), d = all.find((x) => x.text === text) || all.find((x) => num ? x.d.getDate() === +num[0] : low.length > 2 && x.doctor && x.text.toLowerCase().startsWith(low.slice(0, 3)));
        if (!d || !d.doctor) return then(d ? 'That day is full. Please pick another one.' : 'Please pick one of these days.', 'day');
        b.day = d.text; b.date = d.d; if (b.any) b.doctor = d.doctor; return to('time'); }
      if (step === 'time') { const t = (b.day === 'Today' ? leftToday() : slotsOn(b.date)).find((x) => x === text || x.replace(/ .*/, '') === low.replace(/[^0-9:]/g, '')); if (!t) return then('Please pick one of the free times.', 'time'); b.time = t; return to(b.name ? 'sure' : 'name'); }
      if (step === 'name') { b.name = text.slice(0, 40); return to('sure'); }
      if (step === 'phone') { const n = text.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''); if (!/^[6-9]\d{9}$/.test(n)) return then('Please type a 10-digit mobile number.', 'phone'); b.phone = n.slice(0, 5) + ' ' + n.slice(5); return to('sure'); }
      if (step === 'sure') { if (/number|mobile|phone/.test(low)) return to('phone'); if (/confirm|\byes\b|\bok/.test(low) && !/not|don.?t/.test(low)) return finish(id); return to('sure'); }
      if (step === 'remind') {
        if (/\b(no|not|nope|cannot|can.?t|won.?t|unable)\b/.test(low)) { await say('No problem, thank you for telling us. Would you like another time?', ['Change the time', 'Cancel my visit']); return; }
        if (/yes|coming|ok/.test(low)) return then('Thank you, see you then! 😊', 'done'); return then('No problem, let\'s pick a new time.', 'day'); }
      return then('Our team will reply to that. In the real version, the clinic sees your message.', 'done');
    }
    async function finish(id) {
      if (!await say(`✅ Booked, ${b.name}!\n${b.reason}\nWith ${b.doctor}${b.any ? ' (first available)' : ''}\n${b.day}, ${b.time}\n${name()}`) || id !== run) return;
      const see = el('a', '', 'See what the clinic sees'); see.href = 'https://rcreation0501-art.github.io/clinic-demo/?type=eye&name=' + encodeURIComponent(name().slice(0, 40)); see.target = '_blank'; see.rel = 'noopener'; see.style.cssText = 'display:block;padding:8px 0;color:#075e54;font-weight:600'; log.lastChild.append(see); down();
      step = 'remind'; await wait(1100); if (id !== run) return;
      log.append(el('div', 'wa-note', '⏩ Later: the reminder patients get by themselves')); down();
      await say(`⏰ Reminder: ${b.name}, your visit with ${b.doctor} is ${b.day === 'Today' ? 'today' : 'on ' + b.day} at ${b.time}. Please bring your glasses, and someone to take you home. Are you coming?`, ['Yes, I\'m coming', 'Change the time']);
    }
    form.onsubmit = (e) => { e.preventDefault(); const v = input.value; input.value = ''; answer(v); };
    again.onclick = () => start(); start(first); return { start, focus: () => input.focus({ preventScroll: true }) };
  }

  const css = el('style', '', '.wa-weeks{flex:1 0 100%;display:flex;gap:6px}.wa-quick .wa-weeks button{flex:1;border-radius:6px;padding-left:6px;padding-right:6px}.wa-quick .wa-weeks button[aria-pressed=true]{background:#075e54;border-color:#075e54;color:#fff}.wa-quick button:disabled{background:#e4e8e7;color:#56625f;border-color:#c3ccca;cursor:default}'); document.head.append(css);
  const inline = document.querySelector('[data-wa-chat]'); if (inline) mount(inline);
  let pop, chat, from;
  const close = () => { pop.hidden = true; if (from) from.focus({ preventScroll: true }); };
  // Runs before the page's own button code, so no real WhatsApp number is opened from the sample.
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('[data-chat]'); if (!a) return;
    e.preventDefault(); e.stopImmediatePropagation(); from = a;
    if (!pop) { pop = el('div', 'wa-pop'); pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'WhatsApp demo chat'); document.body.append(pop); chat = mount(pop, close, a.dataset.chat); } else if (a.dataset.chat) chat.start(a.dataset.chat);
    pop.hidden = false; chat.focus();
  }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && pop && !pop.hidden) close(); });
})();
