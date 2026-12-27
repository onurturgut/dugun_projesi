import { ArrowUpRight } from "lucide-react";
import { headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { resolveInvitationTheme } from "@/components/invitation/engine/themes";
import { physicalCatalogPath } from "@/lib/physical-catalog";
import { digitalInvitationProducts } from "@/lib/product-collections";
import { localPhysicalCatalog, physicalPreviewAllowed } from "@/lib/server/local-physical-catalog";
import styles from "./home-phone-showcase.module.css";

export async function HomePhysicalInvitations() {
  const preview = process.env.NODE_ENV === "development" &&
    physicalPreviewAllowed((await headers()).get("host"));
  const themes = digitalInvitationProducts.flatMap(({ invitationThemeKey }) => {
    const theme = resolveInvitationTheme(invitationThemeKey ?? "");
    return theme?.collection === "Eko Polen" && theme.physicalCode ? [theme] : [];
  });
  const cards = await Promise.all(themes.map(async (theme) => {
    const product = preview
      ? await localPhysicalCatalog.find(`eko-polen-${theme.physicalCode}`).catch(() => null)
      : null;
    return { theme, href: product ? `${physicalCatalogPath}/${product.slug}` : null };
  }));
  const hasCatalog = cards.some(({ href }) => href);

  return (
    <section id="fiziksel-davetiyeler" aria-labelledby="physical-title"
      className={`${styles.invitations} ${styles.physical}`}>
      <div className={styles.intro}>
        <h2 id="physical-title">Fiziksel <em>Davetiyeler</em></h2>
        <p>Bir zarfın mühründen kâğıdın dokusuna, davetinizin ilk izlenimini siz seçin. Üç tasarımı yakından inceleyin.</p>
      </div>
      <div className={styles.invitationGrid}>
        {cards.map(({ theme, href }) => {
          const content = (
            <>
              <Image src={theme.source} alt="" width={800} height={800}
                sizes="(max-width: 760px) 90vw, 33vw" />
              <h3>{theme.name} {href && <ArrowUpRight size={20} aria-hidden="true" />}</h3>
            </>
          );
          return (
            <article key={theme.id}>
              {href ? <Link href={href}>{content}</Link> : content}
            </article>
          );
        })}
      </div>
      <Link className={styles.catalogLink} href={hasCatalog ? physicalCatalogPath : "/iletisim"}>
        {hasCatalog ? "Tüm davetiyeleri incele" : "İletişime geç"}
        <ArrowUpRight size={18} aria-hidden="true" />
      </Link>
    </section>
  );
}
