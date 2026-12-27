import { z } from "zod";
import { AVAILABILITY_OPTIONS } from "@/app/lib/constants";
import { INBOX_STAGES } from "@/app/lib/inbox";
import { MIN_PASSWORD_LENGTH, validatePassword } from "@/app/lib/validate";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const emailField = z
  .string({ error: "Please enter a valid email address." })
  .trim()
  .toLowerCase()
  .max(254, { error: "Email address is too long." })
  .regex(EMAIL_RE, { error: "Please enter a valid email address." });

const passwordField = z
  .string({
    error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
  })
  .min(MIN_PASSWORD_LENGTH, {
    error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
  })
  .max(200, { error: "Password is too long." })
  .superRefine((value, ctx) => {
    const message = validatePassword(value);
    if (message) {
      ctx.addIssue({ code: "custom", message });
    }
  });

const optionalText = (max) =>
  z
    .string({ error: "Must be text." })
    .trim()
    .max(max, { error: `Must be under ${max} characters.` })
    .optional();

const optionalList = (maxItems, itemMax) =>
  z
    .array(z.string({ error: "Must be text." }).max(itemMax), {
      error: "Must be a list.",
    })
    .max(maxItems, { error: `Maximum ${maxItems} items allowed.` })
    .optional();

// Business profile fields (onboarding + settings dono share karte hain)
const businessProfileSchema = z.object({
  name: optionalText(80),
  category: optionalText(80),
  email: optionalText(254),
  phone: optionalText(40),
  website: optionalText(300),
  address: optionalText(300),
  city: optionalText(100),
  country: optionalText(80),
  timezone: optionalText(80),
  businessType: optionalText(80),
  employees: optionalText(40),
  branches: optionalText(40),
  yearEstablished: optionalText(10),
  currency: optionalText(80),
  services: optionalList(50, 120),
  otherServices: optionalList(50, 120),
  workingDays: optionalList(7, 10),
  openTime: optionalText(10),
  closeTime: optionalText(10),
  description: optionalText(500),
  whatsappNumber: optionalText(30),
});

export function validateBody(schema, body) {
  const result = schema.safeParse(body);

  if (result.success) {
    return { ok: true, data: result.data };
  }

  const errors = {};
  for (const issue of result.error.issues) {
    const key = issue.path.length ? issue.path.join(".") : "form";
    if (!errors[key]) errors[key] = issue.message;
  }

  return {
    ok: false,
    error: result.error.issues[0]?.message || "Invalid request body.",
    errors,
  };
}

/* ------------------------------------------------------------------ */
/*  Auth                                                               */
/* ------------------------------------------------------------------ */

export const loginSchema = z.object({
  email: z
    .string({ error: "Please enter your email and password." })
    .trim()
    .toLowerCase()
    .max(254, { error: "Please enter your email and password." })
    .optional()
    .default(""),
  password: z
    .string({ error: "Please enter your email and password." })
    .max(200, { error: "Password is too long." })
    .optional()
    .default(""),
  next: z.string().max(500).optional(),
});

