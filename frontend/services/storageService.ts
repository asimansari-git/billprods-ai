import { Bill } from '../types';

const STORAGE_KEY = 'billmind_bills_v1';

export const getBills = (): Bill[] => {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveBills = (bills: Bill[]): Bill[] => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bills));
    return bills;
  } catch (e) {
    console.error("Storage error", e);
    throw e;
  }
}

export const saveBill = (bill: Bill): Bill[] => {
  const existing = getBills();
  const updated = [bill, ...existing];

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (e: any) {
    if (e.name === 'QuotaExceededError' || e.code === 22) {
      console.warn("Storage quota exceeded. Saving bill without image.");
      // If we run out of space, try saving without the image
      const billWithoutImage = { ...bill, originalImage: undefined };
      const updatedFallback = [billWithoutImage, ...existing];

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedFallback));
        return updatedFallback;
      } catch (retryError) {
        console.error("Failed to save bill even without image", retryError);
        alert("Storage full. Please delete some old bills to save new ones.");
        return existing;
      }
    }
    console.error("Error saving bill:", e);
    throw e;
  }
};

export const deleteBill = (id: string): Bill[] => {
  const existing = getBills();
  const updated = existing.filter((b) => b.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
};

export const clearData = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};

export const calculateTotal = (bills: Bill[]): number => {
  return bills.reduce((acc, bill) => acc + bill.totalAmount, 0);
};