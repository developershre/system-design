import type {
  LeetCodeProblemMetadata,
  LeetCodeProblemStatement,
} from "@/features/dsa/types";

const statementUrls = import.meta.glob<string>("./problems/*.json", {
  eager: true,
  query: "?url&no-inline",
  import: "default",
});

function isLeetCodeProblemStatement(
  value: unknown,
): value is LeetCodeProblemStatement {
  if (typeof value !== "object" || value === null) return false;
  const statement = value as Record<string, unknown>;
  return (
    typeof statement.title === "string" &&
    typeof statement.problem_id === "string" &&
    typeof statement.frontend_id === "string" &&
    typeof statement.problem_slug === "string" &&
    typeof statement.description === "string" &&
    Array.isArray(statement.topics) &&
    Array.isArray(statement.examples) &&
    Array.isArray(statement.constraints)
  );
}

export async function loadLeetCodeProblem(
  problem: LeetCodeProblemMetadata,
): Promise<LeetCodeProblemStatement> {
  const filename = `${String(problem.frontendId).padStart(4, "0")}-${problem.slug}.json`;
  const url = statementUrls[`./problems/${filename}`];
  if (!url) {
    throw new Error(`No local statement file exists for LeetCode #${problem.frontendId}.`);
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `Could not load LeetCode #${problem.frontendId}: ${response.status} ${response.statusText}`,
    );
  }

  const data: unknown = await response.json();
  if (!isLeetCodeProblemStatement(data)) {
    throw new Error(`The local statement for LeetCode #${problem.frontendId} is invalid.`);
  }
  return data;
}