export const signupSchema = z
  .object({
    name: z
      .string({ error: "Please enter your full name." })
      .trim()
      .min(2, { error: "Please enter your full name." })
      .max(80, { error: "Name must be under 80 characters." }),
    email: emailField,
    password: passwordField,
    confirmPassword: z
      .string({ error: "Passwords do not match." })
      .max(200, { error: "Passwords do not match." }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    error: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const verifySchema = z.object({
  email: z
    .string({
      error: "Please enter the 6-digit code from your email.",
    })
    .trim()
    .toLowerCase()
    .max(254, { error: "Please enter the 6-digit code from your email." })
    .optional()
    .default(""),
  code: z
    .string({
      error: "Please enter the 6-digit code from your email.",
    })
    .trim()
    .max(20, { error: "Please enter the 6-digit code from your email." })
    .optional()
    .default(""),
  next: z.string().max(500).optional(),
});

export const resendSchema = z.object({
  email: z
    .string({ error: "Please enter a valid email address." })
    .trim()
    .toLowerCase()
    .max(254, { error: "Please enter a valid email address." })
    .optional()
    .default(""),
});

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export const resetPasswordSchema = z
  .object({
    token: z
      .string({ error: "This reset link is invalid." })
      .trim()
      .min(1, { error: "This reset link is invalid." })
      .max(200, { error: "This reset link is invalid." }),
    password: passwordField,
    confirmPassword: z
      .string({ error: "Passwords do not match." })
      .max(200, { error: "Passwords do not match." }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    error: "Passwords do not match.",
    path: ["confirmPassword"],
  });

/* ------------------------------------------------------------------ */
/*  Invite / team                                                      */
/* ------------------------------------------------------------------ */

export const inviteAcceptSchema = z
  .object({
    token: z
      .string({ error: "This invite link is invalid." })
      .trim()
      .min(1, { error: "This invite link is invalid." })
      .max(200, { error: "This invite link is invalid." }),
    name: z
      .string({ error: "Please enter your full name." })
      .trim()
      .min(2, { error: "Please enter your full name." })
      .max(80, { error: "Name must be under 80 characters." }),
    password: passwordField,
    confirmPassword: z
      .string({ error: "Passwords do not match." })
      .max(200, { error: "Passwords do not match." }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    error: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const inviteCreateSchema = z.object({
  name: z
    .string({ error: "Please enter the employee's full name." })
    .trim()
    .min(2, { error: "Please enter the employee's full name." })
    .max(80, { error: "Name must be under 80 characters." }),
  email: emailField,
});

export const teamMemberPatchSchema = z.object({
  active: z.boolean({ error: "The active field must be true or false." }),
});

/* ------------------------------------------------------------------ */
/*  Onboarding / settings                                              */
/* ------------------------------------------------------------------ */

export const onboardingSchema = z.object({
  mode: z.string({ error: "Invalid mode." }).trim().max(10).optional().default("save"),
  step: z.coerce
    .number({ error: "Invalid onboarding step." })
    .int({ error: "Invalid onboarding step." })
    .min(1, { error: "Invalid onboarding step." })
    .max(3, { error: "Invalid onboarding step." })
    .optional()
    .default(1),
  business: businessProfileSchema.optional().default({}),
  fields: z
    .array(z.string({ error: "Invalid field name." }).max(60), {
      error: "Invalid fields list.",
    })
    .max(60, { error: "Too many fields selected." })
    .optional(),
  complete: z.boolean({ error: "Invalid complete flag." }).optional().default(false),
});

export const settingsSchema = z.object({
  section: z
    .string({ error: "Invalid settings section." })
    .trim()
    .max(40, { error: "Invalid settings section." }),
  whatsappNumber: optionalText(30),
  business: businessProfileSchema.optional(),
});

/* ------------------------------------------------------------------ */
/*  Leads / inbox / profile                                            */
/* ------------------------------------------------------------------ */

export const leadCreateSchema = z.object({
  customerName: z
    .string({ error: "Lead name is required." })
    .trim()
    .min(1, { error: "Lead name is required." })
    .max(80, { error: "Lead name must be under 80 characters." }),
  customerPhone: z
    .string({ error: "Phone number is required." })
    .trim()
    .min(1, { error: "Phone number is required." })
    .max(30, { error: "Phone number is too long." }),
  service: z
    .string({ error: "Service must be text." })
    .trim()
    .max(120, { error: "Service must be under 120 characters." })
    .optional()
    .default(""),
  stage: z
    .string({ error: "Invalid stage." })
    .max(40, { error: "Invalid stage." })
    .optional()
    .default(""),
  source: z
    .string({ error: "Invalid source." })
    .max(40, { error: "Invalid source." })
    .optional()
    .default(""),
  assignedTo: z
    .string({ error: "Invalid assignee." })
    .max(80, { error: "Invalid assignee." })
    .optional()
    .default(""),
});

export const inboxPatchSchema = z.object({
  stage: z
    .enum(INBOX_STAGES, { error: "Invalid stage." })
    .optional(),
  status: z
    .enum(["open", "resolved"], { error: "Invalid status." })
    .optional(),
  assignedTo: z
    .string({ error: "Invalid assignee." })
    .trim()
    .max(80, { error: "Invalid assignee." })
    .optional(),
  assignedToId: z.unknown().optional(),
  notes: z
    .string({ error: "Notes must be text." })
    .max(2000, { error: "Notes must be under 2000 characters." })
    .optional(),
  reminderAt: z
    .union([z.string().max(100), z.null()], {
      error: "Invalid reminder date.",
    })
    .optional(),
  reminderText: z
    .string({ error: "Reminder text must be text." })
    .max(200, { error: "Reminder text must be under 200 characters." })
    .optional(),
  reminderCompletedAt: z
    .union([z.string().max(100), z.null()], {
      error: "Invalid reminder completion date.",
    })
    .optional(),
});

export const messageSendSchema = z.object({
  body: z
    .string({ error: "Message cannot be empty." })
    .trim()
    .min(1, { error: "Message cannot be empty." })
    .max(4000, { error: "Message is too long (max 4000 characters)." }),
});

export const profilePatchSchema = z.object({
  availability: z.enum(AVAILABILITY_OPTIONS, {
    error: "Invalid availability status.",
  }),
});

/* ------------------------------------------------------------------ */
/*  WhatsApp connect                                                   */
/* ------------------------------------------------------------------ */

export const whatsappConnectSchema = z.object({
  phoneNumberId: z
    .string({ error: "Phone Number ID is required." })
    .trim()
    .max(30, { error: "Phone Number ID is invalid." })
    .optional()
    .default(""),
  wabaId: z
    .string({
      error: "WhatsApp Business Account (WABA) ID is required.",
    })
    .trim()
    .max(30, { error: "WABA ID is invalid." })
    .optional()
    .default(""),
  accessToken: z
    .string({ error: "Access token is required." })
    .trim()
    .max(1000, { error: "Access token is too long." })
    .optional()
    .default(""),
});

/* ------------------------------------------------------------------ */
/*  Notifications                                                      */
/* ------------------------------------------------------------------ */

const notificationChannelSchema = z.object({
  inApp: z.boolean({ error: "In-app must be true or false." }),
  email: z.boolean({ error: "Email must be true or false." }),
  push: z.boolean({ error: "Browser push must be true or false." }),
});

export const notificationPreferencesSchema = z.object({
  events: z.object({
    lead_created: notificationChannelSchema,
    appointment_scheduled: notificationChannelSchema,
    urgent_inquiry: notificationChannelSchema,
  }),
  urgentKeywords: z
    .array(
      z
        .string({ error: "Keywords must be text." })
        .trim()
        .max(40, { error: "Each keyword must be under 40 characters." })
    )
    .max(20, { error: "Maximum 20 urgent keywords allowed." })
    .optional()
    .default([]),
});

export const pushSubscribeSchema = z.object({
  endpoint: z
    .string({ error: "Push subscription is invalid." })
    .trim()
    .max(2000, { error: "Push subscription is too long." })
    .refine((value) => /^https?:\/\//i.test(value), {
      error: "Push subscription endpoint is invalid.",
    }),
  keys: z.object({
    p256dh: z
      .string({ error: "Push subscription keys are invalid." })
      .trim()
      .min(1, { error: "Push subscription keys are invalid." })
      .max(300, { error: "Push subscription keys are invalid." }),
    auth: z
      .string({ error: "Push subscription keys are invalid." })
      .trim()
      .min(1, { error: "Push subscription keys are invalid." })
      .max(100, { error: "Push subscription keys are invalid." }),
  }),
});

export const pushUnsubscribeSchema = z.object({
  endpoint: z
    .string({ error: "Push subscription is invalid." })
    .trim()
    .min(1, { error: "Push subscription is invalid." })
    .max(2000, { error: "Push subscription is too long." }),
});
