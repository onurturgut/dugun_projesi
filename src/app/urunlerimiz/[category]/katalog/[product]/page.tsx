import { notFound, redirect } from "next/navigation";
import { physicalCatalogPath } from "@/lib/physical-catalog";

export default async function PreviousPhysicalCatalogUrl({
  params,
}: {
  params: Promise<{ category: string; product: string }>;
}) {
  const { category, product } = await params;
  if (category !== "fiziksel-davetiyeler") notFound();
  redirect(physicalCatalogPath + "/" + encodeURIComponent(product));
}
