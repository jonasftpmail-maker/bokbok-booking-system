// Memory optimization utilities for better performance

// Efficient object comparison for React.memo
export const shallowEqual = <T extends Record<string, any>>(
  objA: T,
  objB: T
): boolean => {
  const keysA = Object.keys(objA);
  const keysB = Object.keys(objB);

  if (keysA.length !== keysB.length) {
    return false;
  }

  for (let i = 0; i < keysA.length; i++) {
    const key = keysA[i];
    if (objA[key] !== objB[key]) {
      return false;
    }
  }

  return true;
};

// Memory-efficient array comparison
export const arrayShallowEqual = <T>(arrA: T[], arrB: T[]): boolean => {
  if (arrA.length !== arrB.length) {
    return false;
  }

  for (let i = 0; i < arrA.length; i++) {
    if (arrA[i] !== arrB[i]) {
      return false;
    }
  }

  return true;
};

// Optimized comparison for booking slots
export const compareBookingSlots = (
  slotsA: Array<{courtId: number, date: Date, timeSlot: string}>,
  slotsB: Array<{courtId: number, date: Date, timeSlot: string}>
): boolean => {
  if (slotsA.length !== slotsB.length) {
    return false;
  }

  for (let i = 0; i < slotsA.length; i++) {
    const slotA = slotsA[i];
    const slotB = slotsB[i];
    
    if (
      slotA.courtId !== slotB.courtId ||
      slotA.date.getTime() !== slotB.date.getTime() ||
      slotA.timeSlot !== slotB.timeSlot
    ) {
      return false;
    }
  }

  return true;
};

// Memory-efficient date comparison
export const isSameDate = (dateA: Date, dateB: Date): boolean => {
  return dateA.getTime() === dateB.getTime();
};

// Stable reference helper for dependencies
export const createStableRef = <T>(value: T): T => {
  // In real implementation, this would use a ref or memo to maintain stability
  return value;
};