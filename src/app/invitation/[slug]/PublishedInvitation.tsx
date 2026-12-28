import { InvitationRenderer } from "@/components/invitation/InvitationRenderer";
import { defaultDigitalInvitationContent } from "@/lib/digital-invitation";
import type { Wedding } from "@/lib/models";
import styles from "./page.module.css";

export function PublishedInvitation({ wedding }: { wedding: Wedding }) {
  const record = wedding.digital_invitation;
  if (!record) return null;
  const content = record.content ? { ...defaultDigitalInvitationContent, ...record.content } : {
    ...defaultDigitalInvitationContent,
    bride_name: wedding.bride_name || defaultDigitalInvitationContent.bride_name,
    groom_name: wedding.groom_name || defaultDigitalInvitationContent.groom_name,
    event_type: wedding.event_type || defaultDigitalInvitationContent.event_type,
    event_date: record.event_date,
    event_time: record.event_time,
    venue: record.venue,
    map_url: record.map_url,
    message: record.message,
  };
  return <main className={styles.page}><div className={styles.shell}><InvitationRenderer content={content} /></div></main>;
}
