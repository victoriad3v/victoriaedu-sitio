/* =====================================================================
   VictoriaEDU · web SOBRIA · MOVIMIENTO (sin dependencias)
   Cargar con <script src="js/ve.js" defer>. Hace tres cosas:
     1. .es-visible en [data-revela] y .ve-barras al entrar en pantalla.
     2. Linea bajo la cabecera al bajar (.con-linea).
     3. Estrellas: azules tenues detras de la pagina (.ve-firmamento) y
        blancas en el pie (.ve-pie canvas.ve-estrellas). Solo mientras se ven.
   Respeta prefers-reduced-motion.
   ===================================================================== */
(() => {
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. Aparecer al entrar ------------------------------------------ */
  const objetivos = document.querySelectorAll("[data-revela], .ve-barras");
  document.querySelectorAll("[data-revela]").forEach((el) => { const r = el.getAttribute("data-revela"); if (r) el.style.setProperty("--retraso", r); });
  if (quieto || !("IntersectionObserver" in window)) objetivos.forEach((el) => el.classList.add("es-visible"));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("es-visible"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
    objetivos.forEach((el) => io.observe(el));
  }

  /* 2. Cabecera ---------------------------------------------------- */
  const cab = document.querySelector(".ve-cabecera");
  if (cab) { const f = () => cab.classList.toggle("con-linea", scrollY > 8); addEventListener("scroll", f, { passive: true }); f(); }

  /* 3. Estrellas: de dia (puntitos azules tenues, fijos detras de toda la pagina)
        y de noche (blancas, en el pie). Solo se pintan mientras se ven. */
  const azar = (s) => { const x = Math.sin(s * 9301 + 49297) * 233280; return x - Math.floor(x); };
  const cielo = (lienzo, caja, modo) => {
    const ctx = lienzo.getContext("2d");
    const dia = modo === "dia";
    let w = 0, h = 0, estrellas = [], visible = true, ultimo = 0;
    const prepara = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      w = dia ? innerWidth : caja.clientWidth; h = dia ? innerHeight : caja.clientHeight;
      lienzo.width = w * dpr; lienzo.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(dia ? 70 : 140, Math.round((w * h) / (dia ? 16000 : 6500)));
      estrellas = Array.from({ length: n }, (_, i) => ({ x: azar(i + 1) * w, y: azar(i + 999) * h, r: (dia ? 0.8 : 0.5) + azar(i + 1999) ** 3 * (dia ? 1.6 : 1.7), f: azar(i + 2999) * 6.28, v: 0.4 + azar(i + 3999) * 1.1, c: azar(i + 4999) }));
    };
    const pinta = (t) => {
      ctx.clearRect(0, 0, w, h);
      for (const e of estrellas) {
        const brillo = quieto ? 0.7 : 0.5 + 0.5 * Math.sin(t / 1000 * e.v + e.f);
        if (dia) { ctx.globalAlpha = 0.12 + 0.28 * brillo; ctx.fillStyle = e.c > 0.7 ? "#58A9C0" : "#2C4D9D"; ctx.shadowBlur = 0; }
        else { ctx.globalAlpha = 0.3 + 0.7 * brillo; ctx.fillStyle = "#fff"; ctx.shadowBlur = e.r > 1.4 ? e.r * 4 : 0; ctx.shadowColor = "rgba(200,220,255,.9)"; }
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 6.2832); ctx.fill();
      }
    };
    const ciclo = (t) => { if (visible && !document.hidden && t - ultimo > 60) { pinta(t); ultimo = t; } requestAnimationFrame(ciclo); };
    prepara(); pinta(0);
    addEventListener("resize", () => { prepara(); pinta(performance.now()); });
    if (!quieto) {
      if (!dia) new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(caja);
      requestAnimationFrame(ciclo);
    }
  };
  document.querySelectorAll(".ve-firmamento canvas").forEach((l) => cielo(l, l.parentElement, "dia"));
  document.querySelectorAll(".ve-pie .ve-estrellas, .vic-footer .ve-estrellas").forEach((l) => cielo(l, l.parentElement, "noche"));
})();
