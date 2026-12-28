import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit, { type Font } from "@pdf-lib/fontkit";
import sharp, { type OverlayOptions } from "sharp";
import { legacyCoverArt, resolveInvitationTheme, type InvitationTheme } from "@/components/invitation/engine/themes";
import { invitationDateLabels, type DigitalInvitationContent } from "../digital-invitation";

export const shareSize = { width: 1200, height: 630 };
const fonts = {
  serif: "/fonts/qr/cormorant-garamond-500.ttf",
  italic: "/fonts/qr/cormorant-garamond-500-italic.ttf",
  sans: "/fonts/qr/manrope-400.ttf",
  script: "/fonts/qr/allura-400.ttf",
};
const fontCache = new Map<string, Promise<Font>>();

function asset(file: string) {
  return path.join(process.cwd(), "public", file);
}

function font(file: string) {
  const cached = fontCache.get(file);
  if (cached) return cached;
  const loading = readFile(asset(file)).then((data) => fontkit.create(data))
    .catch((error) => {
      fontCache.delete(file);
      throw error;
    });
  fontCache.set(file, loading);
  return loading;
}

export function shareArtwork(content: DigitalInvitationContent) {
  const theme = resolveInvitationTheme(content.theme_id);
  const legacy = legacyCoverArt[content.theme_id as keyof typeof legacyCoverArt];
  const palette = theme ?? legacy ?? { paper: "#f8f7f4", ink: "#1d2529", accent: "#80632f" };
  const style = content.cover_font_style;
  const display = style && style !== "theme" ? fonts[style]
    : theme?.design?.displayFontAsset || fonts[theme?.design?.displayFont ?? legacy?.displayFont ??
      (theme?.cover === "fold" || theme?.cover === "watercolor" ? "italic" : "serif")];
  const body = theme?.design?.bodyFontAsset || fonts[theme?.design?.bodyFont ?? "sans"];
  const names = [content.bride_name.trim(), content.groom_name.trim()];
  if (theme?.cover === "ivory" || theme?.cover === "pearl" || theme?.cover === "folio")
    names.forEach((name, index) => { names[index] = name.toLocaleUpperCase("tr-TR"); });
  if (content.cover_name_order === "groom-first") names.reverse();
  return {
    theme, legacy, names, display, body,
    paper: palette.paper, ink: content.cover_name_color || palette.ink, accent: palette.accent,
    date: content.event_date ? invitationDateLabels(content.event_date, content.event_time).dateLabel : "",
    scale: (theme?.design?.nameScale ?? 1) * (content.cover_name_size ?? 48) / 48,
    position: content.cover_name_position ?? "center",
  };
}

type Artwork = ReturnType<typeof shareArtwork>;
const svg = (elements: string) => Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">${elements}</svg>`,
);

// Measure the ink bounds, including accents and script swashes, before positioning.
function lettering(face: Font, value: string, y: number, size: number, width: number, height: number, ink: string) {
  if (!value.trim()) return "";
  const run = face.layout(value.normalize("NFC"));
  const { minX, maxX, minY, maxY } = run.bbox;
  const scale = Math.min(size / face.unitsPerEm, width / run.bbox.width, height / run.bbox.height);
  let cursor = 0;
  const glyphs = run.glyphs.map((glyph, index) => {
    const position = run.positions[index];
    const x = cursor + position.xOffset;
    cursor += position.xAdvance;
    return `<path transform="translate(${x} ${position.yOffset})" d="${glyph.path.toSVG()}"/>`;
  }).join("");
  return `<g fill="${ink}" transform="translate(600 ${y}) scale(${scale} ${-scale}) translate(${-(minX+maxX)/2} ${-(minY+maxY)/2})">${glyphs}</g>`;
}

function nameBlock(face: Font, name: string, y: number, size: number, width: number, ink: string) {
  if (face.layout(name).advanceWidth * 38 / face.unitsPerEm <= width)
    return lettering(face, name, y, size, width, 96, ink);
  const mid = Math.round(name.length / 2);
  const split = name.lastIndexOf(" ", mid);
  const index = split > mid * .6 ? split : mid;
  return lettering(face, name.slice(0, index).trim(), y - 25, size, width, 42, ink) +
    lettering(face, name.slice(index).trim(), y + 25, size, width, 42, ink);
}

