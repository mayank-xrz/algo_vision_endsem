"use strict";
// Lesson text and optional Python listings from the original MIT-licensed atlas.
const Lessons = [
  {
    id: "bubble-sort",
    name: "Bubble Sort",
    category: "Sorting",
    difficulty: "Beginner",
    tagline: "Small exchanges let the largest values rise to the top.",
    summary:
      "Bubble sort compares neighboring values and swaps them when they are out of order. Each full pass moves the largest remaining value to its final position at the right end of the array.",
    time: "O(n²)",
    space: "O(1)",
    steps: [
      "Start with the first pair of neighboring values.",
      "If the left value is larger, swap the pair. Move one position to the right.",
      "At the end of a pass, the largest unsorted value is in its final position.",
      "Repeat over the remaining values. Stop early if a pass makes no swaps.",
    ],
    useCase:
      "A gentle introduction to comparisons, swaps, and loop invariants. It is also reasonable for very small, nearly sorted inputs when simplicity matters.",
    caveat:
      "Quadratic work makes it slow on large inputs. With an early-exit flag, an already sorted array takes O(n) time; the worst case remains O(n²).",
    python:
      "def bubble_sort(values):\n    for end in range(len(values) - 1, 0, -1):\n        swapped = False\n        for i in range(end):\n            if values[i] > values[i + 1]:\n                values[i], values[i + 1] = values[i + 1], values[i]\n                swapped = True\n        if not swapped:\n            break\n    return values",
  },
  {
    id: "selection-sort",
    name: "Selection Sort",
    category: "Sorting",
    difficulty: "Beginner",
    tagline: "Find the minimum. Grow the ordered frontier.",
    summary:
      "Selection sort repeatedly finds the smallest value in the unsorted part of an array. It swaps that value into the first unsorted position, growing a sorted prefix one value at a time.",
    time: "O(n²)",
    space: "O(1)",
    steps: [
      "Treat the first unsorted position as the current minimum.",
      "Scan the remaining values, updating the minimum whenever you find a smaller value.",
      "Swap the minimum into the first unsorted position.",
      "Move the boundary one position right and repeat until everything is sorted.",
    ],
    useCase:
      "Useful for understanding selection and for small inputs where minimizing the number of swaps matters. It performs at most n − 1 swaps.",
    caveat:
      "It still scans the unsorted region when the input is already sorted. The usual swapping version is not stable: equal values can change relative order.",
    python:
      "def selection_sort(values):\n    for start in range(len(values) - 1):\n        minimum = start\n        for i in range(start + 1, len(values)):\n            if values[i] < values[minimum]:\n                minimum = i\n        if minimum != start:\n            values[start], values[minimum] = values[minimum], values[start]\n    return values",
  },
  {
    id: "insertion-sort",
    name: "Insertion Sort",
    category: "Sorting",
    difficulty: "Beginner",
    tagline: "Grow an ordered arrangement, one new value at a time.",
    summary:
      "Insertion sort builds a sorted region from left to right. It takes the next value, shifts larger values one place to the right, and inserts the saved value into the space that remains.",
    time: "O(n²)",
    space: "O(1)",
    steps: [
      "The first value begins a sorted region of length one.",
      "Save the next value as the key.",
      "Move left through the sorted region, shifting every value larger than the key to the right.",
      "Place the key in the opening and repeat with the next unsorted value.",
    ],
    useCase:
      "Good for small or nearly sorted arrays. It is stable when only strictly larger values are shifted, preserving the order of equal values.",
    caveat:
      "Reverse-sorted inputs require many shifts and O(n²) time. Already sorted inputs take O(n) time because no shifts are needed.",
    python:
      "def insertion_sort(values):\n    for i in range(1, len(values)):\n        key = values[i]\n        j = i - 1\n        while j >= 0 and values[j] > key:\n            values[j + 1] = values[j]\n            j -= 1\n        values[j + 1] = key\n    return values",
  },
  {
    id: "merge-sort",
    name: "Merge Sort",
    category: "Sorting",
    difficulty: "Intermediate",
    tagline: "Divide the problem. Reunite in order.",
    summary:
      "Merge sort divides an array into smaller halves until each part has at most one value. It then merges pairs of sorted parts, always taking the smaller available value, until one fully sorted array remains.",
    time: "O(n log n)",
    space: "O(n)",
    steps: [
      "Divide the input into left and right halves.",
      "Recursively sort each half; a single value is already sorted.",
      "Compare the front values of the two sorted halves and copy the smaller one into the output.",
      "Append any values left over, then continue merging up to the full array.",
    ],
    useCase:
      "A reliable choice when predictable O(n log n) sorting time matters. Taking from the left half on a tie makes this implementation stable.",
    caveat:
      "This array implementation needs O(n) additional storage for merging. Its recursive calls also use O(log n) stack space, within the O(n) total bound.",
    python:
      "def merge_sort(values):\n    def sort_range(start, end):\n        if end - start <= 1:\n            return\n        mid = (start + end) // 2\n        sort_range(start, mid)\n        sort_range(mid, end)\n        left, right = values[start:mid], values[mid:end]\n        i = j = 0\n        for out in range(start, end):\n            if j == len(right) or (i < len(left) and left[i] <= right[j]):\n                values[out] = left[i]\n                i += 1\n            else:\n                values[out] = right[j]\n                j += 1\n    sort_range(0, len(values))\n    return values",
  },
  {
    id: "linear-search",
    name: "Linear Search",
    category: "Searching",
    difficulty: "Beginner",
    tagline: "One comparison at a time. Nothing overlooked.",
    summary:
      "Linear search checks values one by one until it finds the target or reaches the end of the array. It works on unsorted inputs and returns the first matching index in this implementation.",
    time: "O(n)",
    space: "O(1)",
    steps: [
      "Start at index 0 with the value you want to find.",
      "Compare the current value with the target.",
      "If they match, return the current index. Otherwise advance to the next value.",
      "If you reach the end without a match, return −1 to mean not found.",
    ],
    useCase:
      "A straightforward choice for small collections, unsorted data, or a single search where sorting first would cost more than checking each value.",
    caveat:
      "In the worst case, every value must be checked. For many searches over sorted data, binary search can be much faster.",
    python:
      "def linear_search(values, target):\n    for i, value in enumerate(values):\n        if value == target:\n            return i\n    return -1",
  },
  {
    id: "binary-search",
    name: "Binary Search",
    category: "Searching",
    difficulty: "Beginner",
    tagline: "With every choice, prune half the paths ahead.",
    summary:
      "Binary search finds a target in a sorted array by comparing it with the middle value. Each comparison eliminates half of the remaining search interval, making the search much faster as the input grows.",
    time: "O(log n)",
    space: "O(1)",
    steps: [
      "Begin with low and high bounds covering the sorted array.",
      "Compute the middle index and compare its value with the target.",
      "If the middle value is too small, search the right half. If it is too large, search the left half.",
      "Return the index on a match. If the bounds cross, the target is absent.",
    ],
    useCase:
      "Ideal for repeated lookups in sorted arrays with efficient index access, such as finding a number in an ordered list.",
    caveat:
      "The input must already be sorted. Sorting first has its own cost. With duplicate values, this version returns a matching index, not necessarily the first.",
    python:
      "def binary_search(values, target):\n    low, high = 0, len(values) - 1\n    while low <= high:\n        middle = low + (high - low) // 2\n        if values[middle] == target:\n            return middle\n        if values[middle] < target:\n            low = middle + 1\n        else:\n            high = middle - 1\n    return -1",
  },
  {
    id: "breadth-first-search",
    name: "Breadth-first Search",
    category: "Graphs",
    difficulty: "Intermediate",
    tagline: "Explore each nearby branch before venturing farther out.",
    summary:
      "Breadth-first search explores a graph level by level from a starting node. A queue remembers discovered nodes, so the oldest waiting node is explored next. A visited set prevents repeated visits and cycles.",
    time: "O(V + E)",
    space: "O(V)",
    steps: [
      "Mark the starting node as discovered and add it to a queue.",
      "Remove the node at the front of the queue and visit it.",
      "Mark each undiscovered neighbor and add it to the back of the queue.",
      "Repeat until the queue is empty. Only nodes reachable from the start are visited.",
    ],
    useCase:
      "Finds shortest paths by edge count in unweighted graphs when you also record each node’s parent. Useful for degrees of connection and level-by-level exploration.",
    caveat:
      "V is the number of vertices and E the number of edges, using an adjacency-list graph. For weighted shortest paths, BFS is not generally sufficient.",
    python:
      "from collections import deque\n\ndef breadth_first_search(graph, start):\n    queue = deque([start])\n    discovered = {start}\n    order = []\n    while queue:\n        node = queue.popleft()\n        order.append(node)\n        for neighbor in graph.get(node, []):\n            if neighbor not in discovered:\n                discovered.add(neighbor)\n                queue.append(neighbor)\n    return order",
  },
  {
    id: "depth-first-search",
    name: "Depth-first Search",
    category: "Graphs",
    difficulty: "Intermediate",
    tagline: "Follow a branch to its tip, then return to the next possibility.",
    summary:
      "Depth-first search explores as far as possible along one branch before backtracking. A stack makes the most recently discovered node the next one visited, while a discovered set prevents cycles.",
    time: "O(V + E)",
    space: "O(V)",
    steps: [
      "Mark the starting node as discovered and push it onto a stack.",
      "Pop the top node and visit it.",
      "Push its undiscovered neighbors in reverse order so the first listed neighbor is explored next.",
      "Continue until the stack is empty, returning to earlier branches as deeper ones end.",
    ],
    useCase:
      "Useful for reachability and exploring connected regions. DFS variants also support cycle detection and topological sorting with additional bookkeeping.",
    caveat:
      "Traversal order depends on neighbor order. DFS does not generally find a shortest path. The O(V + E) bound assumes an adjacency-list graph.",
    python:
      "def depth_first_search(graph, start):\n    stack = [start]\n    discovered = {start}\n    order = []\n    while stack:\n        node = stack.pop()\n        order.append(node)\n        for neighbor in reversed(graph.get(node, [])):\n            if neighbor not in discovered:\n                discovered.add(neighbor)\n                stack.append(neighbor)\n    return order",
  },
];

