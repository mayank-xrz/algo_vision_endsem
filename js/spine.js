"use strict";
// A projected 3D mesh drawn with Canvas 2D. Picking uses the same projected faces as the drawing.
const Spine = (() => {
  const TAU = Math.PI * 2;
  const first = [0, 3, 6, 9, 12, 15, 18, 22];
  const boneName = (i) =>
    i < 7 ? "C" + (i + 1) : i < 19 ? "T" + (i - 6) : "L" + (i - 18);
  const station = (i) =>
    first.reduce(
      (best, start, k) =>
        Math.abs(i - (start + 0.5)) < Math.abs(i - (first[best] + 0.5))
          ? k
          : best,
      0,
    );
  const pair = (i) => boneName(first[i]) + " / " + boneName(first[i] + 1);
  function surface(rows, cols, point, list, material) {
    const rings = Array.from({ length: rows + 1 }, (_, r) =>
      Array.from({ length: cols }, (_, j) => point(r / rows, (j * TAU) / cols)),
    );
    for (let r = 0; r < rows; r++)
      for (let j = 0; j < cols; j++) {
        const k = (j + 1) % cols,
          a = rings[r][j],
          b = rings[r][k],
          c = rings[r + 1][k],
          d = rings[r + 1][j];
        list.push({ v: [a, b, c, d], material });
      }
  }
  function mesh() {
    const faces = [];
    const contour = [
      [0, -0.24],
      [0.48, -0.24],
      [0.68, -0.2],
      [0.7, -0.12],
      [0.62, 0.03],
      [0.66, 0.17],
      [0.56, 0.23],
      [0, 0.23],
    ];
    surface(
      contour.length - 1,
      24,
      (v, a) => {
        const [r, y] = contour[Math.round(v * (contour.length - 1))];
        return [
          r * Math.sin(a) * (1 + 0.06 * Math.cos(2 * a)),
          y,
          0.49 + r * 0.73 * Math.cos(a),
        ];
      },
      faces,
      "bone",
    );
    // The neural arch encloses an open canal behind the vertebral body.
    surface(
      8,
      24,
      (v, a) => {
        const u = v * TAU,
          r = 0.46 + 0.115 * Math.cos(u);
        return [
          r * 1.13 * Math.sin(a),
          0.12 * Math.sin(u),
          -0.36 + r * Math.cos(a),
        ];
      },
      faces,
      "bone",
    );
    function process(from, to, radius) {
      const dx = to[0] - from[0],
        dz = to[2] - from[2],
        length = Math.hypot(dx, dz);
      surface(
        6,
        10,
        (v, a) => {
          const r = radius * Math.sin(Math.PI * v) ** 0.38 * (1 - 0.47 * v);
          return [
            from[0] + dx * v + ((r * dz) / length) * Math.cos(a),
            from[1] + (to[1] - from[1]) * v + r * Math.sin(a),
            from[2] + dz * v - ((r * dx) / length) * Math.cos(a),
          ];
        },
        faces,
        "bone",
      );
    }
    for (const side of [-1, 1]) {
      process([side * 0.39, 0.01, 0.16], [side * 0.48, -0.02, -0.46], 0.2);
      process([side * 0.36, 0.02, -0.35], [side * 1.35, 0.16, -0.66], 0.19);
      process([side * 0.42, -0.2, -0.43], [side * 0.54, 0.3, -0.51], 0.19);
    }
    process([0, 0.025, -0.66], [0, -0.42, -1.77], 0.23);
    return faces;
  }
  const model = mesh(),
    disc = [];
  surface(
    5,
    22,
    (v, a) => {
      const lat = (v - 0.5) * Math.PI;
      return [
        0.63 * Math.cos(lat) * Math.cos(a),
        0.088 * Math.sin(lat) - 0.39,
        0.49 + 0.39 * Math.cos(lat) * Math.sin(a),
      ];
    },
    disc,
    "disc",
  );

  function mount(figure, selected = -1, profile = false) {
    const canvas = figure.querySelector("canvas"),
      ctx = canvas.getContext("2d");
    const toggle = figure.querySelector(".view-toggle"),
      label = figure.querySelector(".view-label");
    if (!ctx) {
      canvas.replaceWith(
        "Use the lesson directory to explore all eight stations.",
      );
      toggle.hidden = true;
      return () => {};
    }
    const styles = getComputedStyle(document.documentElement);
    const rgb = (name) =>
      styles
        .getPropertyValue(name)
        .trim()
        .slice(1)
        .match(/../g)
        .map((v) => parseInt(v, 16));
    const ink = rgb("--ink"),
      paper = rgb("--paper"),
      violet = rgb("--violet");
    const mix = (a, b, t) => a.map((x, i) => x * (1 - t) + b[i] * t);
    const color = (a, alpha = 1) =>
      "rgba(" + a.map(Math.round).join(",") + "," + alpha + ")";
    const ramp = (base, high, strength = 1) =>
      Array.from({ length: 96 }, (_, j) =>
        color(mix(base, high, (strength * j) / 95)),
      );
    const boneShades = ramp(mix(ink, violet, 0.25), paper);
    const selectedShades = ramp(
      mix(ink, violet, 0.64),
      mix(violet, paper, 0.65),
    );
    const discShades = ramp(mix(ink, violet, 0.25), violet, 0.55);
    let hit = [],
      focus = -1,
      raf = 0,
      scrollAngle = 0,
      active = true;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const controller = new AbortController(),
      opts = { signal: controller.signal };
    function draw() {
      raf = 0;
      if (!active) return;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Scale around the live drawing area between the figure caption and controls.
      const unit = Math.min((h - 94) / 17.4, w / 12.8),
        cx = w * 0.46,
        cy = h * 0.5;
      const yaw = profile
        ? 1.55
        : -1.08 + (selected >= 0 ? selected * 0.62 : 0) + scrollAngle;
      const sin = Math.sin(yaw),
        cos = Math.cos(yaw);
      const tilt = profile ? -0.035 : 0.27;
      const centers = [],
        polygons = [];
      const project = (x, y, z) => {
        const xx = x * cos + z * sin,
          depth = z * cos - x * sin,
          yy = y * 0.96 + depth * 0.27;
        return [
          cx + (xx * Math.cos(tilt) + yy * Math.sin(tilt)) * unit,
          cy - (yy * Math.cos(tilt) - xx * Math.sin(tilt)) * unit,
          depth * 0.96 - y * 0.27,
        ];
      };
      function guides() {
        ctx.strokeStyle = color(violet, 0.18);
        ctx.lineWidth = 0.7;
        for (const [radius, flatten, rotation] of [
          [0.37, 0.58, -0.64],
          [0.33, 0.4, 0.53],
        ]) {
          ctx.beginPath();
          ctx.ellipse(
            cx,
            cy,
            w * radius,
            Math.min(h * 0.37, w * radius) * flatten,
            rotation,
            0,
            TAU,
          );
          ctx.stroke();
        }
        ctx.setLineDash([2, 6]);
        ctx.beginPath();
        ctx.moveTo(cx, 42);
        ctx.lineTo(cx, h - 37);
        ctx.stroke();
        ctx.setLineDash([]);
        for (const [fx, fy] of [
          [0.12, 0.28],
          [0.84, 0.18],
          [0.2, 0.76],
          [0.86, 0.81],
        ]) {
          ctx.strokeStyle = color(paper, 0.33);
          ctx.beginPath();
          ctx.moveTo(w * fx - 3, h * fy);
          ctx.lineTo(w * fx + 3, h * fy);
          ctx.moveTo(w * fx, h * fy - 3);
          ctx.lineTo(w * fx, h * fy + 3);
          ctx.stroke();
        }
      }
      guides();
      for (let i = 0; i < 24; i++) {
        const t = i / 23,
          y = (0.5 - t) * 16.2,
          z = 2.15 * Math.sin(t * TAU * 1.15 - 0.6);
        const size = 1.02 + 0.63 * t,
          twist = 0.17 * Math.sin(t * TAU);
        const xCenter = 0.26 * Math.sin(t * TAU * 1.45);
        const slope = -0.59 * Math.cos(t * TAU * 1.15 - 0.6);
        centers.push(project(xCenter, y, z));
        const local = ([x, bY, bZ]) => {
          const xp = (x * Math.cos(twist) + bZ * Math.sin(twist)) * size;
          const zp = (bZ * Math.cos(twist) - x * Math.sin(twist)) * size;
          return project(
            xCenter + xp,
            y + bY * 0.97 + zp * slope * 0.4,
            z + zp,
          );
        };
        // Six seeded flower clusters stay attached to the posterior processes as the view turns.
        if ([2, 5, 9, 13, 17, 21].includes(i)) {
          for (let j = 0; j < 6; j++) {
            const angle = j * 2.4 + i * 0.83;
            const flower = local([
              0.32 * Math.cos(angle),
              -0.13 + 0.21 * Math.sin(angle),
              -1.45 - 0.36 * Math.sin(angle * 0.7),
            ]);
            polygons.push({
              flower,
              depth: flower[2] + 0.05,
              angle,
              size: unit * (0.11 + 0.045 * (j % 3)),
              i,
            });
          }
        }
        const faces = i === 23 ? model : model.concat(disc);
        const bonePalette =
          station(i) === selected || i === focus ? selectedShades : boneShades;
        const projected = new Map();
        for (const face of faces) {
          const points = face.v.map((v) => {
            if (!projected.has(v)) projected.set(v, local(v));
            return projected.get(v);
          });
          const [a, b, c] = points;
          const ax = (b[0] - a[0]) / unit,
            ay = (a[1] - b[1]) / unit,
            az = b[2] - a[2];
          const bx = (c[0] - a[0]) / unit,
            by = (a[1] - c[1]) / unit,
            bz = c[2] - a[2];
          let nx = ay * bz - az * by,
            ny = az * bx - ax * bz,
            nz = ax * by - ay * bx;
          const len = Math.hypot(nx, ny, nz);
          if (len < 0.00001) continue;
          const orientation = nz < 0 ? -1 : 1;
          nx *= orientation / len;
          ny *= orientation / len;
          nz *= orientation / len;
          const diffuse = Math.max(0, -0.56 * nx + 0.68 * ny + 0.46 * nz);
          const rim = Math.pow(1 - nz, 2),
            shine = Math.pow(
              Math.max(0, -0.35 * nx + 0.43 * ny + 0.83 * nz),
              12,
            );
          const light = Math.min(
            0.98,
            0.05 + 0.62 * diffuse + 0.25 * shine + 0.19 * rim,
          );
          const palette = face.material === "disc" ? discShades : bonePalette;
          const fill = palette[Math.round(light * (palette.length - 1))];
          polygons.push({
            points,
            depth: points.reduce((v, p) => v + p[2], 0) / 4,
            fill,
            i,
            disc: face.material === "disc",
            minX: Math.min(...points.map((p) => p[0])),
            maxX: Math.max(...points.map((p) => p[0])),
            minY: Math.min(...points.map((p) => p[1])),
            maxY: Math.max(...points.map((p) => p[1])),
          });
        }
      }
      polygons.sort((a, b) => a.depth - b.depth);
      for (const f of polygons) {
        if (f.flower) {
          const [x, y] = f.flower;
          for (let petal = 0; petal < 6; petal++) {
            const a = f.angle + (petal * TAU) / 6;
            ctx.fillStyle = color(
              mix(violet, paper, 0.13 + 0.26 * (1 + Math.cos(a))),
            );
            ctx.beginPath();
            ctx.ellipse(
              x + Math.cos(a) * f.size * 0.65,
              y + Math.sin(a) * f.size * 0.5,
              f.size * 0.72,
              f.size * 0.3,
              a,
              0,
              TAU,
            );
            ctx.fill();
          }
          ctx.fillStyle = color(violet);
          ctx.beginPath();
          ctx.arc(x, y, f.size * 0.28, 0, TAU);
          ctx.fill();
          continue;
        }
        const [a, b, c, d] = f.points;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.lineTo(c[0], c[1]);
        ctx.lineTo(d[0], d[1]);
        ctx.closePath();
        ctx.fillStyle = f.fill;
        ctx.fill();
        ctx.lineWidth = 0.45;
        ctx.strokeStyle = f.fill;
        ctx.stroke();
      }
      hit = polygons.filter((f) => !f.flower);
      const tags =
        selected < 0
          ? [
              [3, "Cervical", "C1—C7"],
              [12, "Thoracic", "T1—T12"],
              [21, "Lumbar", "L1—L5"],
            ]
          : [[first[selected], Lessons[selected].name, pair(selected)]];
      for (const [n, name, sub] of tags) {
        const [x, y] = centers[n],
          right = x < w * 0.54,
          textX = right ? w * 0.735 : w * 0.065;
        const endX = right ? textX - 5 : textX + Math.min(67, w * 0.16);
        const edge = x + (right ? 1 : -1) * unit * 1.3,
          endY = y + (right ? -11 : 11);
        ctx.strokeStyle = color(violet, 0.63);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(edge, y);
        ctx.lineTo(edge + (right ? 8 : -8), endY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        ctx.fillStyle = color(violet);
        ctx.beginPath();
        ctx.arc(edge, y, 1.8, 0, TAU);
        ctx.fill();
        ctx.font = "10px ui-monospace, monospace";
        ctx.fillStyle = color(paper, 0.88);
        ctx.fillText(name, textX, endY - 4, Math.max(54, w * 0.24));
        ctx.font = "9px ui-monospace, monospace";
        ctx.fillStyle = color(violet, 0.85);
        ctx.fillText(sub, textX, endY + 10);
      }
    }
    function invalidate() {
      if (!raf && active) raf = requestAnimationFrame(draw);
    }
    function boneAt(e) {
      const box = canvas.getBoundingClientRect(),
        x = e.clientX - box.left,
        y = e.clientY - box.top;
      for (let k = hit.length - 1; k >= 0; k--) {
        const f = hit[k],
          p = f.points;
        if (f.disc || x < f.minX || x > f.maxX || y < f.minY || y > f.maxY)
          continue;
        let inside = false;
        for (let i = 0, j = 3; i < 4; j = i++)
          if (
            p[i][1] > y !== p[j][1] > y &&
            x <
              ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) +
                p[i][0]
          )
            inside = !inside;
        if (inside) return f.i;
      }
      return -1;
    }
    function setView() {
      toggle.setAttribute("aria-pressed", String(profile));
      label.textContent = profile ? "Side profile" : "Oblique view";
      invalidate();
    }
    toggle.addEventListener(
      "click",
      () => {
        profile = !profile;
        setView();
      },
      opts,
    );
    canvas.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType === "touch") return;
        const next = boneAt(e);
        if (next === focus) return;
        focus = next;
        canvas.style.cursor = next < 0 ? "default" : "pointer";
        canvas.title =
          next < 0 ? "" : boneName(next) + " · " + Lessons[station(next)].name;
        invalidate();
      },
      opts,
    );
    canvas.addEventListener(
      "pointerleave",
      () => {
        if (focus !== -1) {
          focus = -1;
          invalidate();
        }
      },
      opts,
    );
    canvas.addEventListener(
      "click",
      (e) => {
        const n = boneAt(e);
        if (n >= 0) location.hash = "/algorithms/" + Lessons[station(n)].id;
      },
      opts,
    );
    // The overview rotates gently as it leaves the viewport. Station selection also rotates the specimen.
    const scroll = () => {
      if (motion.matches || profile || selected >= 0) return;
      const angle = Math.min(window.scrollY / 900, 0.55);
      if (Math.abs(angle - scrollAngle) > 0.04) {
        scrollAngle = angle;
        invalidate();
      }
    };
    window.addEventListener("scroll", scroll, {
      passive: true,
      signal: controller.signal,
    });
    const observer = new ResizeObserver(invalidate);
    observer.observe(figure);
    setView();
    return () => {
      active = false;
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(raf);
      hit = [];
    };
  }
  return { mount, pair, station, boneName };
})();
