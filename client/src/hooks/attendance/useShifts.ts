import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

export type Shift = {
  id: string;
  name: string;
  startTime: string; // "HH:mm", company timezone
  endTime: string;
  graceMinutes: number;
  fullDayMinutes: number;
  halfDayMinutes: number;
  breakMinutes: number;
  isDefault: boolean;
  isActive: boolean;
};

/** Omitted numbers default on the server to 15 / 480 / 240. halfDayMinutes must be below fullDayMinutes. */
export type ShiftInput = {
  name: string;
  startTime: string;
  endTime: string;
  graceMinutes?: number;
  fullDayMinutes?: number;
  halfDayMinutes?: number;
  breakMinutes?: number;
};

const FIELDS = `id name startTime endTime graceMinutes fullDayMinutes halfDayMinutes breakMinutes isDefault isActive`;

/** HR roles only (the server rejects everyone else): pass enabled = false for other roles. */
export function useShifts(enabled = true) {
  return useQuery({
    queryKey: ["shifts"],
    enabled,
    queryFn: async () => {
      const data = await gqlRequest<{ shifts: Shift[] }>(`query { shifts { ${FIELDS} } }`);
      return data.shifts;
    },
  });
}

function useShiftMutation<V extends Record<string, unknown>, R>(query: string, field: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: V) => (await gqlRequest<Record<string, R>>(query, vars))[field],
    onSuccess: () => qc.invalidateQueries({ queryKey: ["shifts"] }),
  });
}

export const useCreateShift = () =>
  useShiftMutation<{ input: ShiftInput }, Shift>(
    `mutation ($input: ShiftInput!) { createShift(input: $input) { ${FIELDS} } }`,
    "createShift"
  );

export const useUpdateShift = () =>
  useShiftMutation<{ id: string; input: ShiftInput }, Shift>(
    `mutation ($id: ID!, $input: ShiftInput!) { updateShift(id: $id, input: $input) { ${FIELDS} } }`,
    "updateShift"
  );

export const useSetDefaultShift = () =>
  useShiftMutation<{ id: string }, Shift>(
    `mutation ($id: ID!) { setDefaultShift(id: $id) { ${FIELDS} } }`,
    "setDefaultShift"
  );

export const useSetShiftActive = () =>
  useShiftMutation<{ id: string; isActive: boolean }, Shift>(
    `mutation ($id: ID!, $isActive: Boolean!) { setShiftActive(id: $id, isActive: $isActive) { ${FIELDS} } }`,
    "setShiftActive"
  );

/** shiftId = null puts the employee back on the company default shift. */
export function useAssignShift() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { employeeId: string; shiftId: string | null }) =>
      gqlRequest<{ assignShift: boolean }>(
        `mutation ($employeeId: ID!, $shiftId: ID) { assignShift(employeeId: $employeeId, shiftId: $shiftId) }`,
        vars
      ),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["shifts"] });
      qc.invalidateQueries({ queryKey: ["employee", vars.employeeId] });
    },
  });
}