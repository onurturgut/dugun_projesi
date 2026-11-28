import { execFileSync } from "node:child_process";
import { evaluateReleaseGate } from "../src/lib/release-gates.ts";

const currentCommit = execFileSync("git", ["rev-parse", "HEAD"], {
  cwd: process.cwd(),
  encoding: "utf8",
}).trim();
const result = evaluateReleaseGate({ env: process.env, currentCommit });
console.log(JSON.stringify(result, null, 2));
if (result.status !== "ready") process.exitCode = 2;
