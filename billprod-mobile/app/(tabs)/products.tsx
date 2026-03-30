import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, FlatList, ActivityIndicator } from 'react-native';
import { Product } from '../../types';
import * as API from '../../services/apiService';

export default function ProductsScreen() {
  const [searchTerm, setSearchTerm] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [nextCursor, setNextCursor] = useState<number | null>(null);
  const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);

  useEffect(() => {
    fetchInitialProducts();
  }, []);

  const fetchInitialProducts = async () => {
    try {
      setIsLoading(true);
      const data = await API.getProducts(undefined, 20);
      setProducts(data.products);
      setNextCursor(data.nextCursor);
    } catch (e) {
      console.error("Failed to fetch products", e);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchNextPage = useCallback(async () => {
    if (!nextCursor || isFetchingNextPage) return;
    try {
      setIsFetchingNextPage(true);
      const data = await API.getProducts(nextCursor, 20);
      setProducts(prev => [...prev, ...data.products]);
      setNextCursor(data.nextCursor);
    } catch (e) {
      console.error("Failed to fetch next page", e);
    } finally {
      setIsFetchingNextPage(false);
    }
  }, [nextCursor, isFetchingNextPage]);

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (product.code && product.code.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <View className="flex-1 bg-slate-50 pt-12">
      <View className="px-6 mb-4">
        <Text className="text-2xl font-bold text-slate-900 mb-6">All Products</Text>
        
        <View className="relative">
          <TextInput
            placeholder="Search by name or code..."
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
      ) : filteredProducts.length === 0 ? (
        <View className="flex-1 items-center py-12">
          <Text className="text-slate-400">No products found.</Text>
        </View>
      ) : (
        <FlatList
          data={filteredProducts}
          keyExtractor={(item, index) => item.code || index.toString()}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100, gap: 16 }}
          renderItem={({ item: product }) => (
            <View className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 overflow-hidden flex-col">
              <View className="flex-row justify-between flex-wrap items-start">
                <View className="flex-1">
                  <Text className="font-bold text-slate-800 text-lg">{product.name}</Text>
                  {!!product.code && <Text className="text-xs text-slate-400 mt-0.5 font-mono">{product.code}</Text>}
                </View>
                <View className="items-end">
                  <Text className="text-[10px] text-slate-500 uppercase tracking-wide font-bold">Total Qty</Text>
                  <Text className="font-bold text-[#0EA5E9] text-lg">{product.totalQuantity}</Text>
                </View>
              </View>

              {(product.history && product.history.length > 0) && (
                <View className="mt-4 pt-3 border-t border-slate-100 flex-col gap-2">
                  <Text className="text-xs font-semibold text-slate-500 uppercase">Purchase History</Text>
                  <View className="flex-col gap-1.5 max-h-[150px] overflow-hidden">
                    {product.history.slice(0, 5).map((historyItem, idx) => (
                      <View key={idx} className="flex-row justify-between items-center bg-slate-50 border border-slate-100 p-2 rounded-lg">
                        <View className="flex-row items-center gap-3">
                          <Text className="text-slate-500 text-xs">{historyItem.date}</Text>
                          <Text className="text-slate-700 text-xs font-medium">Qty: {historyItem.quantity}</Text>
                        </View>
                        <Text className="font-bold text-slate-800 text-sm">₹{historyItem.price.toLocaleString('en-IN')}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>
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
