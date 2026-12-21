import type { CartItem, QrWeddingCartItem } from "@/lib/models";
import { digitalMemoryOrderLabels } from "@/lib/checkout-order";
import styles from "./digital-memory-order-details.module.css";

export function DigitalMemoryOrderDetails({ items }: { items: CartItem[] }) {
  const digitalMemories = items.filter(
    (item): item is QrWeddingCartItem =>
      item.product_category === "qr-wedding-paketleri",
  );
  if (!digitalMemories.length) return null;

  return (
    <section
      className={styles.section}
      aria-labelledby="digital-memory-order-details"
    >
      <h2 id="digital-memory-order-details">Dijital Anı form bilgileri</h2>
      {digitalMemories.map((item) => {
        const { id, package_snapshot, personalization } = item;
        const { product, orientation } = digitalMemoryOrderLabels(item);
        const fields = [
          ["Etkinlik türü", personalization?.event_type],
          ["Gelin adı", personalization?.bride_name],
          ["Damat adı", personalization?.groom_name],
          [
            personalization?.event_type === "sünnet"
              ? "Çocuğun adı soyadı"
              : "Etkinlik sahibi",
            personalization?.participant_name,
          ],
          ["Etkinlik tarihi", personalization?.event_date],
          [
            "QR metni",
            personalization?.resolved_copy || personalization?.custom_copy,
          ],
        ].filter(([, value]) => value?.trim());

        return (
          <article className={styles.item} key={id}>
            <h3>{product}</h3>
            <dl className={styles.fields}>
              <div>
                <dt>Paket</dt>
                <dd>{package_snapshot.name}</dd>
              </div>
              <div>
                <dt>QR yönü</dt>
                <dd>{orientation}</dd>
              </div>
            </dl>
            {fields.length ? (
              <dl className={styles.fields}>
                {fields.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p>Bu sipariş kalemi için form bilgisi kaydedilmemiş.</p>
            )}
          </article>
        );
      })}
    </section>
  );
}
