// ---------- mode présentation : clic sur le titre de la page
// Plein écran, une diapositive par élément de la page :
//   – titre de la page (#, avec sa ligne) : diapositive de titre
//   – table des matières : une diapositive (clic sur une entrée : diapositive de cette section)
//   – chaque titre ## / ### / #### : une diapositive (## Sources, et dans les briefs ## Intro, ## Ressources, ## Objectifs et
//     ## Évaluation : titre et contenu sur la même ; page Règles : chaque ## et son contenu sur la même)
//   – chaque tableau (image(s) et légende) : une diapositive
//   – chaque paragraphe, liste, citation, bloc de code : une diapositive
// Les éléments de la page sont déplacés dans les
// diapositives (ils restent interactifs : GIF, curseurs…) puis remis à leur place en sortant.
// Clavier : → ↓ espace Page↓ = suivante, ← ↑ Page↑ = précédente, Début / Fin, Échap = sortir.
// Clic : moitié gauche = précédente, moitié droite = suivante.
// Pied de page : titre de la page, chapitre (##) en cours, numéro 00 / 00.
// Pour les pages qui ajoutent leurs propres éléments : un élément [data-pres-skip] n'a pas de diapositive ;
// événements sur document : « pres:open » (detail : overlay, slides, show), « pres:show » (detail : index,
// slides, show) et « pres:close » (detail : overlay). La marge du bas des diapositives (padding-bottom
// de .pres-slide) peut être agrandie par la page : le calcul de la taille des images la suit.
(function () {
  "use strict";

  var SKIP = /^(SCRIPT|STYLE|LINK|META|HR|TEMPLATE)$/;
  var PAD = 60;                        // marge en haut, à gauche, à droite (px)

  var state = null;                    // { overlay, slides, moved, index, scroll }

  function parts() {
    if (document.documentElement.getAttribute("data-page") === "/") return null;
    var body = document.querySelector(".markdown-body");
    var site = body && body.querySelector(":scope > h1:first-child");
    var title = site && site.nextElementSibling;
    if (!title || title.tagName !== "H1") return null;
    return { body: body, title: title };
  }

  function isEmpty(el) {
    if (el.querySelector("img, video, iframe, canvas, svg, input, table")) return false;
    return !/\S/.test(el.textContent.replace(/ /g, " "));
  }

  function hidden(el) {
    if (el.classList.contains("planning-hidden")) return false;   // planning : date passée repliée, présentée quand même
    return getComputedStyle(el).display === "none";
  }

  function build(p) {
    var overlay = document.createElement("div");
    overlay.className = "pres";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", p.title.textContent.trim());

    var slides = [], moved = [], chapter = "";

    function slide(kind) {
      var s = document.createElement("div");
      s.className = "pres-slide pres-" + kind;
      var inner = document.createElement("div");
      inner.className = "pres-inner";
      s.appendChild(inner);
      overlay.appendChild(s);
      slides.push(s);
      s.setAttribute("data-chapter", chapter);
      return inner;
    }

    // titre : copie (l'original reste dans l'en-tête collant de la page)
    var t = p.title.cloneNode(true);
    t.removeAttribute("data-page-title");
    t.removeAttribute("title");
    t.removeAttribute("style");
    slide("title").appendChild(t);

    var el = p.title.nextElementSibling;
    var list = [];
    if (el && el.tagName === "OL") {                                 // table des matières : diapositive 2
      var tm = document.createComment("pres");
      el.parentNode.insertBefore(tm, el);
      moved.push([tm, el]);
      slide("text pres-toc").appendChild(el);
      el = tm.nextElementSibling;
    }
    for (; el; el = el.nextElementSibling) list.push(el);

    function move(n, into) {                             // déplace n dans into, en marquant sa place
      var m = document.createComment("pres");
      n.parentNode.insertBefore(m, n);
      moved.push([m, n]);
      into.appendChild(n);
    }

    // brief (div.brief) : texte d'introduction sur une diapositive, puis une diapositive par étape
    // numérotée (avec ses tirets et son texte), chacune dans son propre cadre gris ;
    // la numérotation continue grâce à counter-reset
    function brief(div) {
      var groups = [], cur = null, step = 0;
      Array.prototype.slice.call(div.children).forEach(function (c) {
        if (c.tagName === "OL") {
          Array.prototype.slice.call(c.children).forEach(function (li) {
            cur = { step: step++, items: [li], ol: true };
            groups.push(cur);
          });
        } else {
          if (!cur) { cur = { step: 0, items: [] }; groups.push(cur); }
          cur.items.push(c);
        }
      });
      groups.forEach(function (g) {
        var box = document.createElement("div");
        box.className = div.className;
        box.style.counterReset = "brief " + g.step;
        slide("text pres-brief").appendChild(box);
        var into = box;
        g.items.forEach(function (n, j) {
          if (j === 0 && g.ol) { into = document.createElement("ol"); box.appendChild(into); move(n, into); into = box; }
          else move(n, box);
        });
      });
    }

    var isBrief = location.pathname.indexOf("/eracom/briefs/") === 0;
    var isRules = /^\/rules(\/|$)/.test(location.pathname);     // Règles : chaque règle (##) et son contenu ensemble
    var sources = null;                // ## Sources : le titre et ses lignes sur la même diapositive
    list.forEach(function (n) {
      if (SKIP.test(n.tagName) || n.hasAttribute("data-pres-skip") || hidden(n) || isEmpty(n)) return;
      if (n.tagName === "H2") {
        sources = null;
        var c = n.cloneNode(true);                       // chapitre en cours : texte du ##, sans son emoji
        c.querySelectorAll(".heading-emoji, .anchor").forEach(function (x) { x.remove(); });
        // appels de note : gardés en exposant (<sup>), sans leur lien ; tout le reste en texte
        var html = "";
        c.childNodes.forEach(function (x) {
          if (x.nodeName === "SUP") { var sp = document.createElement("sup"); sp.textContent = x.textContent; html += sp.outerHTML; }
          else { var d = document.createElement("span"); d.textContent = x.textContent; html += d.innerHTML; }
        });
        chapter = html.replace(/\s+/g, " ").trim();
      }
      // ## Sources (et, dans les briefs, ## Intro, ## Ressources, ## Objectifs et ## Évaluation ; sur la page Règles, chaque ##) : titre et contenu sur la même diapositive
      var together = n.id === "sources" || isRules || (isBrief && (n.id === "intro" || n.id === "ressources" || n.id === "objectifs" || n.id === "évaluation"));
      if (n.tagName === "H2" && together) sources = slide("text pres-sources");
      if (sources) {
        var sm = document.createComment("pres");
        n.parentNode.insertBefore(sm, n);
        moved.push([sm, n]);
        sources.appendChild(n);
        return;
      }
      if (n.classList.contains("brief")) { brief(n); return; }
      var kind = /^H[1-6]$/.test(n.tagName) ? "heading"
        : n.tagName === "TABLE" || n.querySelector(":scope > table") ? "figure"
        : "text";
      var mark = document.createComment("pres");
      n.parentNode.insertBefore(mark, n);
      moved.push([mark, n]);
      slide(kind).appendChild(n);
    });

    // pied de page : titre de la page à gauche, chapitre en cours au milieu, 00 / 00 à droite
    var foot = document.createElement("div");
    foot.className = "pres-foot";
    foot.setAttribute("aria-hidden", "true");
    var fTitle = document.createElement("span"), fChapter = document.createElement("span"), counter = document.createElement("span");
    fTitle.className = "pres-foot-title";
    fChapter.className = "pres-foot-chapter";
    counter.className = "pres-counter";
    fTitle.textContent = p.title.textContent.replace(/\s+/g, " ").trim();
    foot.appendChild(fTitle);
    foot.appendChild(fChapter);
    foot.appendChild(counter);
    overlay.appendChild(foot);

    return { overlay: overlay, slides: slides, moved: moved, counter: counter, chapter: fChapter };
  }

  // images : la plus grande taille possible sans déborder (valeurs entières)
  function fit(s) {
    var inner = s.firstChild;
    var imgs = inner.querySelectorAll("img");
    if (!imgs.length) return;
    var availH = window.innerHeight - PAD - parseFloat(getComputedStyle(s).paddingBottom);   // en bas : marge + pied de page + marge
    s.style.setProperty("--pres-img", availH + "px");
    // hauteur prise par les légendes et les lignes sans image
    var rows = inner.querySelectorAll("tr"), imgRows = 0, imgH = 0;
    rows.forEach(function (r) {
      if (r.querySelector("img")) {
        imgRows++;
        var h = 0;
        r.querySelectorAll("img").forEach(function (i) { h = Math.max(h, i.getBoundingClientRect().height); });
        imgH += h;
      }
    });
    if (!imgRows) imgRows = 1;
    var other = inner.getBoundingClientRect().height - imgH;
    var max = Math.max(80, Math.floor((availH - other) / imgRows));
    s.style.setProperty("--pres-img", max + "px");
    // les légendes peuvent passer sur plus de lignes quand l'image rétrécit : on corrige le débordement
    for (var k = 0; k < 3; k++) {
      var over = Math.ceil(inner.getBoundingClientRect().height) - availH;
      if (over <= 0 || max <= 80) break;
      max = Math.max(80, max - Math.ceil(over / imgRows));
      s.style.setProperty("--pres-img", max + "px");
    }
  }

  // texte trop long pour la diapositive (jamais de colonnes) : la suite passe sur une ou plusieurs
  // diapositives suivantes (copies), bloc par bloc ; une liste seule ou un brief se coupent entre
  // leurs éléments (numérotation qui continue). Refait à chaque changement de taille de l'écran.
  // le contenu doit s'arrêter à la marge du bas (60px au-dessus du pied de page) : mesuré sur le bas
  // des blocs eux-mêmes, car tous les navigateurs ne comptent pas la marge intérieure dans scrollHeight
  function fits(s) {
    if (s.scrollHeight > s.clientHeight || s.scrollWidth > s.clientWidth) return false;
    var limit = s.getBoundingClientRect().top + s.clientHeight - parseFloat(getComputedStyle(s).paddingBottom) + 0.5;
    return Array.prototype.every.call(s.firstChild.children, function (c) {
      var r = c.getBoundingClientRect();
      return r.height === 0 || r.bottom <= limit;
    });
  }

  function container(inner) {
    var k = inner.children;
    if (k.length === 1 && (/^(UL|OL)$/.test(k[0].tagName) || k[0].classList.contains("brief"))) return k[0];
    return inner;
  }

  function split(s) {
    var was = s.classList.contains("is-current");
    s.classList.add("is-current");                       // mesurable (affichée le temps du calcul)
    var inner = s.firstChild, box = container(inner);
    var units = Array.prototype.slice.call(box.children).filter(function (u) { return !u.classList.contains("pres-hide"); });
    var k = units.length;
    while (k > 1 && !fits(s)) { k--; units[k].classList.add("pres-hide"); }
    // brief : un seul bloc encore trop long (une étape, une liste) → il se coupe entre ses propres
    // blocs ou éléments (en descendant dans ol > li) ; la suite continue sur la diapositive suivante
    var cut = null, cutAt = 0;
    if (k === 1 && !fits(s) && box.classList.contains("brief")) {
      var t = units[0];
      for (;;) {
        while (t.children.length === 1 && t.tagName !== "CODE") t = t.firstElementChild;
        // bloc de code (texte indenté) : coupé ligne par ligne
        if (t.tagName === "CODE" && !t.querySelector(":scope > .pres-line")) {
          var lines = t.innerHTML.split("\n");
          if (lines[lines.length - 1] === "") lines.pop();
          t.innerHTML = lines.map(function (l) { return '<span class="pres-line">' + l + "\n</span>"; }).join("");
        }
        var sub = Array.prototype.slice.call(t.children);
        var j = sub.length;
        while (j > 1 && !fits(s)) { j--; sub[j].classList.add("pres-hide"); }
        if (j < sub.length) { cut = t; cutAt = j; }
        // encore trop long avec un seul bloc : on descend dans ce bloc
        if (j === 1 && !fits(s) && sub[0].children.length) { t = sub[0]; continue; }
        break;
      }
      // code : couper de préférence à une ligne vide (paragraphe entier sur la diapositive suivante)
      if (cut && cut.tagName === "CODE") {
        var cl = cut.children, b = cutAt;
        while (b > 1 && cl[b - 1].textContent.trim()) b--;
        if (b > 1) { for (var x = b; x < cutAt; x++) cl[x].classList.add("pres-hide"); cutAt = b; }
      }
      if (cut) cut.setAttribute("data-pres-cut", "");
    }
    if (k < units.length || cut) {
      var cont = document.createElement("div");
      cont.className = s.className.replace(/\s*is-current/, "") + (/pres-cont/.test(s.className) ? "" : " pres-cont");
      cont.setAttribute("data-chapter", s.getAttribute("data-chapter") || "");
      var ci = inner.cloneNode(true);
      if (cut) cut.removeAttribute("data-pres-cut");
      var cb = box === inner ? ci : ci.firstElementChild;
      var kids = Array.prototype.slice.call(cb.children);
      // garder seulement les blocs cachés (la suite) ; compter les étapes et éléments déjà montrés
      var shownSteps = 0;
      kids.forEach(function (u, j) {
        if (j < k) {
          if (j === k - 1 && cut) return;              // bloc coupé : gardé, sans sa partie déjà montrée
          shownSteps += u.tagName === "OL" ? u.children.length : 0;
          u.remove();
        }
      });
      if (cut) {
        var cc = ci.querySelector("[data-pres-cut]");
        cc.removeAttribute("data-pres-cut");
        Array.prototype.slice.call(cc.children, 0, cutAt).forEach(function (c) { c.remove(); });
        // pas de ligne vide en haut de la diapositive suivante
        while (cc.firstElementChild && cc.firstElementChild.classList.contains("pres-line") && !cc.firstElementChild.textContent.trim()) cc.firstElementChild.remove();
        if (cc.tagName === "OL") cc.setAttribute("start", (parseInt(cc.getAttribute("start"), 10) || 1) + cutAt);
        // déjà montré : tout ce qui précède la suite (texte compris, ex. « pour chaque famille : »)
        while (cc.firstChild && cc.firstChild !== cc.firstElementChild) cc.removeChild(cc.firstChild);
        // suite d'un élément de liste (étape, tiret) : sans numéro ni tiret, numérotation inchangée
        for (var li = cc; li && li !== cb; li = li.parentElement) {
          while (li.previousSibling) li.parentNode.removeChild(li.previousSibling);
          if (li.tagName === "LI") li.classList.add("pres-cont-li");
        }
      }
      ci.querySelectorAll(".pres-hide").forEach(function (x) { x.classList.remove("pres-hide"); });
      if (cb.tagName === "OL") cb.setAttribute("start", (parseInt(box.getAttribute("start"), 10) || 1) + k);
      if (cb.classList.contains("brief")) {
        var m = /brief\s+(\d+)/.exec(box.style.counterReset || "");
        cb.style.counterReset = "brief " + ((m ? +m[1] : 0) + shownSteps);
        if (shownSteps || box.classList.contains("pres-after-step")) cb.classList.add("pres-after-step");
      }
      cont.appendChild(ci);
      s.parentNode.insertBefore(cont, s.nextSibling);
      split(cont);
    }
    if (!was) s.classList.remove("is-current");
  }

  function layout() {
    var st = state;
    if (!st) return;
    var cur = st.slides[st.index];
    while (cur && cur.classList.contains("pres-cont")) cur = cur.previousElementSibling;
    st.overlay.querySelectorAll(".pres-cont").forEach(function (x) { x.remove(); });
    st.overlay.querySelectorAll(".pres-hide").forEach(function (x) { x.classList.remove("pres-hide"); });
    Array.prototype.slice.call(st.overlay.querySelectorAll(".pres-slide.pres-text")).forEach(split);
    st.slides = Array.prototype.slice.call(st.overlay.querySelectorAll(".pres-slide"));
    show(Math.max(0, st.slides.indexOf(cur)));
  }

  function show(i) {
    var st = state;
    i = Math.max(0, Math.min(st.slides.length - 1, i));
    st.slides.forEach(function (s, k) { s.classList.toggle("is-current", k === i); });
    st.index = i;
    var s = st.slides[i];
    s.scrollTop = 0;
    fit(s);
    // les images pas encore chargées : nouvel ajustement à leur arrivée
    s.querySelectorAll("img").forEach(function (img) {
      if (!img.complete) img.addEventListener("load", function () { if (state && state.index === i) fit(s); }, { once: true });
    });
    var n = String(st.slides.length), pad = function (x) { x = String(x); while (x.length < Math.max(2, n.length)) x = "0" + x; return x; };
    st.counter.textContent = pad(i + 1) + " / " + pad(n);
    st.chapter.innerHTML = s.getAttribute("data-chapter") || "";   // texte échappé + <sup> des appels de note
    emit("pres:show", { index: i, slides: st.slides, show: show });
  }

  function emit(name, detail) {
    document.dispatchEvent(new CustomEvent(name, { detail: detail }));
  }

  function open() {
    var p = parts();
    if (!p || state) return;
    var b = build(p);
    state = {
      overlay: b.overlay, slides: b.slides, moved: b.moved, counter: b.counter,
      chapter: b.chapter,
      index: 0, scroll: window.scrollY
    };
    p.body.appendChild(b.overlay);
    document.documentElement.classList.add("pres-open");
    emit("pres:open", { overlay: b.overlay, slides: b.slides, show: show });
    layout();
    var o = b.overlay;
    var fs = o.requestFullscreen || o.webkitRequestFullscreen;
    if (fs) {
      try {
        var r = fs.call(o);
        if (r && r.catch) r.catch(function () {});
      } catch (e) {}
    }
    o.setAttribute("tabindex", "-1");
    o.focus({ preventScroll: true });
  }

  function fsElement() {
    return document.fullscreenElement || document.webkitFullscreenElement;
  }

  function close() {
    var st = state;
    if (!st) return;
    state = null;
    if (fsElement()) {
      var ex = document.exitFullscreen || document.webkitExitFullscreen;
      try {
        var r = ex.call(document);
        if (r && r.catch) r.catch(function () {});
      } catch (e) {}
    }
    st.overlay.querySelectorAll(".pres-hide").forEach(function (x) { x.classList.remove("pres-hide"); });
    st.moved.forEach(function (m) {
      m[0].parentNode.replaceChild(m[1], m[0]);
    });
    emit("pres:close", { overlay: st.overlay });
    st.overlay.remove();
    document.documentElement.classList.remove("pres-open");
    window.scrollTo({ top: st.scroll, behavior: "instant" });
  }

  function onKey(e) {
    if (!state) return;
    var k = e.key;
    if (k === "Escape") { e.preventDefault(); close(); return; }
    var tag = e.target && e.target.tagName;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (e.target && e.target.isContentEditable)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var i = state.index;
    if (k === "ArrowRight" || k === "ArrowDown" || k === "PageDown" || k === " " || k === "Enter") i++;
    else if (k === "ArrowLeft" || k === "ArrowUp" || k === "PageUp" || k === "Backspace") i--;
    else if (k === "Home") i = 0;
    else if (k === "End") i = state.slides.length - 1;
    else return;
    e.preventDefault();
    if (e.shiftKey && k === " ") i -= 2;
    show(i);
  }

  function onClick(e) {
    if (!state || !state.overlay.contains(e.target) || e.button !== 0) return;
    var a = e.target.closest("a[href^='#']");
    if (a) {                                                // renvoi dans la page (table des matières, notes)
      var id = decodeURIComponent(a.getAttribute("href").slice(1));
      var to = id && document.getElementById(id);
      var k = to ? state.slides.findIndex(function (s) { return s.contains(to); }) : -1;
      if (k >= 0) { e.preventDefault(); show(k); }
      return;
    }
    if (e.target.closest("a, input, button, label, select, textarea, summary, canvas, [contenteditable]")) return;
    var sel = window.getSelection && window.getSelection();
    if (sel && !sel.isCollapsed) return;                    // sélection de texte
    show(state.index + (e.clientX < window.innerWidth / 2 ? -1 : 1));
  }

  function setup() {
    var p = parts();
    if (!p) return;
    p.title.setAttribute("title", "Présentation");
    p.title.addEventListener("click", open);
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    function fsChange() { if (state && !fsElement() && state.fs) close(); if (state && fsElement()) state.fs = true; }
    document.addEventListener("fullscreenchange", fsChange);
    document.addEventListener("webkitfullscreenchange", fsChange);
    var timer;
    window.addEventListener("resize", function () {
      if (!state) return;
      fit(state.slides[state.index]);
      clearTimeout(timer);
      timer = setTimeout(layout, 150);                   // plein écran, fenêtre redimensionnée
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setup); else setup();
})();
