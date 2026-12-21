export function isValidEmail(email: string) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function isValidPassword(
  password: string,
) {
  const isLongEnough = password.length >= 8;
  const hasLowerCase = /[A-Z]/.test(password);
  const hasUpperCase = /[a-z]/.test(password);
  const hasNumeric = /[0-9]/.test(password);
  const hasPunctuation = /[.,;:!?'"‘’“”()[\]{}<>‐‑–—@#$%&*+=/\\|~^_`…·•§¶†‡※‽⁇⁈⁉-]/.test(password);

  return isLongEnough && hasLowerCase && hasUpperCase && hasNumeric && hasPunctuation;
}