const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

test("lesson traces match the executable listings and validate custom input", () => {
  const context = vm.createContext({});
  for (const file of ["catalog.js", "engine.js"]) {
    vm.runInContext(
      fs.readFileSync(path.join(__dirname, "..", "js", file), "utf8"),
      context,
    );
  }
  const { Engine, Lessons, Listings, PythonLines } = vm.runInContext(
    "({Engine, Lessons, Listings, PythonLines})",
    context,
  );
  const js = (v) => JSON.parse(JSON.stringify(v));
  let tests = 0;
  const ids = Lessons.map((l) => l.id);
  for (const [k, id] of ids.entries()) {
    const listing = Listings[id]
      .split("\n")
      .map((s) => s.split(" | ")[0])
      .join("\n");
    const fn = vm.runInContext("(" + listing + ")", context);
    for (let r = 0; r < 64; r++) {
      const n = 1 + (r % 16),
        values = Array.from(
          { length: n },
          (_, i) => ((r * 7 + i * i * 3) % 13) - 6,
        );
      if (id === "binary-search") values.sort((a, b) => a - b);
      const target = r % 2 === 0 ? 99 : values[r % n],
        frames = Engine.build(id, { values, target }),
        last = frames.at(-1);
      const original = values.slice();
      if (k < 4) {
        const sorted = values.slice().sort((a, b) => a - b);
        assert.deepEqual(js(last.values), sorted);
        assert.deepEqual(js(fn([...values])), sorted);
      } else if (k < 6) {
        const result = fn([...values], target);
        assert.equal(last.done.length ? last.done[0] : -1, result);
        assert.equal(result === -1, !values.includes(target));
      } else {
        const order = k === 6 ? [0, 1, 2, 3, 4, 5] : [0, 1, 3, 4, 2, 5];
        assert.deepEqual(js(last.done), order);
        assert.deepEqual(js(fn(Engine.graph, 0)), order);
        assert.equal(last.counts.visits, 6);
      }
      assert.deepEqual(values, original);
      for (const [i, f] of frames.entries()) {
        assert(
          Listings[id].split("\n").some((s) => s.endsWith(" | " + f.key)),
          id + " · " + f.key,
        );
        assert(
          PythonLines[id][f.key].every(
            (n) => n > 0 && n <= Lessons[k].python.split("\n").length,
          ),
        );
        if (f.quiz) assert(f.quiz.choices.includes(f.quiz.answer));
        if (i)
          for (const key in f.counts)
            assert(f.counts[key] >= frames[i - 1].counts[key]);
      }
      tests++;
    }
  }
  assert.deepEqual(
    js(Engine.build("bubble-sort", { values: [2, 1] }).at(-1).counts),
    { comparisons: 1, swaps: 1, writes: 2, visits: 0 },
  );
  for (const v of [
    "",
    "1,,2",
    "Infinity",
    "0x1",
    "2,foo",
    Array(17).fill(1).join(","),
  ])
    assert.throws(() => Engine.parse(v, "6", "bubble-sort"));
  assert.throws(() => Engine.parse("2,1", "1", "binary-search"));
  assert.deepEqual(
    js(Engine.parse("2,-1,1e2", "1", "binary-search", true).values),
    [-1, 2, 100],
  );

  assert.equal(tests, 512);
});
