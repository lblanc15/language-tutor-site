export interface EmailMessage {
  to: string;
  subject: string;
  body: string;
  reply?: string;
}

export type EmailConfigResult =
  | { ok: true; adminEmail: string }
  | { ok: false; reason: "unconfigured" | "invalid-admin-email" };

/**
 * Contract for outbound transactional email providers.
 * Adapters must implement both methods to be wired into the API layer.
 */
export interface EmailPort {
  getConfig(): Promise<EmailConfigResult>;
  send(message: EmailMessage): Promise<boolean>;
}
