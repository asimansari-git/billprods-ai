import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator } from 'react-native';
import { KeyRound, ArrowRight, CheckCircle, AlertCircle } from 'lucide-react-native';
import * as API from '../services/apiService';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

export default function ResetPasswordScreen() {
    const router = useRouter();
    const { token } = useLocalSearchParams<{ token: string }>();
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [errorMessage, setErrorMessage] = useState('');

    const handleSubmit = async () => {        
        if (!token) {
            setStatus('error');
            setErrorMessage('Invalid or missing password reset link.');
            return;
        }
        
        if (newPassword.length < 6) {
            setStatus('error');
            setErrorMessage('Password must be at least 6 characters long.');
            return;
        }

        if (newPassword !== confirmPassword) {
            setStatus('error');
            setErrorMessage('Passwords do not match.');
            return;
        }

        try {
            setStatus('loading');
            await API.resetPassword(token, newPassword);
            setStatus('success');
        } catch (err: any) {
            setStatus('error');
            setErrorMessage(err.message || 'Failed to reset password. The link might be expired.');
        }
    };

    if (status === 'success') {
        return (
            <View className="flex-1 bg-slate-50 justify-center p-6 items-center">
                <View className="w-full max-w-md bg-white p-8 rounded-3xl border border-slate-100 shadow-sm items-center">
                    <View className="w-16 h-16 rounded-full bg-green-100 items-center justify-center mb-6">
                        <CheckCircle size={32} color="#16A34A" />
                    </View>
                    <Text className="text-2xl font-bold text-slate-900 mb-2 text-center">Password Reset Successful</Text>
                    <Text className="text-slate-600 mb-8 text-center">Your password has been securely updated.</Text>
                    <Pressable onPress={() => router.replace('/login')} className="w-full rounded-xl overflow-hidden">
                        <LinearGradient colors={['#2563EB', '#9333EA']} className="py-4 items-center justify-center">
                            <Text className="text-white font-bold">Return to Login</Text>
                        </LinearGradient>
                    </Pressable>
                </View>
            </View>
        );
    }

    return (
        <View className="flex-1 bg-slate-50 justify-center p-6 items-center">
            <View className="w-full max-w-md bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                <View className="items-center mb-8">
                    <LinearGradient colors={['#2563EB', '#9333EA']} className="w-16 h-16 rounded-2xl items-center justify-center mb-4">
                        <KeyRound size={32} color="#FFF" />
                    </LinearGradient>
                    <Text className="text-2xl font-bold text-slate-900 mb-2">Set New Password</Text>
                    <Text className="text-slate-600">Enter your new reliable password below.</Text>
                </View>

                {(!token || status === 'error') && (
                    <View className="mb-6 bg-red-50 border border-red-100 p-4 rounded-xl flex-row items-center gap-3">
                        <AlertCircle size={20} color="#DC2626" />
                        <Text className="text-red-700 text-sm flex-1">{!token ? 'Invalid reset link' : errorMessage}</Text>
                    </View>
                )}

                <View className="space-y-4 flex-col gap-4">
                    <View>
                        <Text className="text-sm font-medium text-slate-700 mb-2">New Password</Text>
                        <TextInput
                            secureTextEntry
                            value={newPassword}
                            onChangeText={setNewPassword}
                            className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-500"
                            placeholder="••••••••"
                            editable={!!token && status !== 'loading'}
                        />
                    </View>
                    
                    <View>
                        <Text className="text-sm font-medium text-slate-700 mb-2">Confirm New Password</Text>
                        <TextInput
                            secureTextEntry
                            value={confirmPassword}
                            onChangeText={setConfirmPassword}
                            className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-500"
                            placeholder="••••••••"
                            editable={!!token && status !== 'loading'}
                        />
                    </View>

                    <Pressable
                        onPress={handleSubmit}
                        disabled={!token || status === 'loading'}
                        className={`w-full rounded-xl overflow-hidden mt-2 ${(!token || status === 'loading') ? 'opacity-50' : ''}`}
                    >
                        <LinearGradient colors={['#2563EB', '#9333EA']} className="py-4 items-center flex-row justify-center gap-2">
                            {status === 'loading' ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <>
                                    <Text className="text-white font-bold text-base">Update Password</Text>
                                    <ArrowRight size={18} color="#fff" />
                                </>
                            )}
                        </LinearGradient>
                    </Pressable>
                </View>
            </View>
        </View>
    );
}
