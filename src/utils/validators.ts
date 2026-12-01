export function validatePhone(phone: string): boolean {
  return /^[6-9]\d{9}$/.test(phone.replace(/\s/g, ''));
}
export function validateQuantity(qty: number): boolean {
  return qty > 0 && qty <= 100;
}
export function validatePrice(price: number): boolean {
  return price > 0 && price <= 10000;
}
export function validateAmount(amount: number): boolean {
  return amount > 0;
}
export function validateRequired(value: string): boolean {
  return value.trim().length > 0;
}
export function validateName(name: string): boolean {
  return name.trim().length >= 2;
}
