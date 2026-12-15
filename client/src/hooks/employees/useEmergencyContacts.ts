import { useMutation, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

export type EmergencyContact = {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  isPrimary: boolean;
};

export type EmergencyContactInput = {
  name: string;
  relationship: string;
  phone: string;
  isPrimary?: boolean;
};

export function useAddEmergencyContact(employeeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: EmergencyContactInput) =>
      gqlRequest<{ addEmergencyContact: EmergencyContact }>(
        `mutation ($employeeId: ID!, $input: EmergencyContactInput!) {
          addEmergencyContact(employeeId: $employeeId, input: $input) { id }
        }`,
        { employeeId, input }
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employee", employeeId] }),
  });
}

export function useRemoveEmergencyContact(employeeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      gqlRequest<{ removeEmergencyContact: boolean }>(
        `mutation ($id: ID!) { removeEmergencyContact(id: $id) }`,
        { id }
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employee", employeeId] }),
  });
}

export function useUpdateEmergencyContact(employeeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: EmergencyContactInput }) =>
      gqlRequest<{ updateEmergencyContact: EmergencyContact }>(
        `mutation ($id: ID!, $input: EmergencyContactInput!) {
          updateEmergencyContact(id: $id, input: $input) { id }
        }`,
        { id, input }
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["employee", employeeId] }),
  });
}