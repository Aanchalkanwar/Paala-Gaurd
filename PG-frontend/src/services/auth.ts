// Authentication service. Uses Amazon Cognito through AWS Amplify when a user pool is
// configured (VITE_COGNITO_USER_POOL_ID + VITE_COGNITO_CLIENT_ID); otherwise a local demo
// session so the app can be presented before the pool exists.
import type { AuthUser } from "@/types";
import { COGNITO_CLIENT_ID, COGNITO_USER_POOL_ID, IS_DEMO_AUTH } from "./config";

const DEMO_KEY = "paala.demo-session";

export type SignUpOutcome = { status: "signed-in" } | { status: "confirm"; email: string };

let amplifyReady: Promise<typeof import("aws-amplify/auth")> | undefined;

// Amplify is loaded on demand so demo mode never downloads it.
function cognito() {
  amplifyReady ??= (async () => {
    const [{ Amplify }, authModule] = await Promise.all([
      import("aws-amplify"),
      import("aws-amplify/auth"),
    ]);
    Amplify.configure({
      Auth: {
        Cognito: {
          userPoolId: COGNITO_USER_POOL_ID!,
          userPoolClientId: COGNITO_CLIENT_ID!,
          loginWith: { email: true },
        },
      },
    });
    return authModule;
  })();
  return amplifyReady;
}

function readDemo(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DEMO_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function nameFromEmail(email: string) {
  const local = email.split("@")[0] ?? "Farmer";
  const word = local.replace(/[._-]+/g, " ").trim() || "Farmer";
  return word.replace(/\b\w/g, (c) => c.toUpperCase());
}

export const auth = {
  isDemo: IS_DEMO_AUTH,

  async getCurrentUser(): Promise<AuthUser | null> {
    if (IS_DEMO_AUTH) return readDemo();
    try {
      const a = await cognito();
      await a.getCurrentUser();
      const attrs = await a.fetchUserAttributes();
      const email = attrs.email ?? "";
      return { email, name: attrs.name ?? nameFromEmail(email) };
    } catch {
      return null;
    }
  },

  async signIn(email: string, password: string): Promise<AuthUser> {
    if (IS_DEMO_AUTH) {
      const user = { email, name: readDemo()?.email === email ? readDemo()!.name : nameFromEmail(email) };
      window.localStorage.setItem(DEMO_KEY, JSON.stringify(user));
      return user;
    }
    const a = await cognito();
    const result = await a.signIn({ username: email, password });
    if (!result.isSignedIn) {
      if (result.nextStep.signInStep === "CONFIRM_SIGN_UP") {
        throw new Error("Please confirm your email with the code we sent before signing in.");
      }
      throw new Error("This account needs an extra sign-in step that is not supported here yet.");
    }
    const user = await auth.getCurrentUser();
    if (!user) throw new Error("Signed in, but the profile could not be loaded.");
    return user;
  },

  async signUp(name: string, email: string, password: string): Promise<SignUpOutcome> {
    if (IS_DEMO_AUTH) {
      window.localStorage.setItem(DEMO_KEY, JSON.stringify({ name, email }));
      return { status: "signed-in" };
    }
    const a = await cognito();
    const result = await a.signUp({
      username: email,
      password,
      options: { userAttributes: { email, name } },
    });
    if (result.isSignUpComplete) {
      await auth.signIn(email, password);
      return { status: "signed-in" };
    }
    return { status: "confirm", email };
  },

  async confirmSignUp(email: string, code: string, password: string): Promise<void> {
    const a = await cognito();
    await a.confirmSignUp({ username: email, confirmationCode: code });
    await auth.signIn(email, password);
  },

  async signOut(): Promise<void> {
    if (IS_DEMO_AUTH) {
      window.localStorage.removeItem(DEMO_KEY);
      return;
    }
    const a = await cognito();
    await a.signOut();
  },

  /** Bearer token for backend requests; undefined in demo mode. */
  async getIdToken(): Promise<string | undefined> {
    if (IS_DEMO_AUTH) return undefined;
    try {
      const a = await cognito();
      const session = await a.fetchAuthSession();
      return session.tokens?.idToken?.toString();
    } catch {
      return undefined;
    }
  },
};
