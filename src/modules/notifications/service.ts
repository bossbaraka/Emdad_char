/**
 * Notification port. The default adapter logs; a production adapter (SMTP,
 * transactional email provider) can be registered without touching callers.
 * Every send is best-effort and must never break a donation flow.
 */
export interface Notification {
  to: string;
  subject: string;
  body: string;
  kind: "receipt" | "inquiry" | "volunteer" | "internal";
}

export interface NotificationAdapter {
  send(notification: Notification): Promise<void>;
}

const logAdapter: NotificationAdapter = {
  async send(notification) {
    console.info(`[notification:${notification.kind}] → ${notification.to}: ${notification.subject}`);
  },
};

let adapter: NotificationAdapter = logAdapter;

export function setNotificationAdapter(next: NotificationAdapter) {
  adapter = next;
}

export async function notify(notification: Notification): Promise<boolean> {
  try {
    await adapter.send(notification);
    return true;
  } catch (error) {
    console.error("[notification] delivery failed", error);
    return false;
  }
}

export function donationReceipt(to: string, reference: string, amountLabel: string) {
  return notify({
    to,
    kind: "receipt",
    subject: `Donation receipt ${reference}`,
    body: `Thank you for your donation of ${amountLabel}. Reference: ${reference}.`,
  });
}

export function internalInquiryNotice(subject: string, from: string) {
  // No placeholder recipient: an unset mailbox means the notice cannot be
  // routed, and silently sending to a made-up address would hide that.
  const to = process.env.NOTIFICATIONS_EMAIL;
  if (!to) {
    console.warn("[notifications] NOTIFICATIONS_EMAIL is not set; inquiry notice not routed.");
    return Promise.resolve(false);
  }
  return notify({ to, kind: "internal", subject: `New inquiry: ${subject}`, body: `From: ${from}` });
}
