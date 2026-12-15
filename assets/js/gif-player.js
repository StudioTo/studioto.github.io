// ---------- GIF : contrôle image par image, sur tout le site
// Au survol d'un GIF, l'image est partagée en trois colonnes pleine hauteur :
//   gauche = image précédente, milieu = pause / lecture, droite = image suivante.
// Un curseur différent pour chaque colonne. Au premier clic, le GIF est décodé
// et rejoué dans un <canvas> posé exactement sur l'image (la mise en page ne change pas).
(function () {
  "use strict";

  // ---------- curseurs (SVG 32 × 32, noir bordé de blanc, point actif au centre)
  function cursor(shapes, fallback) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">' +
      '<g fill="#000" stroke="#fff" stroke-width="2" stroke-linejoin="round" paint-order="stroke">' +
      shapes + "</g></svg>";
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") 16 16, ' + fallback;
  }
  var CURSOR = {
    prev:  cursor('<rect x="7" y="9" width="3" height="14"/><polygon points="25,9 25,23 12,16"/>', "w-resize"),
    next:  cursor('<polygon points="7,9 7,23 20,16"/><rect x="22" y="9" width="3" height="14"/>', "e-resize"),
    pause: cursor('<rect x="10" y="9" width="4" height="14"/><rect x="18" y="9" width="4" height="14"/>', "pointer"),
    play:  cursor('<polygon points="11,8 11,24 24,16"/>', "pointer")
  };

  // ---------- décodage GIF
  function palette(d, p, n) {
    var pal = new Uint32Array(n);
    for (var i = 0; i < n; i++, p += 3) pal[i] = (0xff000000 | (d[p + 2] << 16) | (d[p + 1] << 8) | d[p]) >>> 0;
    return pal;
  }

  function skipBlocks(d, p) {
    while (p < d.length) { var n = d[p++]; if (!n) break; p += n; }
    return p;
  }

  function parse(d) {
    if (d[0] !== 0x47 || d[1] !== 0x49 || d[2] !== 0x46) throw new Error("pas un GIF");
    var W = d[6] | (d[7] << 8), H = d[8] | (d[9] << 8), f = d[10], p = 13, gct = null;
    if (f & 0x80) { gct = palette(d, p, 2 << (f & 7)); p += 3 * (2 << (f & 7)); }
    var frames = [], gce = { disp: 0, delay: 0, trans: -1 };
    while (p < d.length) {
      var b = d[p++];
      if (b === 0x3b) break;                                   // fin
      if (b === 0x21) {                                        // extension
        var label = d[p++];
        if (label === 0xf9) {
          var pk = d[p + 1];
          gce = { disp: (pk >> 2) & 7, delay: d[p + 2] | (d[p + 3] << 8), trans: (pk & 1) ? d[p + 4] : -1 };
        }
        p = skipBlocks(d, p);
      } else if (b === 0x2c) {                                 // image
        var fr = {
          x: d[p] | (d[p + 1] << 8), y: d[p + 2] | (d[p + 3] << 8),
          w: d[p + 4] | (d[p + 5] << 8), h: d[p + 6] | (d[p + 7] << 8),
          inter: !!(d[p + 8] & 0x40), pal: gct,
          disp: gce.disp, trans: gce.trans,
          delay: gce.delay <= 1 ? 100 : gce.delay * 10         // comme les navigateurs
        };
        var lf = d[p + 8]; p += 9;
        if (lf & 0x80) { fr.pal = palette(d, p, 2 << (lf & 7)); p += 3 * (2 << (lf & 7)); }
        fr.min = d[p++]; fr.start = p; p = skipBlocks(d, p); fr.end = p;
        frames.push(fr);
        gce = { disp: 0, delay: 0, trans: -1 };
      } else break;
    }
    if (!frames.length) throw new Error("GIF vide");
    var total = 0;
    frames.forEach(function (fr) { total += fr.delay; });
    return { data: d, W: W, H: H, frames: frames, total: total };
  }

  // données LZW d'une image (sous-blocs mis bout à bout)
  function blocks(d, fr) {
    var n = 0, p = fr.start, q;
    while (p < fr.end) { q = d[p++]; if (!q) break; n += q; p += q; }
    var out = new Uint8Array(n), o = 0; p = fr.start;
    while (p < fr.end) { q = d[p++]; if (!q) break; out.set(d.subarray(p, p + q), o); o += q; p += q; }
    return out;
  }

  var PREFIX = new Int16Array(4096), SUFFIX = new Uint8Array(4096), STACK = new Uint8Array(4097);
  function lzw(min, data, n) {
    var out = new Uint8Array(n);
    var clear = 1 << min, eoi = clear + 1, avail = clear + 2, size = min + 1, mask = (1 << size) - 1;
    var old = -1, first = 0, datum = 0, bits = 0, p = 0, op = 0, top = 0, code, cur;
    for (var c = 0; c < clear; c++) { PREFIX[c] = 0; SUFFIX[c] = c; }
    while (op < n) {
      if (top === 0) {
        if (bits < size) { if (p >= data.length) break; datum |= data[p++] << bits; bits += 8; continue; }
        code = datum & mask; datum >>= size; bits -= size;
        if (code === clear) { size = min + 1; mask = (1 << size) - 1; avail = clear + 2; old = -1; continue; }
        if (code === eoi) break;
        if (old === -1) { if (code >= clear) break; out[op++] = SUFFIX[code]; old = first = code; continue; }
        cur = code;
        if (code >= avail) { STACK[top++] = first; code = old; }
        while (code >= clear) { STACK[top++] = SUFFIX[code]; code = PREFIX[code]; }
        first = SUFFIX[code]; STACK[top++] = first;
        if (avail < 4096) {
          PREFIX[avail] = old; SUFFIX[avail] = first; avail++;
          if ((avail & mask) === 0 && avail < 4096) { size++; mask += avail; }
        }
        old = cur;
      }
      while (top > 0 && op < n) out[op++] = STACK[--top];
    }
    return out;
  }

  function rowOrder(h, inter) {
    var rows = [], passes = inter ? [[0, 8], [4, 8], [2, 4], [1, 2]] : [[0, 1]];
    passes.forEach(function (ps) { for (var r = ps[0]; r < h; r += ps[1]) rows.push(r); });
    return rows;
  }

  // ---------- lecteur
  var players = new WeakMap();
  var loadTime = new WeakMap();       // pour retrouver l'image affichée par le navigateur au 1er clic

  document.addEventListener("load", function (e) {
    if (e.target.tagName === "IMG") loadTime.set(e.target, performance.now());
  }, true);

  function isGif(img) {
    return img && img.tagName === "IMG" && /\.gif($|[?#])/i.test(img.currentSrc || img.src);
  }

  function Player(img) {
    this.img = img;
    this.cur = -1;
    this.playing = true;              // le GIF tourne déjà dans la page
    this.ready = fetch(img.currentSrc || img.src)
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (buf) { this.gif = parse(new Uint8Array(buf)); return this; }.bind(this));
    this.ready.catch(function () {});
  }

  Player.prototype.setup = function () {
    if (this.canvas) return;
    var g = this.gif, img = this.img, c = document.createElement("canvas");
    c.width = g.W; c.height = g.H;
    c.className = "gif-player";
    c.style.cssText = "position:absolute;left:0;top:0;margin:0;padding:0;border:0;max-width:none;" +
      "user-select:none;-webkit-user-select:none;touch-action:manipulation;";
    img.insertAdjacentElement("afterend", c);
    players.set(c, this);
    this.canvas = c;
    this.ctx = c.getContext("2d");
    this.buf = new Uint32Array(g.W * g.H);
    this.imageData = new ImageData(new Uint8ClampedArray(this.buf.buffer), g.W, g.H);
    // une image de base mémorisée toutes les K images (au plus ~120 Mo par GIF), pour revenir en arrière
    this.K = Math.max(8, Math.ceil(g.frames.length * g.W * g.H * 4 / 120e6));
    this.bases = new Map([[0, new Uint32Array(g.W * g.H)]]);
    this.place();
    img.style.visibility = "hidden";
    var place = this.place.bind(this);
    if (window.ResizeObserver) new ResizeObserver(place).observe(img);
    window.addEventListener("resize", place);
  };

  // le canvas recouvre exactement l'image
  Player.prototype.place = function () {
    var c = this.canvas, r = this.img.getBoundingClientRect();
    c.style.left = "0px"; c.style.top = "0px";
    var o = c.getBoundingClientRect();
    c.style.left = Math.round(r.left - o.left) + "px";
    c.style.top = Math.round(r.top - o.top) + "px";
    c.style.width = r.width + "px";
    c.style.height = r.height + "px";
  };

  Player.prototype.draw = function (i) {
    var g = this.gif, fr = g.frames[i], W = g.W, H = g.H, buf = this.buf;
    var x0 = Math.min(fr.x, W), y0 = Math.min(fr.y, H);
    var w = Math.min(fr.w, W - x0), h = Math.min(fr.h, H - y0);
    if (fr.disp === 3) {                                   // garder la zone pour la restaurer ensuite
      this.pre = new Uint32Array(w * h);
      for (var y = 0; y < h; y++) this.pre.set(buf.subarray((y0 + y) * W + x0, (y0 + y) * W + x0 + w), y * w);
    }
    var idx = lzw(fr.min, blocks(g.data, fr), fr.w * fr.h);
    var pal = fr.pal, t = fr.trans, rows = rowOrder(fr.h, fr.inter);
    if (!pal) return;
    for (var k = 0; k < rows.length; k++) {
      var ry = rows[k];
      if (ry >= h) continue;
      var dst = (y0 + ry) * W + x0, src = k * fr.w;
      for (var cx = 0; cx < w; cx++) {
        var v = idx[src + cx];
        if (v !== t) buf[dst + cx] = pal[v] || 0;
      }
    }
  };

  Player.prototype.dispose = function (i) {
    var g = this.gif, fr = g.frames[i], W = g.W, H = g.H, buf = this.buf;
    var x0 = Math.min(fr.x, W), y0 = Math.min(fr.y, H);
    var w = Math.min(fr.w, W - x0), h = Math.min(fr.h, H - y0), y;
    if (fr.disp === 2) for (y = 0; y < h; y++) buf.fill(0, (y0 + y) * W + x0, (y0 + y) * W + x0 + w);
    else if (fr.disp === 3 && this.pre) for (y = 0; y < h; y++) buf.set(this.pre.subarray(y * w, y * w + w), (y0 + y) * W + x0);
  };

  // passe de l'image i à i + 1 (état « avant de dessiner i + 1 »), en mémorisant les bases
  Player.prototype.advance = function (i) {
    this.dispose(i);
    var n = i + 1;
    if (n % this.K === 0 && !this.bases.has(n)) this.bases.set(n, this.buf.slice());
  };

  Player.prototype.goTo = function (t) {
    if (this.cur >= 0 && t === this.cur + 1) {
      this.advance(this.cur);
    } else {
      var k = t - (t % this.K);
      while (!this.bases.has(k)) k -= this.K;
      if (this.cur >= 0 && this.cur < t && this.cur >= k) {  // déjà plus loin que la base : on continue
        k = this.cur;
        this.advance(k);
        k++;
      } else {
        this.buf.set(this.bases.get(k));
      }
      for (var j = k; j < t; j++) { this.draw(j); this.advance(j); }
    }
    this.draw(t);
    this.cur = t;
    this.ctx.putImageData(this.imageData, 0, 0);
  };

  Player.prototype.tick = function () {
    var self = this;
    clearTimeout(this.timer);
    if (!this.playing) return;
    this.timer = setTimeout(function () {
      self.goTo((self.cur + 1) % self.gif.frames.length);
      self.tick();
    }, this.gif.frames[this.cur].delay);
  };

  // image que le navigateur affiche à peu près en ce moment
  Player.prototype.nativeFrame = function () {
    var g = this.gif, t = (performance.now() - (loadTime.get(this.img) || 0)) % g.total;
    for (var i = 0; i < g.frames.length; i++) { t -= g.frames[i].delay; if (t < 0) return i; }
    return 0;
  };

  Player.prototype.act = function (zone) {
    var n = this.gif.frames.length;
    if (!this.canvas) { this.setup(); this.goTo(this.nativeFrame()); }
    if (zone === "middle") {
      this.playing = !this.playing;
    } else {
      this.playing = false;
      this.goTo((this.cur + (zone === "next" ? 1 : -1) + n) % n);
    }
    this.tick();
  };

  // ---------- souris
  function target(e) {
    var el = e.target;
    if (el && el.tagName === "CANVAS" && players.has(el)) return players.get(el);
    if (isGif(el)) {
      if (!players.has(el)) players.set(el, new Player(el));
      return players.get(el);
    }
    return null;
  }

  function zone(e, el) {
    var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    return x < 1 / 3 ? "prev" : x > 2 / 3 ? "next" : "middle";
  }

  function updateCursor(e) {
    var p = target(e);
    if (!p) return;
    var z = zone(e, e.target);
    e.target.style.cursor = z === "middle" ? (p.playing ? CURSOR.pause : CURSOR.play) : CURSOR[z];
  }

  document.addEventListener("mousemove", updateCursor);
  document.addEventListener("mouseover", updateCursor);   // lance aussi le chargement du GIF

  document.addEventListener("click", function (e) {
    var p = target(e);
    if (!p || e.button !== 0) return;
    e.preventDefault();                                   // GIF dans un lien : pas de navigation
    e.stopPropagation();
    var z = zone(e, e.target), el = e.target;
    p.ready.then(function () {
      p.act(z);
      var shown = p.canvas || el;
      shown.style.cursor = z === "middle" ? (p.playing ? CURSOR.pause : CURSOR.play) : CURSOR[z];
    }).catch(function () {});
  }, true);
})();
