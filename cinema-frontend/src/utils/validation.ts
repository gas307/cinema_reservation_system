export function validateEmail(value: string): string | null {
  if (!value || value.trim().length === 0) {
    return 'Email is required.';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(value)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validatePassword(value: string): string | null {
  if (!value || value.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Z]/.test(value)) {
    return 'Password must contain at least one uppercase letter.';
  }
  if (!/[a-z]/.test(value)) {
    return 'Password must contain at least one lowercase letter.';
  }
  if (!/\d/.test(value)) {
    return 'Password must contain at least one digit.';
  }
  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(value)) {
    return 'Password must contain at least one special character.';
  }
  return null;
}

export function validateName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Name is required.';
  }
  if (trimmed.length > 100) {
    return 'Name must not exceed 100 characters.';
  }
  return null;
}

export function validateBasePrice(value: string): string | null {
  const num = Number(value);
  if (isNaN(num)) {
    return 'Price must be a valid number.';
  }
  if (num <= 0) {
    return 'Price must be greater than 0.';
  }
  if (num > 999999999.99) {
    return 'Price must not exceed 999999999.99.';
  }
  return null;
}

export function validateDiscountFraction(value: string): string | null {
  const num = Number(value);
  if (isNaN(num)) {
    return 'Discount must be a valid number.';
  }
  if (num < 0.0) {
    return 'Discount must be at least 0.0.';
  }
  if (num > 1.0) {
    return 'Discount must not exceed 1.0.';
  }
  return null;
}

export function validateDuration(value: string): string | null {
  const num = Number(value);
  if (!Number.isInteger(num)) {
    return 'Duration must be a whole number.';
  }
  if (num < 1) {
    return 'Duration must be at least 1 minute.';
  }
  if (num > 600) {
    return 'Duration must not exceed 600 minutes.';
  }
  return null;
}

export function validateTitle(value: string): string | null {
  if (!value || value.trim().length === 0) {
    return 'Title is required.';
  }
  if (value.length > 255) {
    return 'Title must not exceed 255 characters.';
  }
  return null;
}

export function validateDescription(value: string): string | null {
  if (!value || value.trim().length === 0) {
    return 'Description is required.';
  }
  if (value.length > 2000) {
    return 'Description must not exceed 2000 characters.';
  }
  return null;
}
