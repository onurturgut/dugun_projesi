import Link from "next/link";
import { ArrowLeft, Quote } from "lucide-react";
import { UnifiedHeader } from "@/components/marketing/UnifiedHeader";
import { invitationTextExamples } from "@/lib/invitation-text-examples";
import styles from "./page.module.css";

export default function InvitationTextsPage() {
  return (
    <div className={styles.page}>
      <UnifiedHeader />
      <main>
        <header>
          <p>DAVETİYE METİNLERİ</p>
          <h1>Hikâyenize yakışan cümleyi seçin.</h1>
          <span>
            Beğendiğiniz metni kopyalayıp davetiye bilgilerindeki metin alanına
            ekleyebilirsiniz.
          </span>
        </header>
        <section className={styles.grid}>
          {invitationTextExamples.map((text, index) => (
            <article key={text}>
              <div>
                <Quote />
                <span>{String(index + 1).padStart(2, "0")}</span>
              </div>
              <p>{text}</p>
            </article>
          ))}
        </section>
        <Link className={styles.back} href="/urunlerimiz/fiziksel-davetiyeler">
          <ArrowLeft /> Fiziksel davetiyelere dön
        </Link>
      </main>
    </div>
  );
}
