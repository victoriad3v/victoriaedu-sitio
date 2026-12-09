/* Vico en reposo (busto) para el hero.
 *
 * Uso:  <div class="ve-busto" data-vico-busto="vico/busto.svg"></div>
 *       <script src="js/vico-busto.js" defer></script>
 *
 * Capas que corren juntas (como la capa "idle" de la maquina de estados):
 *   respiracion · cresta, aletas y plumas que se mecen · parpadeos al azar ·
 *   mirada que sigue al cursor (sin cursor: mira alrededor sola) · cabeza que
 *   acompana la mirada. Al hacer clic/tocar: ojos felices, boca abierta,
 *   saltito y destellos.
 * Se pausa fuera de pantalla. Con "reducir movimiento" se queda quieto.
 */
(() => {
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lim = (v, a, b) => Math.min(b, Math.max(a, v));
  const sigue = (actual, meta, k) => actual + (meta - actual) * k;
  const pivote = (el) => (el.dataset.p || "0 0").split(" ").map(Number);
  const NS = "http://www.w3.org/2000/svg";

  // Pseudoazar repetible (para que el reposo no se vea mecanico pero tampoco caotico)
  let semilla = 7;
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);

  async function montar(caja) {
    const res = await fetch(caja.dataset.vicoBusto);
    caja.innerHTML = await res.text();
    const svg = caja.querySelector("svg");
    if (!svg || quieto) return;
    animar(caja, svg);
  }

  function animar(caja, svg) {
    const $ = (s) => svg.querySelector(s);
    const $$ = (s) => [...svg.querySelectorAll(s)];
    const salto = $("#vb-salto");
    const hombros = $("#vb-hombros");
    const brazos = $("#vb-brazos");
    const torso = $("#vb-torso");
    const cabeza = $("#vb-cabeza");
    const crestas = $$(".vb-cresta").map((el) => ({ el, p: pivote(el) }));
    const aletas = $$(".vb-aleta").map((el) => ({ el, p: pivote(el), s: el.classList.contains("vb-izq") ? 1 : -1 }));
    const plumas = $$(".vb-pluma").map((el) => ({ el, p: pivote(el), s: el.classList.contains("vb-izq") ? 1 : -1 }));
    const cejas = $$(".vb-ceja").map((el) => ({ el, p: pivote(el), s: el.classList.contains("vb-izq") ? -1 : 1 }));
    const ojos = ["izquierda", "derecha"].map((lado) => {
      const g = $(`#vb-ojo-${lado}`);
      return { abierto: g.querySelector(".vb-ojo-abierto"), pupila: g.querySelector(".vb-pupila"), parpado: g.querySelector(".vb-parpado"), arco: g.querySelector(".vb-arco"), cy: Number(g.dataset.c.split(" ")[1]) };
    });
    const sonrisa = $("#vb-sonrisa");
    const bocaFeliz = $("#vb-boca-feliz");
    const destellos = $("#vb-destellos");

    // ---- mirada
    let puntero = null; // {x,y} en pantalla
    let ultimoMovimiento = -1e9;
    const mira = { x: 0, y: 0 };
    let paseo = { x: 0, y: 0, hasta: 0 };
    addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      puntero = { x: e.clientX, y: e.clientY };
      ultimoMovimiento = performance.now();
    }, { passive: true });

    const centroOjos = () => {
      const m = svg.getScreenCTM();
      if (!m) return { x: 0, y: 0 };
      return { x: m.a * 321 + m.c * 124 + m.e, y: m.b * 321 + m.d * 124 + m.f };
    };

    // ---- parpadeo
    let proxParpadeo = 1.2;
    let parpadeos = [];
    const programarParpadeo = (t) => {
      parpadeos = [t];
      if (azar() < 0.22) parpadeos.push(t + 0.26); // a veces doble
      proxParpadeo = t + 2.6 + azar() * 3.2;
    };
    const cierre = (t) => {
      let c = 0;
      for (const b of parpadeos) {
        const u = (t - b) / 0.17;
        if (u > 0 && u < 1) c = Math.max(c, Math.sin(Math.PI * u));
      }
      return c;
    };

    // ---- reaccion feliz (clic / toque)
    let feliz = -1e9;
    svg.style.cursor = "pointer";
    svg.addEventListener("pointerdown", () => {
      const t = performance.now() / 1000;
      if (t - feliz < 1.2) return;
      feliz = t;
      lanzarDestellos();
    });

    const COLORES = ["#FFD64A", "#19D3D8", "#2C4D9D", "#FFD64A"];
    const PUNTOS = [[232, 58], [410, 70], [246, 150], [400, 156]];
    function lanzarDestellos() {
      destellos.replaceChildren();
      PUNTOS.forEach(([x, y], i) => {
        const r = 7 + (i % 2) * 3;
        const k = r * 0.28;
        const p = document.createElementNS(NS, "path");
        p.setAttribute("d", `M0 ${-r} Q${k} ${-k} ${r} 0 Q${k} ${k} 0 ${r} Q${-k} ${k} ${-r} 0 Q${-k} ${-k} 0 ${-r} Z`);
        p.setAttribute("fill", COLORES[i]);
        p.setAttribute("stroke", "#051E45");
        p.setAttribute("stroke-width", "1.3");
        p.dataset.x = x; p.dataset.y = y; p.dataset.d = String(i * 0.06);
        destellos.append(p);
      });
    }

    // ---- bucle
    let vivo = true;
    new IntersectionObserver(([e]) => {
      const antes = vivo;
      vivo = e.isIntersecting;
      if (vivo && !antes) requestAnimationFrame(cuadro);
    }).observe(caja);

    const ojoFeliz = (tf) => (tf > 0.05 && tf < 1.25 ? 1 : 0);

    function cuadro(ms) {
      if (!vivo) return;
      const t = ms / 1000;
      const r = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 3.6); // respiracion
      const tf = t - feliz;
      const enFeliz = tf >= 0 && tf < 1.5;

      // mirada: cursor si se movio hace poco; si no, pasea
      let meta;
      if (puntero && ms - ultimoMovimiento < 2500) {
        const c = centroOjos();
        meta = { x: lim((puntero.x - c.x) / 380, -1, 1), y: lim((puntero.y - c.y) / 380, -1, 1) };
      } else {
        if (t > paseo.hasta) {
          const alFrente = azar() < 0.35; // a veces mira de frente
          paseo = { x: alFrente ? 0 : (azar() * 2 - 1) * 0.8, y: alFrente ? 0 : (azar() * 2 - 1) * 0.45, hasta: t + 1.6 + azar() * 2.4 };
        }
        meta = paseo;
      }
      if (enFeliz) meta = { x: 0, y: -0.2 };
      mira.x = sigue(mira.x, meta.x, 0.12);
      mira.y = sigue(mira.y, meta.y, 0.12);

      // parpadeo
      if (t > proxParpadeo) programarParpadeo(t);
      const c = cierre(t);

      // salto y aplaste de la reaccion
      let hop = 0, sy = 1;
      if (tf >= 0 && tf < 0.42) hop = -9 * Math.sin((Math.PI * tf) / 0.42);
      if (tf >= 0.42 && tf < 0.62) sy = 1 - 0.035 * Math.sin((Math.PI * (tf - 0.42)) / 0.2);
      salto.setAttribute("transform", `translate(321 278) scale(${(2 - sy).toFixed(4)} ${sy.toFixed(4)}) translate(-321 -278) translate(0 ${hop.toFixed(2)})`);

      // cuerpo respira
      hombros.setAttribute("transform", `translate(0 ${(-1.3 * r).toFixed(3)})`);
      brazos.setAttribute("transform", `translate(0 ${(-1.3 * r).toFixed(3)})`);
      torso.setAttribute("transform", `translate(0 ${(-1.0 * r).toFixed(3)})`);

      // cabeza: respira, acompana la mirada y se ladea despacio
      const ladeo = 1.6 * Math.sin((2 * Math.PI * t) / 11) + 3.2 * mira.x;
      cabeza.setAttribute("transform", `translate(${(1.6 * mira.x).toFixed(3)} ${(-1.45 * r + 1.2 * mira.y).toFixed(3)}) rotate(${ladeo.toFixed(3)} 321 168)`);

      // cresta (con latigazo en el salto), aletas y plumas
      const latigo = tf >= 0 && tf < 1.2 ? -11 * Math.exp(-tf * 4) * Math.cos(tf * 13) : 0;
      crestas.forEach(({ el, p }, i) => {
        const a = 1.4 * Math.sin((2 * Math.PI * t) / 3.6 - 1.4 - i * 0.5) - 1.1 * mira.x + latigo * (1 - i * 0.12);
        el.setAttribute("transform", `rotate(${a.toFixed(3)} ${p[0]} ${p[1]})`);
      });
      aletas.forEach(({ el, p, s }, i) => {
        const a = s * (1.8 * Math.sin((2 * Math.PI * t) / 3.6 - 1.6 - i * 0.6) + (enFeliz ? 5 * Math.exp(-tf * 3) : 0));
        el.setAttribute("transform", `rotate(${a.toFixed(3)} ${p[0]} ${p[1]})`);
      });
      plumas.forEach(({ el, p, s }, i) => {
        const a = s * 1.2 * Math.sin((2 * Math.PI * t) / 3.6 - 1.2 - (i % 6) * 0.15);
        el.setAttribute("transform", `rotate(${a.toFixed(3)} ${p[0]} ${p[1]})`);
      });

      // ojos: pupilas siguen la mirada; parpadeo aplasta el ojo
      const fe = ojoFeliz(tf);
      ojos.forEach((o) => {
        o.pupila.setAttribute("transform", `translate(${(2.7 * mira.x).toFixed(3)} ${(2.3 * mira.y).toFixed(3)})`);
        const s = 1 - 0.92 * c;
        o.abierto.setAttribute("transform", `translate(0 ${o.cy}) scale(1 ${s.toFixed(4)}) translate(0 ${-o.cy})`);
        o.abierto.setAttribute("opacity", String(1 - fe));
        o.arco.setAttribute("opacity", String(fe));
      });

      // cejas: suben al mirar arriba y en la reaccion
      const cejaY = -1.6 * Math.max(0, -mira.y) - (enFeliz ? 3 * Math.min(1, tf * 6) * (tf < 1.2 ? 1 : 0) : 0);
      cejas.forEach(({ el, p }) => el.setAttribute("transform", `translate(0 ${cejaY.toFixed(3)}) rotate(0 ${p[0]} ${p[1]})`));

      // boca
      const bocaAbierta = tf > 0.08 && tf < 1.2 ? 1 : 0;
      sonrisa.setAttribute("opacity", String(1 - bocaAbierta));
      bocaFeliz.setAttribute("opacity", String(bocaAbierta));

      // destellos
      for (const d of destellos.children) {
        const u = tf - Number(d.dataset.d);
        const v = u <= 0 ? 0 : u < 0.25 ? u / 0.25 : u < 0.8 ? 1 : Math.max(0, 1 - (u - 0.8) / 0.35);
        d.setAttribute("transform", `translate(${d.dataset.x} ${Number(d.dataset.y) - 10 * Math.min(1, u * 2)}) rotate(${(u * 120).toFixed(1)}) scale(${(v * (1 + 0.15 * Math.sin(u * 14))).toFixed(3)})`);
        d.setAttribute("opacity", String(v));
      }

      requestAnimationFrame(cuadro);
    }
    requestAnimationFrame(cuadro);
  }

  const iniciar = () => document.querySelectorAll("[data-vico-busto]").forEach(montar);
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", iniciar) : iniciar();
})();
