import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { UnifiedHeader } from "@/components/marketing/UnifiedHeader";
import styles from "./business.module.css";

export function BusinessShell({ children, detail = false }: { children: React.ReactNode; detail?: boolean }) {
  return <div className={styles.storefrontSite}>
    <UnifiedHeader />
    {detail ? <div className={styles.directoryBackRow}><Link href="/isletmeler" className={styles.directoryBack}><ArrowLeft aria-hidden="true" /> İşletmelere Dön</Link></div> : null}
    <main>{children}</main>
  </div>;
}
