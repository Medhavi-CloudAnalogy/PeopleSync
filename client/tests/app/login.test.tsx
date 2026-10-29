import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <span role="img" aria-label={alt} />,
}));

const firebase = vi.hoisted(() => ({
  clear: vi.fn(),
  signInWithPhoneNumber: vi.fn(),
  deviceLanguage: vi.fn(),
}));
vi.mock("firebase/auth", () => ({
  RecaptchaVerifier: class {
    clear = firebase.clear;
  },
  signInWithPhoneNumber: firebase.signInWithPhoneNumber,
}));
vi.mock("@/lib/firebase", () => ({ auth: { useDeviceLanguage: firebase.deviceLanguage } }));

const authCtx = vi.hoisted(() => ({ useAuth: vi.fn() }));
vi.mock("@/providers/AuthProvider", () => authCtx);

import LoginPage from "@/app/login/page";

const login = vi.fn();
const loginWithGoogle = vi.fn();
const loginWithMicrosoft = vi.fn();

function renderLogin(auth: Record<string, unknown> = {}) {
  authCtx.useAuth.mockReturnValue({
    firebaseUser: null,
    loading: false,
    login,
    loginWithGoogle,
    loginWithMicrosoft,
    ...auth,
  });
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <LoginPage />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  [replace, login, loginWithGoogle, loginWithMicrosoft, firebase.clear, firebase.signInWithPhoneNumber].forEach((m) => m.mockReset());
  login.mockResolvedValue(undefined);
  loginWithGoogle.mockResolvedValue(undefined);
  loginWithMicrosoft.mockResolvedValue(undefined);
});

const openPassword = async () => {
  renderLogin();
  await userEvent.click(screen.getByRole("button", { name: /continue with password/i }));
};
const openPhone = async () => {
  renderLogin();
  await userEvent.click(screen.getByRole("button", { name: /continue with mobile/i }));
};

describe("login options", () => {
  it("offers all four sign-in methods", () => {
    renderLogin();
    expect(screen.getByRole("heading", { name: "Sign in to PeopleSync" })).toBeInTheDocument();
    for (const name of [/microsoft/i, /google/i, /password/i, /mobile/i]) {
      expect(screen.getByRole("button", { name })).toBeEnabled();
    }
  });

  it("redirects an already signed-in user to the dashboard", () => {
    renderLogin({ firebaseUser: { uid: "u1" } });
    expect(replace).toHaveBeenCalledWith("/dashboard");
  });

  it("does not redirect while auth is still loading", () => {
    renderLogin({ firebaseUser: { uid: "u1" }, loading: true });
    expect(replace).not.toHaveBeenCalled();
  });

  it("starts Google and Microsoft sign-in", async () => {
    renderLogin();
    await userEvent.click(screen.getByRole("button", { name: /google/i }));
    await userEvent.click(screen.getByRole("button", { name: /microsoft/i }));
    expect(loginWithGoogle).toHaveBeenCalledTimes(1);
    expect(loginWithMicrosoft).toHaveBeenCalledTimes(1);
  });

});

