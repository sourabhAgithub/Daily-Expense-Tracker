import { z } from "zod";
export const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return (
      Number(s.slice(0, 4)) >= 1900 &&
      !Number.isNaN(d.valueOf()) &&
      d.toISOString().slice(0, 10) === s
    );
  }, "Invalid calendar date");
export const monthString = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
  .refine((s) => Number(s.slice(0, 4)) >= 1900, "Year must be 1900 or later");
export const money = z.number().int().positive().max(100000000);
export const register = z.object({
  name: z.string().trim().min(1).max(100),
  email: z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((s) => s.toLowerCase()),
  password: z.string().min(8).max(128),
});
export const login = register.pick({ email: true, password: true });
export const category = z.object({
  icon: z
    .enum([
      "tags",
      "utensils",
      "basket",
      "car",
      "shopping",
      "home",
      "receipt",
      "film",
      "health",
      "pets",
      "book",
      "fitness",
      "coffee",
      "plane",
      "gift",
      "work",
    ])
    .default("tags"),
  name: z.string().trim().min(1).max(60),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});
export const expense = z.object({
  amountCents: money,
  categoryId: z.string().uuid(),
  description: z.string().trim().min(1).max(200),
  expenseDate: dateString,
  paymentMethod: z.enum(["CASH", "CARD", "BANK_TRANSFER", "UPI", "OTHER"]),
  notes: z.string().trim().max(2000).nullable().optional(),
});
export const budget = z
  .object({
    id: z.string().uuid().optional(),
    period: z.enum(["MONTHLY", "CUSTOM"]).default("MONTHLY"),
    month: monthString,
    title: z.string().trim().min(1).max(80).optional(),
    startDate: dateString.optional(),
    endDate: dateString.optional(),
    categoryId: z.null().default(null),
    amountCents: money,
  })
  .strict()
  .superRefine((input, context) => {
    if (input.period !== "CUSTOM") return;
    if (!input.startDate)
      context.addIssue({
        code: "custom",
        path: ["startDate"],
        message: "Choose a start date.",
      });
    if (!input.endDate)
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Choose an end date.",
      });
    if (!input.startDate || !input.endDate) return;
    if (input.endDate < input.startDate)
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date must be on or after start date.",
      });
    const days =
      (new Date(`${input.endDate}T00:00:00Z`).valueOf() -
        new Date(`${input.startDate}T00:00:00Z`).valueOf()) /
        86400000 +
      1;
    if (days > 62)
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "A custom monthly cycle can be at most 62 days.",
      });
  });
export const expenseQuery = z
  .object({
    search: z.string().max(200).optional(),
    categoryId: z.string().uuid().optional(),
    from: dateString.optional(),
    to: dateString.optional(),
    sort: z
      .enum(["date_desc", "date_asc", "amount_desc", "amount_asc"])
      .default("date_desc"),
    page: z.coerce.number().int().min(1).max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .refine((v) => !v.from || !v.to || v.from <= v.to, {
    message: "Start date must be before end date",
  });
export const id = z.string().uuid();

export const recoveryCode = z
  .string()
  .max(80)
  .transform((s) => s.replace(/[\s-]/g, "").toUpperCase())
  .pipe(z.string().regex(/^[A-F0-9]{40}$/));
export const recoveryProof = z
  .object({
    password: register.shape.password.optional(),
    recoveryCode: recoveryCode.optional(),
  })
  .strict()
  .refine(
    (input) => Boolean(input.password) !== Boolean(input.recoveryCode),
    "Provide your password or recovery code.",
  );
export const resetPassword = z
  .object({
    email: register.shape.email,
    recoveryCode,
    password: register.shape.password,
  })
  .strict();
export const changePassword = z
  .object({
    password: register.shape.password.optional(),
    recoveryCode: recoveryCode.optional(),
    newPassword: register.shape.password,
  })
  .strict()
  .refine(
    (input) => Boolean(input.password) !== Boolean(input.recoveryCode),
    "Provide your password or recovery code.",
  );
