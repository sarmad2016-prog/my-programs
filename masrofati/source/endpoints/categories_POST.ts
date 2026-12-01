import { db } from "../helpers/db";
import { schema } from "./categories_POST.schema";
import superjson from "superjson";
export async function handle(request: Request) {
  try {
    const input = schema.parse(superjson.parse(await request.text()));
    const row = await db.insertInto("categories").values({ name: input.name, kind: input.kind }).returning("id").executeTakeFirstOrThrow();
    return new Response(superjson.stringify({ id: String(row.id) }));
  } catch (error) {
    console.error("category create failed", error);
    return new Response(superjson.stringify({ error: "تعذر إضافة التصنيف. قد يكون الاسم مستخدماً مسبقاً." }), { status: 400 });
  }
}