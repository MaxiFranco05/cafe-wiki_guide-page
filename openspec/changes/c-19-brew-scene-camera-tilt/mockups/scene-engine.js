/*
 * C-19 mockup (revisión 2): motor de escena por anillos con proyección ortográfica.
 * Simplificación del mockup: recalcula los paths en cada cuadro. La implementación usa capas
 * con transforms (design.md D-03) para cumplir RN-UX-04.
 * El estado que recibe `render` ya viene derivado por fase (scene.html → derive), ver design.md D-09.
 */
(function (global) {
  'use strict';

  var C = {
    stroke: 'var(--svg-vessel-stroke)',
    water: 'var(--svg-water-stream)',
    liq: 'var(--svg-coffee-liquid)',
    liqTop: 'color-mix(in srgb, var(--svg-coffee-liquid) 84%, var(--svg-vessel-stroke))',
    crema: 'var(--svg-coffee-crema)',
    gold: 'var(--accent-gold)',
    wood: 'var(--accent-primary)',
    dark: 'var(--bg-dark-card)',
    grounds: 'color-mix(in srgb, var(--svg-coffee-bed) 68%, var(--bg-canvas))',
    groundsTop: 'color-mix(in srgb, var(--svg-coffee-bed) 86%, var(--svg-vessel-stroke))',
    slurry: 'color-mix(in srgb, var(--svg-coffee-liquid) 48%, var(--svg-coffee-bed))',
    slurryTop: 'color-mix(in srgb, var(--svg-coffee-liquid) 62%, var(--svg-coffee-bed))',
    grainDark: 'color-mix(in srgb, var(--svg-coffee-bed) 60%, var(--bg-canvas))',
    grainMid: 'var(--svg-coffee-bed)',
    grainLight: 'color-mix(in srgb, var(--svg-coffee-bed) 70%, var(--accent-primary))',
  };

  /* Revisión 3: sin patrones. Materiales lisos (molienda < slurry < café en luminosidad).
     Textura B (revisión 4): granos de molienda en posiciones 3D al azar dentro del slurry.
     Se distribuyen según el estado: mezcla (esparcidos), reposo (caen al fondo),
     costra (cargados arriba) y prensado (comprimidos bajo la malla). */
  var FR = { tex: 'a', now: 0, agit: 'none', pour: 'none', mode: 'mix', sink: 0, top: 0 };
  var T = Math.PI * 2;
  function rnd(i, k) {
    var v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
    return v - Math.floor(v);
  }
  var GRAINS = [];
  for (var gi = 0; gi < 180; gi++) {
    var cr = rnd(gi, 5);
    GRAINS.push({
      u: 0.95 * Math.sqrt(rnd(gi, 1)),
      a: rnd(gi, 2) * Math.PI * 2,
      h: rnd(gi, 3),
      v: 0.55 + 0.9 * rnd(gi, 4),
      floor: rnd(gi, 7) * 0.07,
      c: cr < 0.72 ? 0 : cr < 0.94 ? 1 : 2,
      s: 0.5 + 0.35 * rnd(gi, 6),
      bob: rnd(gi, 8) * Math.PI * 2,
    });
  }

  var SIDE = (10 * Math.PI) / 180;
  var TOP = Math.PI / 2;

  function f(n) {
    return (Math.round(n * 10) / 10).toString();
  }
  function pt(a) {
    return f(a[0]) + ' ' + f(a[1]);
  }
  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }
  function ease(k) {
    return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  }

  function interp(R, z) {
    if (z <= R[0][0]) return [R[0][1], R[0][2]];
    for (var i = 0; i < R.length - 1; i++) {
      var a = R[i];
      var b = R[i + 1];
      if (z <= b[0]) {
        var k = (z - a[0]) / (b[0] - a[0] || 1);
        return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
      }
    }
    var l = R[R.length - 1];
    return [l[1], l[2]];
  }
  function scaleRings(R, k, z0, z1) {
    var out = [[z0, interp(R, z0)[0] * k, interp(R, z0)[1] * k]];
    R.forEach(function (r) {
      if (r[0] > z0 && r[0] < z1) out.push([r[0], r[1] * k, r[2] * k]);
    });
    out.push([z1, interp(R, z1)[0] * k, interp(R, z1)[1] * k]);
    return out;
  }

  function ctx(phi, zMid, ox, oy) {
    var s = Math.sin(phi);
    var c = Math.cos(phi);
    return {
      s: s,
      c: c,
      as: Math.max(Math.abs(s), 0.004),
      P: function (x, y, z) {
        return [100 + x + ox, 100 + zMid * c + (y + oy) * s - z * c];
      },
    };
  }

  function body(x, R, z1, z0, st) {
    if (z1 - z0 < 0.2) return '';
    var zs = [z1];
    for (var i = R.length - 1; i >= 0; i--) {
      var zz = R[i][0];
      if (zz < z1 && zz > z0) zs.push(zz);
    }
    zs.push(z0);
    var sw0 = x.s >= 0 ? 0 : 1;
    var sw1 = 1 - sw0;
    var d = 'M' + pt(x.P(-interp(R, z1)[0], 0, z1));
    zs.forEach(function (z) {
      d += ' L' + pt(x.P(-interp(R, z)[0], 0, z));
    });
    var b = interp(R, z0);
    d += ' A' + f(b[0]) + ' ' + f(b[1] * x.as) + ' 0 0 ' + sw0 + ' ' + pt(x.P(b[0], 0, z0));
    for (var j = zs.length - 1; j >= 0; j--) d += ' L' + pt(x.P(interp(R, zs[j])[0], 0, zs[j]));
    var t = interp(R, z1);
    d += ' A' + f(t[0]) + ' ' + f(t[1] * x.as) + ' 0 0 ' + sw1 + ' ' + pt(x.P(-t[0], 0, z1)) + ' Z';
    return '<path d="' + d + '" style="' + st + '"/>';
  }

  function disc(x, z, rx, ry, st) {
    var c0 = x.P(0, 0, z);
    return (
      '<ellipse cx="' + f(c0[0]) + '" cy="' + f(c0[1]) + '" rx="' + f(rx) + '" ry="' + f(ry * x.as) + '" style="' + st + '"/>'
    );
  }

  /* Volumen sólido: perfil + un disco por anillo, para que desde arriba no queden medias lunas. */
  function solid(x, R, z0, z1, st) {
    var g = disc(x, z0, interp(R, z0)[0], interp(R, z0)[1], st);
    R.forEach(function (r) {
      if (r[0] > z0 && r[0] < z1) g += disc(x, r[0], r[1], r[2], st);
    });
    return g + body(x, R, z1, z0, st);
  }

  function fillRange(x, R, z0, z1, color, top) {
    if (z1 - z0 < 0.3) return '';
    var r = interp(R, z1);
    return solid(x, R, z0, z1, 'fill:' + color) + disc(x, z1, r[0], r[1], 'fill:' + top);
  }
  function grounds(x, R, z0, z1) {
    return fillRange(x, R, z0, z1, C.grounds, C.groundsTop);
  }
  function grainOmega(u) {
    if (FR.agit === 'spoon_stir') return (T / 1400) * (1.35 - u);
    if (FR.agit === 'vessel_swirl') return T / 2600;
    if (FR.pour !== 'none') return T / 9000;
    return T / 60000;
  }

  /* Altura relativa (0 = fondo del slurry, 1 = superficie) de cada grano según el estado. */
  function grainHeight(p, i) {
    var h = p.h;
    if (FR.mode === 'sink') {
      var k = Math.min(1, FR.sink * p.v * 1.7);
      h = Math.max(p.floor, h * (1 - k));
    } else if (FR.mode === 'crust') {
      h = Math.pow(h, 0.45);
    } else if (FR.agit !== 'none') {
      h = Math.min(1, Math.max(0, h + 0.05 * Math.sin(FR.now / 520 + p.bob)));
    }
    return h;
  }

  function particles(x, R, z0, z1, fullSpan) {
    var span = z1 - z0;
    var rm = interp(R, (z0 + z1) / 2);
    var vol = (fullSpan || span) * (rm[0] + rm[1]) * 0.5;
    var n = Math.max(10, Math.min(GRAINS.length, Math.round(vol * 0.06)));
    var cols = [C.grainDark, C.grainMid, C.grainLight];
    var g = '';
    for (var i = 0; i < n; i++) {
      var p = GRAINS[i];
      var h = grainHeight(p, i);
      var z = z0 + 0.4 + h * (span - 0.8);
      var r = interp(R, z);
      var a = p.a + grainOmega(p.u) * FR.now;
      var q = x.P(p.u * 0.9 * r[0] * Math.cos(a), p.u * 0.9 * r[1] * Math.sin(a), z);
      /* Desde arriba, los granos hondos se pierden detrás del café. */
      var depth = (z1 - z) / Math.max(span, 1);
      var op = 1 - Math.min(0.6, depth * 0.75) * x.as * x.as;
      if (op < 0.08) continue;
      g += '<circle cx="' + f(q[0]) + '" cy="' + f(q[1]) + '" r="' + p.s.toFixed(2) + '" style="fill:' + cols[p.c] + ';opacity:' + op.toFixed(2) + '"/>';
    }
    return g;
  }

  function slurry(x, R, z0, z1, fullSpan) {
    var g = fillRange(x, R, z0, z1, C.slurry, C.slurryTop);
    if (FR.tex === 'b' && z1 - z0 > 1) g += particles(x, R, z0, z1, fullSpan);
    return g;
  }
  function brew(x, R, z0, z1) {
    return fillRange(x, R, z0, z1, C.liq, C.liqTop);
  }

  function shellBack(x, R, fill, op) {
    var z0 = R[0][0];
    var z1 = R[R.length - 1][0];
    var o = op != null ? op : fill ? 1 : 0.08;
    var col = fill || C.stroke;
    return '<g opacity="' + o + '">' + solid(x, R, z0, z1, 'fill:' + col) + disc(x, z1, R[R.length - 1][1], R[R.length - 1][2], 'fill:' + col) + '</g>';
  }

  function shellFront(x, R, o) {
    o = o || {};
    var L = '';
    var Rr = '';
    R.forEach(function (r, i) {
      L += (i ? ' L' : 'M') + pt(x.P(-r[1], 0, r[0]));
      Rr += (i ? ' L' : 'M') + pt(x.P(r[1], 0, r[0]));
    });
    var so = ((o.op || 1) * (0.06 + 0.86 * Math.abs(x.c))).toFixed(2);
    var g = '<path d="' + L + ' ' + Rr + '" style="fill:none;stroke:' + C.stroke + ';stroke-width:' + (o.w || 1.4) + ';stroke-opacity:' + so + ';stroke-linejoin:round"/>';
    var b = R[0];
    if (!o.noBase) g += disc(x, b[0], b[1], b[2], 'fill:none;stroke:' + C.stroke + ';stroke-opacity:' + (0.35 * (o.op || 1)).toFixed(2) + ';stroke-width:1');
    var t = R[R.length - 1];
    if (!o.noRim) g += disc(x, t[0], t[1], t[2], 'fill:none;stroke:' + C.stroke + ';stroke-opacity:' + (o.op || 1) + ';stroke-width:' + (o.rimW || 1.6));
    return g;
  }

  function plane(x, pts, st) {
    var d = '';
    pts.forEach(function (p, i) {
      d += (i ? ' L' : 'M') + pt(x.P(p[0], 0, p[1]));
    });
    return '<path d="' + d + '" style="fill:none;' + st + '"/>';
  }

  function line3(x, a, b, st) {
    var p = x.P(a[0], a[1], a[2]);
    var q = x.P(b[0], b[1], b[2]);
    return '<line x1="' + f(p[0]) + '" y1="' + f(p[1]) + '" x2="' + f(q[0]) + '" y2="' + f(q[1]) + '" style="' + st + '"/>';
  }

  function ribs(x, R, z0, z1, n, twist) {
    var g = '';
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      var r1 = interp(R, z1);
      var r0 = interp(R, z0);
      var zm = (z0 + z1) / 2;
      var rm = interp(R, zm);
      g +=
        '<path d="M' + pt(x.P(r1[0] * Math.cos(a), r1[1] * Math.sin(a), z1)) +
        ' Q' + pt(x.P(rm[0] * Math.cos(a + twist / 2), rm[1] * Math.sin(a + twist / 2), zm)) +
        ' ' + pt(x.P(r0[0] * Math.cos(a + twist), r0[1] * Math.sin(a + twist), z0)) +
        '" style="fill:none;stroke:' + C.stroke + ';stroke-opacity:.1;stroke-width:.8"/>';
    }
    return g;
  }

  /* Filtro de papel: un cono de papel apenas dentro del vidrio, del fondo hasta cerca del borde. */
  function paper(x, R, z0, z1) {
    var PR = scaleRings(R, 0.95, z0, z1);
    return shellBack(x, PR, C.stroke, 0.1) + shellFront(x, PR, { op: 0.35, w: 1, rimW: 1, noBase: true });
  }

  /* Gotas que caen de la salida del filtro a la superficie de abajo. */
  function drips(x, zFrom, zTo, now, ox, oy) {
    var g = '';
    for (var k = 0; k < 3; k++) {
      var t = ((now / 520 + k / 3) % 1 + 1) % 1;
      var z = zFrom - (zFrom - zTo) * t * t;
      var p = x.P(0, 0, z);
      g += '<ellipse cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" rx="1.7" ry="2.4" style="fill:' + C.liq + ';opacity:' + (0.95 - 0.4 * t).toFixed(2) + '"/>';
    }
    return g;
  }

  /* ---------- Modelos ---------- */

  var SERVER = { R: [[0, 24, 24], [5, 30, 30], [38, 30, 30], [46, 20, 20]], ch: [2, 38], handle: [[30, 34], [40, 34], [43, 30], [43, 14], [39, 10], [30, 10]] };

  var POUR_OVER = {
    cone_v60: { server: SERVER, R: [[50, 13, 13], [108, 52, 52]], bed0: 52, plate: [50, 30, 30], ribs: 8, outlet: 50, handle: [[44, 96], [56, 96], [59, 91], [56, 86], [36, 84]], kTop: 1.45 },
    wedge_melitta: { server: SERVER, R: [[50, 22, 5], [104, 48, 30]], bed0: 52, plate: [50, 30, 30], ribs: 0, outlet: 50, handle: [[42, 94], [54, 94], [57, 89], [54, 84], [36, 82]], kTop: 1.8 },
    hourglass_chemex: { single: true, R: [[0, 30, 30], [5, 36, 36], [40, 12, 12], [52, 12, 12], [106, 46, 46]], ch: [1, 36], bed0: 54, outlet: 44, band: [40, 52], kTop: 1.85 },
  };

  function pourOver(vessel, st, now) {
    var m = POUR_OVER[vessel];
    var top = m.R[m.R.length - 1][0];
    var bedTop = m.bed0 + 14;
    var surfZ = bedTop + (st.filter || 0);
    var serverR = m.single ? m.R : m.server.R;
    var ch = m.single ? m.ch : m.server.ch;
    var serverZ = ch[0] + (ch[1] - ch[0]) * st.level;
    return {
      zMid: (top + 50) / 2,
      streamTop: top + 46,
      kSide: 1.2,
      kTop: m.kTop,
      surface: { R: m.R, z: surfZ },
      draw: function (x) {
        var g = '';
        var dr = st.drip ? drips(x, m.outlet - 1, serverZ + 1, now) : '';
        if (m.single) {
          g += shellBack(x, m.R);
          g += brew(x, m.R, ch[0], serverZ);
          g += dr;
          g += fillRange(x, m.R, m.band[0], m.band[1], C.wood, 'color-mix(in srgb, var(--accent-primary) 80%, var(--svg-vessel-stroke))');
          g += paper(x, m.R, m.bed0 - 2, top - 3);
          g += grounds(x, m.R, m.bed0, bedTop);
          if (st.filter > 0.3) g += slurry(x, m.R, bedTop, surfZ);
          g += plane(x, [[-9, 46], [-14, 30]], 'stroke:' + C.gold + ';stroke-width:1.4;stroke-linecap:round');
          g += shellFront(x, m.R);
          return g;
        }
        var s = m.server;
        g += plane(x, s.handle, 'stroke:' + C.stroke + ';stroke-opacity:.7;stroke-width:2;stroke-linecap:round');
        g += shellBack(x, s.R);
        g += brew(x, s.R, s.ch[0], serverZ);
        g += dr;
        g += shellFront(x, s.R);
        g += disc(x, m.plate[0], m.plate[1], m.plate[2], 'fill:' + C.dark + ';stroke:' + C.stroke + ';stroke-opacity:.55');
        g += plane(x, m.handle, 'stroke:' + C.stroke + ';stroke-opacity:.7;stroke-width:1.8;stroke-linecap:round');
        g += shellBack(x, m.R);
        if (m.ribs) g += ribs(x, m.R, m.R[0][0], top, m.ribs, 0.6);
        g += paper(x, m.R, m.bed0 - 1, top - 3);
        g += grounds(x, m.R, m.bed0, bedTop);
        if (st.filter > 0.3) g += slurry(x, m.R, bedTop, surfZ);
        g += shellFront(x, m.R);
        return g;
      },
    };
  }

  /* Contenido de una cámara de inmersión según el estado de la mezcla. */
  function immersion(x, R, z0, zw, st, opts) {
    var g = '';
    var mix = st.mix || 'brew';
    if (zw - z0 < 0.3) return '';
    if (mix === 'slurry') return slurry(x, R, z0, zw);
    if (mix === 'crust') {
      var c0 = opts && opts.crustBelow ? z0 + 7 : zw - 7;
      if (opts && opts.crustBelow) return grounds(x, R, z0, c0) + slurry(x, R, c0, zw);
      return slurry(x, R, z0, c0) + grounds(x, R, c0, zw);
    }
    if (mix === 'settled') {
      var b = z0 + (opts && opts.bed ? opts.bed : 8);
      return grounds(x, R, z0, b) + brew(x, R, b, zw);
    }
    if (mix === 'press') {
      var puck = z0 + (opts.puckMax || 8) * clamp01(st.plungerQ || 0);
      var sep = Math.max(puck, Math.min(opts.mesh, zw));
      g += grounds(x, R, z0, Math.max(puck, z0 + 0.4));
      g += slurry(x, R, puck, sep, zw - z0);
      if (zw > sep + 0.3) g += brew(x, R, sep, zw);
      return g;
    }
    return brew(x, R, z0, zw);
  }

  function frenchPress(st) {
    var R = [[0, 30, 30], [3, 32, 32], [98, 32, 32]];
    var zw = 3 + 91 * st.level;
    var lid = st.plunger !== 'none';
    var mz = st.plunger === 'pressing' ? 92 - clamp01(st.plungerQ) * 80 : st.plunger === 'down' ? 12 : 92;
    return {
      zMid: 72,
      streamTop: 142,
      kSide: 1.25,
      kTop: 1.75,
      surface: { R: R, z: zw },
      draw: function (x) {
        var g = plane(x, [[32, 90], [44, 90], [48, 84], [48, 22], [44, 16], [32, 16]], 'stroke:' + C.stroke + ';stroke-opacity:.7;stroke-width:2.2;stroke-linecap:round');
        g += shellBack(x, R);
        g += immersion(x, R, 3, zw, st, { mesh: mz, puckMax: 9 });
        if (lid) {
          g += disc(x, mz, 30.5, 30.5, 'fill:none;stroke:' + C.gold + ';stroke-width:1.4;stroke-dasharray:2 1.6');
          g += line3(x, [0, 0, mz], [0, 0, 134], 'stroke:' + C.stroke + ';stroke-width:1.6;stroke-opacity:.8');
        }
        g += shellFront(x, R);
        if (lid) {
          var LR = [[98, 34, 34], [104, 30, 30]];
          g += shellBack(x, LR, C.dark) + shellFront(x, LR);
          var K = [[128, 6, 6], [134, 6, 6]];
          g += shellBack(x, K, C.dark) + shellFront(x, K);
        }
        return g;
      },
    };
  }

  var AP_CUP = { R: [[0, 20, 20], [3, 23, 23], [26, 25, 25]], ch: [3, 24], handle: [[25, 22], [34, 22], [37, 18], [37, 8], [33, 5], [24, 6]] };

  function apCup(x, level, op) {
    var g = '<g opacity="' + op.toFixed(2) + '">';
    g += plane(x, AP_CUP.handle, 'stroke:' + C.stroke + ';stroke-opacity:.7;stroke-width:2;stroke-linecap:round');
    g += shellBack(x, AP_CUP.R);
    g += brew(x, AP_CUP.R, AP_CUP.ch[0], AP_CUP.ch[0] + (AP_CUP.ch[1] - AP_CUP.ch[0]) * level);
    g += shellFront(x, AP_CUP.R);
    return g + '</g>';
  }

  function plungerParts(x, seal, len, op) {
    var R = [[seal, 19, 19], [seal + len, 19, 19]];
    var g = '<g opacity="' + op.toFixed(2) + '">';
    g += shellBack(x, R, C.dark, 0.7);
    g += fillRange(x, [[seal, 19, 19], [seal + 4, 19, 19]], seal, seal + 4, C.dark, C.dark);
    g += shellFront(x, R, { noRim: true });
    g += disc(x, seal + len, 24, 24, 'fill:' + C.dark + ';stroke:' + C.stroke + ';stroke-opacity:.7');
    return g + '</g>';
  }

  /* Tapa con filtro de papel: disco oscuro con el papel claro debajo. */
  function capParts(x, z, op, down) {
    var CR = [[z, 23, 23], [z + 5, 23, 23]];
    var g = '<g opacity="' + op.toFixed(2) + '">';
    g += disc(x, down ? z + 5 : z, 21, 21, 'fill:' + C.stroke + ';fill-opacity:.85');
    g += fillRange(x, CR, z, z + 5, C.dark, C.dark);
    g += shellFront(x, CR, { noRim: false, rimW: 1.2 });
    return g + '</g>';
  }

  function aeropress(st) {
    var CH = [[33, 21, 21], [100, 21, 21]];
    var inQ = st.plungerIn == null ? 1 : st.plungerIn;
    var seal = st.plunger === 'pressing' ? 98 - clamp01(st.plungerQ) * 56 : st.plunger === 'down' ? 42 : 98 + (1 - inQ) * 26;
    var zw = 34 + 61 * st.level;
    if (st.plunger !== 'none') zw = Math.min(zw, seal);
    return {
      zMid: 76,
      streamTop: 144,
      kSide: 1.25,
      kTop: 1.9,
      surface: { R: CH, z: zw },
      draw: function (x) {
        var g = apCup(x, st.cup || 0, 1);
        if (st.drip) g += drips(x, 28, 3 + 21 * (st.cup || 0) + 1, st.now || 0);
        g += capParts(x, 28, 1, false);
        g += shellBack(x, CH);
        g += immersion(x, CH, 34, zw, st, { mesh: seal, puckMax: 6, bed: 6 });
        g += shellFront(x, CH, { noRim: true });
        g += disc(x, 100, 26, 26, 'fill:none;stroke:' + C.stroke + ';stroke-width:1.6');
        if (st.plunger !== 'none') g += plungerParts(x, seal, 52, st.plunger === 'up' ? clamp01(inQ * 1.4) : 1);
        return g;
      },
    };
  }

  function aeropressInverted(st) {
    var CH = [[50, 21, 21], [114, 21, 21]];
    var zw = 56 + 56 * st.level;
    var capZ = st.capQ == null ? null : 114 + (1 - clamp01(st.capQ)) * 24;
    return {
      zMid: 78,
      streamTop: 156,
      kSide: 1.2,
      kTop: 1.9,
      surface: { R: CH, z: zw },
      pivotZ: 74.25,
      draw: function (x) {
        var g = disc(x, 0, 24, 24, 'fill:' + C.dark + ';stroke:' + C.stroke + ';stroke-opacity:.7');
        var PR = [[0, 19, 19], [56, 19, 19]];
        g += shellBack(x, PR, C.dark, 0.7);
        g += shellFront(x, PR, { noRim: true });
        g += disc(x, 50, 26, 26, 'fill:none;stroke:' + C.stroke + ';stroke-width:1.6');
        g += shellBack(x, CH);
        g += fillRange(x, [[52, 19, 19], [56, 19, 19]], 52, 56, C.dark, C.dark);
        g += immersion(x, CH, 56, zw, st, {});
        g += shellFront(x, CH);
        if (capZ != null) g += capParts(x, capZ, clamp01(st.capQ * 1.5), true);
        return g;
      },
    };
  }

  function espresso(st, now) {
    var CUP = [[0, 16, 16], [3, 20, 20], [30, 23, 23]];
    var zw = 3 + 25 * st.level;
    return {
      zMid: 44,
      streamTop: 54,
      kSide: 1.3,
      kTop: 1.3,
      surface: { R: CUP, z: zw },
      draw: function (x) {
        var g = plane(x, [[23, 24], [31, 24], [34, 20], [34, 10], [30, 7], [21, 8]], 'stroke:' + C.stroke + ';stroke-opacity:.7;stroke-width:2;stroke-linecap:round');
        g += shellBack(x, CUP);
        if (st.level > 0.02) {
          g += brew(x, CUP, 3, zw);
          if (st.level > 0.1) {
            var r = interp(CUP, zw);
            g += disc(x, zw, r[0], r[1], 'fill:' + C.crema + ';fill-opacity:.88');
          }
        }
        g += shellFront(x, CUP);
        if (st.pour === 'steady') {
          [-5, 5].forEach(function (sx) {
            g += line3(x, [sx, 0, 50], [sx, 0, zw], 'stroke:' + C.crema + ';stroke-width:2.2;stroke-linecap:round;opacity:.9');
          });
        } else if (st.pour === 'gentle') {
          [-5, 5].forEach(function (sx, i) {
            for (var k = 0; k < 2; k++) {
              var t = ((now / 700 + k / 2 + i * 0.25) % 1 + 1) % 1;
              var p = x.P(sx, 0, 50 - (50 - zw) * t * t);
              g += '<ellipse cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" rx="1.4" ry="2" style="fill:' + C.crema + '"/>';
            }
          });
        }
        g += plane(x, [[-5, 54], [-5, 50]], 'stroke:' + C.gold + ';stroke-width:2.2;stroke-linecap:round');
        g += plane(x, [[5, 54], [5, 50]], 'stroke:' + C.gold + ';stroke-width:2.2;stroke-linecap:round');
        var BK = [[54, 15, 15], [62, 22, 22], [66, 24, 24]];
        g += shellBack(x, BK, C.dark) + shellFront(x, BK);
        g += plane(x, [[24, 62], [74, 56]], 'stroke:' + C.wood + ';stroke-width:5;stroke-linecap:round');
        var GH = [[66, 30, 30], [80, 30, 30], [86, 24, 24]];
        g += shellBack(x, GH, C.dark) + shellFront(x, GH);
        return g;
      },
    };
  }

  function modelFor(st, now) {
    if (st.vessel === 'portafilter_espresso') return espresso(st, now);
    if (st.vessel === 'beaker_french_press') return frenchPress(st);
    if (st.vessel === 'cylinder_aeropress') return st.orientation === 'inverted' ? aeropressInverted(st) : aeropress(st);
    return pourOver(st.vessel, st, now);
  }

  /* ---------- Gestos ---------- */

  function spiralPoint(q) {
    var a = q * 10 * Math.PI;
    var u = q < 0.5 ? q / 0.5 : 1 - (q - 0.5) / 0.5;
    return [0.12 + 0.88 * u, a];
  }

  /* Pico de pava cuello de cisne: acompaña al chorro (en la espiral se mueve con él). */
  function kettle(x, ix, iy, top, op) {
    var a = x.P(ix, iy, top);
    var b = x.P(ix + 9, iy, top + 9);
    var c = x.P(ix + 30, iy, top + 13);
    return '<path d="M' + pt(a) + ' Q' + pt(b) + ' ' + pt(c) + '" style="fill:none;stroke:' + C.stroke + ';stroke-opacity:' + (0.75 * op).toFixed(2) + ';stroke-width:3.2;stroke-linecap:round"/>';
  }

  function pourOverlay(x, m, st, now, streamOp) {
    var S = m.surface;
    var rr = interp(S.R, S.z);
    var ix = 0;
    var iy = 0;
    var g = '';
    var q = clamp01(st.pourQ || 0);
    if (st.pour === 'spiral') {
      var sp = spiralPoint(q);
      ix = sp[0] * 0.7 * rr[0] * Math.cos(sp[1]);
      iy = sp[0] * 0.7 * rr[1] * Math.sin(sp[1]);
      if (x.as > 0.35) {
        var gd = '';
        for (var j = 0; j <= 140; j++) {
          var u = spiralPoint(j / 140);
          gd += (j ? 'L' : 'M') + pt(x.P(u[0] * 0.7 * rr[0] * Math.cos(u[1]), u[0] * 0.7 * rr[1] * Math.sin(u[1]), S.z));
        }
        g += '<path d="' + gd + '" style="fill:none;stroke:' + C.gold + ';stroke-opacity:' + (0.7 * x.as).toFixed(2) + ';stroke-width:1.3;stroke-dasharray:2.5 3"/>';
        var tr = '';
        var s0 = Math.max(0, q - 0.1);
        for (var k = 0; k <= 22; k++) {
          var v = spiralPoint(s0 + ((q - s0) * k) / 22);
          tr += (k ? 'L' : 'M') + pt(x.P(v[0] * 0.7 * rr[0] * Math.cos(v[1]), v[0] * 0.7 * rr[1] * Math.sin(v[1]), S.z));
        }
        g += '<path d="' + tr + '" style="fill:none;stroke:' + C.water + ';stroke-opacity:' + (0.6 * x.as).toFixed(2) + ';stroke-width:2.2;stroke-linecap:round"/>';
      }
    } else if (st.pour === 'steady') {
      ix = 2.5 * Math.cos(now / 220);
      iy = 2.5 * Math.sin(now / 220);
    }
    var w = st.pour === 'gentle' ? 2 : st.pour === 'steady' ? 3.2 : 2.6;
    g += line3(x, [ix, iy, m.streamTop], [ix, iy, S.z], 'stroke:' + C.water + ';stroke-width:' + w + ';stroke-linecap:round;opacity:' + (0.85 * streamOp).toFixed(2));
    var b = x.P(ix, iy, S.z);
    var fr = (now / 700) % 1;
    var rk = 4 + fr * 8;
    g += '<ellipse cx="' + f(b[0]) + '" cy="' + f(b[1]) + '" rx="' + f(rk) + '" ry="' + f(rk * x.as) + '" style="fill:none;stroke:' + C.water + ';stroke-width:1.1;opacity:' + ((1 - fr) * streamOp).toFixed(2) + '"/>';
    g += '<circle cx="' + f(b[0]) + '" cy="' + f(b[1]) + '" r="' + (x.as > 0.5 ? 3 : 1.6) + '" style="fill:' + C.water + ';opacity:' + (0.9 * streamOp).toFixed(2) + '"/>';
    g += kettle(x, ix, iy, m.streamTop, streamOp);
    return g;
  }

  function vortex(x, m, now, period, arms, op) {
    var S = m.surface;
    var rr = interp(S.R, S.z);
    var rot = ((now % period) / period) * Math.PI * 2;
    var g = '';
    for (var a = 0; a < arms; a++) {
      var d = '';
      for (var i = 0; i <= 24; i++) {
        var t = i / 24;
        var ang = rot + (a / arms) * Math.PI * 2 + t * 2.6;
        var r = 0.12 + 0.62 * t;
        d += (i ? 'L' : 'M') + pt(x.P(r * rr[0] * Math.cos(ang), r * rr[1] * Math.sin(ang), S.z));
      }
      g += '<path d="' + d + '" style="fill:none;stroke:' + C.crema + ';stroke-opacity:' + op + ';stroke-width:1.3;stroke-linecap:round"/>';
    }
    return g;
  }

  /* Cuchara: cazoleta en la superficie y mango que sube hacia la cámara, girando. */
  function spoon(x, m, now) {
    var S = m.surface;
    var rr = interp(S.R, S.z);
    var ang = ((now % 1400) / 1400) * Math.PI * 2;
    var bx = 0.45 * rr[0] * Math.cos(ang);
    var by = 0.45 * rr[1] * Math.sin(ang);
    var b = x.P(bx, by, S.z);
    var g = line3(x, [bx, by, S.z], [bx * 0.25, by * 0.25, S.z + 62], 'stroke:' + C.gold + ';stroke-width:2.4;stroke-linecap:round');
    var deg = (Math.atan2(by * x.as, bx) * 180) / Math.PI + 90;
    g += '<ellipse cx="' + f(b[0]) + '" cy="' + f(b[1]) + '" rx="5.5" ry="' + f(Math.max(3.4 * x.as, 1.6)) + '" transform="rotate(' + f(deg) + ' ' + f(b[0]) + ' ' + f(b[1]) + ')" style="fill:' + C.gold + '"/>';
    return g;
  }

  function bubbles(x, m, now) {
    var S = m.surface;
    var rr = interp(S.R, S.z);
    var g = '';
    for (var i = 0; i < 8; i++) {
      var a = i * 2.4;
      var r = 0.18 + 0.08 * i;
      var p = x.P(r * rr[0] * Math.cos(a), r * rr[1] * Math.sin(a), S.z);
      g += '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="1.5" style="fill:' + C.gold + ';opacity:' + (0.2 + 0.5 * Math.abs(Math.sin(now / 380 + i))).toFixed(2) + '"/>';
    }
    return g;
  }

  function zoom(g, m, x) {
    var k = m.kSide + (m.kTop - m.kSide) * x.s * x.s;
    return '<g transform="translate(100 100) scale(' + k.toFixed(3) + ') translate(-100 -100)">' + g + '</g>';
  }

  /*
   * st (ya derivado por fase): { vessel, camera, pour, pourQ, agitator, level, filter, drip, bloom,
   *   mix, plunger, plungerQ, plungerIn, cup, capQ, orientation, flipQ }
   * view: { phi, now, streamOp }
   */
  function render(st, view) {
    var now = view.now;
    var gmode = st.agitator !== 'none' || st.pour !== 'none' ? 'mix' : st.mix === 'crust' ? 'crust' : st.mix === 'press' ? 'press' : 'sink';
    FR = { tex: view.tex || 'a', now: now, agit: st.agitator, pour: st.pour, mode: gmode, sink: st.sink || 0 };
    var swirl = st.agitator === 'vessel_swirl';
    var ox = swirl ? 5 * Math.cos(now / 260) : 0;
    var oy = swirl ? 5 * Math.sin(now / 260) : 0;
    st = Object.assign({ now: now }, st);
    if (st.orientation === 'flipping' && st.flipQ < 1) {
      var inv = aeropressInverted(Object.assign({}, st, { capQ: 1 }));
      var ix = ctx(view.phi, inv.zMid, 0, 0);
      var up = aeropress(Object.assign({}, st, { cup: 0, plunger: 'none', level: 0, mix: 'brew' }));
      var ux = ctx(view.phi, up.zMid, 0, 0);
      var pv = ix.P(0, 0, inv.pivotZ);
      var g0 = apCup(ux, 0, ease(st.flipQ));
      g0 += '<g transform="rotate(' + f(180 * ease(st.flipQ)) + ' ' + f(pv[0]) + ' ' + f(pv[1]) + ')">' + inv.draw(ix) + '</g>';
      return zoom(g0, inv, ix);
    }
    var m = modelFor(st, now);
    var x = ctx(view.phi, m.zMid, ox, oy);
    var g = m.draw(x);
    if (st.bloom && st.vessel !== 'portafilter_espresso') g += bubbles(x, m, now);
    if (st.pour !== 'none' && st.vessel !== 'portafilter_espresso') g += pourOverlay(x, m, st, now, view.streamOp);
    if (st.agitator === 'spoon_stir') {
      if (x.as > 0.35) g += vortex(x, m, now, 1400, 2, 0.5);
      g += spoon(x, m, now);
    }
    if (swirl && x.as > 0.35) g += vortex(x, m, now, 1600, 1, 0.4);
    return zoom(g, m, x);
  }

  global.C19Scene = { render: render, SIDE: SIDE, TOP: TOP, ease: ease, clamp01: clamp01 };
})(window);
