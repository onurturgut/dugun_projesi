import type { Metadata } from "next";
import { BusinessShell } from "@/components/business/BusinessShell";
import { BusinessDirectory } from "@/components/business/BusinessDirectory";

export const metadata: Metadata = {
  title: "Dijital İşletmeler",
  description: "ShineQR işletmelerini ve dijital mağazalarını keşfedin.",
};

export default async function BusinessesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  return (
    <BusinessShell>
      <BusinessDirectory initialSearch={typeof q === "string" ? q : ""} />
    </BusinessShell>
  );
}
