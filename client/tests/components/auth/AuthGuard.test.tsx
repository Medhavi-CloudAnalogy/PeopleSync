import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

const auth = vi.hoisted(() => ({ useAuth: vi.fn() }));
vi.mock("@/providers/AuthProvider", () => auth);
const me = vi.hoisted(() => ({ useMe: vi.fn() }));
vi.mock("@/hooks/auth/useMe", () => me);

import AuthGuard from "@/components/auth/AuthGuard";

const logout = vi.fn();
function renderGuard(a: Record<string, unknown>, m: Record<string, unknown> = {}) {
  auth.useAuth.mockReturnValue({ firebaseUser: { uid: "u1" }, loading: false, logout, ...a });
  me.useMe.mockReturnValue({ isLoading: false, isError: false, ...m });
  return render(<AuthGuard><p>secret page</p></AuthGuard>);
}

beforeEach(() => {
  replace.mockReset();
  logout.mockReset();
});

describe("AuthGuard", () => {
  it("renders children for a signed-in user with an account", () => {
    renderGuard({});
    expect(screen.getByText("secret page")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("shows a skeleton and no children while auth is loading", () => {
    renderGuard({ loading: true });
    expect(screen.queryByText("secret page")).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("redirects signed-out users to login and never shows children", () => {
    renderGuard({ firebaseUser: null });
    expect(screen.queryByText("secret page")).not.toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith("/login");
  });

  it("waits for the profile before showing children", () => {
    renderGuard({}, { isLoading: true });
    expect(screen.queryByText("secret page")).not.toBeInTheDocument();
  });

  it("blocks users without a PeopleSync account and lets them sign out", async () => {
    renderGuard({}, { isError: true });
    expect(screen.queryByText("secret page")).not.toBeInTheDocument();
    expect(screen.getByText(/no access to PeopleSync/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(logout).toHaveBeenCalledTimes(1);
  });
});
