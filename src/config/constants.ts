export const EFFICIENCY_THRESHOLDS = {
  EXCELLENT: 0.5,
  GOOD: 0.8,
  AVERAGE: 1.2,
} as const;

export const WARNING_THRESHOLDS = {
  LOW: 20,
  MEDIUM: 50,
} as const;

export const VENDOR_EFFICIENCY_THRESHOLDS = {
  EXCELLENT: 5,
  GOOD: 15,
  AVERAGE: 25,
} as const;

export const DEFAULT_MAX_USERS = 5;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 100;
