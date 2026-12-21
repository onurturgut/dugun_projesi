import { physicalImageWidths } from "@/lib/physical-image-variants";
import { physicalCatalogQuery } from "@/lib/physical-catalog";
import {
  localPhysicalCatalog,
  physicalPreviewAllowed,
  physicalPreviewImage,
} from "@/lib/server/local-physical-catalog";

export async function GET(request: Request) {
  if (!physicalPreviewAllowed(request.headers.get("host"))) {
    return new Response(null, { status: 404 });
  }
  const params = new URL(request.url).searchParams;
  try {
    if (params.has("image")) {
      const image = params.get("image") ?? "";
      if (!/^\d+$/.test(image)) return new Response(null, { status: 404 });
      const size = params.get("size");
      const width =
        size === "detail" || size === "thumb"
          ? physicalImageWidths[size]
          : physicalImageWidths.cover;
      const photo = await physicalPreviewImage(
        params.get("id") ?? "",
        Number(image),
        width,
      );
      if (!photo) return new Response(null, { status: 404 });
      return new Response(new Uint8Array(photo), {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "private, max-age=3600",
        },
      });
    }
    const data = await localPhysicalCatalog.list(
      physicalCatalogQuery(Object.fromEntries(params)),
    );
    return Response.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json(
      { error: "Yerel katalog önizlemesi yüklenemedi." },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
