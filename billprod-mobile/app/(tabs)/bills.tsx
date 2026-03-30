import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, FlatList, ActivityIndicator } from 'react-native';
import { Bill } from '../../types';
import * as API from '../../services/apiService';
import BillCard from '../../components/BillCard';

export default function BillsScreen() {
  const [searchTerm, setSearchTerm] = useState('');
  const [bills, setBills] = useState<Bill[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [nextCursor, setNextCursor] = useState<number | null>(null);
  const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);

  useEffect(() => {
    fetchInitialBills();
  }, []);

  const fetchInitialBills = async () => {
    try {
      setIsLoading(true);
      const data = await API.getBills(undefined, 20);
      setBills(data.bills);
      setNextCursor(data.nextCursor);
    } catch (e) {
      console.error("Failed to fetch bills", e);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchNextPage = useCallback(async () => {
    if (!nextCursor || isFetchingNextPage) return;
    try {
      setIsFetchingNextPage(true);
      const data = await API.getBills(nextCursor, 20);
      setBills(prev => [...prev, ...data.bills]);
      setNextCursor(data.nextCursor);
    } catch (e) {
      console.error("Failed to fetch next page", e);
    } finally {
      setIsFetchingNextPage(false);
    }
  }, [nextCursor, isFetchingNextPage]);

  // Client-side filtering applies to currently loaded bills
  const filteredBills = bills.filter(bill =>
    bill.merchantName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    bill.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = async (id: string) => {
    setBills(prev => prev.filter(b => b.id.toString() !== id.toString()));
    try {
        await API.deleteBill(id);
    } catch (e) {
        console.error("Failed to delete bill visually", e);
    }
  };

  return (
    <View className="flex-1 bg-slate-50 pt-12">
      <View className="px-6 mb-4">
        <Text className="text-2xl font-bold text-slate-900 mb-6">My Bills</Text>
        
        <View className="relative">
          <TextInput
            placeholder="Search merchants, items..."
            className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-700 shadow-sm"
            value={searchTerm}
            onChangeText={setSearchTerm}
          />
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#0EA5E9" />
        </View>
      ) : filteredBills.length === 0 ? (
        <View className="flex-1 items-center py-12">
          <Text className="text-slate-400">No bills found.</Text>
        </View>
      ) : (
        <FlatList
          data={filteredBills}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100, gap: 16 }}
          renderItem={({ item }) => (
            <BillCard bill={item} onDelete={handleDelete} />
          )}
          onEndReached={fetchNextPage}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isFetchingNextPage ? (
              <View className="py-4 items-center">
                <ActivityIndicator size="small" color="#0EA5E9" />
              </View>
            ) : null
          }
        />
      )}
    </View>
  );
}
