export const physicalImageVersion = "webp-v1";
export const physicalImageWidths = {
  thumb: 180,
  cover: 540,
  detail: 1280,
} as const;

export function physicalVariantFilename(hash: string, width: number) {
  if (
    !/^[a-f0-9]{64}$/.test(hash) ||
    !Object.values(physicalImageWidths).some((value) => value === width)
  ) {
    throw new Error("Invalid physical invitation image variant");
  }
  return hash + "-" + width + ".webp";
}
