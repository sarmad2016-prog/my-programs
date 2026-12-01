import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({ name: z.string().trim().min(1).max(50), kind: z.enum(["expense", "income"]) }).strict();
export type InputType = z.infer<typeof schema>;
export type OutputType = { id: string };
export const postCategory = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/categories", { method: "POST", body: superjson.stringify(schema.parse(body)), ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!response.ok) { const e = superjson.parse<{error:string}>(await response.text()); throw new Error(e.error); }
  return superjson.parse<OutputType>(await response.text());
};