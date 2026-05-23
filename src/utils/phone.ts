const UZBEK_PREFIX = "+998";
const UZBEK_DIGITS_LENGTH = 12; // 998 + 9 raqam

export function toTelHref(phoneNumber: string): string {
  return `tel:${phoneNumber.replace(/\s+/g, "")}`;
}

function extractLocalDigits(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("998")) {
    digits = digits.slice(3);
  }
  return digits.slice(0, 9);
}

/** +998 90 123 45 67 */
export function formatUzbekPhoneInput(value: string): string {
  const digits = extractLocalDigits(value);

  if (digits.length === 0) {
    return `${UZBEK_PREFIX} `;
  }

  let formatted = UZBEK_PREFIX;
  formatted += ` ${digits.slice(0, 2)}`;
  if (digits.length > 2) formatted += ` ${digits.slice(2, 5)}`;
  if (digits.length > 5) formatted += ` ${digits.slice(5, 7)}`;
  if (digits.length > 7) formatted += ` ${digits.slice(7, 9)}`;

  return formatted;
}

export function getUzbekPhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("998")) return digits.slice(0, UZBEK_DIGITS_LENGTH);
  return `998${digits}`.slice(0, UZBEK_DIGITS_LENGTH);
}

export function isValidUzbekPhone(phone: string): boolean {
  return getUzbekPhoneDigits(phone).length === UZBEK_DIGITS_LENGTH;
}

export const UZBEK_PHONE_PLACEHOLDER = "+998 90 123 45 67";
