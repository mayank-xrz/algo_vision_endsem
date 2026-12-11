"use strict";
const Lab = (() => {
  const escape = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (char) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[char],
    );
  const selectLesson = (id) => Lessons.find((a) => a.id === id);
  const isGraph = (id) => selectLesson(id).category === "Graphs";
  const options = Lessons.filter((a) => a.category === "Sorting")
    .map((a) => '<option value="' + a.id + '">' + a.name + "</option>")
    .join("");
  const graphPos = [
    [145, 27],
    [88, 79],
    [211, 79],
    [45, 140],
    [130, 140],
    [228, 140],
  ];
  const graphEdges = Engine.graph
    .flatMap((neighbors, i) =>
      neighbors
        .filter((j) => j > i)
        .map((j) => {
          const [x1, y1] = graphPos[i],
            [x2, y2] = graphPos[j];
          return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
        }),
    )
    .join("");
  function chart(frame, id) {
    const state = (i) =>
      frame.active.includes(i)
        ? "active"
        : frame.done.includes(i)
          ? "done"
          : "idle";
    if (isGraph(id)) {
      const nodes = graphPos
        .map(
          ([x, y], i) =>
            `<g class="${state(i)}"><circle cx="${x}" cy="${y}" r="15"/><text x="${x}" y="${y}">${Engine.letter(i)}</text></g>`,
        )
        .join("");
      const waiting = frame.waiting.map(Engine.letter).join(" → ") || "empty";
      return `<svg class="graph" viewBox="0 0 290 168" role="img" aria-label="Visited nodes: ${frame.done.map(Engine.letter).join(", ") || "none"}">${graphEdges}${nodes}</svg><p class="waiting">${id.startsWith("breadth") ? "Queue · front first" : "Stack · top first"} &nbsp; ${waiting}</p>`;
    }
    const numbers = frame.values,
      max = Math.max(...numbers.map(Math.abs)) || 1;
    const negative = numbers.some((v) => v < 0),
      positive = numbers.some((v) => v > 0);
    const base = negative ? (positive ? 50 : 5) : 95,
      extent = negative && positive ? 44 : 86;
    const bars = numbers
      .map((v, i) => {
        const h = Math.abs(v / max) * extent,
          top = v >= 0 ? base - h : base;
        return `<div class="column ${state(i)}" aria-label="Index ${i}, value ${v}, ${state(i)}"><div class="bar-track"><i class="bar" style="--top:${top}%;--height:${h}%"></i></div><div class="barlab"><b>${v}</b><small>[${i}]</small></div></div>`;
      })
      .join("");
    return `<div class="bars" style="--n:${numbers.length};--base:${base}%">${bars}</div>`;
  }

  function editor(id) {
    const search = selectLesson(id).category === "Searching",
      example = Engine.example(id);
    return `<details class="box editor" open><summary>Simulation input</summary><form novalidate>
      <div class="field-row"><label>Array values<input name="values" value="${example.values.join(", ")}" autocomplete="off" spellcheck="false" aria-describedby="input-hint"></label>
      ${search ? `<label class="target">Search target<input name="target" value="${example.target}" autocomplete="off"></label>` : ""}</div>
      <p class="hint" id="input-hint">Enter 1–16 numbers separated by commas.${id === "binary-search" ? " Binary search requires ascending order." : ""}</p>
      <div class="presets"><span class="minor">Presets</span>${["Random", "Already sorted", "Reverse sorted", "Duplicates"].map((n) => `<button class="chip" type="button" data-preset="${n}">${n}</button>`).join("")}</div>
      <div class="actions"><button class="btn primary" type="submit">Apply input</button>${id === "binary-search" ? '<button class="btn" data-sort type="button">Sort and apply</button>' : ""}<button class="btn" data-example type="button">Restore example</button></div>
      <p class="status-copy" role="status"></p></form></details>`;
  }

  function panel(id, side) {
    const a = selectLesson(id),
      graph = isGraph(id);
    return `<section class="box sim-panel" aria-label="${side || a.name} simulation">
      <div class="box-title">${side ? `<label>${side} algorithm<select data-side="${side}">${options}</select></label>` : "<h2>Simulation</h2>"}<span class="frame-num"></span></div>
      <div class="chart chart-bg" tabindex="0" aria-label="${graph ? "Graph traversal" : "Array visualization with zero-based indices"}"></div>
      <div class="legend"><span><i class="key"></i> Idle</span><span><i class="key active"></i> Active</span><span><i class="key done"></i> ${graph ? "Visited" : a.category === "Sorting" ? "Settled" : "Found"}</span></div>
      <p class="caption" aria-live="polite"></p>
      ${side ? "" : '<div class="player"></div><div class="predict"><label><input type="checkbox" data-predict> Predict the next step</label><p class="scores"></p><div class="question" hidden></div></div>'}
      <dl class="metrics">${(graph ? ["visits"] : ["comparisons", "swaps", "writes"]).map((k) => `<div><dt>${k}</dt><dd data-metric="${k}">0</dd></div>`).join("")}</dl>
      <details class="definitions"><summary>How operations are counted</summary><p>${graph ? "A visit records one node added to the traversal order." : "Comparisons count numeric tests. A swap exchanges two positions and counts as two array writes. Writes count assignments to the working array."}</p></details>
    </section>`;
  }

  function mount(root, id) {
    const compare = id === "compare",
      original = compare ? "bubble-sort" : id,
      a = selectLesson(original);
    let ids = compare ? ["bubble-sort", "merge-sort"] : [id],
      input = Engine.example(original),
      traces = [],
      step = 0;
    let speed = 1,
      timer = null,
      playing = false,
      language = "JavaScript",
      pending = null,
      tried = new Map();
    const nextLesson = Lessons[(Lessons.indexOf(a) + 1) % Lessons.length];
    root.innerHTML = `<div class="wrap inside"><a class="back-link" href="#/directory">← Lesson directory</a>
      <div class="lab-title"><div><p class="eyebrow" style="margin-top:20px"><i class="rule"></i> ${compare ? "Sorting laboratory" : a.category + " laboratory"}</p>
      <h1>${compare ? "Compare <em>algorithms.</em>" : escape(a.name) + "<em>.</em>"}</h1></div></div>
      <p class="body-copy">${compare ? "Run two sorting algorithms on the same input. Each tick advances both traces by one step." : escape(a.summary)}</p>
      <p class="tags">${compare ? "" : `<span>Time <b>${a.time}</b></span><span>Space <b>${a.space}</b></span><span>Level <b>${a.difficulty}</b></span>`}</p>
      ${isGraph(original) ? "" : editor(original)}
      ${
        compare
          ? `<div class="compare-grid">${panel(ids[0], "Left")}${panel(ids[1], "Right")}</div><div class="box compare-controls"><div class="player"></div><p class="hint">A completed trace holds its final frame. Use operation counts to compare work across algorithms.</p></div>`
          : `<div class="lesson-layout">${panel(id)}<section class="box"><div class="box-title"><h2>Implementation</h2><label>Language<select data-language><option>JavaScript</option><option>Python</option></select></label></div><p class="minor line-readout"></p><pre class="code" tabindex="0"><code></code></pre></section></div>
      <section class="notes"><div class="box"><h2>Inside the logic</h2><ol class="body-copy">${a.steps.map((s) => "<li>" + escape(s) + "</li>").join("")}</ol></div><div class="box"><h2>When to use it</h2><p class="body-copy">${escape(a.useCase)}</p><h3>Trade-off</h3><p class="body-copy">${escape(a.caveat)}</p></div></section>
      <div class="lesson-bottom"><a class="btn" href="#/atlas/${Lessons.indexOf(a) + 1}">← Atlas station</a><a class="btn" href="#/algorithms/${nextLesson.id}">Next · ${nextLesson.name} →</a></div>`
      }</div>`;
    const find = (s) => root.querySelector(s);
    find(".player").append(
      document.querySelector("#player-controls").content.cloneNode(true),
    );
    const slider = find("input[type=range]"),
      buttons = Object.fromEntries(
        [...root.querySelectorAll("[data-act]")].map((b) => [b.dataset.act, b]),
      );
    const panels = [...root.querySelectorAll(".sim-panel")],
      predict = find("[data-predict]");
    panels.forEach((p, i) => {
      if (compare) p.querySelector("select").value = ids[i];
    });
    const controller = new AbortController(),
      opts = { signal: controller.signal };
    const duration = () => Math.max(...traces.map((t) => t.length)) - 1;
    const current = (i) => traces[i][Math.min(step, traces[i].length - 1)];
    function pause() {
      playing = false;
      clearTimeout(timer);
      timer = null;
    }
    function rewind() {
      pause();
      step = 0;
      pending = null;
      tried = new Map();
    }
    function rebuild() {
      rewind();
      traces = ids.map((key) => Engine.build(key, input));
      render();
    }
    function renderCode(frame) {
      const python = language === "Python",
        marks = [];
      const rows = (python ? a.python : Listings[id])
        .split("\n")
        .map((s, i) => {
          const [line, event] = s.split(" | ");
          const on = python
            ? PythonLines[id][frame.key]?.includes(i + 1)
            : frame.key === event;
          if (on) marks.push(i + 1);
          return `<span class="code-line${on ? " mark" : ""}"><b aria-hidden="true">${i + 1}</b>${escape(line)}</span>`;
        });
      find("code").innerHTML = rows.join("");
      find(".line-readout").textContent =
        "Active " +
        (marks.length === 1 ? "line " : "lines ") +
        marks.join(", ");
    }
    function renderChallenge() {
      const box = find(".question"),
        scores = find(".scores");
      scores.textContent = predict.checked
        ? `${[...tried.values()].filter((v) => v.first).length} / ${tried.size} correct on first try`
        : "";
      box.hidden = pending === null;
      if (box.hidden) {
        box.replaceChildren();
        return;
      }
      const q = traces[0][pending].quiz,
        answer = tried.get(pending);
      const solved =
        answer?.feedback === "correct" || answer?.feedback === "revealed";
      const feedback = solved
        ? (answer.feedback === "correct"
            ? "Correct. "
            : "Answer: " + q.answer + ". ") + q.why
        : answer?.feedback === "wrong"
          ? "Try again. " + q.why
          : "";
      box.innerHTML = `<h3 tabindex="-1">${escape(q.ask)}</h3><div class="actions">${q.choices.map((c, i) => `<button class="btn" data-choice="${i}" ${answer?.feedback ? "disabled" : ""}>${escape(c)}</button>`).join("")}</div><p role="status" class="feedback">${escape(feedback)}</p><div class="actions">${answer?.feedback === "wrong" ? '<button class="chip" data-retry>Retry</button>' : ""}${solved ? '<button class="btn primary" data-continue>Continue →</button>' : '<button class="chip" data-reveal>Reveal answer</button>'}</div>`;
    }
    function render() {
      panels.forEach((p, i) => {
        const f = current(i),
          pos = Math.min(step, traces[i].length - 1);
        p.querySelector(".chart").innerHTML = chart(f, ids[i]);
        p.querySelector(".caption").textContent = f.text;
        p.querySelector(".frame-num").textContent =
          (pos === traces[i].length - 1 ? "Complete · " : "") +
          "Frame " +
          (pos + 1) +
          " / " +
          traces[i].length;
        for (const m of p.querySelectorAll("[data-metric]"))
          m.textContent = f.counts[m.dataset.metric];
      });
      if (!compare) {
        renderCode(current(0));
        renderChallenge();
      }
      slider.min = 0;
      slider.max = duration();
      slider.value = step;
      slider.disabled = pending !== null;
      slider.setAttribute(
        "aria-valuetext",
        `Step ${step + 1} of ${duration() + 1}`,
      );
      buttons.play.textContent = playing
        ? "Pause Ⅱ"
        : step === duration()
          ? "Replay ↺"
          : "Play ▷";
      buttons.play.disabled = pending !== null;
      buttons.back.disabled = step === 0 || pending !== null;
      buttons.next.disabled = step === duration() || pending !== null;
    }
    function seek(n) {
      const dest = Math.min(duration(), Math.max(n, 0));
      if (predict?.checked && dest > step) {
        for (let i = step + 1; i <= dest; i++) {
          if (!traces[0][i].quiz || tried.get(i)?.completed) continue;
          pause();
          pending = i;
          step = i - 1;
          render();
          find(".question h3").focus();
          return;
        }
      }
      step = dest;
      if (step === duration()) pause();
      render();
    }
    function tick() {
      clearTimeout(timer);
      if (playing)
        timer = setTimeout(() => {
          seek(step + 1);
          tick();
        }, 900 / speed);
    }
    function play() {
      if (playing) pause();
      else {
        if (step === duration()) rewind();
        playing = true;
        tick();
      }
      render();
    }
    function apply(sorted) {
      const form = find(".editor form"),
        field = form.elements.values,
        target = form.elements.target;
      const notice = form.querySelector(".status-copy");
      try {
        const value = Engine.parse(
          field.value,
          target?.value || "",
          original,
          sorted,
        );
        form
          .querySelectorAll("[aria-invalid]")
          .forEach((el) => el.removeAttribute("aria-invalid"));
        input = value;
        field.value = value.values.join(", ");
        notice.dataset.error = "false";
        notice.textContent = sorted
          ? "Input sorted and applied."
          : "Input applied.";
        rebuild();
      } catch (e) {
        notice.dataset.error = "true";
        notice.textContent = e.message;
        const invalid = e.message.includes("target") ? target : field;
        invalid.setAttribute("aria-invalid", "true");
        invalid.focus();
      }
    }
    root.addEventListener(
      "submit",
      (e) => {
        e.preventDefault();
        apply(false);
      },
      opts,
    );
    root.addEventListener(
      "input",
      (e) => {
        if (e.target === slider) {
          pause();
          seek(Number(slider.value));
        }
        if (e.target.closest(".editor")) {
          find(".editor .status-copy").textContent = "";
          e.target.removeAttribute("aria-invalid");
        }
      },
      opts,
    );
    root.addEventListener(
      "change",
      (e) => {
        const el = e.target;
        if (el.matches("[data-speed]")) {
          speed = Number(el.value);
          tick();
        }
        if (el.matches("[data-language]")) {
          language = el.value;
          renderCode(current(0));
        }
        if (el.matches("[data-side]")) {
          ids[el.dataset.side === "Left" ? 0 : 1] = el.value;
          rebuild();
        }
        if (el === predict) {
          pending = null;
          pause();
          render();
        }
      },
      opts,
    );
    root.addEventListener(
      "click",
      (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.act === "play") play();
        if (b.dataset.act === "reset") {
          rewind();
          render();
        }
        if (b.dataset.act === "back" || b.dataset.act === "next") {
          pause();
          seek(step + (b.dataset.act === "next" ? 1 : -1));
        }
        if (b.hasAttribute("data-sort")) apply(true);
        if (b.hasAttribute("data-example") || b.hasAttribute("data-preset")) {
          const form = find(".editor form"),
            notice = form.querySelector(".status-copy");
          form
            .querySelectorAll("[aria-invalid]")
            .forEach((el) => el.removeAttribute("aria-invalid"));
          if (b.hasAttribute("data-example")) {
            input = Engine.example(original);
            form.elements.values.value = input.values.join(", ");
            if (form.elements.target) form.elements.target.value = input.target;
            rebuild();
            notice.textContent = "Example restored.";
          } else {
            const presets = {
              "Already sorted": [-3, 0, 2, 4, 6, 10],
              "Reverse sorted": [10, 6, 4, 2, 0, -3],
              Duplicates: [6, 2, 6, 4, 2, 6],
            };
            form.elements.values.value = (
              presets[b.dataset.preset] ||
              Array.from(
                { length: 8 },
                () => Math.floor(Math.random() * 40) - 10,
              )
            ).join(", ");
            notice.textContent = "Preset ready. Apply input to run it.";
          }
          notice.dataset.error = "false";
        }
        if (pending === null) return;
        const q = traces[0][pending].quiz,
          prev = tried.get(pending);
        if (b.hasAttribute("data-choice")) {
          const correct = q.choices[Number(b.dataset.choice)] === q.answer;
          tried.set(pending, {
            first: !prev && correct,
            feedback: correct ? "correct" : "wrong",
          });
          renderChallenge();
          find(correct ? "[data-continue]" : "[data-retry]").focus();
        }
        if (b.hasAttribute("data-retry")) {
          prev.feedback = null;
          renderChallenge();
          find("[data-choice]").focus();
        }
        if (b.hasAttribute("data-reveal")) {
          tried.set(pending, { first: false, feedback: "revealed" });
          renderChallenge();
          find("[data-continue]").focus();
        }
        if (b.hasAttribute("data-continue")) {
          prev.completed = true;
          step = pending;
          pending = null;
          render();
          buttons.play.focus();
        }
      },
      opts,
    );
    document.addEventListener(
      "visibilitychange",
      () => {
        if (document.hidden && playing) {
          pause();
          render();
        }
      },
      opts,
    );
    rebuild();
    return () => {
      pause();
      controller.abort();
    };
  }
  return { mount, escape };
})();
