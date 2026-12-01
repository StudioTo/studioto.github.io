---
title: "Table des fonctions OpenType"
toc: false
---

# Table des fonctions OpenType

{% raw %}
<link rel="stylesheet" href="/assets/fonts/source-serif-4/source-serif-4.css">
<style>
#ot { --ot-border: #e1e4e8; --ot-muted: #6a737d; --ot-text: #24292e; --ot-hover: #f6f8fa; }
#ot-bar { position: sticky; top: var(--sticky-h, 119px); z-index: 1; background: #fff; padding: 7px 0; border-bottom: var(--line); margin: 0; }
#ot-search { width: 100%; box-sizing: border-box; padding: 6px 12px; font-size: 16px; line-height: 24px; font-family: inherit; color: var(--ot-text); background: #fafbfc; border: 1px solid var(--ot-border); border-radius: 6px; outline: none; }
#ot-search:focus { background: #fff; border-color: #0366d6; box-shadow: 0 0 0 3px rgba(3, 102, 214, .3); }
#ot-none { display: none; color: var(--ot-muted); margin: 24px 0 0; }
#ot-grid { margin-top: 24px; display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 20px; }
.ot-card { border: 1px solid var(--ot-border); border-radius: 6px; padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 12px; }
.ot-head { display: flex; align-items: center; gap: 10px; }
.ot-tag { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 15px; background: var(--ot-hover); border: 1px solid var(--ot-border); border-radius: 4px; padding: 2px 6px; }
.ot-name { flex: 1; color: var(--ot-text); }
.ot-btn { width: 64px; border: 0; border-radius: 4px; padding: 5px 0 7px; font: inherit; font-size: 15px; cursor: pointer; background: rgb(230, 230, 230); color: black; }
.ot-btn.on { background: rgb(170, 170, 170); color: white; }
.ot-btn:hover { background: black; color: white; }
.ot-ex { font-family: "Source Serif 4", serif; font-weight: 500; font-size: 32px; line-height: 40px; min-height: 80px; color: black; font-kerning: normal; }
.ot-ex .z { border-radius: 2px; }
.ot-ex .g { white-space: nowrap; }
.ot-ex.hl .z { background: rgb(255, 204, 0); }   /* partie où la fonction s’applique, au survol du bouton */
.ot-code { position: relative; margin: 0; }
.ot-code pre { margin: 0; padding: 10px 12px; background: var(--ot-hover); border: 1px solid var(--ot-border); border-radius: 4px; font-size: 13px; line-height: 20px; white-space: pre-wrap; cursor: default; }
.ot-code pre:hover { border-color: #999; }
#ot-toast { position: fixed; left: 50%; bottom: 40px; transform: translateX(-50%); background: black; color: white; padding: 8px 14px; border-radius: 4px; font-size: 15px; opacity: 0; transition: opacity .2s; pointer-events: none; }
#ot-toast.show { opacity: 1; }
</style>
<div id="ot">
<div id="ot-bar">
<input id="ot-search" type="search" autocomplete="off" spellcheck="false" placeholder="Chercher une fonction : chiffres, petites capitales, onum, font-variant…">
</div>
<p id="ot-none">Aucune fonction trouvée.</p>
<div id="ot-grid"></div>
<div id="ot-toast">Copié</div>
</div>
<script>
(function () {
// [code, nom, exemple ([…] = partie où la fonction s'applique ; sans crochets : tout l'exemple),
//  fonctions déjà actives (pour que la différence se voie), propriété CSS de haut niveau équivalente,
//  mots-clés de recherche en plus (facultatif, non affichés)]
const F = [
    ["c2sc", "Capitales en petites capitales", "L’[ONU] et l’[OMS] siègent à Genève", "", ""],
    ["case", "Formes sensibles à la casse", "[«] ELYSÉE [»] · [(]LAUSANNE[)] · [4.12–4.4]", "", ""],
    ["frac", "Fractions", "[1/2] · [1/4] · [3/4] · [7/8]", "", "font-variant-numeric: diagonal-fractions;"],
    ["liga", "Ligatures standard", "e[ffi]cace, a[ffi]che, [fl]eur, [fi]dèle", "", "font-variant-ligatures: common-ligatures;"],
    ["lnum", "Chiffres alignés aux capitales", "[1789] · [2026] · [0,6] %", "onum", "font-variant-numeric: lining-nums;"],
    ["onum", "Chiffres alignés aux bas de casse", "[1789] · [2026] · [0,6] %", "", "font-variant-numeric: oldstyle-nums;", "elzéviriens"],
    ["ordn", "Ordinaux", "1[er] août · 600[e] · 1[a] · 2[o]", "", "font-variant-numeric: ordinal;"],
    ["pnum", "Chiffres à chasse proportionnelle", "[1111] · [2026] · [0,6] %", "", "font-variant-numeric: proportional-nums;"],
    ["sinf", "Inférieurs scientifiques", "H[2]O · CO[2] · C[8]H[10]N[4]O[2]", "", ""],
    ["smcp", "Petites capitales", "P[ierre]-S[imon] F[ournier]", "", "font-variant-caps: small-caps;"],
    ["subs", "Subscript", "F[1] = F[2] = 1 · x[0] · F[12] = 144", "", "font-variant-position: sub;", "indices"],
    ["sups", "Superscript", "relativité générale[1] · 2[e] · M[me]", "", "font-variant-position: super;", "exposants"],
    ["tnum", "Chiffres à chasse tabulaire", "[1111] · [2026] · [0,6] %", "pnum", "font-variant-numeric: tabular-nums;"],
    ["zero", "Zéro barré", "[0]O8B-[0]D[0]O · 1[000]", "", "font-variant-numeric: slashed-zero;"],
    ["kern", "Crénage", "[AVATAR] · [To]ur · [Wa] · [Vo]", "", "font-kerning: normal;"]
];
const norm = s => s.toLowerCase()
    .replace(/œ/g, "oe").replace(/æ/g, "ae")
    .normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/[’'`\-–—_,:;"]/g, " ").replace(/\s+/g, " ").trim();
const OPP = { lnum: "onum", onum: "lnum", pnum: "tnum", tnum: "pnum" };
const esc = t => t.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const ffs = (feats) => Object.entries(feats).map(([t, v]) => '"' + t + '" ' + v).join(", ");
const grid = document.getElementById("ot-grid"), toast = document.getElementById("ot-toast");
let toastT = 0;
function copy(text) {
    navigator.clipboard.writeText(text).then(() => {
        toast.classList.add("show");
        clearTimeout(toastT);
        toastT = setTimeout(() => toast.classList.remove("show"), 1200);
    });
}
F.forEach(([tag, name, ex, base, high, keys = ""]) => {
    const card = document.createElement("div");
    card.className = "ot-card";
    const zoned = ex.includes("[");
    // chaque groupe entre « · » reste sur une ligne ; le point médian reste en fin de ligne
    const zone = t => zoned ? esc(t).replace(/\[([^\]]*)\]/g, '<span class="z">$1</span>') : '<span class="z">' + esc(t) + "</span>";
    const html = ex.includes(" · ") ? ex.split(" · ").map(g => '<span class="g">' + zone(g) + "</span>").join("\u00a0· ") : zone(ex);
    const code = "font-feature-settings: \"" + tag + "\" 1;" + (high ? "\n/* ou */\n" + high : "");
    card.innerHTML = '<div class="ot-head"><span class="ot-tag">' + tag + '</span><span class="ot-name">' + esc(name) + '</span>'
        + '<button type="button" class="ot-btn">ON</button></div>'
        + '<div class="ot-ex">' + html + "</div>"
        + '<div class="ot-code"><pre title="Copier">' + esc(code) + "</pre></div>";
    const exEl = card.querySelector(".ot-ex"), btn = card.querySelector(".ot-btn");
    const baseFeats = {};
    base.split(" ").filter(Boolean).forEach(t => { baseFeats[t] = 1; });
    let on = true, hover = false, preview = false;   // toutes actives au départ ; survol du bouton = ON (jusqu’au clic)
    function apply() {
        // ligatures et crénage désactivés pour que seule la fonction de la case agisse (sauf si c'est elle)
        const off = { liga: 0, kern: 0 };
        exEl.style.fontFeatureSettings = ffs(Object.assign({}, off, baseFeats));
        exEl.style.fontKerning = tag === "kern" ? (on || preview ? "normal" : "none") : "none";
        exEl.querySelectorAll(".z").forEach(z => {
            const f = Object.assign({}, off, baseFeats);
            if (on || preview) { f[tag] = 1; if (OPP[tag]) f[OPP[tag]] = 0; }
            z.style.fontFeatureSettings = ffs(f);
        });
        exEl.classList.toggle("hl", hover && zoned);
        btn.textContent = on || preview ? "ON" : "OFF";
        btn.classList.toggle("on", on);
    }
    btn.addEventListener("click", () => { on = !on; preview = false; apply(); });
    btn.addEventListener("mouseenter", () => { hover = preview = true; apply(); });
    btn.addEventListener("mouseleave", () => { hover = preview = false; apply(); });
    card.querySelector("pre").addEventListener("click", () => copy(code));
    apply();
    card.dataset.s = norm([tag, name, ex.replace(/[\[\]]/g, ""), code, keys].join(" "));
    grid.appendChild(card);
});
// recherche : tous les mots tapés doivent se trouver dans la case (code, nom, exemple ou CSS)
const input = document.getElementById("ot-search"), none = document.getElementById("ot-none");
input.addEventListener("input", () => {
    const words = norm(input.value).split(" ").filter(Boolean);
    let n = 0;
    grid.querySelectorAll(".ot-card").forEach(c => {
        const hit = words.every(w => c.dataset.s.includes(w));
        c.style.display = hit ? "" : "none";
        if (hit) n++;
    });
    none.style.display = n ? "none" : "block";
});
})();
</script>
{% endraw %}
