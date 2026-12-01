/* =========================================================
   CONFIGURAÇÃO: preencha os dados reais do consultório aqui
   ========================================================= */
const CONFIG = {
  whatsapp: "5567992889429",            // DDI + DDD + número, só dígitos
  phoneLabel: "(67) 99288-9429",
  address: "Av. Campo Grande, 1501 - Centro, Mundo Novo - MS, 79980-007",
  cro: "CRO-MS 7090",
  tel: "+5567992889429",                // para ligar
};

/* Avaliações reais do Google (pasta "prova social") */
const REVIEWS = [
  { name: "Kamyle Schisler", text: "Giovanna, uma excelente profissional! A Dra. foi muito atenciosa, cuidadosa e dedicada durante todo o atendimento. Ela me explicou cada procedimento com clareza, transmitindo muita confiança. O consultório é organizado, acolhedor e o atendimento foi impecável. Recomendo de olhos fechados!!!" },
  { name: "Adriana Marchetto", text: "Excelente profissional, muito cautelosa, a melhor em tratamento de canal, super indico." },
  { name: "Anna Honorato", text: "Dra maravilhosa, super atenciosa! Me ajudou muito quando estava com dor, resolveu meu problema 100%. Confio e indico de olhos fechados." },
  { name: "Douglas Menezes de Oliveira", text: "Excelente profissional! Fiquei muito satisfeito com o atendimento da Dra. Giovanna. Desde o primeiro contato, demonstrou muita atenção, cuidado e profissionalismo." },
  { name: "Maria Eduarda Marques", text: "Além da excelência profissional, transmite carinho, confiança e atenção em cada atendimento. Recomendo muito." },
  { name: "Andréa Marques", text: "Atendimento impecável! Muito respeitosa, dedicada e sempre faz questão de ouvir e esclarecer tudo com paciência." },
  { name: "Gi Danelute", text: "Consultório lindo e aconchegante, a Dra. Gi é uma querida, super atenciosa, amei o atendimento!! Recomendo." },
  { name: "Lahriso", text: "Ótimo atendimento, eu amei o lugar, solucionou todos os meus problemas." },
  { name: "Leticia Silva", text: "Atendimento maravilhoso. Super indico." },
];

/* ========================================================= */

const $ = (s, c = document) => c.querySelector(s);
const waLink = (msg = "") =>
  `https://wa.me/${CONFIG.whatsapp}${msg ? `?text=${encodeURIComponent(msg)}` : ""}`;

// Dados de contato
document.querySelectorAll('[data-config="address"]').forEach(el => (el.textContent = CONFIG.address));
document.querySelectorAll('[data-config="cro"]').forEach(el => (el.textContent = CONFIG.cro));
document.querySelectorAll('[data-config="phone"]').forEach(el => {
  el.textContent = CONFIG.phoneLabel;
  el.href = waLink("Olá, Dra. Giovanna! Gostaria de agendar uma consulta.");
  el.target = "_blank";
  el.rel = "noopener";
});
document.querySelectorAll('[data-config="tel"]').forEach(el => (el.href = `tel:${CONFIG.tel}`));

// Mensagens prontas do WhatsApp; sem JS, os links levam ao formulário
const WA = {
  consulta: "Olá, Dra. Giovanna! Vim pelo site e gostaria de agendar uma consulta.",
  urgencia: "Olá, Dra. Giovanna! Estou com dor ou com um dente quebrado e preciso de atendimento de urgência.",
  duvida: "Olá, Dra. Giovanna! Vim pelo site e tenho uma dúvida:",
};
document.querySelectorAll("[data-wa]").forEach(a => {
  a.href = waLink(WA[a.dataset.wa]);
  a.target = "_blank";
  a.rel = "noopener";
});
$("#whatsFloat").href = waLink(WA.consulta);

// O botão flutuante some onde a página já mostra o WhatsApp (hero, agendar, rodapé)
const floatBtn = $("#whatsFloat");
const heroIntro = $(".act__intro"); // na abertura animada, o texto do hero some com o scroll
const covered = new Set();
const updateFloat = () => {
  const heroShown = covered.has(heroIntro) && (parseFloat(heroIntro.style.opacity || "1") > 0.5);
  floatBtn.classList.toggle("is-away", heroShown || covered.has($("#agendar")) || covered.has($(".footer")));
};
const watch = (el, options) => new IntersectionObserver(entries => {
  entries.forEach(e => (e.isIntersecting ? covered.add(e.target) : covered.delete(e.target)));
  updateFloat();
}, options).observe(el);
watch(heroIntro, { threshold: 0.15 });
watch($("#agendar"), { rootMargin: "0px 0px -35% 0px" });
watch($(".footer"), { rootMargin: "0px 0px -35% 0px" });
// espera o quadro da animação do hero, que apaga o texto com o scroll
let floatFrame = 0;
window.addEventListener("scroll", () => {
  cancelAnimationFrame(floatFrame);
  floatFrame = requestAnimationFrame(() => (floatFrame = requestAnimationFrame(updateFloat)));
}, { passive: true });
$("#year").textContent = new Date().getFullYear();

