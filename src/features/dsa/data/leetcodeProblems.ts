import records from "./leetcodeProblems.json";
import type {
  DataStructureKind,
  DifficultyLevel,
  DSProblem,
  LeetCodeProblemMetadata,
  ProblemTopic,
} from "@/features/dsa/types";

function isDifficultyLevel(value: string): value is DifficultyLevel {
  return value === "Easy" || value === "Medium" || value === "Hard";
}

function topicCategoryForProblem(topics: string[]): ProblemTopic {
  const normalized = topics.map((topic) => topic.toLowerCase());
  if (normalized.some((topic) => topic.includes("two pointers"))) return "Two Pointers";
  if (normalized.some((topic) => topic.includes("sliding window"))) return "Sliding Window";
  if (normalized.some((topic) => topic.includes("stack") || topic.includes("queue"))) return "Stack & Queue";
  if (normalized.some((topic) => topic.includes("binary search"))) return "Binary Search";
  if (normalized.some((topic) => topic.includes("linked list"))) return "Linked List";
  if (normalized.some((topic) => topic.includes("tree"))) return "Trees";
  if (normalized.some((topic) => topic.includes("graph"))) return "Graphs";
  return "Arrays & Hashing";
}

function dataStructureKindForProblem(topics: string[]): DataStructureKind {
  const normalized = topics.map((topic) => topic.toLowerCase());
  if (normalized.some((topic) => topic.includes("linked list"))) return "linked_list";
  if (normalized.some((topic) => topic.includes("stack"))) return "stack";
  if (normalized.some((topic) => topic.includes("queue"))) return "queue";
  if (normalized.some((topic) => topic.includes("tree"))) return "binary_tree";
  if (normalized.some((topic) => topic.includes("graph"))) return "graph";
  if (normalized.some((topic) => topic.includes("hash table") || topic.includes("hash map"))) {
    return "hash_map";
  }
  return "array";
}

export const LEETCODE_PROBLEMS: DSProblem[] = (records as LeetCodeProblemMetadata[]).map(
  (record) => {
    if (!isDifficultyLevel(record.difficulty)) {
      throw new Error(
        `Invalid difficulty "${record.difficulty}" for LC #${record.frontendId}.`,
      );
    }

    const starterCode = `function solve(values) {
  const trace = new DSArray(values);

  for (let i = 0; i < trace.length(); i++) {
    trace.highlight(i, "Inspect element");
  }

  return trace.toArray();
}`;

    return {
      id: `leetcode-${record.slug}`,
      lcNumber: record.frontendId,
      slug: record.slug,
      title: record.title,
      difficulty: record.difficulty,
      topic: topicCategoryForProblem(record.topics),
      kind: dataStructureKindForProblem(record.topics),
      timeComplexity: "Not graded",
      spaceComplexity: "Not graded",
      description: "Open the Code Lab to load the full problem statement and examples.",
      exampleInput: "Enter function arguments as a JSON array.",
      exampleOutput: "The Code Lab displays the function return value and execution trace.",
      starterCode,
      solutionCode: starterCode,
      functionName: "solve",
      topics: record.topics,
      externalUrl: record.url,
      metadataOnly: true,
      statementAvailable: true,
      solutionAvailable: false,
    };
  },
);
