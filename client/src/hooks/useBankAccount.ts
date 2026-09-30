import { useMutation, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

export type BankAccountInput = {
  accountHolder: string;
  bankName: string;
  ifsc: string;
  accountNumber: string;
};

export function useSetBankAccount(employeeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: BankAccountInput) =>
      gqlRequest<{ setBankAccount: { id: string } }>(
        `mutation ($employeeId: ID!, $input: BankAccountInput!) {
          setBankAccount(employeeId: $employeeId, input: $input) { id }
        }`,
        { employeeId, input }
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employee", employeeId] }),
  });
}