describe("password login", () => {
  it("trims the email and signs in", async () => {
    await openPassword();
    await userEvent.type(screen.getByPlaceholderText("Email"), "  asha@acme.com ");
    await userEvent.type(screen.getByLabelText("Password", { selector: "input" }), "s3cret!");
    await userEvent.click(screen.getByRole("button", { name: "Login" }));
    await waitFor(() => expect(login).toHaveBeenCalledWith("asha@acme.com", "s3cret!"));
  });

  it("shows one generic message for bad credentials", async () => {
    login.mockRejectedValue({ code: "auth/user-not-found" });
    await openPassword();
    await userEvent.type(screen.getByPlaceholderText("Email"), "a@b.com");
    await userEvent.type(screen.getByLabelText("Password", { selector: "input" }), "x");
    await userEvent.click(screen.getByRole("button", { name: "Login" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password.");
  });

  it("toggles password visibility", async () => {
    await openPassword();
    const input = screen.getByLabelText("Password", { selector: "input" });
    expect(input).toHaveAttribute("type", "password");
    await userEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(input).toHaveAttribute("type", "text");
    await userEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(input).toHaveAttribute("type", "password");
  });

  it("links to password reset and back to the options", async () => {
    await openPassword();
    expect(screen.getByRole("link", { name: "Forgot password?" })).toHaveAttribute("href", "/forgot-password");
    await userEvent.click(screen.getByRole("button", { name: /other login options/i }));
    expect(screen.getByRole("heading", { name: "Sign in to PeopleSync" })).toBeInTheDocument();
  });

  it("requires both fields", async () => {
    await openPassword();
    expect(screen.getByPlaceholderText("Email")).toBeRequired();
    expect(screen.getByLabelText("Password", { selector: "input" })).toBeRequired();
  });
});

describe("phone login", () => {
  const sendCode = async (number = "98765 43210") => {
    await openPhone();
    await userEvent.type(screen.getByPlaceholderText("Enter Mobile Number"), number);
    await userEvent.click(screen.getByRole("button", { name: "Send OTP" }));
  };

  it("defaults to +91 and offers other country codes", async () => {
    await openPhone();
    const select = screen.getByLabelText("Country calling code") as HTMLSelectElement;
    expect(select.value).toBe("+91");
    expect(select.options.length).toBeGreaterThan(1);
  });

  it("sends the code to the full international number without punctuation", async () => {
    firebase.signInWithPhoneNumber.mockResolvedValue({ confirm: vi.fn() });
    await sendCode("(987) 654-3210");
    await waitFor(() => expect(firebase.signInWithPhoneNumber).toHaveBeenCalled());
    expect(firebase.signInWithPhoneNumber.mock.calls[0][1]).toBe("+919876543210");
    expect(await screen.findByRole("heading", { name: "Enter verification code" })).toBeInTheDocument();
  });

  it("confirms the entered code", async () => {
    const confirm = vi.fn().mockResolvedValue({});
    firebase.signInWithPhoneNumber.mockResolvedValue({ confirm });
    await sendCode();
    await userEvent.type(await screen.findByLabelText("Verification code"), "123456");
    await userEvent.click(screen.getByRole("button", { name: "Verify OTP" }));
    await waitFor(() => expect(confirm).toHaveBeenCalledWith("123456"));
  });

  it("only accepts digits in the verification code", async () => {
    const confirm = vi.fn();
    firebase.signInWithPhoneNumber.mockResolvedValue({ confirm });
    await sendCode();
    await userEvent.type(await screen.findByLabelText("Verification code"), "12 34");
    await userEvent.click(screen.getByRole("button", { name: "Verify OTP" }));
    expect(confirm).not.toHaveBeenCalled();
  });

  it("shows a message for a wrong code and stays on the code step", async () => {
    firebase.signInWithPhoneNumber.mockResolvedValue({ confirm: vi.fn().mockRejectedValue({ code: "auth/invalid-verification-code" }) });
    await sendCode();
    await userEvent.type(await screen.findByLabelText("Verification code"), "000000");
    await userEvent.click(screen.getByRole("button", { name: "Verify OTP" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/incorrect/i);
    expect(screen.getByLabelText("Verification code")).toBeInTheDocument();
  });

  it("shows an error and resets the captcha when sending fails", async () => {
    firebase.signInWithPhoneNumber.mockRejectedValue({ code: "auth/invalid-phone-number" });
    await sendCode("1");
    expect(await screen.findByRole("alert")).toHaveTextContent(/valid phone number/i);
    expect(firebase.clear).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Send OTP" })).toBeInTheDocument();
  });

  it("lets the user edit the number after going back, keeping what they typed", async () => {
    firebase.signInWithPhoneNumber.mockResolvedValue({ confirm: vi.fn() });
    await sendCode();
    await userEvent.click(await screen.findByRole("button", { name: "Use a different number" }));
    expect(screen.getByPlaceholderText("Enter Mobile Number")).toHaveValue("98765 43210");
    expect(firebase.clear).toHaveBeenCalled();
  });
});
