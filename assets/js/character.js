/* TzuYin's character: a head that turns to follow the cursor.
   The head is a simple ball. Every feature (hairline, strands, eyes, mouth, ears, plait roots) is pinned to its surface
   by longitude (0 = front, + = viewer's right) and latitude (+ = down), then turned and drawn flat in ink.
   Angles come from TzuYin's turnaround sketch: front, down, up, left, right.
   Drawing units: the illustration's viewBox, 100 36 800 880. */
(() => {
  const char = document.getElementById('char');
  const svg = char && char.querySelector('.c-head');
  if (!svg) return;

  /* ---------- Settings ---------- */
  const TURN = 27, DOWN = 29, UP = 25, ROLL = 2;          /* furthest angles, in degrees */
  const CX = 490, CY = 335, A = 285, B = 268;             /* head centre and radii */
  const INK = '#111111', PAPER = '#ffffff', ACCENT = '#8b2a1e', MOSS = '#355e22';   /* maple red for hair streaks, mouth and underlines; moss green for the pencil and plait ties */
  const EASE = 0.12;

  /* ---------- Helpers ---------- */
  const NS = 'http://www.w3.org/2000/svg', D = Math.PI / 180;
  const add = (parent, tag, attrs = {}) => {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    parent.appendChild(el);
    return el;
  };
  const line = (w, colour = INK) => ({ fill: 'none', stroke: colour, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const clamp = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v));
  const f = (n) => n.toFixed(1);
  const poly = (pts) => 'M' + pts.map((p) => f(p[0]) + ' ' + f(p[1])).join('L');
  let sy = 0, cy = 1, sp = 0, cp = 1;                     /* current turn */
  const at = (lon, lat) => {
    const x = Math.cos(lat * D) * Math.sin(lon * D), y = Math.sin(lat * D), z = Math.cos(lat * D) * Math.cos(lon * D);
    const y1 = y * cp + z * sp, z1 = z * cp - y * sp;
    return [x * cy + z1 * sy, y1, z1 * cy - x * sy];
  };
  const flat = (p) => [p[0] * A, p[1] * B];

  /* Hairline: how low the hair comes at each longitude. A full fringe, as in the portrait:
     highest just off-centre, dropping towards the temples and ears */
  const LINE = [[-180, 27], [-115, 25], [-92, 21], [-72, 17], [-54, 11], [-38, 5.5], [-24, 0], [-10, -4.5], [5, -8], [17, -7],
    [30, -1.5], [44, 5.5], [58, 12], [74, 17.5], [92, 21], [115, 25], [180, 27]];
  const hair = (lon) => {
    let i = 1; while (i < LINE.length - 1 && LINE[i][0] < lon) i++;
    const [a, p] = LINE[i - 1], [b, q] = LINE[i];
    return p + (q - p) * (lon - a) / (b - a);
  };

  /* the solid edge sits a little higher than that, so the separate locks below can break it up */
  const solid = (lon) => hair(lon) - 3 * clamp((100 - Math.abs(lon)) / 25, 0, 1);

  /* Fringe: choppy locks from one temple to the other. [tip longitude, how far the tip hangs past the edge, width] */
  const LOCKS = [[-80, 3, 56], [-61, 5, 60], [-45, 9, 58], [-31, 4.5, 50], [-19, 9, 54], [-7, 5, 42], [3, 11, 46], [12, 5, 36], [23, 11.5, 54], [36, 5, 48], [50, 8, 60], [67, 5, 58], [84, 3, 56]];
  const rootOf = (tip) => 3 + (tip - 3) * 0.72;           /* they all fall from the crown, so the roots sit closer together */
  /* each lock drops from the root, then sweeps outwards to its tip */
  const sweep = (from, to, drop, start = 0, stop = 1) => {
    const pts = [], a = hair(from) - 15, b = hair(to) + drop;
    for (let i = 0; i <= 14; i++) {
      const t = start + (stop - start) * i / 14;
      pts.push([from + (to - from) * Math.pow(t, 1.55), a + (b - a) * Math.pow(t, 0.85)]);
    }
    return pts;
  };
  const LEAF = (t) => Math.max(0, Math.sin(Math.PI * t)) ** 0.8;       /* thin at both ends */
  const TIP = (t) => Math.pow(1 - Math.pow(t, 1.9), 0.85);  /* full at the root, pointed at the tip */

  /* ---------- Parts ---------- */
  const head = add(svg, 'g');
  const tufts = add(head, 'path', { ...line(4), d: 'M-4 -266C-12 -290 -34 -298 -54 -294M10 -266C16 -288 32 -296 48 -292' });
  add(head, 'ellipse', { rx: A + 7, ry: B + 7, fill: PAPER });
  add(head, 'ellipse', { rx: A, ry: B, fill: INK });
  const face = add(head, 'path', { fill: PAPER });
  const parting = add(head, 'path', line(2.6, PAPER));

  /* strands: tapered white strokes, one in each group in the accent colour */
  let seed = 7;
  const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
  const strands = [];
  LOCKS.forEach(([to, drop, w]) => strands.push({ pts: sweep(rootOf(to), to, drop), w, c: INK, shape: TIP }));
  LOCKS.slice(0, -1).forEach(([to], k) => {               /* fine lines falling from the crown, between the locks */
    const end = (to + LOCKS[k + 1][0]) / 2, low = hair(end) - 1.5, from = k % 2 ? 0.34 : 0.5, pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = from + (1 - from) * i / 14;
      pts.push([4 + (end - 4) * Math.pow(t, 1.15), -66 + (low + 66) * t]);
    }
    const accent = k === 2 || k === 9;                    /* one accent streak each side */
    strands.push({ pts, w: accent ? 8 : 2.9, c: accent ? ACCENT : PAPER });
  });
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {                         /* crown shine: a few fine lines falling from the parting */
      const pts = [], end = 22 + k * 15, low = -47 - rnd(0, 6) + k * 1.5;
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const lat = -80 + (low + 80) * t;
        pts.push([s * (end * Math.pow(t, 0.35) + 3), lat]);
      }
      strands.push({ pts, shine: true, w: k === 2 ? 5.5 : rnd(1.8, 2.8), c: k === 2 ? ACCENT : PAPER });
    }
  }
  strands.forEach((s) => { s.el = add(head, 'path', { fill: s.c }); });

  const outline = add(head, 'ellipse', { rx: A, ry: B, ...line(7) });
  const ears = [-1, 1].map((s) => ({ s, el: add(head, 'path', line(5)) }));
  const cheeks = [-1, 1].map((s) => ({ s, el: add(head, 'path', line(3.5)) }));
  const nose = add(head, 'path', line(4));
  const mouth = add(head, 'path', { ...line(5), fill: ACCENT });
  const eyes = [-1, 1].map((s) => {
    const g = add(head, 'g');
    add(g, 'ellipse', { rx: 21, ry: 27, fill: INK });
    return { s, g, big: add(g, 'ellipse', { rx: 7.4, ry: 8.4, fill: PAPER }), small: add(g, 'circle', { r: 3, fill: PAPER }) };
  });

  /* plaits: seven beads on a string, tied to the head. They hang beside the letters when she faces front,
     and swing out with the angle of her head (see FLY) */
  const REST = {
    '-1': [[200, 300], [175, 380], [164, 458], [162, 535], [164, 612], [163, 690], [160, 766]],
    '1': [[784, 292], [815, 370], [833, 447], [843, 523], [849, 598], [852, 673], [850, 745]]
  };
  const SIZE = [[44, 31], [43, 29], [42, 27], [41, 26], [41, 25], [40, 24], [37, 21]];
  /* how far they fly outwards, in degrees: looking up, on the side she turns towards, on the side she turns from, looking down */
  const FLY = { up: 44, far: 26, near: 7, down: -3, max: 54 };
  const BEND = [0.55, 0.8, 0.95, 1, 1.02, 1.04, 1.06];     /* the string curves: less at the root, more at the tip */
  /* each plait is drawn twice: one copy behind the head and one in front.
     The front copy fades away as she turns towards that side, so the plait passes behind her without a jump */
  const behind = document.createElementNS(NS, 'g');
  svg.insertBefore(behind, head);
  const string = (parent) => {
    const g = add(parent, 'g'), end = add(g, 'g');
    add(end, 'path', { fill: INK, d: 'M-8 6L-26 40L-8 26L-12 52L0 30L10 54L9 26L26 42L8 6Z' });
    const beads = SIZE.map(([l, w]) => {
      const b = add(g, 'g');
      add(b, 'ellipse', { rx: w, ry: l, fill: INK, stroke: PAPER, 'stroke-width': 3.5 });
      for (const v of [-0.45, 0, 0.45]) {
        const x0 = w * v * 0.6, x1 = w * v * 1.35;
        add(b, 'path', { fill: PAPER, d: `M${f(x0)} ${f(-l * 0.64)}Q${f(x1 - 2.6)} 0 ${f(x0)} ${f(l * 0.64)}Q${f(x1 + 2.6)} 0 ${f(x0)} ${f(-l * 0.64)}Z` });
      }
      return b;
    });
    add(end, 'rect', { x: -13, y: -6, width: 26, height: 14, rx: 6, fill: MOSS, stroke: INK, 'stroke-width': 4 });
    g.appendChild(end);
    return { g, beads, end };
  };
  const plaits = [-1, 1].map((s) => {
    const copies = [string(behind), string(svg)];
    /* the resting shape, as an angle and a length for each link (angles: + = outwards) */
    const p = REST[s], links = p.map((q, i) => {
      const a = p[Math.max(0, i - 1)], b = i ? q : p[1];
      return { len: i ? Math.hypot(q[0] - a[0], q[1] - a[1]) : 42, rest: Math.atan2(s * (b[0] - a[0]), b[1] - a[1]) / D };
    });
    const l0 = links[0], tie = [p[0][0] - s * Math.sin(l0.rest * D) * l0.len, p[0][1] - Math.cos(l0.rest * D) * l0.len];
    return { s, copies, links, tie, ang: links.map((l) => l.rest), vel: links.map(() => 0), goal: links.map((l) => l.rest), at: tie, was: null };
  });

  /* ---------- Draw one angle: x and y run from -1 to 1 ---------- */
  const draw = (x, y) => {
    const yaw = x * TURN * D, pitch = y * (y > 0 ? DOWN : UP) * D;
    sy = Math.sin(yaw); cy = Math.cos(yaw); sp = Math.sin(pitch); cp = Math.cos(pitch);
    const up = Math.max(0, -y), down = Math.max(0, y), side = Math.abs(x);
    head.setAttribute('transform', `translate(${CX} ${CY}) rotate(${(-2 + x * ROLL).toFixed(2)})`);

    /* face: everything visible below the hairline, closed along the edge of the head */
    const seen = [];
    let prev = null;
    for (let lon = -150; lon <= 150; lon += 3) {
      const p = at(lon, solid(lon));
      if (prev && (prev[2] > 0) !== (p[2] > 0)) {
        const t = prev[2] / (prev[2] - p[2]), ex = prev[0] + (p[0] - prev[0]) * t, ey = prev[1] + (p[1] - prev[1]) * t, n = Math.hypot(ex, ey);
        seen.push([ex / n, ey / n]);
      }
      if (p[2] > 0) seen.push(p);
      prev = p;
    }
    const first = seen[0], last = seen[seen.length - 1];
    const a0 = Math.atan2(last[1], last[0]);
    let a1 = Math.atan2(first[1], first[0]); if (a1 < a0) a1 += 2 * Math.PI;
    const edge = [];
    for (let i = 1; i < 30; i++) { const a = a0 + (a1 - a0) * i / 30; edge.push([Math.cos(a), Math.sin(a)]); }
    face.setAttribute('d', poly([...seen, ...edge].map(flat)) + 'Z');

    /* parting: only over the back of the crown, where the fringe starts */
    const part = [];
    for (let l = -64; l >= -150; l -= 6) { const p = at(0, l); if (p[2] > 0.02) part.push(flat(p)); }
    parting.setAttribute('d', part.length > 1 ? poly(part) : '');

    /* the light stays above her, so as she looks down the crown shine slides back over her head instead of rolling forward */
    const back = down * DOWN * D * 0.72, turned = [sp, cp];
    strands.forEach((s) => {
      [sp, cp] = s.shine ? [Math.sin(pitch - back), Math.cos(pitch - back)] : turned;
      const pts = s.pts.map(([lo, la]) => at(lo, la)).filter((p) => p[2] > 0.12), n = pts.length - 1;
      if (n < 3) { s.el.setAttribute('d', ''); return; }
      const l = [], r = [];
      pts.forEach((v, i) => {
        const p = flat(v), q = flat(pts[Math.max(0, i - 1)]), u = flat(pts[Math.min(n, i + 1)]), d = Math.hypot(u[0] - q[0], u[1] - q[1]) || 1;
        const h = s.w / 2 * (0.15 + 0.85 * Math.min(1, v[2] * 1.15)) * (s.shape || LEAF)(clamp(i / n, 0, 1));   /* thinner where the head curves away */
        l.push([p[0] - (u[1] - q[1]) / d * h, p[1] + (u[0] - q[0]) / d * h]);
        r.unshift([p[0] + (u[1] - q[1]) / d * h, p[1] - (u[0] - q[0]) / d * h]);
      });
      s.el.setAttribute('d', poly(l.concat(r)) + 'Z');
    });

    [sp, cp] = turned;

    eyes.forEach(({ s, g, big, small }) => {
      const p = at(s * 17, 14), q = flat(p);
      const wide = Math.sqrt(1 - p[0] * p[0]), tall = Math.sqrt(1 - p[1] * p[1]);
      g.setAttribute('transform', `translate(${f(q[0])} ${f(q[1])}) scale(${(0.55 + 0.47 * wide).toFixed(3)} ${(0.5 + 0.5 * tall).toFixed(3)})`);
      /* the catch-light slides towards whatever she is looking at */
      big.setAttribute('cx', f(5 * (1 - side) + x * 9)); big.setAttribute('cy', f(-10 * (1 - down) + down * 11));
      small.setAttribute('cx', f(-5 - x * 3)); small.setAttribute('cy', f(8 - down * 16));
    });

    cheeks.forEach(({ s, el }) => {
      const p = at(s * 37, 24), q = flat(p);
      el.setAttribute('d', [-8, 8].map((o) => `M${f(q[0] + o * p[2] + 3)} ${f(q[1] - 6)}L${f(q[0] + o * p[2] - 3)} ${f(q[1] + 7)}`).join(''));
      el.style.opacity = clamp((p[2] - 0.3) / 0.2, 0, 1);
    });

    const nq = flat(at(0, 23));
    nose.setAttribute('d', `M${f(nq[0] - 6)} ${f(nq[1] + 2)}Q${f(nq[0])} ${f(nq[1] - 6)} ${f(nq[0] + 6)} ${f(nq[1] + 1)}`);
    nose.style.opacity = clamp(up * 1.6 - 0.4, 0, 1);

    /* mouth: a little open smile facing front, closing as she turns */
    const open = clamp(1 - Math.hypot(x, y) * 1.8, 0, 1);
    const ml = flat(at(-5.6, 34)), mr = flat(at(5.6, 34)), mc = flat(at(0, 34));
    const dip = 17;
    mouth.setAttribute('d', `M${f(ml[0])} ${f(ml[1])}Q${f(mc[0])} ${f(mc[1] + dip + 30 * open)} ${f(mr[0])} ${f(mr[1])}Q${f(mc[0])} ${f(mc[1] + dip)} ${f(ml[0])} ${f(ml[1])}Z`);

    /* ear: comes into view on the side she turns away from */
    ears.forEach(({ s, el }) => {
      const p = at(s * 72, 27), q = flat(p);
      el.setAttribute('d', `M${f(q[0] + s * 9)} ${f(q[1] - 15)}C${f(q[0] - s * 13)} ${f(q[1] - 19)} ${f(q[0] - s * 13)} ${f(q[1] + 15)} ${f(q[0] + s * 7)} ${f(q[1] + 14)}`);
      el.style.opacity = clamp((p[2] - 0.42) / 0.16, 0, 1) * clamp((side - 0.3) / 0.3, 0, 1);
    });

    const roll = x * ROLL * D;
    plaits.forEach((pl) => {
      const s = pl.s;
      const root = at(s * 84, -8), still = Math.sin(84 * D) * Math.cos(8 * D);
      const dx = (root[0] - still * s) * A * 1.15, dy = -up * 16 + down * 26 + s * A * roll;
      pl.copies[1].g.style.opacity = clamp((0.24 - s * x) / 0.18, 0, 1).toFixed(3);
      pl.at = [pl.tie[0] + dx, pl.tie[1] + dy];
      const out = Math.min(FLY.max, up * FLY.up + Math.max(0, s * x) * FLY.far + Math.max(0, -s * x) * FLY.near) + down * FLY.down;
      pl.goal = pl.links.map((l, i) => l.rest + out * BEND[i]);
    });
  };

  /* place the beads along each string */
  const hang = () => plaits.forEach(({ s, copies, links, ang, at: [ax, ay] }) => {
    let px = ax, py = ay;
    links.forEach((l, i) => {
      px += s * Math.sin(ang[i] * D) * l.len; py += Math.cos(ang[i] * D) * l.len;
      const turn = -s * (i < 6 ? (ang[i] + ang[i + 1]) / 2 : ang[i]);
      const place = `translate(${f(px)} ${f(py)}) rotate(${f(turn)})`;
      copies.forEach(({ beads, end }) => {
        beads[i].setAttribute('transform', place);
        if (i === 6) end.setAttribute('transform', place + ' translate(0 38)');
      });
    });
  });

  /* springs: each bead chases its goal angle, looser towards the tip, and trails behind quick head movements */
  const swing = (dt, sway = 0) => {
    let moving = false;
    plaits.forEach((pl) => {
      const off = sway * pl.s;                              /* idle sway: both plaits drift the same way, like a pendulum */
      const v = pl.was ? clamp(pl.s * (pl.at[0] - pl.was[0]) / dt, -400, 400) : 0;
      pl.was = pl.at;
      pl.links.forEach((l, i) => {
        const stiff = 150 - i * 14, loose = 11 - i * 0.7, goal = pl.goal[i] - v * 0.035 * (i / 6) + off * (0.35 + i * 0.11);
        for (let n = 0; n < 2; n++) {
          pl.vel[i] += ((goal - pl.ang[i]) * stiff - pl.vel[i] * loose) * dt / 2;
          pl.ang[i] += pl.vel[i] * dt / 2;
        }
        if (Math.abs(pl.vel[i]) > 0.15 || Math.abs(goal - pl.ang[i]) > 0.05) moving = true;
      });
    });
    return moving;
  };
  /* ---------- Her right arm ----------
     A fluffy sleeve that can stretch. At rest it is the sleeve from the drawing; as "stretch" goes to 1
     it unrolls into a long tube that follows the pencil. */
  const armSvg = char.querySelector('.c-arm');
  const lean = [char.querySelector('.c-body'), char.querySelector('.c-hands'), svg];
  const PIVOT = [490, 880], LEAN = 7, SHIFT = 34;         /* how far her body turns with it: degrees, drawing units */
  const NIB = [412, 906];                                 /* where the pencil tip rests */
  const HAND = [20, -72], CUFF = [-25, -8];               /* hand from tip, cuff from hand */
  /* sleeve outline: [x, y, how far along the arm, which side (-1 upper, 1 lower)] */
  const SLEEVE = [[322, 612, 0, -1], [392, 640, 0.2, -1], [384, 710, 0.5, -1], [386, 765, 0.8, -1], [410, 800, 1, -1],
    [404, 852, 1, 1], [345, 864, 0.78, 1], [262, 852, 0.5, 1], [222, 796, 0.25, 1], [250, 700, 0, 1]];
  const TUFTS = 92;
  let armParts = null;
  if (armSvg) {
    const pen = add(armSvg, 'g', { stroke: INK, 'stroke-width': 4.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    const p = add(pen, 'g', { transform: 'scale(1.05)' });
    add(p, 'path', { d: 'M0 0L-13 -34L13 -34Z', fill: PAPER });
    add(p, 'path', { d: 'M0 0L-5 -13L5 -13Z', fill: INK, 'stroke-width': 3 });
    add(p, 'path', { d: 'M-13 -34L13 -34L13 -138L-13 -138Z', fill: MOSS });
    add(p, 'path', { d: 'M-4 -40L-4 -134', fill: 'none', 'stroke-width': 2.5 });
    add(p, 'path', { d: 'M-13 -138L13 -138L13 -156Q0 -166 -13 -156Z', fill: PAPER });
    const fist = add(armSvg, 'g');
    const h = add(fist, 'g', { transform: 'scale(1.12) rotate(-6)' });
    add(h, 'path', { ...line(5.5), fill: PAPER, d: 'M-26 -4C-28 -24 -8 -30 8 -26C28 -22 30 2 24 16C16 30 -16 30 -24 16Z' });
    add(h, 'path', { ...line(3.5), d: 'M22 -10L4 -9M25 3L6 4M20 16L5 16' });
    const sleeve = add(armSvg, 'path', { fill: INK, stroke: PAPER, 'stroke-width': 3, 'stroke-linejoin': 'round' });
    const hairs = Array.from({ length: 36 }, (_, i) => ({
      t: 0.06 + 0.86 * ((i * 0.7549 + 0.3) % 1), v: 0.12 + 0.76 * ((i * 0.5698 + 0.5) % 1), bend: rnd(-6, 6), size: rnd(15, 24), el: add(armSvg, 'path', { fill: PAPER })
    }));
    armParts = { pen, fist, sleeve, hairs, tall: Array.from({ length: TUFTS }, () => rnd(3.2, 6.8)) };
  }
  const mix = (a, b, t) => a + (b - a) * t;
  const armAt = { stretch: 0, tip: NIB };
  const drawArm = (stretch, tip) => {
    if (!armParts) return;
    armAt.stretch = stretch; armAt.tip = tip;
    /* the whole upper body leans from the desk, towards the words */
    const deg = LEAN * stretch, a = deg * D, move = SHIFT * stretch;
    lean.forEach((el) => { el.style.transform = stretch ? `translate(${(move / 8).toFixed(3)}%, 0) rotate(${deg.toFixed(3)}deg)` : ''; });
    const body = (px, py) => {
      const qx = px - PIVOT[0], qy = py - PIVOT[1];
      return [PIVOT[0] + move + qx * Math.cos(a) - qy * Math.sin(a), PIVOT[1] + qx * Math.sin(a) + qy * Math.cos(a)];
    };
    const hand = [tip[0] + HAND[0], tip[1] + HAND[1]], cuff = [hand[0] + CUFF[0], hand[1] + CUFF[1]];
    armParts.pen.setAttribute('transform', `translate(${f(tip[0])} ${f(tip[1])}) rotate(24)`);
    armParts.fist.setAttribute('transform', `translate(${f(hand[0])} ${f(hand[1])})`);

    /* centre line of the stretched arm: out of the shoulder, over the desk, down to the cuff */
    const S = body(342, 676), dx = cuff[0] - S[0], dy = cuff[1] - S[1];
    const C1 = [S[0] + dx * 0.22, S[1] + dy * 0.62 + 24], C2 = [S[0] + dx * 0.68, cuff[1] - 6];
    const spine = (t) => {
      const u = 1 - t, q = (k) => u * u * u * S[k] + 3 * u * u * t * C1[k] + 3 * u * t * t * C2[k] + t * t * t * cuff[k];
      const g = (k) => 3 * u * u * (C1[k] - S[k]) + 6 * u * t * (C2[k] - C1[k]) + 3 * t * t * (cuff[k] - C2[k]);
      const gx = g(0), gy = g(1), n = Math.hypot(gx, gy) || 1;
      return [q(0), q(1), -gy / n, gx / n];
    };
    /* the cuff always holds the hand, however far it has gone */
    const offX = cuff[0] - 407, offY = cuff[1] - 826;
    const pts = SLEEVE.map(([px, py, t, side]) => {
      const [bx, by] = body(px, py), [sx, sy, nx, ny] = spine(t), h = mix(60, 31, t);
      const hold = t * t, restX = mix(bx, px + offX, hold), restY = mix(by, py + offY, hold);
      return [mix(restX, sx + nx * h * side, stretch), mix(restY, sy + ny * h * side, stretch)];
    });
    /* smooth it, space it evenly, then ruffle the edge into fur */
    const n = pts.length, fine = [];
    for (let i = 0; i < n; i++) {
      const [p0, p1, p2, p3] = [pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
      for (let k = 0; k < 14; k++) {
        const t = k / 14, c = (j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t);
        fine.push([c(0), c(1)]);
      }
    }
    const run = [0];
    for (let i = 1; i <= fine.length; i++) { const u = fine[i - 1], w = fine[i % fine.length]; run.push(run[i - 1] + Math.hypot(w[0] - u[0], w[1] - u[1])); }
    const even = [], whole = run[fine.length];
    for (let i = 0, k = 0; i < TUFTS; i++) {
      const want = whole * i / TUFTS;
      while (run[k + 1] < want) k++;
      const t = (want - run[k]) / (run[k + 1] - run[k] || 1), u = fine[k], w = fine[(k + 1) % fine.length];
      even.push([mix(u[0], w[0], t), mix(u[1], w[1], t)]);
    }
    let d = `M${f(even[0][0])} ${f(even[0][1])}`;
    even.forEach((u, i) => {
      const w = even[(i + 1) % TUFTS], ex = w[0] - u[0], ey = w[1] - u[1], m = Math.hypot(ex, ey) || 1, h = armParts.tall[i];
      const ox = ey / m * h, oy = -ex / m * h;
      d += `Q${f((u[0] + w[0]) / 2 + ox)} ${f((u[1] + w[1]) / 2 + oy)} ${f(w[0] + ox)} ${f(w[1] + oy)}L${f(w[0])} ${f(w[1])}`;
    });
    armParts.sleeve.setAttribute('d', d + 'Z');
    /* little fur strokes, carried along with the sleeve */
    const edge = (list, t) => { let i = 1; while (i < list.length - 1 && list[i].t < t) i++; const u = list[i - 1], w = list[i], q = (t - u.t) / (w.t - u.t); return [mix(u.x, w.x, q), mix(u.y, w.y, q)]; };
    const upper = [0, 1, 2, 3, 4].map((i) => ({ t: SLEEVE[i][2], x: pts[i][0], y: pts[i][1] }));
    const lower = [9, 8, 7, 6, 5].map((i) => ({ t: SLEEVE[i][2], x: pts[i][0], y: pts[i][1] }));
    armParts.hairs.forEach(({ t, v, bend, size, el }) => {
      const p = (q) => { const u = edge(upper, q), w = edge(lower, q); return [mix(u[0], w[0], v), mix(u[1], w[1], v)]; };
      const u = p(t), w = p(Math.min(0.98, t + 0.05)), m = Math.hypot(w[0] - u[0], w[1] - u[1]) || 1, ux = (w[0] - u[0]) / m, uy = (w[1] - u[1]) / m;
      const x1 = u[0] + ux * size, y1 = u[1] + uy * size, mx = u[0] + ux * size / 2 - uy * bend, my = u[1] + uy * size / 2 + ux * bend;
      el.setAttribute('d', `M${f(u[0])} ${f(u[1])}Q${f(mx - uy * 2.2)} ${f(my + ux * 2.2)} ${f(x1)} ${f(y1)}Q${f(mx + uy * 2.2)} ${f(my - ux * 2.2)} ${f(u[0])} ${f(u[1])}Z`);
    });
  };

  /* ---------- Two pencil lines under the marked words: hand-drawn, a touch uneven ----------
     The first goes left to right, the pen lifts and comes back, and the second, a little shorter, goes right to left */
  const LIFT = 6;                                         /* points where the pen is off the paper between the two lines */
  const ringPoints = (mark) => {
    const w = mark.offsetWidth, h = mark.offsetHeight, tight = window.innerWidth <= 760;
    const y1 = h * (tight ? 0.98 : 1.0) + 1, gap = tight ? 4.5 : 5.5, pts = [];
    const line = (from, to, y, tilt, wob) => {
      for (let i = 0; i <= 40; i++) {
        const k = i / 40, x = mix(from, to, k);
        pts.push([x, y + tilt * (x / w - 0.5) + wob * Math.sin(k * Math.PI * 2.2 + from)]);
      }
    };
    line(-3, w + 3, y1, -1.6, 0.7);
    const a = pts[pts.length - 1], bx = w - 4, by = y1 + gap + 0.8;
    for (let i = 1; i <= LIFT; i++) pts.push([mix(a[0], bx, i / (LIFT + 1)), mix(a[1], by, i / (LIFT + 1))]);
    line(bx, w * 0.1, y1 + gap, 1.2, 0.6);
    return pts;
  };
  const ring = (mark, share = 1) => {
    if (!mark) return null;
    let el = mark.querySelector('.ring');
    if (!el) { el = add(mark, 'svg', { class: 'ring', 'aria-hidden': 'true' }); add(el, 'path'); }
    const pts = ringPoints(mark), n = Math.round(share * (pts.length - 1)), first = 40, second = 41 + LIFT;
    let d = n > 0 ? poly(pts.slice(0, Math.min(n, first) + 1)) : '';
    if (n > second) d += poly(pts.slice(second, n + 1));
    el.firstChild.setAttribute('d', d);
    return pts;
  };
  const marked = () => document.querySelector('.hero-para > .pen-mark');
  const redraw = () => ring(marked());
  redraw();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redraw);
  window.addEventListener('resize', redraw);

  draw(0, 0);
  hang();
  drawArm(0, NIB);

  /* ---------- Follow the cursor ---------- */
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;   /* she stays still, everything is shown */
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0, timer = 0;
  let then = 0;
  const loop = (now) => {
    const dt = then ? Math.min(0.033, Math.max(0.004, (now - then) / 1000)) : 0.016;
    then = now;
    const k = 1 - Math.pow(1 - EASE, dt * 60);            /* same speed on any screen refresh rate */
    x += (tx - x) * k; y += (ty - y) * k;
    const turning = Math.abs(tx - x) + Math.abs(ty - y) > 0.002;
    if (!turning) { x = tx; y = ty; }
    draw(x, y);
    /* when the cursor has been still for a moment, her plaits sway gently on their own */
    const idle = !turning && !intro && !armAt.stretch && now - lastMove > IDLE_AFTER;
    calm += ((idle ? 1 : 0) - calm) * Math.min(1, dt * 0.8);
    const sway = calm * SWAY * Math.sin(now / 1000 * Math.PI * 2 / SWAY_PERIOD);
    const swinging = swing(dt, sway);
    hang();
    if (turning || swinging || seen) raf = requestAnimationFrame(loop); else { raf = 0; then = 0; }
  };
  const IDLE_AFTER = 1200, SWAY = 2.4, SWAY_PERIOD = 3.4;   /* ms of stillness, degrees, seconds per swing */
  let lastMove = 0, calm = 0, seen = true;
  /* only sway while she is on screen */
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen && !raf) raf = requestAnimationFrame(loop);
  }).observe(char);
  const aim = (nx, ny) => { tx = nx; ty = ny; if (!raf) raf = requestAnimationFrame(loop); };
  const rest = () => { waiting = null; if (!intro) aim(0, 0); };

  /* Entrance: she looks at "Product" as it comes in, then at "Designer", then looks down and reads the description
     as it types itself out. Then she leans over, stretches out
     her right arm to circle the last words, and sits back to look at the visitor. Times are in milliseconds; the first two match the word-rise delays in index.html */
  const root = document.documentElement;
  const PRODUCT = 250, DESIGNER = 1350, LOOK_DOWN = 2350, TYPE = 2750;
  const PARA_RISE = 1500;                                 /* phones: the description rises in after the title */
  let intro = false, waiting = null;

  const para = document.querySelector('.hero-para');
  /* phones: the title and description sit above her, so she looks up at the words and never reaches for them */
  const stacked = () => window.matchMedia('(max-width: 760px)').matches;

  const soft = (t) => t * t * (3 - 2 * t);
  /* bring the arm home from wherever it is */
  const sitBack = (ms, then) => {
    const from = armAt.stretch, tip = armAt.tip;
    if (!from) { if (then) then(); return; }
    let start = 0;
    const step = (now) => {
      if (!start) start = now;
      const q = soft(clamp((now - start) / ms, 0, 1));
      drawArm(from * (1 - q), [mix(tip[0], NIB[0], q), mix(tip[1], NIB[1], q)]);
      if (q < 1) requestAnimationFrame(step); else { drawArm(0, NIB); if (then) then(); }
    };
    requestAnimationFrame(step);
  };

  /* she leans over, stretches her arm out to the words and draws a ring around them */
  const circle = (mark, stopped, finish) => {
    const REACH = 750, DRAW = 1150;
    let start = 0;
    const step = (now) => {
      if (stopped()) return;
      if (!start) start = now;
      const t = now - start, q = soft(clamp(t / REACH, 0, 1)), p = soft(clamp((t - REACH) / DRAW, 0, 1));
      const pts = ring(mark, t > REACH ? Math.max(p, 0.001) : 0), at = pts[Math.round(p * (pts.length - 1))];
      const c = char.getBoundingClientRect(), b = mark.getBoundingClientRect(), k = 800 / c.width;
      const goal = [(b.left + at[0] - c.left) * k + 100, (b.top + at[1] - c.top) * k + 36];
      const tip = [mix(NIB[0], goal[0], q), mix(NIB[1], goal[1], q) - Math.sin(Math.PI * q) * 34];
      drawArm(q, tip);
      aim(clamp((tip[0] - CX) * c.width / 800 / (window.innerWidth * 0.33), -0.8, 0.8), 0.9);   /* she watches the pencil */
      if (t < REACH + DRAW + 120) requestAnimationFrame(step); else finish();
    };
    requestAnimationFrame(step);
  };

  /* phones: the description rises in as one block, she glances along it, then the ring draws itself around the last words */
  const riseIn = (done) => {
    const mark = marked();
    ring(mark, 0);
    para.classList.add('is-rising');
    root.classList.remove('intro-on');
    aim(-0.3, -0.75);
    let ended = false, start = 0;
    const WAIT = 900, DRAW = 1000;
    const skips = ['wheel', 'touchmove', 'keydown', 'pointerdown'];
    const finish = () => {
      if (ended) return;
      ended = true;
      skips.forEach((n) => window.removeEventListener(n, finish));
      para.classList.remove('is-rising');
      redraw();
      done();
    };
    skips.forEach((n) => window.addEventListener(n, finish, { passive: true }));   /* scrolling or tapping skips to the end */
    const step = (now) => {
      if (ended) return;
      if (!start) start = now;
      const t = now - start;
      if (t > 450) aim(0.35, -0.75);                    /* she reads along to the end of the line */
      if (t > WAIT) ring(mark, Math.max(0.001, soft(clamp((t - WAIT) / DRAW, 0, 1))));
      if (t < (mark ? WAIT + DRAW + 300 : 1100)) requestAnimationFrame(step); else finish();   /* no marked words: done once it has risen */
    };
    requestAnimationFrame(step);
  };

  const type = (done) => {
    const html = para.innerHTML, text = para.textContent;
    /* each letter gets a wrapper while it is being typed; screen readers get the plain sentence throughout */
    para.innerHTML = '';
    const plain = document.createElement('span'); plain.className = 'visually-hidden'; plain.textContent = text;
    const ink = document.createElement('span'); ink.setAttribute('aria-hidden', 'true'); ink.innerHTML = html; ink.querySelectorAll('.ring').forEach((el) => el.remove());
    const letters = [];
    const walk = document.createTreeWalker(ink, NodeFilter.SHOW_TEXT), nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach((node) => {
      const bits = [...node.data].map((c) => { const el = document.createElement('span'); el.className = 'ch'; el.textContent = c; letters.push(el); return el; });
      node.replaceWith(...bits);
    });
    const chars = letters.map((l) => l.textContent), mark = ink.querySelector('.pen-mark');
    const bar = document.createElement('span'); bar.className = 'type-bar is-idle is-start';
    letters[0].appendChild(bar);
    para.append(plain, ink);
    root.classList.remove('intro-on');

    /* when each letter lands: a typist's rhythm, a touch uneven, with a breath after a comma and between words */
    let when = 260;
    const times = chars.map((c, i) => { const t = when; when += 17 + rnd(0, 12) + (c === ' ' ? 10 : 0) + (c === ',' ? 120 : 0); return t; });

    let shown = 0, start = 0, ended = false;
    const skips = ['wheel', 'touchmove', 'keydown', 'pointerdown'];
    const finish = () => {
      if (ended) return;
      ended = true;
      skips.forEach((n) => window.removeEventListener(n, finish));
      para.innerHTML = html;                              /* the plain sentence, with its ring in place */
      redraw();
      sitBack(700);
      done();
    };
    skips.forEach((n) => window.addEventListener(n, finish, { passive: true }));   /* scrolling or tapping skips to the end */

    const step = (now) => {
      if (ended) return;
      if (!start) start = now;
      const t = now - start, before = shown;
      while (shown < letters.length && t >= times[shown]) letters[shown++].classList.add('is-in');
      if (shown !== before) { bar.classList.remove('is-start'); letters[shown - 1].appendChild(bar); }
      bar.classList.toggle('is-idle', shown === 0 || shown === letters.length);
      /* her eyes follow the letter being typed, along each line */
      const c = char.getBoundingClientRect(), b = bar.getBoundingClientRect();
      aim(clamp((b.left - (c.left + c.width * 0.49)) / (window.innerWidth * 0.33), -0.75, 0.75), stacked() ? -0.75 : 0.95);
      if (t < when + 350) { requestAnimationFrame(step); return; }
      bar.remove();
      if (mark && armParts && !stacked()) circle(mark, () => ended, finish); else finish();
    };
    requestAnimationFrame(step);
  };

  const word = document.querySelector('.tw-l'), rise = word && word.getAnimations ? word.getAnimations()[0] : null;
  if (rise && para) {
    const gone = Number(rise.currentTime) || 0;           /* how much of the entrance has already played */
    const at = (ms, fn) => setTimeout(fn, Math.max(0, ms - gone));
    const above = window.matchMedia('(max-width: 760px)').matches;   /* phones: the title is over her head, so she looks up */
    intro = true;
    const done = () => {
      intro = false;                                      /* from here on she follows the cursor */
      if (waiting) look(waiting); else rest();
    };
    if (above) {
      /* phones: "Product Designer" rises in as one line, then the description rises in under it, then the ring draws itself.
         She only looks up at the words. Times match the phone word-rise delays in index.html */
      at(PRODUCT, () => aim(0, -0.7));
      at(PARA_RISE, () => riseIn(done));
    } else {
      at(PRODUCT, () => aim(-0.85, 0.3));
      at(DESIGNER, () => aim(0.85, 0.3));
      at(LOOK_DOWN, () => aim(-0.6, 0.95));
      at(TYPE, () => type(done));
    }
  } else root.classList.remove('intro-on');

  const look = (e) => {
    lastMove = performance.now();
    if (intro) { waiting = e; return; }
    const b = char.getBoundingClientRect();
    if (b.bottom < 0) return;                             /* she has scrolled out of view */
    const mx = b.left + b.width * 0.49, my = b.top + b.height * 0.4;
    aim(clamp((e.clientX - mx) / (window.innerWidth * 0.33)), clamp((e.clientY - my) / (window.innerHeight * 0.36)));
    clearTimeout(timer);
    if (e.pointerType !== 'mouse') timer = setTimeout(rest, 1500);   /* on touch she glances at the tap, then looks back */
  };
  window.addEventListener('pointermove', look, { passive: true });
  window.addEventListener('pointerdown', look, { passive: true });
  document.documentElement.addEventListener('mouseleave', rest);
  window.addEventListener('blur', rest);
})();