// Text after | marks the trace event for that line. It is removed from the displayed program.
const Listings = {
  "bubble-sort": `function bubbleSort(a) { | init
  for (let end = a.length - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      if (a[i] > a[i + 1]) { | compare
        [a[i], a[i + 1]] = [a[i + 1], a[i]]; | swap
        swapped = true;
      }
    }
    if (!swapped) break; | pass
  }
  return a; | done
}`,
  "selection-sort": `function selectionSort(a) { | init
  for (let start = 0; start < a.length - 1; start++) {
    let min = start;
    for (let i = start + 1; i < a.length; i++) {
      if (a[i] < a[min]) { | compare
        min = i; | min
      }
    }
    if (min !== start) {
      [a[start], a[min]] = [a[min], a[start]]; | swap
    }
  }
  return a; | done
}`,
  "insertion-sort": `function insertionSort(a) { | init
  for (let i = 1; i < a.length; i++) {
    const key = a[i]; | key
    let j = i - 1;
    while (j >= 0 && a[j] > key) { | compare
      a[j + 1] = a[j]; | shift
      j--;
    }
    a[j + 1] = key; | place
  }
  return a; | done
}`,
  "merge-sort": `function mergeSort(a, lo = 0, hi = a.length) { | init
  if (hi - lo < 2) return a;
  const mid = Math.floor((lo + hi) / 2); | split
  mergeSort(a, lo, mid);
  mergeSort(a, mid, hi);
  const left = a.slice(lo, mid);
  const right = a.slice(mid, hi);
  let i = 0, j = 0;
  for (let k = lo; k < hi; k++) {
    if (j === right.length || | compare
        (i < left.length && left[i] <= right[j])) { | compare
      a[k] = left[i++]; | left
    } else {
      a[k] = right[j++]; | right
    }
  }
  return a; | done
}`,
  "linear-search": `function linearSearch(a, target) { | init
  for (let i = 0; i < a.length; i++) {
    if (a[i] === target) { | probe
      return i; | found
    }
  }
  return -1; | miss
}`,
  "binary-search": `function binarySearch(a, target) { | init
  let lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2); | probe
    if (a[mid] === target) return mid; | found
    if (a[mid] < target) {
      lo = mid + 1; | raise
    } else {
      hi = mid - 1; | lower
    }
  }
  return -1; | miss
}`,
  "breadth-first-search": `function bfs(graph, start) {
  const queue = [start], seen = new Set(queue); | init
  const order = [];
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head]; | visit
    order.push(node); | visit
    for (const next of graph[node]) {
      if (seen.has(next)) continue;
      seen.add(next); | add
      queue.push(next); | add
    }
  }
  return order; | done
}`,
  "depth-first-search": `function dfs(graph, start) {
  const stack = [start], seen = new Set(stack); | init
  const order = [];
  while (stack.length) {
    const node = stack.pop(); | visit
    order.push(node); | visit
    for (const next of [...graph[node]].reverse()) {
      if (seen.has(next)) continue;
      seen.add(next); | add
      stack.push(next); | add
    }
  }
  return order; | done
}`,
};
const PythonLines = {
  "bubble-sort": {
    init: [1],
    compare: [5],
    swap: [6, 7],
    pass: [8, 9],
    done: [10],
  },
  "selection-sort": { init: [1], compare: [5], min: [6], swap: [8], done: [9] },
  "insertion-sort": {
    init: [1],
    key: [3],
    compare: [5],
    shift: [6, 7],
    place: [8],
    done: [9],
  },
  "merge-sort": {
    init: [1],
    split: [5, 6, 7],
    compare: [11],
    left: [12, 13],
    right: [15, 16],
    done: [18],
  },
  "linear-search": { init: [1], probe: [2, 3], found: [4], miss: [5] },
  "binary-search": {
    init: [1, 2],
    probe: [4, 5],
    found: [6],
    raise: [7, 8],
    lower: [9, 10],
    miss: [11],
  },
  "breadth-first-search": {
    init: [4, 5],
    visit: [8, 9],
    add: [12, 13],
    done: [14],
  },
  "depth-first-search": {
    init: [2, 3],
    visit: [6, 7],
    add: [10, 11],
    done: [12],
  },
};
