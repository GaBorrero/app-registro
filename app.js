/* =========================================================
   Registro de Información · MVP — lógica de la app
   Navegación entre pantallas, formulario de entrega/recepción,
   escaneo, comprobante, estadísticas, ajustes y notificaciones.
   Los datos se guardan en el navegador (localStorage).
   ========================================================= */
(() => {
  "use strict";

  /* ---------- Utilidades ---------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem("gun19:" + key); return v ? JSON.parse(v) : fallback; }
      catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem("gun19:" + key, JSON.stringify(value)); } catch { /* sin almacenamiento */ }
    },
    clear() {
      try { Object.keys(localStorage).filter(k => k.startsWith("gun19:")).forEach(k => localStorage.removeItem(k)); } catch {}
    }
  };

  const pad = (n, len = 2) => String(n).padStart(len, "0");
  const fmtHour = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const MESES = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  const fmtDate = d => `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()} a las ${d.getHours()}:${pad(d.getMinutes())} h`;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));

  /* ---------- Íconos (trazo 1.8, estilo Material Symbols) ---------- */
  const P = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  const ICONS = {
    back:     `<path d="M19 12H5M11 6l-6 6 6 6"/>`,
    chev:     `<path d="M9 6l6 6-6 6"/>`,
    bell:     `<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16z"/><path d="M10 20a2 2 0 0 0 4 0"/>`,
    tune:     `<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>`,
    heart:    `<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>`,
    box:      `<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9M8 5.3l8 4.4"/>`,
    check:    `<path d="M5 12.5l4.5 4.5L19 7.5"/>`,
    checkAll: `<path d="M2 12.5l4 4 9-9M12 16.5l1 1 9-9"/>`,
    person:   `<circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/>`,
    chart:    `<path d="M5 20V10M10 20V4M15 20v-7M20 20v-4M3 20h18"/>`,
    warn:     `<path d="M12 3l10 18H2L12 3z"/><path d="M12 10v5M12 18h.01"/>`,
    save:     `<path d="M5 3h11l3 3v15H5V3z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>`,
    gear:     `<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>`,
    globe:    `<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>`,
    shield:   `<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>`,
    update:   `<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>`,
    calendar: `<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>`,
    cloud:    `<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z"/><path d="M9.5 13.5l2 2 3.5-3.5"/>`,
    home:     `<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4v-9z"/>`,
    search:   `<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>`,
    pin:      `<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>`,
    camera:   `<path d="M4 8h3l2-3h6l2 3h3v11H4V8z"/><circle cx="12" cy="13" r="3.5"/>`,
    download: `<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>`,
    history:  `<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 3"/>`,
    trash:    `<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>`,
    external: `<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>`,
    signal:   `<path d="M4 18v-2M9 18v-5M14 18v-8M19 18V6" stroke-width="2.4"/>`,
    wifi:     `<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1" fill="currentColor"/>`,
    battery:  `<rect x="3" y="7" width="16" height="10" rx="2"/><rect x="5" y="9" width="12" height="6" rx="1" fill="currentColor" stroke="none"/><path d="M21 10.5v3"/>`
  };
  const icon = (name, size = 24) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" ${P} aria-hidden="true">${ICONS[name] || ""}</svg>`;

  function paintIcons(ctx = document) {
    $$("[data-icon]", ctx).forEach(el => {
      if (el.dataset.painted) return;
      const small = el.closest(".tabs, .link-btn--sm, .search");
      el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon, small ? 20 : 24));
      el.dataset.painted = "1";
    });
  }

  function paintStatusBars() {
    const tick = () => {
      const t = fmtHour(new Date());
      $$("[data-statusbar]").forEach(sb => {
        sb.innerHTML = `<span>${t}</span><span class="statusbar__icons">${icon("signal", 16)}${icon("wifi", 16)}${icon("battery", 18)}</span>`;
      });
      $$(".statusbar--text span:first-child").forEach(s => (s.textContent = t));
    };
    tick();
    setInterval(tick, 30000);
  }

  /* ---------- Toast y confirmación ---------- */
  let toastTimer;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2600);
  }
  function confirmBox(msg) {
    return new Promise(resolve => {
      const dlg = $("#dialog");
      $("#dialogMsg").textContent = msg;
      dlg.hidden = false;
      const done = ok => { dlg.hidden = true; $("#dialogYes").onclick = $("#dialogNo").onclick = null; resolve(ok); };
      $("#dialogYes").onclick = () => done(true);
      $("#dialogNo").onclick = () => done(false);
    });
  }

  /* ---------- Navegación ---------- */
  const history = [];
  let current = null;

  function go(name, { push = true } = {}) {
    const next = $(`[data-screen="${name}"]`);
    if (!next) { toast("Pantalla pendiente en el diseño"); return; }
    if (current && push && current !== name) history.push(current);
    $$(".screen").forEach(s => s.classList.remove("is-active"));
    next.classList.add("is-active");
    next.scrollTop = 0;
    current = name;
    if (name !== "escanear") stopCamera();
    hooks[name]?.();
  }
  function back() { go(history.pop() || "inicio", { push: false }); }

  document.addEventListener("click", e => {
    const t = e.target.closest("[data-go], [data-back], [data-go-mode], [data-toast]");
    if (!t) return;
    if (t.tagName === "A") e.preventDefault();
    if (t.dataset.toast) return toast(t.dataset.toast);
    if (t.hasAttribute("data-back")) return back();
    if (t.dataset.goMode) return startRegistro(t.dataset.goMode);
    if (t.dataset.go === "perfil-pendiente") return toast("Perfil: pantalla pendiente en el diseño");
    go(t.dataset.go);
  });

  /* ---------- Modos: entrega / recepción ---------- */
  const MODES = {
    entrega: {
      prefijo: "ENT", etiqueta: "ENTREGA",
      titulo: "Entrega de donaciones", formTitulo: "Datos de la entrega",
      formDesc: "Completa la información para registrar esta entrega.",
      seccion: "INFORMACIÓN DE LA ENTREGA", persona: "Beneficiario *", personaCorta: "Beneficiario",
      articulos: "Artículos de la entrega", botonRegistrar: "Registrar entrega manual",
      exitoTitulo: "¡Entrega registrada!", exitoDesc: "Tu entrega se registró correctamente en el sistema.",
      resumen: "RESUMEN DE ENTREGA", folioLabel: "Folio de entrega",
      errorTitulo: "No pudimos registrar la entrega", errorDesc: "Ocurrió un problema de conexión. La entrega aún no está registrada.",
      pendiente: "ENTREGA PENDIENTE", statsTitulo: "Tus entregas", statsDesc: "Veces que entregaste cada tipo de ayuda.",
      actividad: "Entrega registrada"
    },
    recepcion: {
      prefijo: "REC", etiqueta: "RECEPCIÓN",
      titulo: "Recepción de donaciones", formTitulo: "Datos de recepción",
      formDesc: "Completa la información para registrar esta recepción.",
      seccion: "INFORMACIÓN DE LA RECEPCIÓN", persona: "Donante *", personaCorta: "Donante",
      articulos: "Artículos de la recepción", botonRegistrar: "Registrar recepción manual",
      exitoTitulo: "¡Recepción registrada!", exitoDesc: "Tu recepción se registró correctamente en el sistema.",
      resumen: "RESUMEN DE RECEPCIÓN", folioLabel: "Folio de recepción",
      errorTitulo: "No pudimos registrar la recepción", errorDesc: "Ocurrió un problema de conexión. La recepción aún no está registrada.",
      pendiente: "RECEPCIÓN PENDIENTE", statsTitulo: "Tus donaciones", statsDesc: "Veces que recibiste cada tipo de ayuda.",
      actividad: "Donación registrada"
    }
  };

  let mode = "entrega";
  let draft = null;   // registro en edición o pendiente de reintento

  function applyModeTexts() {
    const m = MODES[mode];
    $$("[data-text]").forEach(el => {
      const k = el.dataset.text;
      if (m[k] !== undefined) el.textContent = m[k];
    });
  }

  function nextCode() {
    const n = store.get("seq", 247) + 1;
    store.set("seq", n);
    return `DN-${pad(n, 4)}`;
  }

  function setCode(code, scanned = false) {
    draft.codigo = code;
    $("#codeLabel").textContent = `${MODES[mode].etiqueta} ${code}`;
    $(".code-chip").classList.toggle("is-scanned", scanned);
  }

  function startRegistro(m) {
    mode = m;
    draft = { modo: m };
    $("#regForm").reset();
    $$(".field").forEach(f => f.classList.remove("has-error"));
    applyModeTexts();
    setCode(nextCode());
    go("form");
  }

  function readForm() {
    draft.persona = $("#inpPersona").value.trim();
    draft.articulos = $$('input[name="articulo"]:checked').map(c => c.value);
    draft.obs = $("#inpObs").value.trim();
  }

  function validate() {
    const field = $("#inpPersona").closest(".field");
    const ok = draft.persona.length > 0;
    field.classList.toggle("has-error", !ok);
    if (!ok) $("#inpPersona").focus();
    return ok;
  }

  $("#inpPersona").addEventListener("input", e => {
    if (e.target.value.trim()) e.target.closest(".field").classList.remove("has-error");
  });

  async function submit() {
    readForm();
    if (!validate()) { toast("Completa los campos obligatorios"); return; }
    const btn = $("#btnRegistrar");
    btn.disabled = true;
    btn.textContent = "Registrando…";
    await new Promise(r => setTimeout(r, 700)); // simula envío al servidor
    btn.disabled = false;
    applyModeTexts();

    if (!navigator.onLine) { showError(); return; }

    const folioN = store.get("folio", 1247) + 1;
    store.set("folio", folioN);
    const now = new Date();
    const rec = { ...draft, folio: `${MODES[mode].prefijo}-${pad(folioN, 6)}`, fecha: now.toISOString() };
    const all = store.get("registros", []);
    all.unshift(rec);
    store.set("registros", all);
    showSuccess(rec, now);
  }

  const itemsText = arr => (arr && arr.length ? arr.join(", ") : "Sin selección");

  function showSuccess(rec, date) {
    $("#rcId").textContent = `${mode === "entrega" ? "Entrega" : "Recepción"} ${rec.codigo}`;
    $("#rcPersona").textContent = rec.persona;
    $("#rcItems").textContent = itemsText(rec.articulos);
    $("#rcObs").textContent = rec.obs || "—";
    $("#rcFolio").textContent = rec.folio;
    $("#rcFecha").textContent = `Guardado el ${fmtDate(date)}`;
    go("exito");
  }

  function showError() {
    const m = MODES[mode];
    $("#erId").textContent = `${mode === "entrega" ? "Entrega" : "Recepción"} ${draft.codigo}`;
    $("#erPersona").textContent = `${m.personaCorta}: ${draft.persona}`;
    $("#erItems").textContent = `${m.articulos}: ${itemsText(draft.articulos)}`;
    $("#erObs").textContent = draft.obs || "—";
    go("error");
  }

  $("#btnRegistrar").addEventListener("click", submit);
  $("#regForm").addEventListener("submit", e => { e.preventDefault(); submit(); });
  $("#btnReintentar").addEventListener("click", () => { go("form", { push: false }); submit(); });

  /* ---------- Escáner (cámara + BarcodeDetector si existe) ---------- */
  let stream = null, scanTimer = null, detectLoop = null;

  function stopCamera() {
    clearTimeout(scanTimer);
    cancelAnimationFrame(detectLoop);
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
  }

  function codeFound(code) {
    stopCamera();
    $("#scanStatus").textContent = "Código detectado";
    setCode(code, true);
    toast(`Código ${code} leído`);
    setTimeout(() => go("form", { push: false }), 500);
  }

  async function startScan() {
    $("#scanStatus").textContent = "Buscando código…";
    const video = $("#camVideo");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("sin cámara");
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      video.srcObject = stream;
      await video.play();
      if ("BarcodeDetector" in window) {
        const detector = new window.BarcodeDetector({ formats: ["qr_code", "code_128", "ean_13", "code_39"] });
        const loop = async () => {
          try {
            const codes = await detector.detect(video);
            if (codes.length) return codeFound(codes[0].rawValue);
          } catch { /* sigue intentando */ }
          detectLoop = requestAnimationFrame(loop);
        };
        loop();
        return;
      }
    } catch {
      $("#scanStatus").textContent = "Cámara no disponible · modo demostración";
    }
    // Sin lector compatible: simula una lectura para la demostración
    scanTimer = setTimeout(() => codeFound(`DN-${pad(Math.floor(Math.random() * 9000) + 1000, 4)}`), 2500);
  }

  /* ---------- Actividad reciente (Inicio) ---------- */
  const SAMPLE_ACTIVITY = [
    { modo: "recepcion", articulos: ["Alimentos"], fecha: null, hora: "10:30" },
    { modo: "entrega", articulos: ["Ropa"], fecha: null, hora: "09:15" }
  ];

  function renderActivity() {
    const regs = store.get("registros", []);
    const list = regs.length ? regs.slice(0, 3) : SAMPLE_ACTIVITY;
    $("#activityList").innerHTML = list.map(r => `
      <li>
        <span class="activity__ic">${icon("check", 19)}</span>
        <span>
          <b>${MODES[r.modo].actividad}</b>
          <small>${esc(itemsText(r.articulos))} · Completada</small>
        </span>
        <span class="activity__time">${r.hora || fmtHour(new Date(r.fecha))}</span>
      </li>`).join("");
  }

  /* ---------- Estadísticas ---------- */
  const CATS = ["Mercado", "Agua", "Aseo", "Ropa"];
  const DIAS = ["L", "M", "X", "J", "V", "S", "D"];
  const SAMPLE_STATS = { cats: [12, 8, 6, 4], dias: [3, 4, 0, 5, 6, 0, 6] };
  let period = "semana";

  function periodStart() {
    const d = new Date(); d.setHours(0, 0, 0, 0);
    if (period === "semana") d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    if (period === "mes") d.setDate(1);
    if (period === "anio") { d.setMonth(0); d.setDate(1); }
    return d;
  }

  function renderStats() {
    const from = periodStart();
    const regs = store.get("registros", []).filter(r => r.modo === mode && new Date(r.fecha) >= from);
    const real = regs.length > 0;
    const badge = $("#statsBadge");
    badge.textContent = real ? "Tus datos" : "Ejemplo";
    badge.classList.toggle("is-real", real);

    const cats = real ? CATS.map(c => regs.filter(r => r.articulos.includes(c)).length) : SAMPLE_STATS.cats;
    const dias = real
      ? DIAS.map((_, i) => regs.filter(r => (new Date(r.fecha).getDay() + 6) % 7 === i).length)
      : SAMPLE_STATS.dias;

    $("#catGrid").innerHTML = CATS.map((c, i) => `
      <div class="cat"><span>${c === "Mercado" ? "Mercados" : c}</span><div><b>${cats[i]}</b><em>veces</em></div></div>`).join("");

    const total = dias.reduce((a, b) => a + b, 0);
    const activos = dias.filter(Boolean).length;
    $("#mSes").textContent = total;
    $("#mSesNote").textContent = real ? "registros en el período" : "+20 % vs. anterior";
    $("#mDias").textContent = `${activos} de 7`;
    $("#mDiasPct").textContent = `${Math.round((activos / 7) * 100)} % de la semana`;
    $("#chartTotal").textContent = `${total} en total`;

    const max = Math.max(...dias, 1);
    $("#chartPlot").innerHTML = dias.map((v, i) => `
      <div class="bar"><span>${v}</span><i style="height:${(v / max) * 80}px"></i><em>${DIAS[i]}</em></div>`).join("");
  }

  $("#periodo").addEventListener("click", e => {
    const b = e.target.closest("[data-period]");
    if (!b) return;
    period = b.dataset.period;
    $$("#periodo button").forEach(x => x.classList.toggle("is-active", x === b));
    renderStats();
  });

  /* ---------- Apariencia (tema) ---------- */
  const mql = window.matchMedia("(prefers-color-scheme: dark)");
  function applyTheme() {
    const cfg = store.get("tema", { modo: "light", sistema: false });
    const dark = cfg.sistema ? mql.matches : cfg.modo === "dark";
    document.body.classList.toggle("theme-dark", dark);
    $("#phone").classList.toggle("theme-dark", dark);
    $(`input[name="theme"][value="${cfg.modo}"]`).checked = true;
    $("#swSystem").checked = cfg.sistema;
    $$('input[name="theme"]').forEach(r => (r.disabled = cfg.sistema));
  }
  $$('input[name="theme"]').forEach(r => r.addEventListener("change", () => {
    store.set("tema", { ...store.get("tema", {}), modo: r.value, sistema: false });
    applyTheme();
  }));
  $("#swSystem").addEventListener("change", e => {
    store.set("tema", { ...store.get("tema", { modo: "light" }), sistema: e.target.checked });
    applyTheme();
  });
  mql.addEventListener?.("change", applyTheme);

  /* ---------- Notificaciones ---------- */
  const DEFAULT_NOTIFS = [
    { id: 1, icon: "shield",   titulo: "Tu cuenta está protegida",   texto: "Se inició sesión desde un nuevo dispositivo.", meta: "Hace 5 min · Seguridad",   dia: "HOY",  leida: false, archivada: false },
    { id: 2, icon: "update",   titulo: "Hay una actualización lista", texto: "Descubre las mejoras de la última versión.",   meta: "Hace 28 min · Sistema",    dia: "HOY",  leida: false, archivada: false },
    { id: 3, icon: "calendar", titulo: "Tu recordatorio de hoy",      texto: "Tienes una tarea pendiente por revisar.",      meta: "Hace 1 h · Recordatorios", dia: "HOY",  leida: false, archivada: false },
    { id: 4, icon: "cloud",    titulo: "Todo está sincronizado",      texto: "Tus cambios se guardaron correctamente.",      meta: "Ayer, 18:42 · Actividad",  dia: "AYER", leida: true,  archivada: false }
  ];
  let notifs = store.get("notifs", DEFAULT_NOTIFS);
  let notifFilter = "todas";

  function renderNotifs() {
    const unread = notifs.filter(n => !n.leida && !n.archivada).length;
    $("#chipUnread").textContent = unread;
    $("#btnMarkAll").style.visibility = unread ? "visible" : "hidden";
    $(".counter").innerHTML = unread ? `<b id="unreadCount">${unread}</b> sin leer` : "Sin notificaciones pendientes";

    const visible = notifs.filter(n =>
      notifFilter === "archivadas" ? n.archivada :
      notifFilter === "noleidas" ? !n.leida && !n.archivada : !n.archivada);

    const list = $("#notifList");
    if (!visible.length) {
      list.innerHTML = `
        <div class="empty">
          <div class="empty__badge">${icon("bell", 38)}</div>
          <h3>Aún no hay notificaciones</h3>
          <p>Cuando tengas novedades, aparecerán aquí.<br>Te avisaremos de lo importante.</p>
          <button class="btn btn--outline" data-go="configuracion">Configurar notificaciones</button>
        </div>`;
      return;
    }
    let html = "", lastDay = "";
    visible.forEach(n => {
      if (n.dia !== lastDay) {
        const nuevas = visible.filter(x => x.dia === n.dia && !x.leida).length;
        html += `<p class="notif-day"><span>${n.dia}</span>${nuevas ? `<span>${nuevas} nuevas</span>` : ""}</p>`;
        lastDay = n.dia;
      }
      html += `
        <button class="notif ${n.leida ? "is-read" : ""}" data-notif="${n.id}">
          <span class="notif__ic">${icon(n.icon, 19)}</span>
          <span><b>${esc(n.titulo)}</b><p>${esc(n.texto)}</p><small>${esc(n.meta)}</small></span>
          ${n.leida ? "" : '<i class="notif__dot"></i>'}
        </button>`;
    });
    html += `<p class="notif-end">Estás al día con tus notificaciones anteriores.</p>`;
    list.innerHTML = html;
  }

  $("#notifList").addEventListener("click", e => {
    const b = e.target.closest("[data-notif]");
    if (!b) return;
    const n = notifs.find(x => x.id === +b.dataset.notif);
    if (n.leida) { n.archivada = !n.archivada; toast(n.archivada ? "Notificación archivada" : "Notificación restaurada"); }
    else n.leida = true;
    store.set("notifs", notifs);
    renderNotifs();
  });
  $("#btnMarkAll").addEventListener("click", () => {
    notifs.forEach(n => (n.leida = true));
    store.set("notifs", notifs);
    renderNotifs();
  });
  $("#notifFilters").addEventListener("click", e => {
    const c = e.target.closest("[data-filter]");
    if (!c) return;
    notifFilter = c.dataset.filter;
    $$("#notifFilters .chip").forEach(x => x.classList.toggle("is-active", x === c));
    renderNotifs();
  });

  /* ---------- Idioma ---------- */
  const LANGS = [
    { code: "es", name: "Español",   native: "" },
    { code: "en", name: "English",   native: "Inglés" },
    { code: "pt", name: "Português", native: "Portugués" },
    { code: "fr", name: "Français",  native: "Francés" },
    { code: "de", name: "Deutsch",   native: "Alemán" },
    { code: "it", name: "Italiano",  native: "Italiano" }
  ];
  let langSel = store.get("idioma", "es");

  function renderLangs(filter = "") {
    const f = filter.toLowerCase();
    $("#langList").innerHTML = LANGS
      .filter(l => (l.name + l.native).toLowerCase().includes(f))
      .map(l => `
        <label class="lang-item">
          <span>${l.name}${l.native ? `<small>${l.native}</small>` : ""}</span>
          <input type="radio" name="lang" value="${l.code}" ${langSel === l.code ? "checked" : ""}><span class="radio"></span>
        </label>`).join("") || `<p class="hint hint--center">Sin resultados</p>`;
  }
  $("#langSearch").addEventListener("input", e => renderLangs(e.target.value));
  $("[data-screen='idioma']").addEventListener("change", e => {
    if (e.target.name === "lang") langSel = e.target.value;
  });
  $("#btnSaveLang").addEventListener("click", () => {
    store.set("idioma", langSel);
    updateLangLabel();
    toast("Idioma guardado");
    go("configuracion", { push: false });
  });
  function updateLangLabel() {
    const dev = (navigator.language || "es").slice(0, 2);
    const devName = LANGS.find(l => l.code === dev)?.name || navigator.language;
    $("#deviceLang").textContent = `Actual: ${devName}`;
    $("#lblIdioma").textContent = langSel === "device" ? `Dispositivo (${devName})` : LANGS.find(l => l.code === langSel)?.name;
    const devRadio = $('.lang-device input');
    devRadio.checked = langSel === "device";
  }

  /* ---------- Privacidad ---------- */
  const prefs = store.get("privacidad", {});
  $$("[data-pref]").forEach(sw => {
    if (prefs[sw.dataset.pref] !== undefined) sw.checked = prefs[sw.dataset.pref];
    sw.addEventListener("change", () => {
      prefs[sw.dataset.pref] = sw.checked;
      store.set("privacidad", prefs);
      toast("Preferencia guardada");
    });
  });

  $("#btnExport").addEventListener("click", () => {
    const data = { exportado: new Date().toISOString(), registros: store.get("registros", []) };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "mis-datos-registro.json" });
    a.click();
    URL.revokeObjectURL(a.href);
    toast("Copia de tus datos descargada");
  });
  $("#btnClear").addEventListener("click", async () => {
    if (!await confirmBox("¿Borrar todo el historial de registros guardado en este dispositivo?")) return;
    store.set("registros", []);
    renderActivity();
    toast("Historial borrado");
  });
  $("#btnDelete").addEventListener("click", async () => {
    if (!await confirmBox("Esta acción elimina tu cuenta y todos tus datos de forma permanente. ¿Continuar?")) return;
    store.clear();
    location.reload();
  });

  /* ---------- Login ---------- */
  $("#chkTerms").addEventListener("change", e => ($("#btnGoogle").disabled = !e.target.checked));
  $("#btnGoogle").addEventListener("click", () => {
    // Punto de integración: aquí va Google Identity Services / Firebase Auth.
    store.set("sesion", { inicio: new Date().toISOString() });
    history.length = 0;
    toast("Sesión iniciada");
    go("inicio", { push: false });
  });

  /* ---------- Hooks al entrar a cada pantalla ---------- */
  const hooks = {
    inicio: renderActivity,
    form: applyModeTexts,
    escanear: startScan,
    exito: applyModeTexts,
    error: applyModeTexts,
    estadisticas: () => { applyModeTexts(); renderStats(); },
    notificaciones: renderNotifs,
    idioma: () => { $("#langSearch").value = ""; renderLangs(); updateLangLabel(); }
  };

  /* ---------- Arranque ---------- */
  paintIcons();
  paintStatusBars();
  applyTheme();
  updateLangLabel();
  draft = { modo: mode };
  go("splash", { push: false });
  setTimeout(() => {
    const logged = store.get("sesion", null);
    go(logged ? "inicio" : "bienvenida", { push: false });
  }, 1600);
})();
