// ---------- mode présentation : clic sur le titre de la page
// Plein écran, une diapositive par élément de la page :
//   – titre de la page (#, avec sa ligne) : diapositive de titre
//   – table des matières : une diapositive (clic sur une entrée : diapositive de cette section)
//   – chaque titre ## / ### / #### : une diapositive (## Sources : titre et sources sur la même)
//   – chaque tableau (image(s) et légende) : une diapositive
//   – chaque paragraphe, liste, citation, bloc de code : une diapositive
// Les éléments de la page sont déplacés dans les
// diapositives (ils restent interactifs : GIF, curseurs…) puis remis à leur place en sortant.
// Clavier : → ↓ espace Page↓ = suivante, ← ↑ Page↑ = précédente, Début / Fin, Échap = sortir.
// Clic : moitié gauche = précédente, moitié droite = suivante.
// Pied de page : titre de la page, chapitre (##) en cours, numéro 00 / 00.
(function () {
  "use strict";

  var SKIP = /^(SCRIPT|STYLE|LINK|META|HR|TEMPLATE)$/;
  var PAD = 60;                        // marge en haut, à gauche, à droite (px)
  var FOOT = 131;                      // en bas : marge + pied de page + marge (voir style.scss)                        // marge autour de chaque diapositive (px)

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

    var sources = null;                // ## Sources : le titre et ses lignes sur la même diapositive
    list.forEach(function (n) {
      if (SKIP.test(n.tagName) || hidden(n) || isEmpty(n)) return;
      if (n.tagName === "H2") {
        sources = null;
        var c = n.cloneNode(true);                       // chapitre en cours : texte du ##, sans son emoji
        c.querySelectorAll(".heading-emoji, .anchor").forEach(function (x) { x.remove(); });
        chapter = c.textContent.replace(/\s+/g, " ").trim();
      }
      if (n.tagName === "H2" && n.id === "sources") sources = slide("text pres-sources");
      if (sources) {
        var sm = document.createComment("pres");
        n.parentNode.insertBefore(sm, n);
        moved.push([sm, n]);
        sources.appendChild(n);
        return;
      }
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
    var availH = window.innerHeight - PAD - FOOT;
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

  // texte trop long pour la diapositive : d'abord 2 colonnes ; si ça ne suffit pas, une liste continue
  // sur une ou plusieurs diapositives suivantes (copies de la liste, numérotation qui continue) ;
  // un autre texte trop long passe en 3 colonnes. Refait à chaque changement de taille de l'écran.
  function fits(s) {
    return s.scrollHeight <= s.clientHeight && s.scrollWidth <= s.clientWidth;
  }

  function split(s) {
    var was = s.classList.contains("is-current");
    s.classList.add("is-current");                       // mesurable (affichée le temps du calcul)
    s.classList.remove("pres-cols-2", "pres-cols-3");
    if (!fits(s)) {
      s.classList.add("pres-cols-2");
      var inner = s.firstChild, kids = inner.children;
      var list = kids.length === 1 && /^(UL|OL)$/.test(kids[0].tagName) ? kids[0] : null;
      var items = list ? Array.prototype.slice.call(list.children) : [];
      if (!fits(s) && items.length > 1) {
        var k = items.length;
        while (k > 1 && !fits(s)) { k--; items[k].classList.add("pres-hide"); }
        if (k < items.length) {
          var cont = document.createElement("div");
          cont.className = s.className.replace(/\s*is-current/, "").replace(/\s*pres-cols-\d/, "") + " pres-cont";
          cont.setAttribute("data-chapter", s.getAttribute("data-chapter") || "");
          var ci = document.createElement("div");
          ci.className = "pres-inner";
          var copy = list.cloneNode(true);
          var lis = Array.prototype.slice.call(copy.children);
          lis.forEach(function (li, j) { if (j < k) li.remove(); else li.classList.remove("pres-hide"); });
          if (copy.tagName === "OL") copy.setAttribute("start", (parseInt(list.getAttribute("start"), 10) || 1) + k);
          ci.appendChild(copy);
          cont.appendChild(ci);
          s.parentNode.insertBefore(cont, s.nextSibling);
          split(cont);
        }
      } else if (!fits(s)) {
        s.classList.remove("pres-cols-2");
        s.classList.add("pres-cols-3");
      }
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
    st.chapter.textContent = s.getAttribute("data-chapter") || "";
    // diapositives de titre souligné (titre de la page, ##) : sans pied de page
    var underlined = s.classList.contains("pres-title") || (s.classList.contains("pres-heading") && !!s.querySelector(".pres-inner > h2"));
    st.overlay.classList.toggle("pres-nofoot", underlined);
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
