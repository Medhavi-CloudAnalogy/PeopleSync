"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Eye, EyeOff, KeyRound, Smartphone } from "lucide-react";
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult,
} from "firebase/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/providers/AuthProvider";
import { authErrorMessage } from "@/lib/auth-errors";
import { auth } from "@/lib/firebase";

type LoginStep = "options" | "password" | "phone" | "code";

const countryCodes = [
  { country: "India", flag: "🇮🇳", code: "+91" },
  { country: "United States", flag: "🇺🇸", code: "+1" },
  { country: "United Kingdom", flag: "🇬🇧", code: "+44" },
  { country: "United Arab Emirates", flag: "🇦🇪", code: "+971" },
  { country: "Australia", flag: "🇦🇺", code: "+61" },
];

function MicrosoftIcon() {
  return (
    <svg viewBox="0 0 23 23" className="size-5" aria-hidden="true">
      <rect x="1" y="1" width="10" height="10" fill="#F25022" />
      <rect x="12" y="1" width="10" height="10" fill="#7FBA00" />
      <rect x="1" y="12" width="10" height="10" fill="#00A4EF" />
      <rect x="12" y="12" width="10" height="10" fill="#FFB900" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
      <path fill="#FF3D00" d="M6.306 14.691 12.877 19.51C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
      <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l6.193 5.236C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { firebaseUser, loading, login, loginWithGoogle, loginWithMicrosoft } = useAuth();
  const recaptchaVerifier = useRef<RecaptchaVerifier | null>(null);
  const [step, setStep] = useState<LoginStep>("options");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && firebaseUser) router.replace("/dashboard");
  }, [loading, firebaseUser, router]);

  useEffect(() => {
    return () => recaptchaVerifier.current?.clear();
  }, []);

  const passwordLogin = useMutation({
    mutationKey: ["auth", "password-login"],
    mutationFn: ({ loginEmail, loginPassword }: { loginEmail: string; loginPassword: string }) =>
      login(loginEmail, loginPassword),
    onMutate: () => setError(""),
    onError: (err) => setError(authErrorMessage(err)),
  });

  const socialLogin = useMutation({
    mutationKey: ["auth", "social-login"],
    mutationFn: (signIn: () => Promise<void>) => signIn(),
    onMutate: () => setError(""),
    onError: (err) => setError(authErrorMessage(err)),
  });

  const sendPhoneCode = useMutation({
    mutationKey: ["auth", "send-phone-code"],
    mutationFn: async (fullPhoneNumber: string) => {
      auth.useDeviceLanguage();
      const verifier =
        recaptchaVerifier.current ??
        new RecaptchaVerifier(auth, "phone-recaptcha-container", { size: "invisible" });
      recaptchaVerifier.current = verifier;
      return signInWithPhoneNumber(auth, fullPhoneNumber, verifier);
    },
    onMutate: () => setError(""),
    onSuccess: (result) => {
      setConfirmationResult(result);
      setStep("code");
    },
    onError: (err) => {
      clearRecaptcha();
      setError(authErrorMessage(err));
    },
  });

  const confirmPhoneCode = useMutation({
    mutationKey: ["auth", "confirm-phone-code"],
    mutationFn: ({ result, code }: { result: ConfirmationResult; code: string }) =>
      result.confirm(code),
    onMutate: () => setError(""),
    onError: (err) => setError(authErrorMessage(err)),
  });

  const submitting =
    passwordLogin.isPending ||
    socialLogin.isPending ||
    sendPhoneCode.isPending ||
    confirmPhoneCode.isPending;

  function clearRecaptcha() {
    recaptchaVerifier.current?.clear();
    recaptchaVerifier.current = null;
  }

  function showStep(nextStep: LoginStep) {
    setError("");
    if (nextStep !== "code") {
      clearRecaptcha();
      setConfirmationResult(null);
      setVerificationCode("");
    }
    setStep(nextStep);
  }

  function handlePasswordLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    passwordLogin.mutate({ loginEmail: email.trim(), loginPassword: password });
  }

  function handleSendCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fullPhoneNumber = `${countryCode}${phoneNumber.replace(/\D/g, "")}`;
    sendPhoneCode.mutate(fullPhoneNumber);
  }

  function handleConfirmCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!confirmationResult) return;
    confirmPhoneCode.mutate({ result: confirmationResult, code: verificationCode.trim() });
  }

  function handleSocialSignIn(signIn: () => Promise<void>) {
    socialLogin.mutate(signIn);
  }

  function renderOtherOptionsLink() {
    return (
      <button
        type="button"
        onClick={() => showStep("options")}
        className="inline-flex items-center gap-2 text-sm text-[#604bb5] hover:text-[#49369e] focus-visible:outline-none focus-visible:underline"
      >
        <ArrowLeft className="size-4" />
        Other login options
      </button>
    );
  }

  return (
    <main className="grid min-h-dvh bg-white text-slate-900 lg:grid-cols-[minmax(0,1fr)_clamp(360px,24vw,440px)]">
      <aside className="relative hidden min-h-dvh overflow-hidden bg-[#C9E1F5] lg:block">
        <Image
          src="/peoplesync_cloud_illustration.png"
          alt="PeopleSync sign-in illustration"
          fill
          priority
          sizes="(min-width: 1024px) calc(100vw - 440px), 0px"
          className="object-cover"
        />
      </aside>
      <section
        className={`mx-auto min-h-dvh w-full px-5 sm:px-8 ${
          step === "phone" ? "max-w-[344px]" : "max-w-110 pt-35 sm:pt-35"
        }`}
        style={step === "phone" ? { paddingTop: "160px" } : undefined}
      >
        {step !== "phone" && (
          <Link href="/" aria-label="PeopleSync home" className="mx-auto mb-7 block size-14.5">
            <Image
              src="/logo-icon.png"
              alt="PeopleSync"
              width={58}
              height={58}
              className="size-full object-contain"
              priority
            />
          </Link>
        )}

        <h1 className={`font-medium leading-6 tracking-[-0.02em] ${step === "phone" ? "mb-4 text-[17px]" : "mb-7 text-[18px]"}`}>
          {step === "phone"
            ? "Login to PeopleSync"
            : step === "code"
              ? "Enter verification code"
              : step === "password"
                ? "Login to PeopleSync"
                : "Sign in to PeopleSync"}
        </h1>

        {step === "options" && (
          <div className="space-y-3">
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full justify-center gap-2.5 rounded-[3px] border-slate-200 bg-white font-normal text-slate-800 hover:bg-slate-50 dark:border-slate-200 dark:bg-white dark:text-slate-800 dark:hover:bg-slate-50"
              disabled={submitting}
              onClick={() => void handleSocialSignIn(loginWithMicrosoft)}
            >
              <MicrosoftIcon />
              Continue with Microsoft
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full justify-center gap-2.5 rounded-[3px] border-slate-200 bg-white font-normal text-slate-800 hover:bg-slate-50 dark:border-slate-200 dark:bg-white dark:text-slate-800 dark:hover:bg-slate-50"
              disabled={submitting}
              onClick={() => void handleSocialSignIn(loginWithGoogle)}
            >
              <GoogleIcon />
              Continue with Google
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full justify-center gap-2.5 rounded-[3px] border-slate-200 bg-white font-normal text-slate-800 hover:bg-slate-50 dark:border-slate-200 dark:bg-white dark:text-slate-800 dark:hover:bg-slate-50"
              onClick={() => showStep("password")}
            >
              <KeyRound className="size-5 text-[#7047e8]" aria-hidden="true" />
              Continue with Password
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full justify-center gap-2.5 rounded-[3px] border-slate-200 bg-white font-normal text-slate-800 hover:bg-slate-50 dark:border-slate-200 dark:bg-white dark:text-slate-800 dark:hover:bg-slate-50"
              onClick={() => showStep("phone")}
            >
              <Smartphone className="size-5 text-[#5b9edb]" />
              Continue with Mobile
            </Button>
          </div>
        )}

        {step === "password" && (
          <form onSubmit={handlePasswordLogin} className="space-y-2.5">
            <div>
              <Label htmlFor="email" className="sr-only">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                placeholder="Email"
                className="`h-14.5 rounded-[3px] border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 dark:border-slate-300 dark:bg-white dark:text-slate-900 dark:placeholder:text-slate-400"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="password" className="sr-only">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="Password"
                  className="`h-14.5 rounded-[3px] border-slate-300 bg-white pr-10 text-slate-900 placeholder:text-slate-400 dark:border-slate-300 dark:bg-white dark:text-slate-900 dark:placeholder:text-slate-400"
                  aria-label="Password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-500"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button
              type="submit"
              className="h-12 w-full rounded-[3px] bg-[#5b49b7] text-white hover:bg-[#4d3ca3]"
              disabled={submitting}
            >
              {submitting ? "Logging in..." : "Login"}
            </Button>
            <Link href="/forgot-password" className="block text-sm text-[#604bb5] hover:underline">
              Forgot password?
            </Link>
            {renderOtherOptionsLink()}
          </form>
        )}

        {step === "phone" && (
          <form onSubmit={handleSendCode} className="space-y-2.5">
            <div className="flex h-[58px] items-center rounded-[3px] border border-slate-300 focus-within:border-[#604bb5] focus-within:ring-1 focus-within:ring-[#604bb5]">
              <label htmlFor="country-code" className="sr-only">Country calling code</label>
              <select
                id="country-code"
                aria-label="Country calling code"
                value={countryCode}
                onChange={(event) => setCountryCode(event.target.value)}
                className="h-full w-[96px] shrink-0 rounded-none border-0 bg-transparent px-2 text-sm text-slate-700 outline-none focus:ring-0"
              >
                {countryCodes.map(({ country, flag, code }) => (
                  <option key={country} value={code}>{flag} {code}</option>
                ))}
              </select>
              <label htmlFor="phone-number" className="sr-only">Mobile number</label>
              <input
                id="phone-number"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder="Enter Mobile Number"
                required
                value={phoneNumber}
                onChange={(event) => setPhoneNumber(event.target.value)}
                className="h-full min-w-0 flex-1 border-0 bg-transparent px-3 text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
            </div>
            <div id="phone-recaptcha-container" className="absolute size-0 overflow-hidden" />
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button
              type="submit"
              className="h-12 w-full rounded-[3px] bg-[#5b49b7] text-white hover:bg-[#4d3ca3]"
              disabled={submitting}
            >
              {submitting ? "Sending..." : "Send OTP"}
            </Button>
            <div className="pt-5">{renderOtherOptionsLink()}</div>
          </form>
        )}

        {step === "code" && (
          <form onSubmit={handleConfirmCode} className="space-y-3">
            <p className="text-sm leading-5 text-slate-600">
              Enter the code sent to {countryCode} {phoneNumber}.
            </p>
            <div className="space-y-2">
              <Label htmlFor="verification-code">Verification code</Label>
              <Input
                id="verification-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                required
                value={verificationCode}
                className="dark:border-slate-300 dark:bg-white dark:text-slate-900"
                onChange={(event) => setVerificationCode(event.target.value)}
              />
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button
              type="submit"
              className="h-12 w-full rounded-[3px] bg-[#5b49b7] text-white hover:bg-[#4d3ca3]"
              disabled={submitting}
            >
              {submitting ? "Verifying..." : "Verify OTP"}
            </Button>
            <button
              type="button"
              className="block text-sm text-[#604bb5] hover:underline"
              onClick={() => showStep("phone")}
            >
              Use a different number
            </button>
            {renderOtherOptionsLink()}
          </form>
        )}
      </section>
    </main>
  );
}
