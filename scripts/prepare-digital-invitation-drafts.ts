import { mkdir, readFile, writeFile, link, unlink, stat } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { parseArgs } from "node:util";
import { physicalCollections, type PhysicalCollection } from "../src/lib/physical-catalog";
import { invitationThemeManifest, resolvePhysicalInvitationTheme, themeKey } from "../src/components/invitation/engine/themes";

const { values } = parseArgs({
  options: {
    collection: { type: "string" },
    code: { type: "string" },
    "dry-run": { type: "boolean" },
    approve: { type: "string" },
    "print-prompt": { type: "boolean" },
    inventory: { type: "string", default: ".physical-invitation-work/inventory-pflev1su" },
  },
});

const output = path.resolve(".physical-invitation-work", "digital-drafts");
const promptVersion = "production-v1";
const promptFile = new URL(`../prompts/digital-invitation/${promptVersion}.md`, import.meta.url);

async function createOnce(target: string, data: object) {
  const temp = path.join(output, randomUUID() + ".tmp");
  await writeFile(temp, JSON.stringify(data, null, 2) + "\n", { flag: "wx" });
  try {
    await link(temp, target);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    return false;
  } finally {
    await unlink(temp);
  }
}

async function main() {
  const { collection, code, approve } = values;
  const dryRun = values["dry-run"];
  const printPrompt = values["print-prompt"];
  if (collection && !Object.hasOwn(physicalCollections, collection)) throw new Error("Invalid collection");
  if (code && !/^\d{4,6}$/.test(code)) throw new Error("Invalid product code");
  if (approve && (!collection || !code)) throw new Error("Approval requires --collection and --code");
  if (printPrompt && (!collection || !code || approve)) {
    throw new Error("--print-prompt requires a single --collection and --code, without --approve");
  }

  const groups = collection ? [collection as PhysicalCollection] : Object.keys(physicalCollections) as PhysicalCollection[];
  const products = [];
  for (const group of groups) {
    const inventory = JSON.parse(await readFile(path.join(values.inventory, group, "inventory.json"), "utf8")) as {
      candidate_products: Record<string, string[]>;
    };
    for (const [productCode, sources] of Object.entries(inventory.candidate_products)) {
      if (/^\d{4,6}$/.test(productCode) && (!code || productCode === code) && sources.length) {
        products.push({ collection: group, code: productCode, sources });
      }
    }
  }
  if (!products.length) throw new Error("No matching physical products");
  const prompt = approve ? undefined : (await readFile(promptFile, "utf8")).replace(/^\uFEFF/, "");
  if (!approve && !prompt?.trim()) throw new Error("Digital invitation production prompt is empty");
  if (printPrompt) {
    const [product] = products;
    console.log(`${prompt}\n\n## Fiziksel ürün girdileri\n\n${JSON.stringify(product, null, 2)}`);
    return;
  }
  if (!dryRun) await mkdir(output, { recursive: true });

  let failures = 0;
  for (const [index, product] of products.entries()) {
    const sku = product.collection + "-" + product.code;
    const draft = path.join(output, sku + ".json");
    try {
      const existing = await stat(draft).then(() => true, (error: NodeJS.ErrnoException) => {
        if (error.code !== "ENOENT") throw error;
        return false;
      });
      const mapped = resolvePhysicalInvitationTheme(product);
      let status = existing ? "skipped" : dryRun ? "would-create" : "created";
      if (!approve && !existing && !dryRun) {
        const created = await createOnce(draft, {
          ...product,
          sku,
          status: "draft",
          verifiedTheme: mapped && themeKey(mapped),
          manifest: null,
          productionPrompt: { version: promptVersion, text: prompt },
        });
        if (!created) status = "skipped";
      }
      if (approve) {
        if (!existing) throw new Error("Create the draft before approval");
        const manifest = invitationThemeManifest.parse(JSON.parse(await readFile(approve, "utf8")));
        if (manifest.physicalCode !== product.code || manifest.collection !== physicalCollections[product.collection]) {
          throw new Error("Manifest SKU does not match the draft");
        }
        const assets = [manifest.source, manifest.artwork?.emboss, manifest.artwork?.landscape, manifest.design?.shareImage,
          manifest.design?.paperTexture, manifest.design?.envelopeTexture, manifest.design?.displayFontAsset, manifest.design?.bodyFontAsset, manifest.design?.topMotif, manifest.design?.bottomMotif];
        for (const asset of assets) {
          if (asset && !(await stat(path.join("public", asset.slice(1)))).isFile()) throw new Error("Invalid asset: " + asset);
        }
        const target = path.join(output, sku + "." + themeKey(manifest) + ".approved.json");
        status = dryRun ? "would-approve" : await createOnce(target, { sku, status: "approved", manifest }) ? "approved" : "skipped";
      }
      console.log(JSON.stringify({ index: index + 1, total: products.length, sku, status }));
    } catch (error) {
      failures++;
      console.error(JSON.stringify({ index: index + 1, total: products.length, sku, status: "failed", error: String(error) }));
    }
  }
  process.exitCode = failures ? 1 : 0;
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
