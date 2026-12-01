import { db } from "../helpers/db";
import { schema } from "./transactions_POST.schema";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const input = schema.parse(superjson.parse(await request.text()));
    const category = await db.selectFrom("categories").select(["id", "kind"]).where("id", "=", input.categoryId).executeTakeFirst();
    if (!category || category.kind !== input.kind) return new Response(superjson.stringify({ error: "التصنيف غير صالح لهذا النوع" }), { status: 400 });
    const row = await db.insertInto("transactions").values({ title: input.title, categoryId: input.categoryId, kind: input.kind, amount: input.amount, transactionDate: input.date, paymentMethod: input.method }).returning("id").executeTakeFirstOrThrow();
    return new Response(superjson.stringify({ id: String(row.id) }));
  } catch (error) {
    console.error("transaction create failed", error);
    return new Response(superjson.stringify({ error: "تعذر حفظ الحركة. تحقق من البيانات وحاول مجدداً." }), { status: 400 });
  }
}