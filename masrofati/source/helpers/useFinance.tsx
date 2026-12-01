import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getFinance } from "../endpoints/finance_GET.schema";
import { postTransaction } from "../endpoints/transactions_POST.schema";
import { postBudget } from "../endpoints/budget_POST.schema";
import { postCategory } from "../endpoints/categories_POST.schema";

export function useFinance() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["finance"], queryFn: () => getFinance(), placeholderData: previous => previous });
  const transaction = useMutation({ mutationFn: postTransaction, onSuccess: () => client.invalidateQueries({ queryKey: ["finance"] }) });
  const budget = useMutation({ mutationFn: postBudget, onSuccess: () => client.invalidateQueries({ queryKey: ["finance"] }) });
  const category = useMutation({ mutationFn: postCategory, onSuccess: () => client.invalidateQueries({ queryKey: ["finance"] }) });
  return { ...query, addTransaction: transaction.mutateAsync, isSaving: transaction.isPending, saveBudget: budget.mutateAsync, isSavingBudget: budget.isPending, addCategory: category.mutateAsync, isSavingCategory: category.isPending };
}