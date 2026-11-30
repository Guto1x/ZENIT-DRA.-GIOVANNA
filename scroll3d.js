/* =========================================================
   Um único dente percorre a página:
   nome → (sai por baixo; a cena da Dra. fica só com ela) → endodontia, onde ele para
   Descer avança, subir volta, parar congela.

   O caminho é feito de vagas ([data-slot]) no HTML: para mudar
   onde o dente passa, mova a vaga no CSS.
   Sem JS, com movimento reduzido, economia de dados ou tela
   muito baixa, a página fica estática e completa.
   ========================================================= */
(() => {
  const root = document.documentElement;
  const header = document.querySelector(".header");
  const act = document.querySelector(".act");
  const endo = document.querySelector(".endo3d");
  if (!act || !endo) return;

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const $ = s => document.querySelector(s);

  /* ---------- Cor do cabeçalho conforme a seção atrás dele ---------- */
  // com seções que se cobrem, vale a última do HTML: é a que está por cima
  const themed = [...document.querySelectorAll("[data-theme]")];
  let panelOpen = 0;
  const themeHeader = () => {
    const y = 36;
    const over = el => { const r = el.getBoundingClientRect(); return r.top <= y && r.bottom > y; };
    const front = themed.filter(over).pop();
    header.classList.toggle("is-dark", front ? front.dataset.theme === "dark" : panelOpen > 0.9 && over(act));
  };
  addEventListener("scroll", themeHeader, { passive: true });
  addEventListener("resize", themeHeader);
  themeHeader();

  const conn = navigator.connection || {};
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const short = matchMedia("(max-height: 560px)");
  const narrow = matchMedia("(max-width: 920px)");
  if (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "")) return;

  const small = narrow.matches; // tamanho das imagens: decidido uma vez, ao abrir
  const dir = small ? "m" : "d";

  /* ---------- Sequência de imagens desenhada em um canvas ---------- */
  function flipbook(canvas, base, count, loop) {
    const ctx = canvas.getContext("2d");
    const frames = new Array(count);
    let wanted = 0, drawn = -1, started = null;
    const nearest = i => {
      for (let d = 0; d < count; d++)
        for (const n of [i - d, i + d]) {
          const k = loop ? ((n % count) + count) % count : n;
          if (frames[k]) return k;
        }
      return -1;
    };
    const paint = () => {
      const i = nearest(wanted);
      if (i < 0 || i === drawn) return;
      const img = frames[i];
      if (canvas.width !== img.naturalWidth) {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      drawn = i;
      canvas.dataset.frame = i;
    };
    const load = i => new Promise(done => {
      const img = new Image();
      img.onload = () => (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => {
        frames[i] = img;
        paint();
        done(true);
      });
      img.onerror = () => done(false);
      img.src = `${base}/${dir}/${String(i).padStart(3, "0")}.webp`;
    });
    return {
      show(i) { wanted = loop ? i % count : clamp(i, 0, count - 1); paint(); },
      get ready() { return drawn >= 0; },
      // do espaçado para o completo: o scroll responde antes do fim do carregamento
      start: () => started || (started = (async () => {
        if (!(await load(0))) return false;
        const order = [...new Set([8, 4, 2, 1].flatMap(s =>
          Array.from({ length: Math.ceil(count / s) }, (_, k) => k * s)))].filter(Boolean);
        (async () => {
          const worker = async () => { while (order.length) await load(order.shift()); };
          await Promise.all(Array.from({ length: 6 }, worker));
        })();
        return true;
      })()),
    };
  }

  /* ---------- Elementos ---------- */
  const layer = document.createElement("div");
  layer.className = "traveler";
  layer.setAttribute("aria-hidden", "true");
  const tooth = document.createElement("canvas");
  tooth.width = 520;
  tooth.height = 910;
  layer.append(tooth);

  const TURN = small ? 60 : 120; // imagens em uma volta completa
  const spin = flipbook(tooth, "assets/3d/dente", TURN, true);
  const ENDO = small ? 64 : 107;
  const endoCanvas = endo.querySelector("canvas");
  const canal = flipbook(endoCanvas, "assets/3d/endo", ENDO, false);

  const slot = Object.fromEntries([...document.querySelectorAll("[data-slot]")].map(e => [e.dataset.slot, e]));
  const panel = $(".act__panel"), dra = $(".act__dra"), glow = $(".act__glow"), bio = $(".act__bio");
  const heroText = [$(".act__title"), $(".act__intro")];
  const steps = [...endo.querySelectorAll(".endo3d__steps li")];
  // os trechos em que a frente do dente some e volta passam mais rápido, e cada
  // passo acende quando aparece no dente (tempos do vídeo, em segundos)
  const V0 = 3.457, V1 = 16.75;
  const KNOTS = [[0.06, V0], [0.143, 4.7], [0.168, 5.8], [0.815, 14.3], [0.84, 15.3], [0.95, V1]];
  const videoAt = e => {
    let k = 1;
    while (k < KNOTS.length - 1 && e > KNOTS[k][0]) k++;
    const [e0, t0] = KNOTS[k - 1], [e1, t1] = KNOTS[k];
    return mix(t0, t1, clamp((e - e0) / (e1 - e0)));
  };
  const marks = [0, 0.136, 0.297, 0.716]; // canais visíveis, limpeza, restauração

  // rotação (em voltas) ao chegar em cada parada; a endodontia exige o dente de frente
  const FRONT = 150 / 360;
  const TURNS = [0, 0.4, 0.9, 0.9, FRONT + 1, FRONT + 1];

  /* ---------- Números que sobem contando ---------- */
  const counters = [...document.querySelectorAll("[data-count]")].filter(e => e.closest(".numbers")).map(el => {
    const { count, decimals = 0, prefix = "" } = el.dataset;
    return v => { el.textContent = prefix + (v * count).toFixed(decimals).replace(".", ","); };
  });
  let counting = 0, counted = false;
  function countUp() {
    counted = true;
    const begin = performance.now();
    const frame = now => {
      const t = clamp((now - begin) / 1400);
      counters.forEach(set => set(1 - (1 - t) ** 3));
      counting = t < 1 ? requestAnimationFrame(frame) : 0;
    };
    counting = requestAnimationFrame(frame);
  }
  function countReset(value) {
    cancelAnimationFrame(counting);
    counting = 0;
    counted = false;
    counters.forEach(set => set(value));
  }

  let on = false, M = null, spinNow = 0, spinTo = 0, canalNow = 0, canalTo = 0, raf = 0, last = 0;

  /* ---------- Medidas: só quando o tamanho da página muda ---------- */
  const top = el => el.getBoundingClientRect().top + scrollY;
  function measure() {
    const vh = innerHeight;
    const a0 = top(act), travel = act.offsetHeight - vh;
    const e0 = top(endo), eTravel = endo.offsetHeight - vh, e1 = e0 + eTravel;
    const wide = !narrow.matches;
    M = {
      vh, a0, travel, e0, e1, eTravel, wide,
      // hero | começa a descer | saiu da tela | fim da cena da Dra. | endodontia (início e fim)
      stops: [a0, a0 + travel * 0.07, a0 + travel * 0.16, a0 + travel, e0, e1],
      panelFrom: panelInset(vh),
      // quanto a foto precisa descer para começar inteira fora da tela
      draDrop: dra.offsetHeight + Math.max(0, dra.offsetParent.offsetHeight - dra.offsetTop - dra.offsetHeight),
    };
    for (let i = 1; i < M.stops.length; i++) M.stops[i] = Math.max(M.stops[i], M.stops[i - 1] + 1);
  }
  // recorte inicial do painel verde: metade direita no computador, parte de baixo no celular
  function panelInset(vh) {
    const head = header.offsetHeight;
    return narrow.matches
      ? { t: vh * (vh < 700 ? 0.34 : 0.43), /* = --seam no CSS */ r: 10, b: 10, l: 10, radius: 22 }
      : { t: head + 8, r: 16, b: 16, l: innerWidth / 2, radius: 28 };
  }

  /* ---------- Uma posição de scroll = um quadro da cena ---------- */
  function render() {
    if (!on) return;
    const y = scrollY;

    // 1. O painel toma a tela e a Dra. ocupa o lugar do dente na frente do nome
    const p = clamp((y - M.a0) / M.travel);
    panelOpen = ease(0.07, 0.28, p);
    const f = M.panelFrom, k = 1 - panelOpen;
    panel.style.clipPath = `inset(${f.t * k}px ${f.r * k}px ${f.b * k}px ${f.l * k}px round ${f.radius * k}px)`;
    const out = ease(0.03, 0.07, p); // rápido: o botão não fica cinza, parecendo desativado
    heroText.forEach(el => {
      el.style.opacity = 1 - out;
      el.style.transform = `translateY(${-28 * out}px)`;
      el.style.visibility = out > 0.98 ? "hidden" : "";
    });
    const rise = ease(0.16, 0.38, p); // sobe junto com o painel, assim que o dente sai
    dra.style.transform = `translate(-50%, ${(1 - rise) * M.draDrop}px)`;
    dra.style.visibility = rise > 0 ? "" : "hidden";
    glow.style.opacity = rise;
    const bioIn = ease(0.34, 0.46, p);
    bio.style.opacity = bioIn;
    bio.style.transform = `translateY(${(1 - bioIn) * 20}px)`;
    // conta quando os números aparecem; recomeça só se a pessoa voltar ao início
    if (bioIn > 0.25 && !counted) countUp();
    else if (bioIn === 0 && (counted || counting)) countReset(0);

    // 2. O caminho do dente
    const { stops } = M;
    let i = 0;
    while (i < stops.length - 2 && y >= stops[i + 1]) i++;
    const raw = clamp((y - stops[i]) / (stops[i + 1] - stops[i]));
    spinTo = mix(TURNS[i], TURNS[i + 1], raw);

    // preso na vaga da endodontia, ele rola junto com a seção; solto na camada fixa, ele viaja.
    // O caminho termina na endodontia: depois dela, o dente sai com a seção
    const handed = canal.ready && y >= M.e0;
    const host = y >= stops[2] ? slot.endo : layer;
    if (tooth.parentElement !== host) {
      host.append(tooth);
      if (host !== layer) tooth.style.transform = "";
    }
    // na cena da Dra. não há dente: ele só volta com a endodontia
    tooth.style.visibility = handed || (y >= stops[2] && y < stops[3]) ? "hidden" : "";
    endoCanvas.style.visibility = handed ? "" : "hidden";

    if (host === layer) {
      const from = (i < 2 ? slot.hero : slot.endo).getBoundingClientRect();
      let h = from.height, cx = from.left + from.width / 2, cy = from.top + h / 2;
      if (i === 1) { // sai por baixo
        cy = mix(cy, M.vh + h / 2 + 24, raw * raw * (3 - 2 * raw));
      }
      const s = h / 910;
      tooth.style.transform = `translate3d(${cx - 260 * s}px, ${cy - 455 * s}px, 0) scale(${s})`;
    }

    // 3. Tratamento de canal
    const e = clamp((y - M.e0) / M.eTravel);
    canalTo = (videoAt(e) - V0) / (V1 - V0);
    let now = 0;
    marks.forEach((m, n) => { if (e >= m) now = n; });
    steps.forEach((li, n) => li.classList.toggle("is-on", n === now));

    themeHeader();
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }

  // só a troca de imagens é amaciada; a posição acompanha o scroll sem atraso
  function tick(time) {
    const step = 1 - Math.exp(-Math.min(time - last, 64) / 70);
    last = time;
    spinNow += (spinTo - spinNow) * step;
    canalNow += (canalTo - canalNow) * step;
    if (Math.abs(spinTo - spinNow) < 0.0008) spinNow = spinTo;
    if (Math.abs(canalTo - canalNow) < 0.0005) canalNow = canalTo;
    spin.show(Math.round(spinNow * TURN));
    canal.show(Math.round(canalNow * (ENDO - 1)));
    raf = on && (spinNow !== spinTo || canalNow !== canalTo) ? requestAnimationFrame(tick) : 0;
  }

  /* ---------- Liga e desliga ---------- */
  function enable() {
    if (on) return;
    on = true;
    root.classList.add("scrub");
    countReset(0);
    if (scrollY < 10) layer.classList.add("is-entering");
    document.body.append(layer);
    measure();
    render();
  }
  function disable() {
    if (!on) return;
    on = false;
    panelOpen = 0;
    countReset(1);
    root.classList.remove("scrub");
    layer.append(tooth);
    layer.remove();
    [panel, dra, glow, bio, endoCanvas, tooth, ...heroText].forEach(el => el.removeAttribute("style"));
    themeHeader();
  }
  const choose = async () => {
    if (reduced.matches || short.matches) return disable();
    if (await spin.start()) enable(); else disable();
  };

  let pending = 0;
  addEventListener("scroll", () => {
    if (!pending) pending = requestAnimationFrame(() => { pending = 0; render(); });
  }, { passive: true });
  let lastW = innerWidth;
  const refresh = () => { if (on) { measure(); render(); } };
  addEventListener("resize", () => {
    // a barra do navegador do celular muda só a altura: não recalcula, para não saltar
    if (matchMedia("(pointer: coarse)").matches && innerWidth === lastW) return;
    lastW = innerWidth;
    refresh();
  });
  new ResizeObserver(refresh).observe(document.querySelector("main"));
  document.fonts && document.fonts.ready.then(refresh);
  reduced.addEventListener("change", choose);
  short.addEventListener("change", choose);
  new IntersectionObserver((entries, io) => {
    if (entries.some(x => x.isIntersecting)) { io.disconnect(); canal.start(); }
  }, { rootMargin: "150% 0px" }).observe(endo);
  choose();
})();