// Header ao rolar
const header = $(".header");
const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 20);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

// Menu mobile
const toggle = $("#menuToggle");
const nav = $("#nav");
const scrim = document.createElement("div");
scrim.className = "nav-scrim";
document.body.appendChild(scrim);
const setMenu = open => {
  nav.classList.toggle("is-open", open);
  scrim.classList.toggle("is-on", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
};
toggle.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => setMenu(false)));
scrim.addEventListener("click", () => setMenu(false));
document.addEventListener("keydown", e => e.key === "Escape" && setMenu(false));

// Menu: destaca a seção atual ("onde estou?"); no agendamento e no rodapé, nenhuma
const navLinks = [...nav.querySelectorAll('a[href^="#"]:not(.btn)')];
const sections = navLinks.map(a => document.querySelector(a.getAttribute("href"))).filter(Boolean);
const endMarks = [...document.querySelectorAll("#agendar, .footer")];
const markCurrent = () => {
  if (document.documentElement.classList.contains("staged")) return; // ainda há seções por montar
  const y = window.innerHeight * 0.35;
  const passed = el => el.getBoundingClientRect().top <= y;
  let cur = null;
  sections.forEach(sec => { if (passed(sec)) cur = sec.id; });
  if (endMarks.some(passed)) cur = null;
  navLinks.forEach(a => a.classList.toggle("is-current", a.getAttribute("href") === "#" + cur));
};
requestAnimationFrame(markCurrent); // sem forçar a montagem da página antes da hora
window.addEventListener("scroll", markCurrent, { passive: true });
window.addEventListener("laid", markCurrent);

// Links internos distantes: salto direto, sem atravessar todas as cenas animadas
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const id = a.getAttribute("href").slice(1);
  const el = id && document.getElementById(id);
  if (!el || Math.abs(el.getBoundingClientRect().top) < window.innerHeight * 3) return;
  e.preventDefault();
  el.scrollIntoView({ behavior: "instant" });
  history.pushState(null, "", "#" + id);
});

// Depoimentos
const track = $("#reviews");
const initials = n => n.split(" ").filter(Boolean).slice(0, 2).map(p => p[0]).join("").toUpperCase();
track.innerHTML = REVIEWS.map(r => `
  <article class="review">
    <p>${r.text}</p>
    <div class="review__foot">
      <span class="review__avatar">${initials(r.name)}</span>
      <div>
        <strong>${r.name}</strong>
        <div class="stars" role="img" aria-label="5 de 5 estrelas"></div>
      </div>
      <span class="review__g">Google</span>
    </div>
  </article>`).join("");

// guarda o destino: cliques rápidos continuam dele, não do meio do movimento
let goal = null, goalTimer = 0;
const slide = dir => {
  const cards = [...track.children];
  const spots = cards.map(c => c.offsetLeft - cards[0].offsetLeft);
  const end = track.scrollWidth - track.clientWidth;
  const from = goal ?? spots.reduce((best, x, i) =>
    Math.abs(x - track.scrollLeft) < Math.abs(spots[best] - track.scrollLeft) ? i : best, 0);
  const last = Math.max(0, spots.findIndex(x => x >= end - 5));
  goal = dir > 0 ? (from >= last ? 0 : from + 1) : Math.max(0, Math.min(from, last) - 1);
  track.scrollTo({ left: Math.min(spots[goal], end) });
  clearTimeout(goalTimer);
  goalTimer = setTimeout(() => (goal = null), 900);
};
// se a pessoa arrastar, vale a posição em que ela parou
["pointerdown", "wheel", "touchstart"].forEach(type =>
  track.addEventListener(type, () => (goal = null), { passive: true }));
$("#nextReview").addEventListener("click", () => slide(1));
$("#prevReview").addEventListener("click", () => slide(-1));

// FAQ: um aberto por vez
document.querySelectorAll(".faq details").forEach(d =>
  d.addEventListener("toggle", () => {
    if (d.open) document.querySelectorAll(".faq details").forEach(o => o !== d && (o.open = false));
  })
);

