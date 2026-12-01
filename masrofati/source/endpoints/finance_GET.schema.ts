import superjson from "superjson";

export type OutputType = {
  transactions: Array<{ id: string; title: string; category: string; date: string; amount: number; kind: "expense" | "income"; method: string }>;
  categories: Array<{ id: string; name: string; kind: "expense" | "income"; color: string }>;
  budget: number;
};

export const getFinance = async (init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/finance", { method: "GET", ...init });
  if (!response.ok) throw new Error("تعذر تحميل البيانات المالية");
  return superjson.parse<OutputType>(await response.text());
};