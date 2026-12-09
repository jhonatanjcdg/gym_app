/**
 * Unique ID and receipt number generators shared across domains.
 */
export const makeUniqueId = (prefix: string): string =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export const makeReceiptNumber = (prefix: string): string =>
  `${prefix}-${Date.now().toString().slice(-6)}`;
