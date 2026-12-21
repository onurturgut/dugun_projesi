import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import {
  currentInvitationThemes,
  invitationThemes,
  isInvitationThemeKey,
  resolveInvitationTheme,
  resolvePhysicalInvitationTheme,
  themeKey,
} from "../src/components/invitation/engine/themes";

test("physical matching uses the exact pair and honors stored versions", () => {
  for (const [code, key] of [["22506", "ince-botanik-v1"], ["22591", "pembe-suluboya-v1"], ["22600", "kraft-muhur-v2"]]) {
    const found = resolvePhysicalInvitationTheme({ collection: "polen-sade", code });
    assert.ok(found);
    assert.equal(themeKey(found), key);
    assert.equal(resolvePhysicalInvitationTheme({ collection: "eko-polen", code }), undefined);
  }
  assert.equal(resolvePhysicalInvitationTheme({ collection: "polen-sade", code: "99999" }), undefined);
  assert.equal(resolvePhysicalInvitationTheme({ collection: "eko-polen", code: "40301" })?.version, 2);
  assert.equal(resolveInvitationTheme("eko-40301-v1")?.cover, "ivory");
  assert.equal(resolvePhysicalInvitationTheme({ collection: "eko-polen", code: "40302" })?.version, 2);
  assert.equal(resolvePhysicalInvitationTheme({ collection: "eko-polen", code: "40303" })?.version, 2);
  assert.equal(resolveInvitationTheme("eko-40303-v1")?.version, 1);
  assert.equal(resolvePhysicalInvitationTheme({ collection: "polen-sade", code: "40303" }), undefined);
  assert.equal(resolveInvitationTheme("eko-40302-v1")?.design?.silverEdition, undefined);
  const pinned = resolvePhysicalInvitationTheme({
    collection: "polen-sade", code: "22600", digitalTemplate: { id: "kraft-muhur", version: 1 },
  });
  assert.equal(pinned?.version, 1);
  assert.equal(pinned?.artwork, undefined);
});

test("publishing accepts known versions and preserves the earlier manifest", () => {
  assert.equal(isInvitationThemeKey("botanical"), true);
  assert.equal(isInvitationThemeKey("kraft-muhur"), false);
  assert.equal(isInvitationThemeKey("kraft-muhur-v999"), false);
  assert.equal(currentInvitationThemes.find((theme) => theme.id === "kraft-muhur")?.version, 2);
  assert.equal(resolveInvitationTheme("kraft-muhur-v1")?.version, 1);
});

test("registered theme assets are present", async () => {
  for (const theme of invitationThemes) {
    const assets = [
      theme.design?.sealTexture, theme.design?.relief, theme.design?.sampleVenue,
      ...(theme.design?.sampleGallery ?? []),
      theme.source, theme.artwork?.emboss, theme.artwork?.landscape, theme.design?.shareImage,
      theme.design?.paperTexture, theme.design?.envelopeTexture, theme.design?.displayFontAsset, theme.design?.bodyFontAsset, theme.design?.topMotif, theme.design?.bottomMotif,
    ];
    for (const asset of assets) {
      if (asset) assert.ok((await stat(path.join("public", asset.slice(1)))).size > 0, asset);
    }
  }
});
