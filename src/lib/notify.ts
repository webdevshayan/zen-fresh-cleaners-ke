import { run } from "./db";
import { waLink } from "./phone";
import { BUSINESS_WHATSAPP } from "./phone";

export type NotificationInput = {
  to_phone: string;
  template: string;
  related_type: string;
  related_id?: number | null;
  body: string;
};

/**
 * Notification affordance without external providers: every "send" is logged to
 * the notifications table and surfaced to staff as a wa.me deep link (no paid APIs).
 */
export async function logNotification(input: NotificationInput): Promise<void> {
  await run(
    "INSERT INTO notifications (to_phone, template, related_type, related_id, body, status) VALUES (?, ?, ?, ?, ?, 'logged')",
    [input.to_phone, input.template, input.related_type, input.related_id ?? null, input.body],
  );
}

/** Templates */
export function tQuoteAck(name: string, ref: string, hours = 3) {
  return `Hi ${name}! We got your quote request (${ref}) at Zen Fresh Cleaners KE. Expect your clear quote within ${hours} hours. Reply here or call 0119 222 333.`;
}
export function tQuoteSent(name: string, ref: string, amount: string, validUntil: string) {
  return `Hi ${name}, your Zen Fresh Cleaners KE quote ${ref} is ready: ${amount}, valid until ${validUntil}. Approve and we lock in your date + arrival window.`;
}
export function tBookingConfirmed(name: string, service: string, date: string, window: string, crew: string, address: string) {
  return `Booking confirmed, ${name}! ${service} on ${date}, arrival window ${window}. Crew: ${crew}. Address on file: ${address}. Zen Fresh Cleaners KE — reply here to reschedule.`;
}
export function tReminder(name: string, service: string, date: string, window: string, crew: string) {
  return `Reminder: your ${service} is tomorrow, ${date} (${window}). Crew: ${crew}. Zen Fresh Cleaners KE`;
}
export function tReceipt(amount: string, service: string, ref: string) {
  return `Receipt — Zen Fresh Cleaners KE: Received ${amount} for ${service} (M-Pesa ref ${ref}). Thank you!`;
}

/** Public (customer-side) WhatsApp deep link for a logged notification. */
export function customerWaLink(toPhone: string, body: string): string {
  return waLink(toPhone, body);
}

/** Owner-side WhatsApp deep link (lead/quote chat handoff). */
export function businessWaLink(text: string): string {
  return `https://wa.me/${BUSINESS_WHATSAPP}?text=${encodeURIComponent(text)}`;
}
