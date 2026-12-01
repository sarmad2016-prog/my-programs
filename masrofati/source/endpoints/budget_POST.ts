import { db } from "../helpers/db";
import { schema } from "./budget_POST.schema";
import superjson from "superjson";
export async function handle(request: Request) {
  try {
    const input = schema.parse(superjson.parse(await request.text()));
    await db.insertInto("budgets").values({ month: input.month, amount: input.amount }).onConflict(oc => oc.column("month").doUpdateSet({ amount: input.amount })).execute();
    return new Response(superjson.stringify({ saved: true as const }));
  } catch (error) {
    console.error("budget save failed", error);
    return new Response(superjson.stringify({ error: "تعذر حفظ الميزانية" }), { status: 400 });
  }
}