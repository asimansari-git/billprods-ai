import React, { useEffect, useState, useRef } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { Check, X } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function VerifyScreen() {
    const { verify } = useAuth();
    const router = useRouter();
    const { token } = useLocalSearchParams<{ token: string }>();
    const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
    const [errorMessage, setErrorMessage] = useState('');
    const hasVerified = useRef(false);

    useEffect(() => {
        const verifyEmail = async () => {
            if (hasVerified.current) return;
            hasVerified.current = true;

            if (!token) {
                setStatus('error');
                setErrorMessage('No verification token found in URL.');
                return;
            }

            try {
                await verify(token);
                setStatus('success');
                setTimeout(() => {
                    router.replace('/(tabs)');
                }, 2000);
            } catch (err: any) {
                setStatus('error');
                setErrorMessage(err.message || 'Verification failed. The link might be expired or invalid.');
            }
        };

        verifyEmail();
    }, [verify, token, router]);

    return (
        <View className="flex-1 bg-slate-50 items-center justify-center p-6">
            <View className="w-full max-w-md bg-white rounded-3xl p-8 border border-slate-100 shadow-sm items-center">
                {status === 'verifying' && (
                    <View className="items-center py-6">
                        <ActivityIndicator size="large" color="#2563EB" className="mb-6" />
                        <Text className="text-xl font-bold text-slate-900 mb-2">Verifying your email</Text>
                        <Text className="text-slate-600 text-center">Please wait while we securely verify your account...</Text>
                    </View>
                )}

                {status === 'success' && (
                    <View className="items-center py-6">
                        <View className="w-16 h-16 bg-green-100 rounded-full items-center justify-center mb-4">
                            <Check size={32} color="#16A34A" />
                        </View>
                        <Text className="text-xl font-bold text-slate-900 mb-2">Email Verified!</Text>
                        <Text className="text-slate-600 mb-2">Your account is now active.</Text>
                        <Text className="text-sm text-slate-500">Redirecting to dashboard...</Text>
                    </View>
                )}

                {status === 'error' && (
                    <View className="items-center py-6 w-full">
                        <View className="w-16 h-16 bg-red-100 rounded-full items-center justify-center mb-4">
                            <X size={32} color="#DC2626" />
                        </View>
                        <Text className="text-xl font-bold text-slate-900 mb-4">Verification Failed</Text>
                        <View className="bg-red-50 p-4 rounded-xl border border-red-100 w-full mb-6">
                            <Text className="text-red-700 text-sm text-center">{errorMessage}</Text>
                        </View>
                    </View>
                )}
            </View>
        </View>
    );
}
