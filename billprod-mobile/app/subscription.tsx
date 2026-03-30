import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import * as API from '../services/apiService';
import { Lock, CreditCard, ChevronRight } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

export default function SubscriptionExpiredScreen() {
    const { logout, updateUser } = useAuth();
    const [couponCode, setCouponCode] = useState('');
    const [isRedeeming, setIsRedeeming] = useState(false);
    const [message, setMessage] = useState<{ type: 'error' | 'success', text: string } | null>(null);

    const handleRedeem = async () => {
        if (!couponCode.trim()) return;

        setIsRedeeming(true);
        setMessage(null);

        try {
            const res = await API.authFetch('/billing/redeem', {
                method: 'POST',
                body: JSON.stringify({ code: couponCode.trim() })
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.detail || 'Failed to redeem coupon');
            }

            setMessage({ type: 'success', text: data.message });
            setCouponCode('');
            
            setTimeout(() => {
                updateUser();
            }, 1000);

        } catch (err: any) {
            setMessage({ type: 'error', text: err.message });
        } finally {
            setIsRedeeming(false);
        }
    };

    return (
        <View className="flex-1 bg-slate-50 justify-center p-6 items-center">
            <View className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
                <LinearGradient colors={['#2563EB', '#9333EA']} className="p-8 items-center text-center">
                    <View className="w-16 h-16 rounded-full bg-white/20 items-center justify-center mb-4">
                        <Lock size={32} color="#ffffff" />
                    </View>
                    <Text className="text-2xl font-bold text-white mb-2">Subscription Expired</Text>
                    <Text className="text-blue-100 text-sm text-center">Your trial or subscription has ended. Please redeem a code to restore access.</Text>
                </LinearGradient>

                <View className="p-8 space-y-4 flex-col gap-4">
                    <View>
                        <Text className="text-sm font-medium text-slate-700 mb-2">Redeem Coupon Code</Text>
                        <View className="relative justify-center">
                            <CreditCard className="absolute left-3 z-10" size={20} color="#94A3B8" />
                            <TextInput
                                value={couponCode}
                                onChangeText={t => setCouponCode(t.toUpperCase())}
                                autoCapitalize="characters"
                                className="w-full pl-10 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-[#2563EB]"
                                placeholder="BILL-XXXXXXXXX"
                            />
                        </View>
                    </View>

                    {!!message && (
                        <View className={`p-3 rounded-lg border ${message.type === 'error' ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}`}>
                            <Text className={`text-sm ${message.type === 'error' ? 'text-red-700' : 'text-green-700'}`}>{message.text}</Text>
                        </View>
                    )}

                    <Pressable
                        onPress={handleRedeem}
                        disabled={isRedeeming || !couponCode.trim()}
                        className={`w-full rounded-xl overflow-hidden mt-2 ${isRedeeming || !couponCode.trim() ? 'opacity-50' : ''}`}
                    >
                        <LinearGradient colors={['#2563EB', '#9333EA']} className="py-4 items-center flex-row justify-center gap-2">
                            {isRedeeming ? <ActivityIndicator color="#fff" /> : (
                                <>
                                    <Text className="text-white font-bold text-base">Unlock Application</Text>
                                    <ChevronRight size={18} color="#fff" />
                                </>
                            )}
                        </LinearGradient>
                    </Pressable>

                    <View className="mt-6 pt-6 border-t border-slate-100 flex-row justify-between items-center">
                        <Text className="text-slate-500 text-sm">Need a code?</Text>
                        <Pressable>
                            <Text className="text-[#2563EB] font-medium text-sm">Contact Support</Text>
                        </Pressable>
                    </View>
                    
                    <Pressable onPress={logout} className="w-full mt-4 py-3 items-center">
                        <Text className="text-slate-500 font-medium">Sign out instead</Text>
                    </Pressable>
                </View>
            </View>
        </View>
    );
}
