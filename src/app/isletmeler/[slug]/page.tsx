import type { Metadata } from "next";
import { BusinessShell } from "@/components/business/BusinessShell";
import { BusinessDetail } from "@/components/business/BusinessDetail";

export const metadata: Metadata = {
  title: "İşletme Mağazası",
  description: "ShineQR işletme mağazası, hizmetleri ve iletişim bilgileri.",
};

export default async function BusinessPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <BusinessShell detail>
      <BusinessDetail slug={slug} />
    </BusinessShell>
  );
}
