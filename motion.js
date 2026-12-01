/* =========================================================
   Transições das seções depois de Tratamentos
   (o dente, a Dra. e a endodontia ficam em scroll3d.js)

   1. Seções que se cobrem: [.cover] > [.cover__under] + próxima
   2. Painel da imprensa que se abre com o scroll + contagem
   3. Entradas únicas: [data-enter] recebe .is-in uma vez
   Os tempos ficam no CSS. Sem JS, tudo aparece normalmente.
   ========================================================= */
(() => {
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const lite = root.classList.contains("lite"); // celular: versão leve
  const staged = () => root.classList.contains("staged"); // seções ainda entrando: mede só no fim ("laid")
  const clamp = v => Math.min(1, Math.max(0, v));
  root.classList.add("motion");

  /* ---------- 1. A seção de baixo para quando o fim dela chega à tela ---------- */
  const unders = [...document.querySelectorAll(".cover__under")];
  const hold = () => {
    const tops = unders.map(el => Math.min(0, innerHeight - el.offsetHeight)); // mede tudo antes de escrever
    unders.forEach((el, i) => { el.style.top = `${tops[i]}px`; });
  };
  const sizes = new ResizeObserver(hold);
  unders.forEach(el => sizes.observe(el)); // as dúvidas mudam de altura ao abrir
  addEventListener("resize", hold);
  hold();

  /* ---------- 2. Imprensa ---------- */
  const press = document.getElementById("imprensa"); // invólucro: não fica preso, a medida é estável
  const card = press.querySelector(".press__card");
  const main = card.querySelector(".press__main");
  let pending = 0, shape = "", room = 0, pressTop = 0;
  // o recorte nunca passa da margem do texto; a posição é medida só quando a página muda de tamanho
  const measure = () => {
    room = Math.min(innerWidth * 0.08, parseFloat(getComputedStyle(main).paddingLeft) - 6);
    pressTop = press.getBoundingClientRect().top + scrollY;
  };
  new ResizeObserver(() => { if (!staged()) { measure(); ask(); } }).observe(document.body);
  addEventListener("laid", () => { hold(); measure(); ask(); });
  const open = () => {
    pending = 0;
    let next = "";
    if (!reduced.matches && !lite) {
      const p = clamp((innerHeight - (pressTop - scrollY)) / (innerHeight * 0.85));
      const k = 1 - p * p * (3 - 2 * p);
      const side = k * room;
      next = k ? `inset(${k * innerHeight * 0.07}px ${side}px 0 ${side}px round ${k * 36}px)` : "";
    }
    if (next !== shape) card.style.clipPath = shape = next;
  };
  const ask = () => { if (!pending) pending = requestAnimationFrame(open); };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", () => { measure(); ask(); });
  reduced.addEventListener("change", ask);
  measure();
  open();

  const number = press.querySelector("[data-count]");
  const total = Number(number.dataset.count);
  const count = () => {
    if (reduced.matches) return;
    const begin = performance.now();
    const frame = now => {
      const t = clamp((now - begin) / 1400);
      number.textContent = Math.round(total * (1 - (1 - t) ** 3));
      if (t < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };

  /* ---------- 3. Cada entrada acontece uma vez ---------- */
  // vale a parte visível do elemento ou, se ele for maior que a tela, 40% da tela
  const steps = Array.from({ length: 21 }, (_, i) => i / 20);
  const once = (el, run, share) => new IntersectionObserver((entries, io) => {
    const seen = e => e.isIntersecting &&
      (e.intersectionRatio >= share || e.intersectionRect.height >= innerHeight * 0.4);
    if (entries.some(seen)) { io.disconnect(); run(); }
  }, { threshold: steps }).observe(el);
  document.querySelectorAll("[data-enter]").forEach(el =>
    once(el, () => el.classList.add("is-in"), Number(el.dataset.enter) || 0.3));
  once(number, count, 0.95);

  /* ---------- 4. Tratamentos: painéis em curva que andam com o scroll ---------- */
  // Os painéis ficam na face de um cilindro que gira, como na referência.
  // Cada painel vira tiras finas (cópias decorativas, aria-hidden); a lista original segue para leitores de tela.
  const treat = document.querySelector(".treat");
  const scene = treat.querySelector(".treat__scene");
  const viewport = treat.querySelector(".treat__viewport");
  const track = treat.querySelector(".treat__track");
  const cards = [...track.children];
  const bar = treat.querySelector(".treat__progress span");
  const shortScreen = matchMedia("(max-height: 560px)");
  const touch = matchMedia("(pointer: coarse)");
  const drum = document.createElement("div");
  drum.className = "treat__drum";
  drum.setAttribute("aria-hidden", "true");
  drum.inert = true;
  // as cópias da ilustração carregam já: no Safari, imagem "lazy" dentro do 3D pode nunca carregar
  const faceHTML = cards.map(c => c.innerHTML.replace(/loading="lazy"/g, 'loading="eager" fetchpriority="low"'));
  let tOn = false, travel = 0, sceneTop = 0, sceneRun = 1, tFrame = 0, R = 1, step = 0, half = 0, horizon = 0, built = "";
  let groups = [], shown = [], near = false, size = null;

  const build = (W, H, gap) => {
    const key = `${W}x${H}x${gap}x${R}`;
    if (key === built) return;
    built = key;
    // tiras de ~26px no computador; no celular, ~40px: metade das camadas, a curva continua lisa
    const n = Math.max(8, Math.ceil(W / (touch.matches ? 40 : 26)));
    const sw = W / n;
    groups = cards.map((card, i) => {
      const group = document.createElement("div"); // um grupo por painel: some inteiro quando vira de costas
      group.className = "treat__face";
      const center = i * step; // posição do centro do painel ao longo da curva
      for (let j = 0; j < n; j++) {
        const strip = document.createElement("div");
        strip.className = "treat__strip";
        strip.style.width = `${sw + 3}px`; // sobreposição: sem frestas entre as tiras, mesmo nas laterais
        strip.style.left = `${-sw / 2}px`;
        const angle = (center - W / 2 + (j + 0.5) * sw) / R;
        strip.style.transform = `rotateY(${angle}rad) translateZ(${R}px)`;
        const face = document.createElement("div");
        face.className = "treat__card";
        face.innerHTML = faceHTML[i];
        face.style.left = `${-j * sw}px`;
        strip.appendChild(face);
        group.appendChild(strip);
      }
      return group;
    });
    // nascem desligados: tRender liga só os que aparecem
    groups.forEach(g => { g.style.display = "none"; });
    shown = groups.map(() => false);
    drum.replaceChildren(...groups);
  };

  const tRender = () => {
    tFrame = 0;
    if (!tOn) return;
    const p = clamp((scrollY - sceneTop) / sceneRun);
    const turn = (p * travel) / R;
    drum.style.transform = `translateZ(${-R}px) rotateY(${-turn}rad)`;
    bar.style.transform = `scaleX(${p})`;
    // painel que já passou da borda visível do cilindro sai da tela: menos camadas para a placa de vídeo
    groups.forEach((g, i) => {
      const vis = Math.abs((i * step) / R - turn) - half < horizon;
      if (vis !== shown[i]) { shown[i] = vis; g.style.display = vis ? "" : "none"; }
    });
  };
  const tMeasure = () => {
    if (!tOn || staged()) return;
    scene.style.height = "";
    const W = cards[0].offsetWidth, H = cards[0].offsetHeight;
    const gap = cards[1].offsetLeft - cards[0].offsetLeft - W;
    // raio grande o bastante para o tambor cobrir a largura da tela; perspectiva próxima dá a curva visível
    R = Math.max(innerWidth * 0.9, W * 1.45);
    const P = Math.max(innerWidth, R * 1.1);
    step = W + gap;
    travel = step * (cards.length - 1);
    half = W / 2 / R;
    // a partir deste ângulo a face do cilindro fica de costas para quem olha (câmera a P da frente)
    horizon = Math.acos(R / (P + R)) + 0.08;
    viewport.style.height = `${H}px`;
    viewport.style.perspective = `${P}px`;
    size = [W, H, gap];
    if (near) build(...size);
    // no computador os painéis andam um pouco mais rápido que o scroll; no toque, acompanham o dedo
    scene.style.height = `${innerHeight + travel * (touch.matches ? 1 : 0.75)}px`;
    sceneRun = Math.max(1, scene.offsetHeight - innerHeight);
    sceneTop = scene.getBoundingClientRect().top + scrollY;
    tRender();
  };
  const tChoose = () => {
    const want = !lite && !reduced.matches && !shortScreen.matches;
    if (want === tOn) return tMeasure();
    tOn = want;
    treat.classList.toggle("is-scrub", tOn);
    if (tOn) viewport.appendChild(drum);
    else {
      drum.remove();
      drum.replaceChildren();
      groups = [];
      shown = [];
      built = "";
      scene.style.height = viewport.style.height = viewport.style.perspective = "";
    }
    tMeasure();
  };
  addEventListener("scroll", () => { if (tOn && !tFrame) tFrame = requestAnimationFrame(tRender); }, { passive: true });
  addEventListener("resize", tMeasure);
  new ResizeObserver(() => { if (!staged()) requestAnimationFrame(tMeasure); }).observe(document.querySelector("main"));
  addEventListener("laid", () => tMeasure());
  document.fonts && document.fonts.ready.then(tMeasure);
  reduced.addEventListener("change", tChoose);
  shortScreen.addEventListener("change", tChoose);
  // as tiras e as ilustrações só são criadas quando a seção está chegando
  new IntersectionObserver((entries, io) => {
    if (!entries.some(e => e.isIntersecting)) return;
    io.disconnect();
    near = true;
    if (tOn && size) { build(...size); tRender(); }
  }, { rootMargin: "200% 0px" }).observe(scene);
  tChoose();
})();
