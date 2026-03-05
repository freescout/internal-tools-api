import { z } from "zod";

export const createToolSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().optional(),
  vendor: z.string().max(100),
  website_url: z.string().url().optional(),
  category_id: z.number().int().positive(),
  monthly_cost: z.number().min(0).multipleOf(0.01),
  owner_department: z.enum([
    "Engineering",
    "Sales",
    "Marketing",
    "HR",
    "Finance",
    "Operations",
    "Design",
  ]),
  active_users_count: z.number().int().min(0).optional(),
  status: z.enum(["active", "deprecated", "trial"]).optional(),
});

export type CreateToolInput = z.infer<typeof createToolSchema>;
export const updateToolSchema = createToolSchema.partial();
export type UpdateToolInput = z.infer<typeof updateToolSchema>;
