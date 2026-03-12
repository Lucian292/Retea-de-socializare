const trimTrailingSlash = (value: string) => value.replace(/\/$/, "");

export const appConfig = {
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? "SocialNetwork",
  apiUrl: trimTrailingSlash(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"),
  signalrUrl: trimTrailingSlash(process.env.NEXT_PUBLIC_SIGNALR_URL ?? "http://localhost:5000"),
};
