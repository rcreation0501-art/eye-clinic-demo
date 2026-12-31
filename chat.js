/* The booking panel: the patient's chat beside the clinic's screen. SAMPLE ONLY, sends and saves nothing.
   Shows in <div data-panel></div>; every [data-chat] button opens it over the page. */
(() => {
  const src = (service) => '../clinic-demo/?' + new URLSearchParams({ embed: 1, type: 'eye', name: (window.clinicName || 'Clear Sight Eye Clinic').slice(0, 40), ...(service ? { service } : {}) });
  const frame = (service) => { const f = document.createElement('iframe'); f.title = 'Booking sample: patient and clinic side by side'; f.src = src(service); return f; };
  const spot = document.querySelector('[data-panel]'), inline = frame(); inline.loading = 'lazy'; spot.append(inline);
  addEventListener('message', (e) => { const h = e.source === inline.contentWindow && e.origin === location.origin && Number(e.data && e.data.clinicPanel); if (h > 300 && h < 4000) inline.style.height = h + 'px'; });
  const pop = document.createElement('dialog'); pop.className = 'bookpop'; pop.setAttribute('aria-label', 'Booking sample');
  const bar = document.createElement('div'), title = document.createElement('strong'), shut = document.createElement('button'), room = document.createElement('div');
  bar.className = 'bookbar'; room.className = 'bookroom'; shut.type = 'button'; shut.textContent = 'Close'; shut.onclick = () => pop.close(); bar.append(title, shut); pop.append(bar, room); document.body.append(pop);
  pop.addEventListener('close', () => { room.textContent = ''; document.documentElement.style.overflow = ''; });
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('[data-chat]'); if (!a) return;
    e.preventDefault(); e.stopImmediatePropagation(); title.textContent = 'Booking at ' + (window.clinicName || 'Clear Sight Eye Clinic'); room.replaceChildren(frame(a.dataset.chat)); document.documentElement.style.overflow = 'hidden'; pop.showModal();
  }, true);
})();