async function logo() {
  return sharp(asset("/brand/shineqr-lockup.png")).trim().resize({ height: 56 }).png().toBuffer();
}

async function fade(input: Buffer, horizontal: boolean) {
  const { width, height } = await sharp(input).metadata();
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs><linearGradient id="fade" x2="${horizontal ? 1 : 0}" y2="${horizontal ? 0 : 1}">
      <stop offset=".3" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/>
    </linearGradient></defs><rect width="100%" height="100%" fill="url(#fade)"/></svg>`);
  return sharp(input).ensureAlpha().composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
}

async function cropMotif(source: string, crop: NonNullable<InvitationTheme["decor"]["top"]>, width: number) {
  const image = sharp(asset(source));
  const dimensions = await image.metadata();
  const w = Math.round(dimensions.width * 100 / crop.zoom);
  const h = Math.min(dimensions.height, Math.round(w / crop.ratio));
  return image.extract({
    left: Math.round((dimensions.width - w) * crop.x / 100),
    top: Math.round((dimensions.height - h) * crop.y / 100),
    width: w, height: h,
  }).resize(width).png().toBuffer();
}

async function background(art: Artwork) {
  const { theme, legacy, paper, accent } = art;
  const design = theme?.design;
  const layers: OverlayOptions[] = [];
  const add = async (file: string, width: number, height: number, left: number, top: number, flip = false) => {
    const image = sharp(asset(file)).resize(width, height, { fit: "contain", background: "#00000000" });
    if (flip) image.rotate(180);
    layers.push({ input: await image.png().toBuffer(), left, top });
  };
  const texture = design?.shareImage || theme?.artwork?.landscape || design?.paperTexture;
  if (texture) {
    const input = await sharp(asset(texture)).resize(1200, 630, {
      fit: "cover", position: theme?.artwork ? "south" : "centre",
    }).png().toBuffer();
    layers.push({ input });
  } else {
    const noise = Buffer.alloc(1200 * 630);
    let seed = 73;
    for (let i = 0; i < noise.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      noise[i] = 248 + (seed >>> 29);
    }
    const grain = await sharp(noise, { raw: { width: 1200, height: 630, channels: 1 } }).png().toBuffer();
    layers.push({ input: grain, blend: "multiply" });
  }
  if (theme?.artwork) {
    const emboss = await sharp(asset(theme.artwork.emboss)).resize(1200, 630).png().toBuffer();
    layers.push({ input: emboss, blend: "soft-light" });
    layers.push({ input: svg(`<defs><radialGradient id="light"><stop offset=".48" stop-color="${paper}" stop-opacity=".98"/><stop offset="1" stop-color="${paper}" stop-opacity="0"/></radialGradient></defs><ellipse cx="600" cy="295" rx="635" ry="430" fill="url(#light)"/>`) });
  }
  if (theme?.decor.top) {
    const input = await cropMotif(theme.source, theme.decor.top, theme.cover === "folio" ? 190 : 360);
    const faded = await fade(input, true);
    layers.push({ input: await sharp(faded).flatten({ background: "#fff" }).png().toBuffer(), left: 0, top: 0, blend: "multiply" });
  }
  if (theme?.decor.bottom) {
    const fold = theme.cover === "fold";
    let input = await cropMotif(theme.source, theme.decor.bottom, fold ? 1200 : theme.cover === "folio" ? 190 : 340);
    if (fold) {
      input = await sharp(input).resize(1200, 225, { fit: "fill" }).rotate(180).png().toBuffer();
      input = await sharp(await fade(input, false)).rotate(180).png().toBuffer();
    } else {
      if (theme.cover === "folio") input = await sharp(input).rotate(180).png().toBuffer();
      input = await sharp(await fade(await sharp(input).rotate(180).png().toBuffer(), true)).rotate(180).png().toBuffer();
    }
    layers.push({ input: await sharp(input).flatten({ background: "#fff" }).png().toBuffer(), gravity: "southeast", blend: "multiply" });
  }
  if (design?.topMotif) {
    if (theme?.cover === "pocket") {
      await add(design.topMotif, 300, 300, 8, 138);
      await add(design.topMotif, 300, 300, 892, 138, true);
    } else {
      await add(design.topMotif, 260, 410, 8, 0);
      await add(design.topMotif, 260, 410, 932, 220, true);
    }
  }
  if (design?.bottomMotif) await add(design.bottomMotif, 332, 168, 0, 462);
  if (design?.relief && theme?.cover === "pocket") await add(design.relief, 276, 210, 924, 0, true);
  if (design?.sealTexture) await add(design.sealTexture, 96, 96, 552, 50);
  if (legacy) {
    if ("motif" in legacy) {
      await add(legacy.motif, 530, 225, -166, -39);
      await add(legacy.motif, 530, 225, 836, 444, true);
      await add(legacy.image, 320, 440, -152, 180);
      await add(legacy.image, 320, 440, 1032, 10, true);
    } else if (legacy.displayFont === "script") {
      const flowers = await sharp(asset(legacy.image)).resize(460).extract({ left: 0, top: 0, width: 460, height: 350 }).png().toBuffer();
      const corner = await fade(await sharp(flowers).flop().png().toBuffer(), true);
      const faded = await fade(corner, false);
      layers.push({ input: await sharp(faded).flop().png().toBuffer(), left: 740, top: 0 });
      layers.push({ input: await sharp(faded).flip().png().toBuffer(), left: 0, top: 280 });
    } else {
      const damask = await sharp(asset(legacy.image)).resize(1200).extract({ left: 0, top: 325, width: 1200, height: 150 }).png().toBuffer();
      layers.push({ input: damask, top: 0, left: 0 });
      layers.push({ input: await sharp(damask).rotate(180).png().toBuffer(), top: 480, left: 0 });
    }
  }
  if (theme?.cover === "pocket" || theme?.cover === "watercolor" || theme?.cover === "folio" || theme?.cover === "ivory") {
    layers.push({ input: svg(`<rect x="25" y="25" width="1150" height="580" fill="none" stroke="${accent}" stroke-opacity=".55" stroke-width="1.5"/>`) });
  }
  return sharp({ create: { ...shareSize, channels: 3, background: paper } }).composite(layers).png().toBuffer();
}

export async function renderInvitationArt(art: Artwork) {
  if (!art.theme && !art.legacy) return fallbackInvitationArt();
  const [paper, display, body, mark] = await Promise.all([background(art), font(art.display), font(art.body), logo()]);
  const { theme, names, ink, accent, date } = art;
  const [first, second] = names;
  const size = Math.min(132, 112 * art.scale);
  const join = names.filter(Boolean).join(" & ");
  const width = theme?.cover === "pocket" ? 630 : 760;
  const stacked = display.layout(join).advanceWidth * size / display.unitsPerEm > width * 1.35;
  const center = art.position === "upper" ? 253 : art.position === "lower" && !stacked ? 333 : 293;
  const monogram = names.map(name => Array.from(name)[0]?.toLocaleUpperCase("tr-TR")).join("  ");
  const heading = stacked
    ? nameBlock(display, first, center - 70, size, width, ink) +
      lettering(display, "&", center, 42, 80, 36, accent) +
      nameBlock(display, second, center + 70, size, width, ink)
    : lettering(display, join, center, size, width, 154, ink);
  const topLogo = theme?.cover === "fold";
  const initials = !stacked && !topLogo && theme?.design?.monogram !== "hidden" && !theme?.design?.sealTexture && theme
    ? lettering(display, monogram, 135, 48, 190, 48, accent) : "";
  const dateLine = lettering(body, date, stacked ? center + 154 : center + 113, 31, 540, 36, ink);
  const logoWidth = (await sharp(mark).metadata()).width;
  return sharp(paper).composite([
    { input: svg(initials + heading + dateLine) },
    { input: mark, top: topLogo ? 64 : 528, left: Math.round((1200 - logoWidth) / 2), blend: "multiply" },
  ]).png({ compressionLevel: 8, palette: true, colours: 256, dither: .35 }).toBuffer();
}

export async function fallbackInvitationArt() {
  const mark = await logo();
  return sharp({ create: { ...shareSize, channels: 3, background: "#f8f7f4" } })
    .composite([{ input: await sharp(mark).resize({ height: 180 }).png().toBuffer(), gravity: "centre" }])
    .png().toBuffer();
}
