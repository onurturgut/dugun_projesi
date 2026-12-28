import "server-only";
import { localPhysicalCatalog, physicalPreviewAllowed } from "./local-physical-catalog";
import { publishedPhysicalCatalog } from "./mongo-physical-catalog";

export async function storefrontPhysicalCatalog(host: string | null) {
  return physicalPreviewAllowed(host) ? localPhysicalCatalog : publishedPhysicalCatalog();
}
