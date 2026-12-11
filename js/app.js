"use strict";
(() => {
  const root = document.querySelector("main"),
    template = (id) => document.getElementById(id).content.cloneNode(true);
  const families = [
    {
      name: "Sorting",
      count: 4,
      title: "Sorting",
      description: "Place values into order.",
    },
    {
      name: "Searching",
      count: 2,
      title: "Searching",
      description: "Locate a target in an array.",
    },
    {
      name: "Graphs",
      count: 2,
      title: "Graph traversal",
      description: "Visit connected nodes.",
    },
  ];
  function art(i) {
    const bars = [18, 32, 23, 46, 35, 56, 42]
      .map(
        (h, k) =>
          `<path d="M${8 + k * 11} ${58 - h}v${h}" stroke-width="5" opacity="${0.35 + k * 0.09}"/>`,
      )
      .join("");
    const search =
      [0, 1, 2, 3, 4]
        .map(
          (k) =>
            `<rect x="${4 + k * 16}" y="24" width="12" height="15" rx="2" opacity="${k === 2 ? 1 : 0.4}"/>`,
        )
        .join("") + '<path d="M42 7v11m-4-4 4 4 4-4M42 55V44"/>';
    const pts = [
        [10, 30],
        [34, 13],
        [33, 48],
        [60, 24],
        [72, 48],
      ],
      graph =
        '<path d="m10 30 24-17 26 11 12 24-39 0-23-18m23 18 27-24" opacity=".6"/>' +
        pts
          .map(
            ([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="var(--ink)"/>`,
          )
          .join("");
    return `<svg class="family-art" aria-hidden="true" viewBox="0 0 88 66" fill="none" stroke="var(--violet)" stroke-width="1.8">${[bars, search, graph][i]}</svg>`;
  }
  let cleanup = () => {};
  function home(profile) {
    root.append(template("home-view"));
    root.querySelector(".family-grid").innerHTML = families
      .map(
        (f, i) =>
          `<a class="family-card" href="#/directory?category=${f.name}"><div><small>0${f.count} lessons</small><h3>${f.title}</h3></div>${art(i)}</a>`,
      )
      .join("");
    return Spine.mount(root.querySelector("figure"), -1, profile);
  }
  function atlas(k, profile) {
    const a = Lessons[k],
      fragment = template("home-view"),
      figure = fragment.querySelector("figure");
    root.innerHTML = `<div class="wrap hero"><div class="station-copy"><a class="back-link" href="#/">← Atlas overview</a>
      <p class="eyebrow" style="margin-top:26px"><i class="rule"></i> Station ${String(k + 1).padStart(2, "0")} / 08 · ${Spine.pair(k)}</p><h1>${a.name}<em>.</em></h1><p class="lede">${a.tagline}</p>
      <p class="tags"><span>${a.category}</span><span>Time <b>${a.time}</b></span><span>${a.difficulty}</span></p>
      <a class="btn primary" href="#/algorithms/${a.id}">Open simulation ↗</a>
      <div class="station-pager">${k > 0 ? `<a class="btn" href="#/atlas/${k}">← Previous</a>` : ""}${k < 7 ? `<a class="btn" href="#/atlas/${k + 2}">Next station →</a>` : ""}</div>
      <div class="station-links" aria-label="Atlas stations">${Lessons.map((l, i) => `<a aria-label="Station ${i + 1}, ${l.name}" href="#/atlas/${i + 1}" ${k === i ? 'aria-current="step"' : ""}>${String(i + 1).padStart(2, "0")}</a>`).join("")}</div></div></div>
      <section class="wrap collection"><div class="section-head"><div><p class="eyebrow"><i class="rule"></i> Vertebral atlas</p><h2>Station index<span>.</span></h2></div></div><div class="lesson-grid">${Lessons.map((l, i) => `<a class="lesson-card" href="#/atlas/${i + 1}"><small class="mono">${Spine.pair(i)}</small><h2>${l.name}</h2><span class="text-link">View station →</span></a>`).join("")}</div></section>`;
    root.querySelector(".hero").append(figure);
    // Scroll inside the specimen to travel between stations. Normal page scrolling stays available outside it.
    let last = 0;
    const listener = (e) => {
      if (Math.abs(e.deltaY) < 12 || Math.abs(e.deltaX) > Math.abs(e.deltaY))
        return;
      const next = k + Math.sign(e.deltaY);
      if (next < 0 || next > 7) return;
      e.preventDefault();
      if (
        performance.now() - last < 650 ||
        performance.now() - atlas.lastMove < 650
      )
        return;
      last = atlas.lastMove = performance.now();
      location.hash = "/atlas/" + (next + 1);
    };
    figure.addEventListener("wheel", listener, { passive: false });
    const release = Spine.mount(figure, k, profile);
    return () => {
      figure.removeEventListener("wheel", listener);
      release();
    };
  }
  atlas.lastMove = -1000;
  function directory(params) {
    root.append(template("directory-view"));
    const form = root.querySelector("form"),
      fields = form.elements;
    for (const key of ["q", "category", "difficulty"])
      fields[key].value = params.get(key) || "";
    const normalize = (s) =>
      s
        .toLowerCase()
        .replace(/[-\s]+/g, " ")
        .trim();
    function filter(write) {
      const q = normalize(fields.q.value),
        cat = fields.category.value,
        level = fields.difficulty.value;
      const rows = Lessons.filter(
        (l) =>
          normalize(l.name).includes(q) &&
          (!cat || l.category === cat) &&
          (!level || l.difficulty === level),
      );
      root.querySelector(".results").textContent =
        rows.length + " of 8 lessons";
      root.querySelector(".lesson-grid").innerHTML =
        rows
          .map(
            (l) =>
              `<a class="lesson-card" href="#/algorithms/${l.id}"><div class="card-top"><span class="mono">${l.category}</span><span class="difficulty">${l.difficulty}</span></div><h2>${l.name}</h2><p>${l.tagline}</p><footer><span>${l.time} time · ${l.space} space</span><span>Open ↗</span></footer></a>`,
          )
          .join("") ||
        '<div class="box"><h2>No matching lessons</h2><p class="body-copy">Try another name or clear the filters.</p></div>';
      form.querySelector("[type=reset]").disabled =
        !fields.q.value && !cat && !level;
      if (write) {
        const query = new URLSearchParams();
        for (const key of ["q", "category", "difficulty"])
          if (fields[key].value) query.set(key, fields[key].value);
        const hash = "#/directory" + (query.size ? "?" + query : "");
        try {
          history.replaceState(null, "", hash);
        } catch {
          /* Some file viewers restrict history updates. */
        }
      }
    }
    form.addEventListener("input", () => filter(true));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      filter(true);
    });
    form.addEventListener("reset", (e) => {
      e.preventDefault();
      for (const key of ["q", "category", "difficulty"]) fields[key].value = "";
      filter(true);
    });
    filter(false);
    return () => {};
  }
  function route() {
    cleanup();
    root.replaceChildren();
    const [path, query = ""] = (location.hash.slice(1) || "/").split("?"),
      params = new URLSearchParams(query);
    const profile =
      (params.get("view") ||
        new URLSearchParams(location.search).get("view")) === "side";
    let nav = "atlas",
      title = "Algorithm atlas";
    if (path === "/") cleanup = home(profile);
    else if (/^\/atlas\/[1-8]$/.test(path)) {
      const k = Number(path.at(-1)) - 1;
      cleanup = atlas(k, profile);
      title = Lessons[k].name + " · Atlas";
    } else if (path === "/directory") {
      nav = "directory";
      title = "Lesson directory";
      cleanup = directory(params);
    } else if (path === "/compare") {
      nav = "compare";
      title = "Compare algorithms";
      cleanup = Lab.mount(root, "compare");
    } else if (
      path.startsWith("/algorithms/") &&
      Lessons.some((l) => l.id === path.slice("/algorithms/".length))
    ) {
      nav = "directory";
      const id = path.slice("/algorithms/".length);
      title = Lessons.find((l) => l.id === id).name;
      cleanup = Lab.mount(root, id);
    } else {
      title = "Page not found";
      nav = "";
      cleanup = () => {};
      root.innerHTML =
        '<div class="wrap inside"><h1>Page not found.</h1><a class="btn" href="#/">Return to the atlas →</a></div>';
    }
    document.title = title + " · AlgoVision";
    for (const a of document.querySelectorAll("[data-nav]")) {
      if (a.dataset.nav === nav) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
    window.scrollTo(0, 0);
    root.focus({ preventScroll: true });
  }
  document.querySelector(".skip").addEventListener("click", (e) => {
    e.preventDefault();
    root.focus();
  });
  addEventListener("hashchange", route);
  route();
})();
