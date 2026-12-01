import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({ month: z.string().regex(/^\d{4}-\d{2}-01$/), amount: z.number().nonnegative().max(999999999999) }).strict();
export type InputType = z.infer<typeof schema>;
export type OutputType = { saved: true };
export const postBudget = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/budget", { method: "POST", body: superjson.stringify(schema.parse(body)), ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!response.ok) { const e = superjson.parse<{error:string}>(await response.text()); throw new Error(e.error); }
  return superjson.parse<OutputType>(await response.text());
};