import { z } from "zod";
import { isInvitationThemeKey } from "@/components/invitation/engine/themes";

export const invitationContentInput = z
  .object({
    theme_id: z.string().max(120).refine(isInvitationThemeKey),
    bride_name: z.string().trim().min(1).max(80).optional(),
    groom_name: z.string().trim().min(1).max(80).optional(),
    event_type: z.string().trim().min(2).max(80).optional(),
    event_date: z.string().date(),
    event_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    venue: z.string().trim().max(200),
    venue_address: z.string().trim().max(500).optional(),
    venue_image: z.string().trim().max(1000).optional(),
    invitation_copy: z
      .object({
        countdown_title: z.string().trim().max(100).optional(),
        venue_title: z.string().trim().max(100).optional(),
        reply_title: z.string().trim().max(100).optional(),
        reply_message: z.string().trim().max(250).optional(),
        reply_action: z.string().trim().max(60).optional(),
        closing_message: z.string().trim().max(100).optional(),
      })
      .strict()
      .optional(),
    map_url: z
      .string()
      .trim()
      .refine(
        (value) =>
          !value ||
          (z.string().url().safeParse(value).success &&
            value.startsWith("https://")),
        {
          message: "Harita bağlantısı HTTPS olmalı.",
        },
      ),
    message: z.string().trim().max(500).default(""),
    bride_family: z.string().trim().max(240).optional(),
    groom_family: z.string().trim().max(240).optional(),
    timeline: z
      .array(
        z
          .object({
            time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
            title: z.string().trim().min(1).max(100),
            description: z.string().trim().max(200),
          })
          .strict(),
      )
      .max(12)
      .optional(),
    menu: z
      .array(
        z
          .object({
            course: z.string().trim().min(1).max(100),
            items: z.array(z.string().trim().min(1).max(160)).max(12),
          })
          .strict(),
      )
      .max(10)
      .optional(),
    dress_code_title: z.string().trim().max(100).optional(),
    dress_code_note: z.string().trim().max(300).optional(),
    special_note: z.string().trim().max(600).optional(),
    whatsapp_number: z
      .string()
      .trim()
      .regex(/^$|^[0-9]{10,15}$/)
      .optional(),
    music_url: z
      .string()
      .trim()
      .refine(
        (value) =>
          !value ||
          (z.string().url().safeParse(value).success &&
            value.startsWith("https://")),
        { message: "Müzik bağlantısı HTTPS olmalı." },
      )
      .optional(),
    ceremony_title: z.string().trim().max(80).optional(),
    ceremony_date: z.union([z.literal(""), z.string().date()]).optional(),
    ceremony_time: z
      .union([z.literal(""), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)])
      .optional(),
    ceremony_venue: z.string().trim().max(200).optional(),
    ceremony_address: z.string().trim().max(500).optional(),
    ceremony_map_url: z
      .string()
      .trim()
      .refine(
        (value) =>
          !value ||
          (z.string().url().safeParse(value).success &&
            value.startsWith("https://")),
        { message: "Nikâh harita bağlantısı HTTPS olmalı." },
      )
      .optional(),
    show_countdown: z.boolean().optional(),
    show_families: z.boolean().optional(),
    show_gallery: z.boolean().optional(),
    story_title: z.string().trim().max(120).optional(),
    story_text: z.string().trim().max(1200).optional(),
    show_story: z.boolean().optional(),
    gallery_images: z
      .array(z.string().trim().min(1).max(1000))
      .max(20)
      .optional(),
    loading_style: z.enum(["theme", "minimal", "none"]).optional(),
    loading_message: z.string().trim().max(120).optional(),
    animation_intensity: z.enum(["reduced", "rich", "cinematic"]).optional(),
    cover_name_order: z.enum(["bride-first", "groom-first"]).optional(),
    cover_name_position: z.enum(["upper", "center", "lower"]).optional(),
    cover_font_style: z.enum(["theme", "serif", "script", "sans"]).optional(),
    cover_name_size: z.number().int().min(28).max(72).optional(),
    cover_name_color: z
      .string()
      .regex(/^$|^#[0-9a-fA-F]{6}$/)
      .optional(),
  })
  .strict();
