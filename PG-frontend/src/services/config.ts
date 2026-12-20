// Publishable, browser-safe settings. When a value is missing the app stays in demo mode.
const env = import.meta.env as Record<string, string | undefined>;

const clean = (value: string | undefined) => (value && value.trim() ? value.trim() : undefined);

export const API_BASE_URL = clean(env["VITE_API_BASE_URL"])?.replace(/\/+$/, "");
export const COGNITO_USER_POOL_ID = clean(env["VITE_COGNITO_USER_POOL_ID"]);
export const COGNITO_CLIENT_ID = clean(env["VITE_COGNITO_CLIENT_ID"]);

/** True until the team's backend URL is configured: all data is local mock data. */
export const IS_DEMO_DATA = !API_BASE_URL;
/** True until a Cognito user pool is configured: sign-in is a local demo session. */
export const IS_DEMO_AUTH = !(COGNITO_USER_POOL_ID && COGNITO_CLIENT_ID);
