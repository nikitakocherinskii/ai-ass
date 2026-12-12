// PostToolUse hook (Edit|Write): formats the edited file with Prettier,
// then lints it with ESLint and type-checks the project. Problems are fed back to Claude.
import { spawnSync } from "node:child_process";
import path from "node:path";

interface HookInput {
  tool_input?: { file_path?: string };
  tool_response?: { filePath?: string };
}

const projectDir = process.env["CLAUDE_PROJECT_DIR"] ?? process.cwd();
const input = JSON.parse(await readStdin()) as HookInput;
const file = input.tool_response?.filePath ?? input.tool_input?.file_path;

if (
  file &&
  path.resolve(file).startsWith(projectDir + path.sep) &&
  !file.includes("node_modules")
) {
  const bin = (name: string) => path.join(projectDir, "node_modules", ".bin", name);
  const run = (cmd: string, args: string[]) =>
    spawnSync(cmd, args, { cwd: projectDir, encoding: "utf8" });

  // 1. Format (respects .prettierignore, skips unknown file types).
  run(bin("prettier"), ["--write", "--ignore-unknown", "--log-level", "warn", file]);

  // 2. Lint + type-check only for TS/JS sources.
  const problems: string[] = [];
  if (/\.(ts|js)$/.test(file)) {
    const lint = run(bin("eslint"), ["--no-warn-ignored", file]);
    if (lint.status !== 0) problems.push(`ESLint:\n${lint.stdout}${lint.stderr}`.trim());

    const tsc = run(bin("tsc"), ["--pretty", "false"]);
    if (tsc.status !== 0) problems.push(`tsc:\n${tsc.stdout}${tsc.stderr}`.trim());
  }

  if (problems.length > 0) {
    console.log(
      JSON.stringify({
        decision: "block",
        reason: `Проверки после правки ${path.relative(projectDir, file)} не прошли:\n\n${problems.join("\n\n")}`,
      }),
    );
  }
}

async function readStdin(): Promise<string> {
  let data = "";
  for await (const chunk of process.stdin) data += String(chunk);
  return data || "{}";
}
