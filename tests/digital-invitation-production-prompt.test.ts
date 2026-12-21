import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

test("invitation preparation supplies the versioned production prompt without replacing a draft", async () => {
  const root = process.cwd();
  const workspace = await mkdtemp(path.join(tmpdir(), "shineqr-invitation-prompt-"));
  try {
    const inventory = path.join(workspace, "inventory");
    const collection = path.join(inventory, "eko-polen");
    await mkdir(collection, { recursive: true });
    await writeFile(path.join(collection, "inventory.json"), JSON.stringify({
      candidate_products: { "40303": ["Product Images/40303.jpg"] },
    }));

    const prepare = (...options: string[]) => execFileSync(process.execPath, [
      path.join(root, "node_modules/tsx/dist/cli.mjs"),
      "--tsconfig", path.join(root, "tsconfig.json"),
      path.join(root, "scripts/prepare-digital-invitation-drafts.ts"),
      "--inventory", inventory, "--collection", "eko-polen", "--code", "40303",
      ...options,
    ], { cwd: workspace, encoding: "utf8" });

    const prompt = (await readFile(path.join(root, "prompts/digital-invitation/production-v1.md"), "utf8"))
      .replace(/^\uFEFF/, "");
    const outputPath = path.join(workspace, ".physical-invitation-work/digital-drafts");
    const draftPath = path.join(outputPath, "eko-polen-40303.json");
    const printed = prepare("--print-prompt");
    assert.ok(printed.startsWith(prompt));
    assert.match(printed, /Product Images\/40303\.jpg/);
    await assert.rejects(stat(outputPath), { code: "ENOENT" });

    assert.equal(JSON.parse(prepare()).status, "created");
    const original = await readFile(draftPath, "utf8");
    const draft = JSON.parse(original);
    assert.equal(draft.status, "draft");
    assert.equal(draft.manifest, null);
    assert.deepEqual(draft.productionPrompt, { version: "production-v1", text: prompt });
    assert.equal(JSON.parse(prepare()).status, "skipped");
    assert.equal(await readFile(draftPath, "utf8"), original);
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
});
