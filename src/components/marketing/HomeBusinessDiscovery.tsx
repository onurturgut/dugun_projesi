"use client";

import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePublicBusinesses } from "@/components/business/usePublicBusinesses";
import styles from "./home-business-discovery.module.css";

const directory = "/isletmeler?q=Elaz%C4%B1%C4%9F";

export function HomeBusinessDiscovery() {
  const { data } = usePublicBusinesses();
  const storefront = data?.find(({ slug }) => slug === "beylerbeyi-sarayi");

  return (
    <section id="isletmeleri-kesfet" className={styles.discovery} aria-labelledby="discovery-title">
      <div className={styles.copy}>
        <h2 id="discovery-title">
          <em>Elazığ’daki</em> düğün ve organizasyon işletmelerini keşfet
        </h2>
        <Link className={styles.directory} href={directory}>
          İşletmeleri incele <ArrowUpRight aria-hidden="true" size={20} />
        </Link>
      </div>
      <Link className={styles.laptop} href={directory} aria-label="Elazığ işletme rehberini aç">
        <Image className={styles.computer} src="/marketing/business-laptop.jpg" alt=""
          width={7000} height={2861} sizes="(max-width: 760px) 145vw, 100vw" />
        <div className={styles.display}>
          <Image src="/marketing/business-directory.png" alt="" width={1895} height={825}
            sizes="(max-width: 760px) 80vw, 800px" />
        </div>
      </Link>
      <Link className={styles.phone} href={storefront ? `/isletmeler/${storefront.slug}` : directory}
        aria-label={storefront ? "Beylerbeyi Sarayı işletme detayını aç" : "Elazığ işletmelerine göz at"}>
        <Image src="/marketing/beylerbeyi-storefront.png" alt="" width={367} height={796}
          sizes="(max-width: 760px) 32vw, 260px" />
      </Link>
    </section>
  );
}
