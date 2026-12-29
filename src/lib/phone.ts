/** Normalize a Kenyan phone input to +2547XXXXXXXX / +2541XXXXXXXX. */
export function normalizePhone(input: string): string | null {
  if (!input) return null;
  let digits = input.replace(/[^\d]/g, "");
  // Strip international prefix variants
  if (digits.startsWith("00254")) digits = digits.slice(5);
  else if (digits.startsWith("254")) digits = digits.slice(3);
  else if (digits.startsWith("0")) digits = digits.slice(1);
  // Kenyan mobile numbers are 9 digits after the trunk zero: 7xx/1xx
  if (!/^[17]\d{8}$/.test(digits)) return null;
  return `+254${digits}`;
}

export function waLink(phone: string, text: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export const BUSINESS_WHATSAPP = process.env.NEXT_PUBLIC_BUSINESS_WHATSAPP || "254119222333";
