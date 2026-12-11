import { vi } from "vitest";

export type MutationState = {
  mutate: ReturnType<typeof vi.fn>;
  reset: ReturnType<typeof vi.fn>;
  isPending: boolean;
  error: Error | null;
};

export const newMutation = (): MutationState => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false, error: null });

export const resetMutation = (m: MutationState) => {
  m.mutate.mockReset();
  m.reset.mockReset();
  m.isPending = false;
  m.error = null;
};

// Makes mutate succeed, so a panel's onSuccess handlers (toast, closing the dialog) run
export const succeedOnMutate = (m: MutationState) =>
  m.mutate.mockImplementation((_input: unknown, opts?: { onSuccess?: () => void }) => opts?.onSuccess?.());
