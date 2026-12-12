// PreToolUse hook (Bash): blocks dangerous shell commands.
// Reads the hook payload from stdin and answers with a "deny" decision when needed.
import { execFileSync } from "node:child_process";

interface HookInput {
  tool_input?: { command?: string };
  cwd?: string;
}

const PROTECTED_BRANCHES = new Set(["main", "master"]);

const input = JSON.parse(await readStdin()) as HookInput;
const command = input.tool_input?.command ?? "";
const reason = check(command, input.cwd ?? process.cwd());

if (reason) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: `Заблокировано хуком guard-bash: ${reason}`,
      },
    }),
  );
}

function check(cmd: string, cwd: string): string | undefined {
  // Split into simple commands on ;, &&, ||, |, newlines and $( / backticks.
  for (const segment of cmd.split(/;|&&|\|\||\||\n|\$\(|`/)) {
    const words = segment.trim().split(/\s+/).filter(Boolean);
    // Skip env assignments and wrappers like `sudo`, `command`, `env`.
    while (
      words[0] &&
      (/^\w+=/.test(words[0]) || ["sudo", "command", "env", "exec"].includes(words[0]))
    ) {
      words.shift();
    }
    const [bin, ...args] = words;
    if (!bin) continue;

    if (bin === "rm" || bin.endsWith("/rm")) {
      const flags = args.filter((a) => a.startsWith("-"));
      const short = flags.filter((f) => !f.startsWith("--")).join("");
      const recursive = /[rR]/.test(short) || flags.includes("--recursive");
      const force = short.includes("f") || flags.includes("--force");
      if (recursive && force) return "`rm -rf` запрещён — удаляй файлы точечно.";
    }

    if (bin === "git") {
      const pushIdx = args.indexOf("push");
      if (pushIdx === -1) continue;
      const pushArgs = args.slice(pushIdx + 1);

      if (
        pushArgs.some(
          (a) =>
            a === "-f" || a.startsWith("--force") || (/^-[a-zA-Z]+$/.test(a) && a.includes("f")),
        ) ||
        pushArgs.some((a) => !a.startsWith("-") && a.startsWith("+"))
      ) {
        return "force push запрещён.";
      }

      const positional = pushArgs.filter((a) => !a.startsWith("-"));
      const refspecs = positional.slice(1); // first positional is the remote
      for (const ref of refspecs) {
        const target = (ref.includes(":") ? ref.split(":").pop() : ref) ?? "";
        const branch = target.replace(/^refs\/heads\//, "");
        if (PROTECTED_BRANCHES.has(branch))
          return `push в \`${branch}\` запрещён — используй feature-ветку и PR.`;
      }
      // `git push` / `git push origin` without refspec pushes the current branch.
      if (refspecs.length === 0) {
        const current = currentBranch(cwd);
        if (current && PROTECTED_BRANCHES.has(current)) {
          return `текущая ветка \`${current}\` — push в неё запрещён.`;
        }
      }
    }
  }
  return undefined;
}

function currentBranch(cwd: string): string | undefined {
  try {
    return execFileSync("git", ["symbolic-ref", "--short", "HEAD"], {
      cwd,
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    return undefined;
  }
}

async function readStdin(): Promise<string> {
  let data = "";
  for await (const chunk of process.stdin) data += String(chunk);
  return data || "{}";
}
