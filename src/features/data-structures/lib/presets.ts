import type { DSProblem, DSPreset } from '@/features/data-structures/types'

export const DS_PROBLEMS: DSProblem[] = [
  // =========================================================================
  // 1. ARRAYS & HASHING
  // =========================================================================
  {
    id: 'two-sum',
    lcNumber: 1,
    title: 'Two Sum',
    difficulty: 'Easy',
    topic: 'Arrays & Hashing',
    kind: 'hash_map',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    description:
      'Given an integer array nums and an integer target, return indices of the two numbers such that they add up to target using O(1) complement lookups in a HashMap.',
    exampleInput: 'nums = [11, 2, 15, 7, 9], target = 9',
    exampleOutput: '[1, 3]',
    pairedArchitectureId: 'ecommerce',
    pairedArchitectureTitle: 'Multi-vendor Storefront',
    pairedArchitectureWhy:
      'O(1) hash indexing powers shopping-cart bundle matching, SKU deduplication, and promo code lookups.',
    starterCode: `// LC #1 · Two Sum
const nums = new DSArray([11, 2, 15, 7, 9]);
const seen = new HashMap(6);
const target = 9;

for (let i = 0; i < nums.length(); i++) {
  const cur = nums.get(i);
  nums.highlight(i, "Inspect " + cur);
  // TODO: Check seen.has(String(target - cur))
  seen.set(String(cur), i);
}`,
    solutionCode: `// LC #1 · Two Sum (O(n) HashMap)
const nums = new DSArray([11, 2, 15, 7, 9]);
const seen = new HashMap(6);
const target = 9;

for (let i = 0; i < nums.length(); i++) {
  const cur = nums.get(i);
  const need = target - cur;
  nums.highlight(i, "Need " + need + " for " + cur);

  if (seen.has(String(need))) {
    const j = seen.get(String(need));
    nums.markFound(j);
    nums.markFound(i);
    console.log("Indices:", [j, i]);
    break;
  }
  seen.set(String(cur), i);
}`,
  },
  {
    id: 'contains-duplicate',
    lcNumber: 217,
    title: 'Contains Duplicate',
    difficulty: 'Easy',
    topic: 'Arrays & Hashing',
    kind: 'hash_map',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    description:
      'Given an integer array nums, return true if any value appears at least twice in the array, and false if every element is distinct.',
    exampleInput: 'nums = [3, 1, 4, 2, 4]',
    exampleOutput: 'true (duplicate 4 detected)',
    starterCode: `// LC #217 · Contains Duplicate
const nums = new DSArray([3, 1, 4, 2, 4]);
const seen = new HashMap(6);
let hasDup = false;

for (let i = 0; i < nums.length(); i++) {
  nums.highlight(i);
}
console.log("Duplicate:", hasDup);`,
    solutionCode: `// LC #217 · Contains Duplicate
const nums = new DSArray([3, 1, 4, 2, 4]);
const seen = new HashMap(6);
let hasDup = false;

for (let i = 0; i < nums.length(); i++) {
  const val = nums.get(i);
  nums.highlight(i, "Check " + val);
  if (seen.has(String(val))) {
    nums.markFound(i);
    hasDup = true;
    console.log("Duplicate found:", val);
    break;
  }
  seen.set(String(val), true);
}
console.log("Result:", hasDup);`,
  },
  {
    id: 'valid-anagram',
    lcNumber: 242,
    title: 'Valid Anagram',
    difficulty: 'Easy',
    topic: 'Arrays & Hashing',
    kind: 'hash_map',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(k)',
    description:
      'Given two strings s and t, return true if t is an anagram of s using character frequency buckets.',
    exampleInput: 's = "listen", t = "silent"',
    exampleOutput: 'true',
    starterCode: `// LC #242 · Valid Anagram
const s = "listen";
const t = "silent";
const counts = new HashMap(6);

for (let i = 0; i < s.length; i++) {
  const ch = s[i];
  counts.set(ch, (counts.get(ch) || 0) + 1);
}`,
    solutionCode: `// LC #242 · Valid Anagram
const s = "listen";
const t = "silent";
const counts = new HashMap(6);
let isAnagram = s.length === t.length;

if (isAnagram) {
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    const prev = counts.has(ch) ? counts.get(ch) : 0;
    counts.set(ch, prev + 1);
  }
  for (let j = 0; j < t.length; j++) {
    const ch = t[j];
    const cur = counts.has(ch) ? counts.get(ch) : 0;
    if (cur <= 0) {
      isAnagram = false;
      break;
    }
    counts.set(ch, cur - 1);
  }
}
console.log("Is Anagram:", isAnagram);`,
  },
  {
    id: 'maximum-subarray',
    lcNumber: 53,
    title: 'Maximum Subarray (Kadane)',
    difficulty: 'Medium',
    topic: 'Arrays & Hashing',
    kind: 'array',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'Find the contiguous subarray with the largest sum inside an integer array using Kadane’s running prefix DP scan.',
    exampleInput: 'nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]',
    exampleOutput: '6 (subarray [4, -1, 2, 1])',
    starterCode: `// LC #53 · Maximum Subarray (Kadane's Algorithm)
const nums = new DSArray([-2, 1, -3, 4, -1, 2, 1, -5, 4]);
let curSum = 0;
let bestSum = nums.get(0);

for (let i = 0; i < nums.length(); i++) {
  nums.highlight(i);
}`,
    solutionCode: `// LC #53 · Maximum Subarray (Kadane's Algorithm)
const nums = new DSArray([-2, 1, -3, 4, -1, 2, 1, -5, 4]);
let curSum = nums.get(0);
let bestSum = curSum;

for (let i = 1; i < nums.length(); i++) {
  const x = nums.get(i);
  curSum = curSum + x > x ? curSum + x : x;
  if (curSum > bestSum) {
    bestSum = curSum;
    nums.markFound(i);
  } else {
    nums.highlight(i, "curSum=" + curSum + " best=" + bestSum);
  }
}
console.log("Max Subarray Sum:", bestSum);`,
  },
  {
    id: 'product-except-self',
    lcNumber: 238,
    title: 'Product of Array Except Self',
    difficulty: 'Medium',
    topic: 'Arrays & Hashing',
    kind: 'array',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1) extra',
    description:
      'Compute output[i] equal to the product of all elements except nums[i] without division, via prefix and suffix accumulation passes.',
    exampleInput: 'nums = [1, 2, 3, 4]',
    exampleOutput: '[24, 12, 8, 6]',
    starterCode: `// LC #238 · Product of Array Except Self
const nums = new DSArray([1, 2, 3, 4]);
const res = new DSArray([1, 1, 1, 1]);
let prefix = 1;

for (let i = 0; i < nums.length(); i++) {
  res.set(i, prefix);
  prefix = prefix * nums.get(i);
}`,
    solutionCode: `// LC #238 · Product of Array Except Self
const nums = new DSArray([1, 2, 3, 4]);
const res = new DSArray([1, 1, 1, 1]);

let prefix = 1;
for (let i = 0; i < nums.length(); i++) {
  res.set(i, prefix);
  prefix *= nums.get(i);
}

let suffix = 1;
for (let j = nums.length() - 1; j >= 0; j--) {
  res.set(j, res.get(j) * suffix);
  res.markFound(j);
  suffix *= nums.get(j);
}
console.log("Output:", res.toArray());`,
  },
  {
    id: 'longest-consecutive-sequence',
    lcNumber: 128,
    title: 'Longest Consecutive Sequence',
    difficulty: 'Medium',
    topic: 'Arrays & Hashing',
    kind: 'hash_map',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    description:
      'Find the length of the longest consecutive integer sequence in O(n) time by indexing all numbers in a HashMap and expanding only sequence heads.',
    exampleInput: 'nums = [100, 4, 200, 1, 3, 2]',
    exampleOutput: '4 (sequence [1, 2, 3, 4])',
    starterCode: `// LC #128 · Longest Consecutive Sequence
const nums = new DSArray([100, 4, 200, 1, 3, 2]);
const set = new HashMap(6);

for (let i = 0; i < nums.length(); i++) {
  set.set(String(nums.get(i)), true);
}`,
    solutionCode: `// LC #128 · Longest Consecutive Sequence
const nums = new DSArray([100, 4, 200, 1, 3, 2]);
const set = new HashMap(6);

for (let i = 0; i < nums.length(); i++) {
  set.set(String(nums.get(i)), true);
}

let longest = 0;
for (let i = 0; i < nums.length(); i++) {
  const val = nums.get(i);
  if (!set.has(String(val - 1))) {
    let cur = val;
    let streak = 1;
    while (set.has(String(cur + 1))) {
      cur += 1;
      streak += 1;
    }
    if (streak > longest) {
      longest = streak;
      nums.markFound(i);
    }
  }
}
console.log("Longest streak:", longest);`,
  },

  // =========================================================================
  // 2. TWO POINTERS
  // =========================================================================
  {
    id: 'valid-palindrome',
    lcNumber: 125,
    title: 'Valid Palindrome',
    difficulty: 'Easy',
    topic: 'Two Pointers',
    kind: 'array',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'Verify whether a sequence of normalized characters reads the same forward and backward using converging left and right pointers.',
    exampleInput: 'chars = ["r","a","c","e","c","a","r"]',
    exampleOutput: 'true',
    starterCode: `// LC #125 · Valid Palindrome
const chars = new DSArray(["r", "a", "c", "e", "c", "a", "r"]);
let l = 0;
let r = chars.length() - 1;
chars.setPointer("L", l);
chars.setPointer("R", r);`,
    solutionCode: `// LC #125 · Valid Palindrome
const chars = new DSArray(["r", "a", "c", "e", "c", "a", "r"]);
let l = 0;
let r = chars.length() - 1;
let ok = true;

while (l < r) {
  chars.setPointer("L", l);
  chars.setPointer("R", r);
  chars.compare(l, r);
  if (chars.get(l) !== chars.get(r)) {
    ok = false;
    break;
  }
  chars.markFound(l);
  chars.markFound(r);
  l += 1;
  r -= 1;
}
console.log("Valid Palindrome:", ok);`,
  },
  {
    id: 'two-sum-ii',
    lcNumber: 167,
    title: 'Two Sum II (Sorted Input)',
    difficulty: 'Medium',
    topic: 'Two Pointers',
    kind: 'array',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'Given a sorted array, squeeze left and right pointers inward until nums[L] + nums[R] equals target.',
    exampleInput: 'nums = [2, 7, 11, 15], target = 9',
    exampleOutput: '[1, 2] (1-indexed)',
    starterCode: `// LC #167 · Two Sum II
const nums = new DSArray([2, 7, 11, 15]);
const target = 9;
let l = 0;
let r = nums.length() - 1;
nums.setPointer("L", l);
nums.setPointer("R", r);`,
    solutionCode: `// LC #167 · Two Sum II
const nums = new DSArray([2, 7, 11, 15]);
const target = 9;
let l = 0;
let r = nums.length() - 1;

while (l < r) {
  nums.setPointer("L", l);
  nums.setPointer("R", r);
  const sum = nums.get(l) + nums.get(r);
  nums.compare(l, r);
  if (sum === target) {
    nums.markFound(l);
    nums.markFound(r);
    console.log("1-indexed answer:", [l + 1, r + 1]);
    break;
  }
  if (sum < target) l += 1;
  else r -= 1;
}`,
  },
  {
    id: 'container-most-water',
    lcNumber: 11,
    title: 'Container With Most Water',
    difficulty: 'Medium',
    topic: 'Two Pointers',
    kind: 'array',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'Find two vertical heights forming a container that holds the maximum water area by advancing whichever shorter pointer limits height.',
    exampleInput: 'height = [1, 8, 6, 2, 5, 4, 8, 3, 7]',
    exampleOutput: '49 (bars at index 1 and 8)',
    starterCode: `// LC #11 · Container With Most Water
const height = new DSArray([1, 8, 6, 2, 5, 4, 8, 3, 7]);
let l = 0;
let r = height.length() - 1;
height.setPointer("L", l);
height.setPointer("R", r);`,
    solutionCode: `// LC #11 · Container With Most Water
const height = new DSArray([1, 8, 6, 2, 5, 4, 8, 3, 7]);
let l = 0;
let r = height.length() - 1;
let best = 0;

while (l < r) {
  height.setPointer("L", l);
  height.setPointer("R", r);
  height.compare(l, r);
  const h = Math.min(height.get(l), height.get(r));
  const area = h * (r - l);
  if (area > best) {
    best = area;
    console.log("New max area:", best);
  }
  if (height.get(l) < height.get(r)) l += 1;
  else r -= 1;
}
console.log("Max Water Area:", best);`,
  },
  {
    id: 'move-zeroes',
    lcNumber: 283,
    title: 'Move Zeroes',
    difficulty: 'Easy',
    topic: 'Two Pointers',
    kind: 'array',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'Move all 0s to the end of an array in-place while preserving the relative order of non-zero elements.',
    exampleInput: 'nums = [0, 1, 0, 3, 12]',
    exampleOutput: '[1, 3, 12, 0, 0]',
    starterCode: `// LC #283 · Move Zeroes
const nums = new DSArray([0, 1, 0, 3, 12]);
let write = 0;
nums.setPointer("write", write);`,
    solutionCode: `// LC #283 · Move Zeroes
const nums = new DSArray([0, 1, 0, 3, 12]);
let write = 0;

for (let read = 0; read < nums.length(); read++) {
  nums.setPointer("write", write);
  nums.setPointer("read", read);
  if (nums.get(read) !== 0) {
    if (write !== read) {
      nums.swap(write, read);
    }
    nums.markFound(write);
    write += 1;
  }
}
console.log("Result:", nums.toArray());`,
  },

  // =========================================================================
  // 3. SLIDING WINDOW
  // =========================================================================
  {
    id: 'best-time-stock',
    lcNumber: 121,
    title: 'Best Time to Buy & Sell Stock',
    difficulty: 'Easy',
    topic: 'Sliding Window',
    kind: 'array',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'Track a two-pointer buy/sell sliding window over daily prices to find the maximum single-transaction profit.',
    exampleInput: 'prices = [7, 1, 5, 3, 6, 4]',
    exampleOutput: '5 (buy at 1, sell at 6)',
    starterCode: `// LC #121 · Best Time to Buy and Sell Stock
const prices = new DSArray([7, 1, 5, 3, 6, 4]);
let buy = 0;
prices.setPointer("buy", buy);`,
    solutionCode: `// LC #121 · Best Time to Buy and Sell Stock
const prices = new DSArray([7, 1, 5, 3, 6, 4]);
let buy = 0;
let maxProfit = 0;

for (let sell = 1; sell < prices.length(); sell++) {
  prices.setPointer("buy", buy);
  prices.setPointer("sell", sell);
  prices.compare(buy, sell);
  if (prices.get(sell) < prices.get(buy)) {
    buy = sell;
  } else {
    const profit = prices.get(sell) - prices.get(buy);
    if (profit > maxProfit) {
      maxProfit = profit;
      prices.markFound(sell);
    }
  }
}
console.log("Max Profit:", maxProfit);`,
  },
  {
    id: 'longest-substring-no-repeat',
    lcNumber: 3,
    title: 'Longest Substring Without Repeating Chars',
    difficulty: 'Medium',
    topic: 'Sliding Window',
    kind: 'queue',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(k)',
    description:
      'Maintain a sliding window queue and HashMap membership set, evicting from the front whenever a duplicate character enters.',
    exampleInput: 's = "abcabcbb"',
    exampleOutput: '3 ("abc")',
    starterCode: `// LC #3 · Longest Substring Without Repeating Characters
const s = "abcabcbb";
const win = new Queue();
const active = new HashMap(6);
console.log("Input:", s);`,
    solutionCode: `// LC #3 · Longest Substring Without Repeating Characters
const s = "abcabcbb";
const win = new Queue();
const active = new HashMap(6);
let best = 0;

for (let i = 0; i < s.length; i++) {
  const ch = s[i];
  while (active.has(ch)) {
    const removed = win.dequeue();
    active.delete(removed);
  }
  win.enqueue(ch);
  active.set(ch, true);
  if (win.size() > best) {
    best = win.size();
  }
}
console.log("Longest unique window:", best);`,
  },
  {
    id: 'min-size-subarray-sum',
    lcNumber: 209,
    title: 'Minimum Size Subarray Sum',
    difficulty: 'Medium',
    topic: 'Sliding Window',
    kind: 'array',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'Find the minimal length of a contiguous subarray whose sum is >= target by shrinking the left edge whenever the window meets target.',
    exampleInput: 'target = 7, nums = [2, 3, 1, 2, 4, 3]',
    exampleOutput: '2 (subarray [4, 3])',
    starterCode: `// LC #209 · Minimum Size Subarray Sum
const nums = new DSArray([2, 3, 1, 2, 4, 3]);
const target = 7;
let left = 0;
nums.setPointer("L", left);`,
    solutionCode: `// LC #209 · Minimum Size Subarray Sum
const nums = new DSArray([2, 3, 1, 2, 4, 3]);
const target = 7;
let left = 0;
let sum = 0;
let minLen = 9999;

for (let right = 0; right < nums.length(); right++) {
  sum += nums.get(right);
  nums.setPointer("L", left);
  nums.setPointer("R", right);
  nums.highlight(right, "sum=" + sum);

  while (sum >= target) {
    const len = right - left + 1;
    if (len < minLen) {
      minLen = len;
      nums.markFound(right);
    }
    sum -= nums.get(left);
    left += 1;
  }
}
console.log("Min Length:", minLen === 9999 ? 0 : minLen);`,
  },

  // =========================================================================
  // 4. STACK & QUEUE
  // =========================================================================
  {
    id: 'valid-parentheses',
    lcNumber: 20,
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    topic: 'Stack & Queue',
    kind: 'stack',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    description:
      'Determine whether brackets (), [], and {} close in proper LIFO order using a Stack.',
    exampleInput: 's = "{[()]}"',
    exampleOutput: 'true',
    pairedArchitectureId: 'n8n-ai',
    pairedArchitectureTitle: 'n8n AI Automation',
    pairedArchitectureWhy:
      'Expression parsers, template validators, and compiler ASTs verify nested blocks with LIFO stacks.',
    starterCode: `// LC #20 · Valid Parentheses
const expr = "{[()]}";
const stack = new Stack();

for (let i = 0; i < expr.length; i++) {
  const ch = expr[i];
  if (ch === "(" || ch === "[" || ch === "{") {
    stack.push(ch);
  }
}`,
    solutionCode: `// LC #20 · Valid Parentheses
const expr = "{[()]}";
const stack = new Stack();
const pairs = { ")": "(", "]": "[", "}": "{" };
let valid = true;

for (let i = 0; i < expr.length; i++) {
  const ch = expr[i];
  if (ch === "(" || ch === "[" || ch === "{") {
    stack.push(ch);
  } else {
    if (stack.isEmpty() || stack.peek() !== pairs[ch]) {
      valid = false;
      break;
    }
    stack.pop();
  }
}
console.log("Valid:", valid && stack.isEmpty());`,
  },
  {
    id: 'min-stack',
    lcNumber: 155,
    title: 'Min Stack',
    difficulty: 'Medium',
    topic: 'Stack & Queue',
    kind: 'stack',
    timeComplexity: 'O(1) ops',
    spaceComplexity: 'O(n)',
    description:
      'Design a stack supporting push, pop, top, and retrieving the minimum element in constant O(1) time using an auxiliary min-tracking stack.',
    exampleInput: 'push(-2), push(0), push(-3), getMin(), pop(), getMin()',
    exampleOutput: '-3, then -2 after pop',
    starterCode: `// LC #155 · Min Stack
const values = new Stack();
const mins = new Stack();

values.push(-2);
mins.push(-2);`,
    solutionCode: `// LC #155 · Min Stack (Dual Stacks)
const values = new Stack();
const mins = new Stack();

function pushVal(x) {
  values.push(x);
  const curMin = mins.isEmpty() || x <= mins.peek() ? x : mins.peek();
  mins.push(curMin);
}

function popVal() {
  values.pop();
  mins.pop();
}

pushVal(-2);
pushVal(0);
pushVal(-3);
console.log("Current Min:", mins.peek());
popVal();
console.log("Min after pop:", mins.peek());`,
  },
  {
    id: 'eval-rpn',
    lcNumber: 150,
    title: 'Evaluate Reverse Polish Notation',
    difficulty: 'Medium',
    topic: 'Stack & Queue',
    kind: 'stack',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    description:
      'Evaluate an arithmetic expression in Reverse Polish Notation using an operand Stack.',
    exampleInput: 'tokens = ["2", "1", "+", "3", "*"]',
    exampleOutput: '9 ((2 + 1) * 3)',
    starterCode: `// LC #150 · Evaluate Reverse Polish Notation
const tokens = ["2", "1", "+", "3", "*"];
const stack = new Stack();

for (const tok of tokens) {
  stack.push(tok);
}`,
    solutionCode: `// LC #150 · Evaluate Reverse Polish Notation
const tokens = ["2", "1", "+", "3", "*"];
const stack = new Stack();

for (const tok of tokens) {
  if (tok === "+" || tok === "-" || tok === "*" || tok === "/") {
    const b = Number(stack.pop());
    const a = Number(stack.pop());
    if (tok === "+") stack.push(a + b);
    else if (tok === "-") stack.push(a - b);
    else if (tok === "*") stack.push(a * b);
    else stack.push(Math.floor(a / b));
  } else {
    stack.push(Number(tok));
  }
}
console.log("Result:", stack.peek());`,
  },
  {
    id: 'daily-temperatures',
    lcNumber: 739,
    title: 'Daily Temperatures (Monotonic Stack)',
    difficulty: 'Medium',
    topic: 'Stack & Queue',
    kind: 'array',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    description:
      'Return how many days you would wait after each day to see a warmer temperature using a monotonic decreasing Stack of indices.',
    exampleInput: 'temps = [73, 74, 75, 71, 69, 72, 76, 73]',
    exampleOutput: '[1, 1, 4, 2, 1, 1, 0, 0]',
    starterCode: `// LC #739 · Daily Temperatures
const temps = new DSArray([73, 74, 75, 71, 69, 72, 76, 73]);
const stack = new Stack();
console.log("Temps count:", temps.length());`,
    solutionCode: `// LC #739 · Daily Temperatures (Monotonic Stack)
const temps = new DSArray([73, 74, 75, 71, 69, 72, 76, 73]);
const ans = new DSArray([0, 0, 0, 0, 0, 0, 0, 0]);
const idxStack = new Stack();

for (let i = 0; i < temps.length(); i++) {
  while (!idxStack.isEmpty() && temps.get(i) > temps.get(idxStack.peek())) {
    const prev = idxStack.pop();
    ans.set(prev, i - prev);
    ans.markFound(prev);
  }
  idxStack.push(i);
}
console.log("Wait days:", ans.toArray());`,
  },
  {
    id: 'sliding-window-limiter',
    lcNumber: 933,
    title: 'Number of Recent Calls (Rate Limiter)',
    difficulty: 'Medium',
    topic: 'Stack & Queue',
    kind: 'queue',
    timeComplexity: 'O(1) amortized',
    spaceComplexity: 'O(k)',
    description:
      'Track recent API timestamps inside a FIFO Queue, evicting calls older than the rolling window before enforcing request limits.',
    exampleInput: 'window = 1000ms, limit = 3, pings = [100, 350, 700, 900, 1250]',
    exampleOutput: 't=900 blocked (429); t=1250 allowed after evicting t=100',
    pairedArchitectureId: 'rate-limiter',
    pairedArchitectureTitle: 'API Rate Limiter & Gateway',
    pairedArchitectureWhy:
      'Production API Gateways run sliding-window FIFO queues in Redis to shed abusive bursts cleanly.',
    starterCode: `// LC #933 · Number of Recent Calls / Sliding Window Limiter
const windowMs = 1000;
const q = new Queue();

q.enqueue(100);
q.enqueue(350);
console.log("Active window:", q.size());`,
    solutionCode: `// LC #933 · Sliding Window Queue Rate Limiter
const windowMs = 1000;
const limit = 3;
const q = new Queue();

for (const t of [100, 350, 700, 900, 1250, 1400]) {
  while (!q.isEmpty() && t - q.peek() >= windowMs) {
    q.dequeue();
  }
  if (q.size() < limit) {
    q.enqueue(t);
    console.log("200 Allowed at t=" + t + " (count=" + q.size() + ")");
  } else {
    console.log("429 Shed at t=" + t);
  }
}`,
  },

  // =========================================================================
  // 5. BINARY SEARCH
  // =========================================================================
  {
    id: 'binary-search',
    lcNumber: 704,
    title: 'Binary Search',
    difficulty: 'Easy',
    topic: 'Binary Search',
    kind: 'array',
    timeComplexity: 'O(log n)',
    spaceComplexity: 'O(1)',
    description:
      'Search a sorted array for target in O(log n) steps by halving the [low, high] interval around mid.',
    exampleInput: 'nums = [4, 11, 18, 25, 33, 42, 57, 68], target = 42',
    exampleOutput: '5',
    pairedArchitectureId: 'fintech-ledger',
    pairedArchitectureTitle: 'FinTech Payment Ledger',
    pairedArchitectureWhy:
      'Database B-Tree page probes and sorted ledger timestamp scans rely on binary search.',
    starterCode: `// LC #704 · Binary Search
const nums = new DSArray([4, 11, 18, 25, 33, 42, 57, 68]);
const target = 42;
let low = 0;
let high = nums.length() - 1;
nums.setPointer("L", low);
nums.setPointer("R", high);`,
    solutionCode: `// LC #704 · Binary Search
const nums = new DSArray([4, 11, 18, 25, 33, 42, 57, 68]);
const target = 42;
let low = 0;
let high = nums.length() - 1;

while (low <= high) {
  const mid = Math.floor((low + high) / 2);
  nums.setPointer("L", low);
  nums.setPointer("mid", mid);
  nums.setPointer("R", high);
  nums.highlight(mid, "Check mid=" + nums.get(mid));

  if (nums.get(mid) === target) {
    nums.markFound(mid);
    console.log("Found target at index:", mid);
    break;
  }
  if (nums.get(mid) < target) low = mid + 1;
  else high = mid - 1;
}`,
  },
  {
    id: 'search-rotated-array',
    lcNumber: 33,
    title: 'Search in Rotated Sorted Array',
    difficulty: 'Medium',
    topic: 'Binary Search',
    kind: 'array',
    timeComplexity: 'O(log n)',
    spaceComplexity: 'O(1)',
    description:
      'Search target in a rotated sorted array in O(log n) by determining which half of [low, high] remains strictly sorted.',
    exampleInput: 'nums = [4, 5, 6, 7, 0, 1, 2], target = 0',
    exampleOutput: '4',
    starterCode: `// LC #33 · Search in Rotated Sorted Array
const nums = new DSArray([4, 5, 6, 7, 0, 1, 2]);
const target = 0;
nums.setPointer("L", 0);
nums.setPointer("R", nums.length() - 1);`,
    solutionCode: `// LC #33 · Search in Rotated Sorted Array
const nums = new DSArray([4, 5, 6, 7, 0, 1, 2]);
const target = 0;
let l = 0;
let r = nums.length() - 1;

while (l <= r) {
  const mid = Math.floor((l + r) / 2);
  nums.setPointer("L", l);
  nums.setPointer("mid", mid);
  nums.setPointer("R", r);
  nums.highlight(mid, "Probe " + nums.get(mid));

  if (nums.get(mid) === target) {
    nums.markFound(mid);
    console.log("Found 0 at index:", mid);
    break;
  }
  if (nums.get(l) <= nums.get(mid)) {
    if (target >= nums.get(l) && target < nums.get(mid)) r = mid - 1;
    else l = mid + 1;
  } else {
    if (target > nums.get(mid) && target <= nums.get(r)) l = mid + 1;
    else r = mid - 1;
  }
}`,
  },
  {
    id: 'find-min-rotated-array',
    lcNumber: 153,
    title: 'Find Minimum in Rotated Sorted Array',
    difficulty: 'Medium',
    topic: 'Binary Search',
    kind: 'array',
    timeComplexity: 'O(log n)',
    spaceComplexity: 'O(1)',
    description:
      'Find the pivot minimum element of a rotated sorted array in O(log n) without duplicates.',
    exampleInput: 'nums = [3, 4, 5, 1, 2]',
    exampleOutput: '1 (index 3)',
    starterCode: `// LC #153 · Find Minimum in Rotated Sorted Array
const nums = new DSArray([3, 4, 5, 1, 2]);
let l = 0;
let r = nums.length() - 1;
nums.setPointer("L", l);
nums.setPointer("R", r);`,
    solutionCode: `// LC #153 · Find Minimum in Rotated Sorted Array
const nums = new DSArray([3, 4, 5, 1, 2]);
let l = 0;
let r = nums.length() - 1;

while (l < r) {
  const mid = Math.floor((l + r) / 2);
  nums.setPointer("L", l);
  nums.setPointer("mid", mid);
  nums.setPointer("R", r);
  nums.compare(mid, r);
  if (nums.get(mid) > nums.get(r)) {
    l = mid + 1;
  } else {
    r = mid;
  }
}
nums.markFound(l);
console.log("Minimum:", nums.get(l), "at index", l);`,
  },

  // =========================================================================
  // 6. LINKED LIST & CACHE DESIGN
  // =========================================================================
  {
    id: 'reverse-linked-list',
    lcNumber: 206,
    title: 'Reverse Linked List',
    difficulty: 'Easy',
    topic: 'Linked List',
    kind: 'linked_list',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'Reverse a singly linked list and observe head/tail pointer re-wiring across every node.',
    exampleInput: 'head = [1, 2, 3, 4, 5]',
    exampleOutput: '[5, 4, 3, 2, 1]',
    pairedArchitectureId: 'collab-workspace',
    pairedArchitectureTitle: 'Collaborative Canvas',
    pairedArchitectureWhy:
      'Ordered edit histories and undo stacks chain incremental document mutations as linked lists.',
    starterCode: `// LC #206 · Reverse Linked List
const list = new LinkedList([1, 2, 3, 4, 5]);
console.log("Original:", list.toArray());`,
    solutionCode: `// LC #206 · Reverse Linked List
const list = new LinkedList([1, 2, 3, 4, 5]);
list.highlightValue(1);
list.reverse();
console.log("Reversed:", list.toArray());`,
  },
  {
    id: 'merge-two-sorted-lists',
    lcNumber: 21,
    title: 'Merge Two Sorted Lists',
    difficulty: 'Easy',
    topic: 'Linked List',
    kind: 'linked_list',
    timeComplexity: 'O(n + m)',
    spaceComplexity: 'O(n + m)',
    description:
      'Merge two sorted linked lists into a single ordered list by comparing head elements iteratively.',
    exampleInput: 'l1 = [1, 2, 4], l2 = [1, 3, 4]',
    exampleOutput: '[1, 1, 2, 3, 4, 4]',
    starterCode: `// LC #21 · Merge Two Sorted Lists
const l1 = new LinkedList([1, 2, 4]);
const l2 = new LinkedList([1, 3, 4]);
const merged = new LinkedList();`,
    solutionCode: `// LC #21 · Merge Two Sorted Lists
const l1 = new LinkedList([1, 2, 4]);
const l2 = new LinkedList([1, 3, 4]);
const merged = new LinkedList();

let i = 0;
let j = 0;
while (i < l1.size() && j < l2.size()) {
  if (l1.get(i) <= l2.get(j)) {
    merged.append(l1.get(i++));
  } else {
    merged.append(l2.get(j++));
  }
}
while (i < l1.size()) merged.append(l1.get(i++));
while (j < l2.size()) merged.append(l2.get(j++));
console.log("Merged:", merged.toArray());`,
  },
  {
    id: 'remove-nth-from-end',
    lcNumber: 19,
    title: 'Remove Nth Node From End of List',
    difficulty: 'Medium',
    topic: 'Linked List',
    kind: 'linked_list',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    description:
      'Locate and remove the nth node from the end of a linked list in one logical pass.',
    exampleInput: 'head = [10, 20, 30, 40, 50], n = 2',
    exampleOutput: '[10, 20, 30, 50]',
    starterCode: `// LC #19 · Remove Nth Node From End
const list = new LinkedList([10, 20, 30, 40, 50]);
const n = 2;
console.log("Size:", list.size());`,
    solutionCode: `// LC #19 · Remove Nth Node From End
const list = new LinkedList([10, 20, 30, 40, 50]);
const n = 2;
const targetIdx = list.size() - n;
const targetVal = list.get(targetIdx);
list.highlightValue(targetVal);
list.deleteValue(targetVal);
console.log("After removal:", list.toArray());`,
  },
  {
    id: 'lru-cache',
    lcNumber: 146,
    title: 'LRU Cache',
    difficulty: 'Medium',
    topic: 'Linked List',
    kind: 'hash_map',
    timeComplexity: 'O(1) get / put',
    spaceComplexity: 'O(capacity)',
    description:
      'Design a Least Recently Used cache with O(1) get and put by pairing a HashMap index with a recency Linked List.',
    exampleInput: 'capacity = 3; put(feed, user, cart), get(feed), put(prefs)',
    exampleOutput: 'Evicts "user", preserves ["prefs", "feed", "cart"]',
    pairedArchitectureId: 'news-feed',
    pairedArchitectureTitle: 'Social News Feed',
    pairedArchitectureWhy:
      'Redis cluster caches retain hot home timelines in RAM via O(1) LRU eviction policies.',
    starterCode: `// LC #146 · LRU Cache (HashMap + Linked List)
const capacity = 3;
const cache = new HashMap(5);
const order = new LinkedList();

cache.set("feed", 101);
order.prepend("feed");`,
    solutionCode: `// LC #146 · LRU Cache (HashMap + Linked List)
const capacity = 3;
const cache = new HashMap(5);
const recency = new LinkedList();

function put(key, val) {
  if (cache.has(key)) {
    recency.deleteValue(key);
    recency.prepend(key);
    cache.set(key, val);
    return;
  }
  if (cache.size() >= capacity) {
    const oldest = recency.removeTail();
    if (oldest !== null) cache.delete(oldest);
  }
  cache.set(key, val);
  recency.prepend(key);
}

function get(key) {
  if (!cache.has(key)) return -1;
  const v = cache.get(key);
  recency.deleteValue(key);
  recency.prepend(key);
  return v;
}

put("feed", 101);
put("user", 202);
put("cart", 303);
console.log("Hit feed:", get("feed"));
put("prefs", 404);
console.log("Active entries:", cache.size());`,
  },

  // =========================================================================
  // 7. TREES
  // =========================================================================
  {
    id: 'invert-binary-tree',
    lcNumber: 226,
    title: 'Invert Binary Tree',
    difficulty: 'Easy',
    topic: 'Trees',
    kind: 'binary_tree',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(h)',
    description:
      'Mirror a binary tree recursively by swapping every node’s left and right subtree pointers.',
    exampleInput: 'root = [4, 2, 7, 1, 3, 6, 9]',
    exampleOutput: '[4, 7, 2, 9, 6, 3, 1]',
    starterCode: `// LC #226 · Invert Binary Tree
const tree = new BinaryTree();
tree.buildFromArray([4, 2, 7, 1, 3, 6, 9]);`,
    solutionCode: `// LC #226 · Invert Binary Tree
const tree = new BinaryTree();
tree.buildFromArray([4, 2, 7, 1, 3, 6, 9]);
tree.invert();
console.log("Tree inverted");`,
  },
  {
    id: 'max-depth-binary-tree',
    lcNumber: 104,
    title: 'Maximum Depth of Binary Tree',
    difficulty: 'Easy',
    topic: 'Trees',
    kind: 'binary_tree',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(h)',
    description:
      'Compute the number of nodes along the longest path from root down to the farthest leaf node.',
    exampleInput: 'root = [3, 9, 20, null, null, 15, 7]',
    exampleOutput: '3',
    starterCode: `// LC #104 · Maximum Depth of Binary Tree
const tree = new BinaryTree();
tree.buildFromArray([3, 9, 20, null, null, 15, 7]);`,
    solutionCode: `// LC #104 · Maximum Depth of Binary Tree
const tree = new BinaryTree();
tree.buildFromArray([3, 9, 20, null, null, 15, 7]);
const depth = tree.maxDepth();
console.log("Max Depth:", depth);`,
  },
  {
    id: 'level-order-traversal',
    lcNumber: 102,
    title: 'Binary Tree Level Order Traversal',
    difficulty: 'Medium',
    topic: 'Trees',
    kind: 'binary_tree',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    description:
      'Traverse a binary tree breadth-first level by level from top to bottom.',
    exampleInput: 'root = [3, 9, 20, null, null, 15, 7]',
    exampleOutput: '[[3], [9, 20], [15, 7]]',
    starterCode: `// LC #102 · Binary Tree Level Order Traversal
const tree = new BinaryTree();
tree.buildFromArray([3, 9, 20, null, null, 15, 7]);`,
    solutionCode: `// LC #102 · Binary Tree Level Order Traversal
const tree = new BinaryTree();
tree.buildFromArray([3, 9, 20, null, null, 15, 7]);
const levels = tree.bfsLevels();
console.log("Levels:", levels);`,
  },
  {
    id: 'kth-smallest-bst',
    lcNumber: 230,
    title: 'Kth Smallest Element in a BST',
    difficulty: 'Medium',
    topic: 'Trees',
    kind: 'binary_tree',
    timeComplexity: 'O(h + k)',
    spaceComplexity: 'O(h)',
    description:
      'Find the kth smallest key inside a Binary Search Tree by taking the sorted In-Order traversal.',
    exampleInput: 'values = [5, 3, 6, 2, 4, 1], k = 3',
    exampleOutput: '3',
    starterCode: `// LC #230 · Kth Smallest Element in a BST
const bst = new BinaryTree();
for (const v of [5, 3, 6, 2, 4, 1]) bst.insert(v);`,
    solutionCode: `// LC #230 · Kth Smallest Element in a BST
const bst = new BinaryTree();
for (const v of [5, 3, 6, 2, 4, 1]) {
  bst.insert(v);
}
const ans = bst.kthSmallest(3);
console.log("3rd smallest:", ans);`,
  },
  {
    id: 'bst-operations',
    lcNumber: 450,
    title: 'Search & Delete Node in a BST',
    difficulty: 'Medium',
    topic: 'Trees',
    kind: 'binary_tree',
    timeComplexity: 'O(h)',
    spaceComplexity: 'O(h)',
    description:
      'Build a Binary Search Tree, search target values, verify In-Order sorting, and delete internal nodes via in-order successor replacement.',
    exampleInput: 'values = [50, 30, 70, 20, 40, 60, 80, 35]; delete(30)',
    exampleOutput: 'Node 30 replaced cleanly by successor 35',
    pairedArchitectureId: 'rag-saas',
    pairedArchitectureTitle: 'Enterprise RAG Copilot',
    pairedArchitectureWhy:
      'Balanced tree indexes power SQL metadata filtering and vector search partitions.',
    starterCode: `// LC #450 / #700 · Search & Delete Node in BST
const bst = new BinaryTree();
for (const v of [50, 30, 70, 20, 40]) bst.insert(v);`,
    solutionCode: `// LC #450 / #700 · Search & Delete Node in BST
const bst = new BinaryTree();
for (const v of [50, 30, 70, 20, 40, 60, 80, 35]) {
  bst.insert(v);
}
bst.search(40);
bst.inOrder();
bst.delete(30);
console.log("BST updated cleanly");`,
  },

  // =========================================================================
  // 8. GRAPHS
  // =========================================================================
  {
    id: 'bfs-service-routing',
    lcNumber: 1971,
    title: 'Find if Path Exists in Graph (BFS)',
    difficulty: 'Easy',
    topic: 'Graphs',
    kind: 'graph',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V)',
    description:
      'Traverse a directed microservice dependency graph via Breadth-First Search to discover reachable clusters level by level.',
    exampleInput: 'edges: Edge -> Auth -> Ledger -> Postgres, Edge -> Catalog -> Cache',
    exampleOutput: 'BFS reachability order from Edge Gateway',
    pairedArchitectureId: 'aws-k8s',
    pairedArchitectureTitle: 'AWS + Kubernetes',
    pairedArchitectureWhy:
      'Service meshes & VPC routing evaluate service reachability using graph traversals.',
    starterCode: `// LC #1971 · Find Path in Graph (BFS)
const mesh = new Graph(true);
mesh.addEdge("Edge", "Auth", 2);
mesh.addEdge("Edge", "Catalog", 3);`,
    solutionCode: `// LC #1971 · Microservice Reachability via BFS
const mesh = new Graph(true);
mesh.addEdge("Edge", "Auth", 2);
mesh.addEdge("Edge", "Catalog", 3);
mesh.addEdge("Auth", "Ledger", 5);
mesh.addEdge("Catalog", "Cache", 1);
mesh.addEdge("Catalog", "Orders", 4);
mesh.addEdge("Orders", "Postgres", 6);
mesh.addEdge("Ledger", "Postgres", 2);

const order = mesh.bfs("Edge");
console.log("Reachable order:", order);`,
  },
  {
    id: 'course-schedule-cycle',
    lcNumber: 207,
    title: 'Course Schedule (Cycle Detection)',
    difficulty: 'Medium',
    topic: 'Graphs',
    kind: 'graph',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V + E)',
    description:
      'Detect whether a directed prerequisite DAG contains a circular dependency cycle using 3-color DFS.',
    exampleInput: 'edges: CS101 -> CS102 -> CS201 -> CS101 (cycle)',
    exampleOutput: 'Cycle detected: cannot finish all courses',
    starterCode: `// LC #207 · Course Schedule (Cycle Detection)
const deps = new Graph(true);
deps.addEdge("CS101", "CS102");
deps.addEdge("CS102", "CS201");`,
    solutionCode: `// LC #207 · Course Schedule (Cycle Detection)
const deps = new Graph(true);
deps.addEdge("CS101", "CS102");
deps.addEdge("CS102", "CS201");
deps.addEdge("CS201", "CS301");
deps.addEdge("CS201", "CS101");

const cyclic = deps.hasCycle();
console.log("Can finish all courses:", !cyclic);`,
  },
  {
    id: 'dfs-clone-graph',
    lcNumber: 133,
    title: 'Graph Traversal & Clone (DFS)',
    difficulty: 'Medium',
    topic: 'Graphs',
    kind: 'graph',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V)',
    description:
      'Explore all connected vertices of an undirected graph using Depth-First Search while recording visited mappings.',
    exampleInput: 'Undirected edges: N1-N2, N2-N3, N3-N4, N4-N1',
    exampleOutput: 'DFS traversal visiting N1 -> N2 -> N3 -> N4',
    starterCode: `// LC #133 · Clone / Traverse Graph (DFS)
const g = new Graph(false);
g.addEdge("N1", "N2");
g.addEdge("N2", "N3");`,
    solutionCode: `// LC #133 · Graph DFS Traversal
const g = new Graph(false);
g.addEdge("N1", "N2");
g.addEdge("N2", "N3");
g.addEdge("N3", "N4");
g.addEdge("N4", "N1");

const visited = g.dfs("N1");
console.log("Cloned / Visited nodes:", visited);`,
  },
  {
    id: 'network-delay-graph',
    lcNumber: 743,
    title: 'Network Delay Routing (Weighted Graph)',
    difficulty: 'Medium',
    topic: 'Graphs',
    kind: 'graph',
    timeComplexity: 'O(E log V)',
    spaceComplexity: 'O(V + E)',
    description:
      'Simulate packet propagation across weighted network hops from source router R1 to downstream nodes.',
    exampleInput: 'R1->R2 (4ms), R1->R3 (2ms), R3->R4 (3ms), R2->R4 (1ms)',
    exampleOutput: 'BFS/weighted hop propagation across R1..R5',
    starterCode: `// LC #743 · Network Delay Time
const net = new Graph(true);
net.addEdge("R1", "R2", 4);
net.addEdge("R1", "R3", 2);`,
    solutionCode: `// LC #743 · Network Delay Propagation
const net = new Graph(true);
net.addEdge("R1", "R2", 4);
net.addEdge("R1", "R3", 2);
net.addEdge("R3", "R4", 3);
net.addEdge("R2", "R4", 1);
net.addEdge("R4", "R5", 5);

const reached = net.bfs("R1");
console.log("Propagated hops:", reached);`,
  },
]

export const DS_PRESETS: DSPreset[] = DS_PROBLEMS.map((p) => ({
  id: p.kind,
  label: `LC #${p.lcNumber} · ${p.title}`,
  shortLabel: p.topic,
  description: p.description,
  code: p.solutionCode,
}))
