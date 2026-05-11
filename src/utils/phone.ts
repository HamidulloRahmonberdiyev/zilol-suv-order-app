export function toTelHref(phoneNumber: string): string {
  return `tel:${phoneNumber.replace(/\s+/g, "")}`;
}
