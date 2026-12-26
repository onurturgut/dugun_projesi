import type { Wedding } from "@/lib/models";
import { ShareMemories } from "@/components/upload/ShareMemories";
import { WeddingIntro } from "./WeddingIntro";
import styles from "./DigitalMemoryWedding.module.css";

const themes = {
  "fildisi-muhur-sunum-v1": "ivory",
  "gumus-zambak-sunum-v2": "silver",
  "okaliptus-sunum-v1": "eucalyptus",
} as const;

export function memoryTheme(collection?: string) {
  return collection && Object.hasOwn(themes, collection)
    ? themes[collection as keyof typeof themes]
    : null;
}

const dateFormat = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Istanbul",
});

export function DigitalMemoryWedding({
  data,
  theme,
}: {
  data: Wedding;
  theme: NonNullable<ReturnType<typeof memoryTheme>>;
}) {
  const names = [data.bride_name, data.groom_name].filter(Boolean);
  const ivory = theme === "ivory";
  const eventDate = data.wedding_date
    ? new Date(`${data.wedding_date}T12:00:00+03:00`)
    : null;
  const date = eventDate ? dateFormat.format(eventDate) : null;
  const dateParts =
    eventDate && ivory
      ? dateFormat
          .formatToParts(eventDate)
          .filter((part) => part.type !== "literal")
      : [];
  const monogram =
    ivory && names.length === 2 ? (
      <div className={styles.monogram} aria-hidden="true">
        <span>{names[0].charAt(0).toLocaleUpperCase("tr-TR")}</span>
        <span>{names[1].charAt(0).toLocaleUpperCase("tr-TR")}</span>
      </div>
    ) : null;
  const heading = (
    <header className={styles.heading}>
      {monogram}
      <h1>
        {theme === "silver" && names.length === 2
          ? names.map((name, index) => <span key={index}>{name}</span>)
          : names.join(" & ") || data.title}
      </h1>
      {!ivory && date ? (
        <time dateTime={data.wedding_date || undefined}>{date}</time>
      ) : null}
      {!ivory && data.venue ? <p>{data.venue}</p> : null}
    </header>
  );

  return (
    <WeddingIntro
      ready
      failed={false}
      collectionOpeningMs={ivory ? 4500 : undefined}
      collectionOpening={
        <div
          className={`${styles.page} ${styles.opening}`}
          data-memory-theme={theme}
        >
          <div className={styles.sheet}>
            {ivory ? (
              <header className={styles.heading}>
                {monogram}
                <h1>
                  {(names.length ? names : [data.title]).map((name, index) => (
                    <span key={index}>{name.toLocaleUpperCase("tr-TR")}</span>
                  ))}
                </h1>
                {dateParts.length === 3 ? (
                  <time
                    className={styles.openingDate}
                    dateTime={data.wedding_date || undefined}
                  >
                    <span>{dateParts[0].value}</span>
                    <span>
                      {dateParts[1].value.toLocaleUpperCase("tr-TR")}
                      <br />
                      {dateParts[2].value}
                    </span>
                  </time>
                ) : null}
              </header>
            ) : (
              heading
            )}
            <div className={styles.loader} role="status">
              Yükleniyor…
              {ivory ? <em>Anılarınız hazırlanıyor.</em> : null}
            </div>
          </div>
        </div>
      }
    >
      <main className={styles.page} data-memory-theme={theme}>
        {ivory ? (
          <video
            className={styles.ivoryBackdrop}
            src="/design-concepts/fildisi-muhur-sunum-v1/loading-opening-v2.mp4"
            muted
            playsInline
            preload="auto"
            aria-hidden="true"
            tabIndex={-1}
          />
        ) : null}
        <div className={styles.sheet}>
          {heading}
          <h2>
            {ivory ? "Anılarınızı bizimle paylaşın" : "Anılarınızı paylaşın"}
          </h2>
          {!data.can_upload ? (
            <p className={styles.notice}>
              Bu organizasyona şu anda yükleme yapılamıyor.
            </p>
          ) : null}
          <fieldset
            className={styles.upload}
            disabled={!data.can_upload}
            inert={!data.can_upload}
          >
            <ShareMemories
              weddingId={data.id}
              collection
              title={
                ivory ? "Fotoğraf ve video seç" : "Fotoğraf veya video seç"
              }
              prompt=""
            />
          </fieldset>
        </div>
      </main>
    </WeddingIntro>
  );
}