// Formulário -> WhatsApp
const form = $("#bookingForm");
const err = $("#formError");
const nomeOk = () => form.nome.value.trim().length >= 2;
const telDigits = () => form.tel.value.replace(/\D/g, "").length;
const telOk = () => telDigits() >= 10;

// Dicas embaixo de cada campo, lidas pelo leitor de tela
const addHint = (input, id) => {
  const el = document.createElement("span");
  el.className = "field-hint";
  el.id = id;
  el.setAttribute("aria-live", "polite");
  input.after(el);
  input.setAttribute("aria-describedby", id);
  return el;
};
const hintNome = addHint(form.nome, "nomeHint");
const hint = addHint(form.tel, "telHint");
const mark = (input, ok) => {
  input.classList.toggle("is-ok", ok);
  input.classList.toggle("is-invalid", !ok);
  input.setAttribute("aria-invalid", String(!ok));
};
const checkNome = () => {
  const ok = nomeOk();
  mark(form.nome, ok);
  hintNome.textContent = ok ? "" : "Informe seu nome";
};
const checkTel = () => {
  const n = telDigits(), ok = n >= 10;
  mark(form.tel, ok);
  hint.textContent = ok ? "" : n === 0 ? "Informe seu telefone com DDD" : "Faltam números: use DDD + 9 dígitos";
};

form.addEventListener("submit", e => {
  e.preventDefault();
  checkNome();
  checkTel();
  if (!nomeOk() || !telOk()) {
    err.textContent = "Confira os campos destacados: falta seu nome ou um telefone com DDD.";
    (nomeOk() ? form.tel : form.nome).focus();
    return;
  }
  err.textContent = "";
  const urgente = form.trat.value.startsWith("Urgência");
  const msg = [
    urgente ? WA.urgencia : WA.consulta,
    "",
    `*Nome:* ${form.nome.value.trim()}`,
    `*Telefone:* ${form.tel.value.trim()}`,
    `*Tratamento:* ${form.trat.value}`,
    `*Melhor período:* ${form.periodo.value}`,
    form.msg.value.trim() ? `*Mensagem:* ${form.msg.value.trim()}` : "",
  ].filter(Boolean).join("\n");
  // se o navegador bloquear a nova aba, abre o WhatsApp nesta mesma
  const tab = window.open(waLink(msg), "_blank");
  if (tab) tab.opener = null;
  else window.location.href = waLink(msg);
  sendFeedback();
});

// Botões que já escolhem o tratamento no formulário (ex.: "Avaliar meu dente")
document.querySelectorAll("[data-trat]").forEach(a => a.addEventListener("click", () => {
  form.trat.value = a.dataset.trat;
  form.trat.dispatchEvent(new Event("change"));
}));

// Urgência escolhida: mostra o atalho para ligar
const tratNote = $("#tratNote");
form.trat.setAttribute("aria-describedby", "tratNote");
form.trat.addEventListener("change", () => (tratNote.hidden = !form.trat.value.startsWith("Urgência")));

// Validação na hora (ao sair do campo)
form.nome.addEventListener("blur", () => form.nome.value && checkNome());
form.tel.addEventListener("blur", () => form.tel.value && checkTel());
form.nome.addEventListener("input", () => form.nome.classList.contains("is-invalid") && checkNome());
form.tel.addEventListener("input", () => (form.tel.classList.contains("is-invalid") || telOk()) && checkTel());

// Máscara de telefone; aceita número colado com +55 ou com 0 na frente
form.tel.addEventListener("input", e => {
  let d = e.target.value.replace(/\D/g, "");
  if (d.length > 11 && d.startsWith("55")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  d = d.slice(0, 11);
  e.target.value = d.length > 6
    ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`
    : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
});

// Feedback no botão de envio
const sendBtn = $("#sendBtn");
const sendLabel = sendBtn.querySelector(".btn__label");
let sendTimers = [];
const setLabel = text => {
  sendLabel.classList.remove("is-swap");
  void sendLabel.offsetWidth;
  sendLabel.textContent = text;
  sendLabel.classList.add("is-swap");
};
function sendFeedback() {
  sendTimers.forEach(clearTimeout);
  sendBtn.classList.add("is-sent");
  setLabel("Abrindo o WhatsApp…");
  sendTimers = [
    // nada foi enviado ainda: o envio acontece no WhatsApp
    setTimeout(() => setLabel("Agora é só tocar em enviar no WhatsApp"), 900),
    setTimeout(() => { setLabel("Enviar pelo WhatsApp"); sendBtn.classList.remove("is-sent"); }, 6000),
  ];
}
