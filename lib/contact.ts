// Keep international prefixes and formatting intact when storing a number.
export function validPhone(value: string) {
  const phone = value.trim();
  if (!phone) return true;
  const digits = phone.replace(/\D/g, "").length;
  return phone.length <= 40 && digits >= 6 && digits <= 20 && /^\+?[\d ()./\u00a0\u202f-]+$/.test(phone);
}
