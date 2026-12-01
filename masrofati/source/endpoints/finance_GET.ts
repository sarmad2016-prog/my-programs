import { db } from "../helpers/db";
import superjson from "superjson";

export async function handle() {
  try {
    const [transactions, categories, budgetRow] = await Promise.all([
      db.selectFrom("transactions").leftJoin("categories", "categories.id", "transactions.categoryId").select([
        "transactions.id", "transactions.title", "transactions.kind", "transactions.amount", "transactions.transactionDate", "transactions.paymentMethod", "categories.name as categoryName"
      ]).orderBy("transactions.transactionDate", "desc").orderBy("transactions.createdAt", "desc").limit(300).execute(),
      db.selectFrom("categories").select(["id", "name", "kind", "color"]).orderBy("name").execute(),
      db.selectFrom("budgets").select("amount").orderBy("month", "desc").limit(1).executeTakeFirst(),
    ]);
    return new Response(superjson.stringify({
      transactions: transactions.map(x => ({ id: String(x.id), title: x.title, category: x.categoryName ?? "منوعات", date: new Date(x.transactionDate).toISOString().slice(0, 10), amount: Number(x.amount), kind: x.kind, method: x.paymentMethod })),
      categories: categories.map(x => ({ id: String(x.id), name: x.name, kind: x.kind, color: x.color })),
      budget: Number(budgetRow?.amount ?? 0),
    }));
  } catch (error) {
    console.error("finance GET failed", error);
    return new Response(superjson.stringify({ error: "تعذر تحميل البيانات المالية" }), { status: 500 });
  }
}