import AsyncStorage from '@react-native-async-storage/async-storage';
import { Bill } from '../types';

const STORAGE_KEY = 'billmind_bills_v1';

export const getBills = async (): Promise<Bill[]> => {
  const data = await AsyncStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveBills = async (bills: Bill[]): Promise<Bill[]> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(bills));
    return bills;
  } catch (e) {
    console.error("Storage error", e);
    throw e;
  }
}

export const saveBill = async (bill: Bill): Promise<Bill[]> => {
  const existing = await getBills();
  const updated = [bill, ...existing];

  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (e: any) {
    console.warn("Storage quota exceeded. Saving bill without image.");
    // If we run out of space, try saving without the image
    const billWithoutImage = { ...bill, originalImage: undefined };
    const updatedFallback = [billWithoutImage, ...existing];

    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedFallback));
      return updatedFallback;
    } catch (retryError) {
      console.error("Failed to save bill even without image", retryError);
      throw new Error("Storage full. Please delete some old bills to save new ones.");
    }
  }
};

export const deleteBill = async (id: string): Promise<Bill[]> => {
  const existing = await getBills();
  const updated = existing.filter((b) => b.id !== id);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
};

export const clearData = async (): Promise<void> => {
  await AsyncStorage.removeItem(STORAGE_KEY);
};

export const calculateTotal = (bills: Bill[]): number => {
  return bills.reduce((acc, bill) => acc + bill.totalAmount, 0);
};
