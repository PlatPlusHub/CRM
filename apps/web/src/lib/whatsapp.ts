const INTERNATIONAL = /^[1-9]\d{7,14}$/;

/**
 * The digits wa.me takes (country code, no plus, no leading zeros) from a phone number as staff type it, or null when it
 * is not one. An Egyptian mobile without its country code (01x) gets 20; any other local number is not guessed. The database
 * reads a number the same way (app.whatsapp_number): change both together.
 */
export function whatsappNumber(phone: string | null | undefined) {
  const typed = phone ?? "";
  let digits = typed.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (!/^\D*\+/.test(typed) && /^01\d{9}$/.test(digits)) digits = `20${digits.slice(1)}`;
  return INTERNATIONAL.test(digits) ? digits : null;
}

type Reachable = {
  primary_phone: string | null;
  contacts: { contact_method_type_code: string; value: string; is_primary: boolean }[];
};

/**
 * The number staff call and the one a chat opens. A number saved as WhatsApp wins for the chat; a phone another customer
 * already holds stays on the contact list only, so the list answers when the customer's own field is empty. That number may
 * open another person's chat: a text about a booking takes its number from getBookingMessageNumber() instead.
 */
export function customerPhones({ primary_phone, contacts }: Reachable) {
  const listed = (type: string) => {
    const ofType = contacts.filter((c) => c.contact_method_type_code === type);
    return (ofType.find((c) => c.is_primary) ?? ofType[0])?.value ?? null;
  };
  const phone = primary_phone ?? listed("primary_phone");
  return { phone, chat: listed("whatsapp") ?? phone };
}

/** A click-to-chat link that opens WhatsApp with the text written and not sent: the sender reads it and presses send. */
export function whatsappLink(phone: string | null | undefined, message: string) {
  const number = whatsappNumber(phone);
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;
}
