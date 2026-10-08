export function authErrorMessage(err: unknown): string {
  const code = (err as { code?: unknown })?.code;
  if (typeof code !== "string") {
    return "Something went wrong. Please try again.";
  }

  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password.";
    case "auth/too-many-requests":
      return "Too many attempts. Try again later.";
    case "auth/network-request-failed":
      return "Network error. Check your connection.";
    case "auth/invalid-phone-number":
    case "auth/missing-phone-number":
      return "Enter a valid phone number with its country code.";
    case "auth/invalid-app-credential":
    case "auth/missing-app-credential":
    case "auth/captcha-check-failed":
    case "auth/invalid-recaptcha-token":
    case "auth/missing-recaptcha-token":
      return "Firebase could not verify reCAPTCHA. Complete the checkbox again. If it keeps failing, check the Firebase project's phone sign-in and reCAPTCHA settings.";
    case "auth/missing-client-identifier":
      return "Firebase could not verify this app. Confirm this website's domain is authorized in Firebase Authentication.";
    case "auth/app-not-authorized":
      return "This app is not authorized for Firebase phone sign-in. Check the Firebase API key restrictions and authorized domains.";
    case "auth/invalid-api-key":
    case "auth/project-not-found":
      return "Firebase project configuration is invalid. Verify the web app's Firebase API key and project settings.";
    case "auth/billing-not-enabled":
      return "Firebase requires billing to send SMS for this project. Check the project's billing status in Firebase Console.";
    case "auth/internal-error":
      return "Firebase could not send the SMS. Check Firebase phone authentication, SMS region policy, billing, and API key restrictions.";
    case "auth/requests-to-this-api-identitytoolkit-method-are-blocked":
      return "Firebase blocked this phone-auth request. Check that the Identity Toolkit API is allowed by the web API key restrictions.";
    case "auth/invalid-verification-code":
      return "That verification code is incorrect. Check the SMS and try again.";
    case "auth/code-expired":
      return "That verification code has expired. Request a new code.";
    case "auth/invalid-verification-id":
      return "This verification session has expired. Go back and request a new code.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized for Firebase phone sign-in.";
    case "auth/operation-not-allowed":
      return "Phone sign-in is not enabled for this Firebase project.";
    case "auth/quota-exceeded":
      return "Firebase SMS quota is exhausted. Check the project's SMS limits and billing, then try again later.";
    case "auth/second-factor-already-in-use":
    case "auth/maximum-second-factor-count-exceeded":
      return "This phone number cannot be used for sign-in on this account. Contact your administrator.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return ""; // user closed the popup, so show nothing
    case "auth/account-exists-with-different-credential":
      return "An account with this email already exists. Sign in with your original method.";
    default:
      return `Firebase sign-in failed (${code}). Check the Firebase Authentication settings and try again.`;
  }
}