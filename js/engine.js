"use strict";
// Each generator yields at a teaching step. The recorder snapshots the array before the next mutation.
const Engine = (() => {
  const graph = [[1, 2], [0, 3, 4], [0, 5], [1], [1], [2]];
  const letter = (i) => String.fromCharCode(65 + i);
  const range = (lo, hi) =>
    Array.from({ length: Math.max(0, hi - lo) }, (_, i) => lo + i);
  const question = (ask, choices, answer, why) => ({
    ask,
    choices,
    answer,
    why,
  });
  const action = (
    key,
    text,
    active = [],
    done = [],
    quiz = null,
    waiting = [],
  ) => ({ key, text, active, done, quiz, waiting });

  function* bubble(a, c) {
    for (let end = a.length - 1; end > 0; end--) {
      let swapped = false;
      const fixed = range(end + 1, a.length);
      for (let i = 0; i < end; i++) {
        const pair = [i, i + 1],
          change = a[i] > a[i + 1];
        c.comparisons++;
        yield action(
          "compare",
          `Compare ${a[i]} and ${a[i + 1]} at indices ${i} and ${i + 1}.`,
          pair,
          fixed,
          question(
            `What happens to ${a[i]} and ${a[i + 1]}?`,
            ["Swap them", "Keep their order"],
            change ? "Swap them" : "Keep their order",
            "Swap adjacent values only when the left one is larger.",
          ),
        );
        if (change) {
          [a[i], a[i + 1]] = [a[i + 1], a[i]];
          c.swaps++;
          c.writes += 2;
          swapped = true;
          yield action(
            "swap",
            `Swap the pair. The larger value moves right to index ${i + 1}.`,
            pair,
            fixed,
          );
        }
      }
      yield action(
        "pass",
        swapped
          ? `${a[end]} has reached its final position.`
          : "No swaps in this pass. The entire array is sorted.",
        [],
        range(swapped ? end : 0, a.length),
      );
      if (!swapped) break;
    }
  }

  function* selection(a, c) {
    for (let start = 0; start < a.length - 1; start++) {
      let min = start;
      const fixed = range(0, start);
      for (let i = start + 1; i < a.length; i++) {
        c.comparisons++;
        const smaller = a[i] < a[min];
        yield action(
          "compare",
          `Test ${a[i]} against the current minimum ${a[min]}.`,
          [min, i],
          fixed,
          question(
            "Which index holds the minimum after this test?",
            [min, i].map(String),
            String(smaller ? i : min),
            "A strictly smaller value replaces the current minimum.",
          ),
        );
        if (smaller) {
          min = i;
          yield action(
            "min",
            `The new minimum is ${a[min]} at index ${min}.`,
            [min],
            fixed,
          );
        }
      }
      if (min !== start) {
        [a[start], a[min]] = [a[min], a[start]];
        c.swaps++;
        c.writes += 2;
        yield action(
          "swap",
          `Place the minimum ${a[start]} at index ${start}.`,
          [start, min],
          fixed,
        );
      }
    }
  }

  function* insertion(a, c) {
    for (let i = 1; i < a.length; i++) {
      const key = a[i];
      let j = i - 1;
      yield action(
        "key",
        `Save ${key} as the key. The prefix to its left is ordered.`,
        [i],
        range(0, i),
      );
      while (j >= 0) {
        c.comparisons++;
        const shift = a[j] > key;
        yield action(
          "compare",
          `Compare ${a[j]} with the saved key ${key}.`,
          [j],
          [],
          question(
            `Should ${a[j]} shift right?`,
            ["Shift right", "Stop shifting"],
            shift ? "Shift right" : "Stop shifting",
            "Only values larger than the saved key need to move.",
          ),
        );
        if (!shift) break;
        a[j + 1] = a[j];
        c.writes++;
        yield action(
          "shift",
          `Shift ${a[j]} to index ${j + 1}. The saved key is still ${key}.`,
          [j, j + 1],
        );
        j--;
      }
      a[j + 1] = key;
      c.writes++;
      yield action(
        "place",
        `Insert ${key} at index ${j + 1}.`,
        [j + 1],
        range(0, i + 1),
      );
    }
  }

  function* merge(a, c, lo = 0, hi = a.length) {
    if (hi - lo < 2) return;
    const mid = Math.floor((lo + hi) / 2);
    yield action(
      "split",
      `Split indices ${lo}–${hi - 1} into two runs at index ${mid}.`,
      [lo, mid],
    );
    yield* merge(a, c, lo, mid);
    yield* merge(a, c, mid, hi);
    const left = a.slice(lo, mid),
      right = a.slice(mid, hi);
    let i = 0,
      j = 0;
    for (let k = lo; k < hi; k++) {
      let takeLeft = j === right.length;
      if (i < left.length && j < right.length) {
        c.comparisons++;
        takeLeft = left[i] <= right[j];
        yield action(
          "compare",
          `Compare the run heads ${left[i]} and ${right[j]} in temporary storage.`,
          [],
          [],
          question(
            "Which run supplies the next value?",
            ["Left", "Right"],
            takeLeft ? "Left" : "Right",
            "Take the smaller head. On a tie, take the left one to preserve order.",
          ),
        );
      }
      a[k] = takeLeft ? left[i++] : right[j++];
      c.writes++;
      yield action(
        takeLeft ? "left" : "right",
        `Write ${a[k]} from the ${takeLeft ? "left" : "right"} run into index ${k}.`,
        [k],
      );
    }
  }

  function* search(a, c, target, binary) {
    let lo = 0,
      hi = a.length - 1;
    while (lo <= hi) {
      const i = binary ? Math.floor((lo + hi) / 2) : lo;
      c.comparisons++;
      const opts = [...new Set([lo, i, hi])].sort((x, y) => x - y).map(String);
      yield action(
        "probe",
        `Check index ${i}. Its value is ${a[i]} and the target is ${target}.`,
        [i],
        [],
        opts.length > 1
          ? question(
              "Which index is checked next?",
              opts,
              String(i),
              binary
                ? "Use the midpoint of the remaining inclusive interval, rounded down."
                : "Linear search checks the next index from the left.",
            )
          : null,
      );
      if (a[i] === target) {
        yield action("found", `Found ${target} at index ${i}.`, [], [i]);
        return;
      }
      if (binary) {
        c.comparisons++;
        const greater = a[i] < target;
        if (greater) lo = i + 1;
        else hi = i - 1;
        yield action(
          greater ? "raise" : "lower",
          lo <= hi
            ? `Keep indices ${lo} through ${hi}.`
            : "The search interval is empty.",
          range(lo, hi + 1),
        );
      } else lo++;
    }
    yield action("miss", `Target ${target} is absent. Return −1.`);
  }

  function* traverse(c, breadth) {
    const waiting = [0],
      discovered = new Set([0]),
      order = [];
    let front = 0;
    const pending = () =>
      breadth ? waiting.slice(front) : waiting.slice().reverse();
    while (breadth ? front < waiting.length : waiting.length > 0) {
      const node = breadth ? waiting[front++] : waiting.pop();
      order.push(node);
      c.visits++;
      const opts = [...new Set([node, (node + 1) % 6, (node + 5) % 6])]
        .sort()
        .map(letter);
      yield action(
        "visit",
        `Visit ${letter(node)}. Order so far: ${order.map(letter).join(" → ")}.`,
        [node],
        [...order],
        question(
          "Which node will be visited next?",
          opts,
          letter(node),
          breadth
            ? "The oldest queued node is next."
            : "The node on top of the stack is next.",
        ),
        pending(),
      );
      const neighbors = breadth ? graph[node] : [...graph[node]].reverse();
      for (const next of neighbors) {
        if (discovered.has(next)) continue;
        discovered.add(next);
        waiting.push(next);
        yield action(
          "add",
          `Discover ${letter(next)} from ${letter(node)} and add it to the ${breadth ? "queue" : "stack"}.`,
          [next],
          [...order],
          null,
          pending(),
        );
      }
    }
    yield action(
      "done",
      `Traversal complete: ${order.map(letter).join(" → ")}.`,
      [],
      [...order],
    );
  }

  const numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
  function parse(raw, targetText, id, sort = false) {
    const tokens = raw.split(",").map((s) => s.trim());
    const valid = (s) => numeric.test(s) && Number.isFinite(Number(s));
    if (tokens.length > 16 || !tokens.every(valid))
      throw Error("Enter 1–16 finite numbers separated by commas.");
    const values = tokens.map(Number);
    if (sort) values.sort((a, b) => a - b);
    if (id === "binary-search" && values.some((v, i) => v < values[i - 1]))
      throw Error(
        "Binary search needs ascending values. Use Sort and apply to order this array.",
      );
    const hasTarget = ["linear-search", "binary-search"].includes(id);
    if (hasTarget && !valid(targetText.trim()))
      throw Error("Enter a finite number as the search target.");
    return { values, target: hasTarget ? Number(targetText) : undefined };
  }
  function example(id) {
    return {
      values: id === "binary-search" ? [2, 3, 4, 6, 7, 9] : [7, 3, 9, 2, 6, 4],
      target: 6,
    };
  }
  function build(id, input = example(id)) {
    const a = [...input.values],
      counts = { comparisons: 0, swaps: 0, writes: 0, visits: 0 };
    const sorters = {
      "bubble-sort": bubble,
      "selection-sort": selection,
      "insertion-sort": insertion,
      "merge-sort": merge,
    };
    const isGraph = ["breadth-first-search", "depth-first-search"].includes(id);
    const run = sorters[id]
      ? sorters[id](a, counts)
      : isGraph
        ? traverse(counts, id === "breadth-first-search")
        : search(a, counts, input.target, id === "binary-search");
    const frames = [];
    const record = (step) =>
      frames.push({ ...step, values: [...a], counts: { ...counts } });
    record(
      action(
        "init",
        isGraph
          ? "Start at A. It is discovered and waiting to be visited."
          : sorters[id]
            ? "Read the input array. Indices start at zero."
            : `Search the array for ${input.target}.`,
        [],
        [],
        null,
        isGraph ? [0] : [],
      ),
    );
    for (const step of run) record(step);
    if (sorters[id])
      record(
        action(
          "done",
          "Sorting complete. Every value is in ascending order.",
          [],
          range(0, a.length),
        ),
      );
    return frames;
  }
  return { build, example, parse, graph, letter };
})();
