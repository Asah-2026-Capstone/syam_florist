// Nomor WhatsApp: diawali 08 atau 62, panjang 10–14 digit, disimpan sebagai 62xxxxxxxxxx (PRD Bab 6 C).

export function phoneDigits(input: string) {
  return input.replace(/[\s\-().+]/g, '')
}

export function isValidWhatsapp(input: string) {
  const digits = phoneDigits(input)
  return /^(08|62)\d+$/.test(digits) && digits.length >= 10 && digits.length <= 14
}

export function normalizeWhatsapp(input: string) {
  const digits = phoneDigits(input)
  if (digits.startsWith('08')) return `62${digits.slice(1)}`
  return digits
}
