import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  DigitalMemoryLandingPage,
  type DigitalMemoryLandingSlug,
} from "@/components/marketing/DigitalMemoryLandingPage";
import {
  publicCatalogs as catalogs,
  productSlug,
} from "@/lib/product-collections";

const experiences = ["loading", "wedding", "qr-kod"] as const;

export function generateStaticParams() {
  return catalogs["qr-wedding-paketleri"].items.flatMap((item) =>
    experiences.map((experience) => ({
      product: productSlug(item.name),
      experience,
    })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ product: string; experience: string }>;
}): Promise<Metadata> {
  const { product, experience } = await params;
  const item = catalogs["qr-wedding-paketleri"].items.find(
    (candidate) => productSlug(candidate.name) === product,
  );
  if (!item || !experiences.includes(experience as DigitalMemoryLandingSlug))
    return {};
  const label =
    experience === "loading"
      ? "Loading Page"
      : experience === "wedding"
        ? "Wedding Page"
        : "QR Kod";
  return {
    title: `${item.name} ${label} | ShineQR`,
    description: `${item.name} Dijital Anı koleksiyonunun ${label} ürün detaylarını keşfedin.`,
  };
}

export default async function DigitalMemoryProductExperiencePage({
  params,
}: {
  params: Promise<{ product: string; experience: string }>;
}) {
  const { product, experience } = await params;
  if (!experiences.includes(experience as DigitalMemoryLandingSlug)) notFound();
  const item = catalogs["qr-wedding-paketleri"].items.find(
    (candidate) => productSlug(candidate.name) === product,
  );
  if (!item) notFound();
  return (
    <DigitalMemoryLandingPage
      slug={experience as DigitalMemoryLandingSlug}
      item={item}
    />
  );
}
