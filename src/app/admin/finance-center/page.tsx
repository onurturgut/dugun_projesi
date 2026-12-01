import { FinanceCenter } from "@/components/admin/FinanceCenter";
import { redirect } from "next/navigation";
import { session } from "@/lib/server/auth";

export default async function FinanceCenterPage() {
  const user = await session();
  if (user?.role === "platform")
    redirect("/admin/finance?section=settings");
  return <FinanceCenter />;
}
