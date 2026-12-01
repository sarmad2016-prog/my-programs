import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  title: z.string().trim().min(1).max(160),
  categoryId: z.string().min(1),
  kind: z.enum(["expense", "income"]),
  amount: z.number().positive().max(999999999999),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  method: z.enum(["cash", "transfer", "card"]).default("cash"),
}).strict();
export type InputType = z.infer<typeof schema>;
export type OutputType = { id: string };
export const postTransaction = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/transactions", { method: "POST", body: superjson.stringify(schema.parse(body)), ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!response.ok) { const e = superjson.parse<{error:string}>(await response.text()); throw new Error(e.error); }
  return superjson.parse<OutputType>(await response.text());
};