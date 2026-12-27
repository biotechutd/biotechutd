export type Env = {
  ASSETS: Fetcher;
  DISCORD_WEBHOOK_URL?: string;
  CONTACT_RATE_LIMIT: RateLimit;
  TURNSTILE_SECRET_KEY?: string;
  GOOGLE_SERVICE_ACCOUNT_EMAIL?: string;
  GOOGLE_PRIVATE_KEY?: string;
  GOOGLE_SHEET_ID?: string;
};

export type ContactRequest = {
  name: string;
  email: string;
  message: string;
};
