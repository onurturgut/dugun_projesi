import { GetObjectCommand } from "@aws-sdk/client-s3";
import { db } from "@/lib/server/db";
import { publishedPhysicalFilter, physicalCatalogCollection } from "@/lib/server/mongo-physical-catalog";
import { storage } from "@/lib/server/r2";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const slug = params.get("slug") ?? "";
  const index = params.get("index") ?? "";
  const size = params.getAll("size").at(-1);
  if (!/^[a-z0-9-]{2,120}$/.test(slug) || !/^\d{1,4}$/.test(index) ||
      (size !== "cover" && size !== "detail" && size !== "thumb")) {
    return new Response(null, { status: 404 });
  }
  try {
    const product = await (await db()).collection(physicalCatalogCollection).findOne(
      { ...publishedPhysicalFilter, slug },
      { projection: { _id: 0, collection: 1, code: 1, r2Gallery: 1 } },
    );
    const key = product?.r2Gallery?.[Number(index)]?.[size];
    if (!product || typeof key !== "string" ||
        !key.startsWith(`physical-invitations/private/${product.collection}/${product.code}/webp-v1/`) ||
        !/^[a-f0-9]{64}\.webp$/.test(key.split("/").at(-1) ?? "")) {
      return new Response(null, { status: 404 });
    }
    const { client, bucket } = storage();
    try {
      const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      if (!object.Body || object.ContentType !== "image/webp") return new Response(null, { status: 404 });
      return new Response(new Uint8Array(await object.Body.transformToByteArray()), {
        headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=300" },
      });
    } finally {
      client.destroy();
    }
  } catch {
    return new Response(null, { status: 503 });
  }
}
