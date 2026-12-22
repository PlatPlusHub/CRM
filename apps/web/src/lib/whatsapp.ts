const INTERNATIONAL = /^[1-9]\d{7,14}$/;

/**
 * The digits wa.me takes (country code, no plus, no leading zeros) from a phone number as staff type it, or null when it
 * is not one. An Egyptian mobile without its country code (01x) gets 20; any other local number is not guessed.
 */
export function whatsappNumber(phone: string | null | undefined) {
  const typed = (phone ?? "").trim();
  let digits = typed.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (!typed.startsWith("+") && /^01\d{9}$/.test(digits)) digits = `20${digits.slice(1)}`;
  return INTERNATIONAL.test(digits) ? digits : null;
}

/** A click-to-chat link that opens WhatsApp with the text written and not sent: the sender reads it and presses send. */
export function whatsappLink(phone: string | null | undefined, message: string) {
  const number = whatsappNumber(phone);
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;
}
