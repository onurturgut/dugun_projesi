import { redirect } from "next/navigation";

export default function CurrentAccountsPage() {
  redirect("/admin/finance?section=receivables");
}
