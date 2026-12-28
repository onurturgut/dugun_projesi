import { z } from "zod";

export const contactSubjects = [
  "ShineQR bilgi talebi",
  "Kurumsal iş birliği",
  "Teknik destek",
] as const;

export const contactInput = z.object({
  name: z.string().trim().min(2, "Adınızı ve soyadınızı girin.").max(100),
  email: z.string().trim().max(254).email("Geçerli bir e-posta adresi girin."),
  phone: z.string().trim().max(32)
    .transform((value) => value.replace(/[\s().-]/g, ""))
    .refine(
      (value) => /^(?:(?:\+?90|0)?5\d{9}|\+(?!90)[1-9]\d{7,14})$/.test(value),
      "WhatsApp numaranızı 05XX XXX XX XX biçiminde veya ülke koduyla girin.",
    )
    .transform((value) => value.startsWith("+") ? value.slice(1) : "90" + value.slice(-10)),
  subject: z.enum(contactSubjects),
  message: z.string().trim().min(1, "Mesajınızı yazın.").max(3000),
}).strict();

export type ContactMessage = z.infer<typeof contactInput> & {
  id: string;
  created_at: string;
};
