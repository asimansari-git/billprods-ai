import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { LogIn, UserPlus, Mail, Lock, CheckCircle, ArrowLeft } from 'lucide-react-native';
import * as API from '../services/apiService';
import { LinearGradient } from 'expo-linear-gradient';

export default function LoginScreen() {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [registrationSuccess, setRegistrationSuccess] = useState(false);

    const [isForgotPassword, setIsForgotPassword] = useState(false);
    const [forgotStatus, setForgotStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [forgotMsg, setForgotMsg] = useState('');

    const [resendCooldown, setResendCooldown] = useState(0);
    const [resendStatus, setResendStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [resendMsg, setResendMsg] = useState('');

    const { login, register } = useAuth();

    useEffect(() => {
        let timer: any;
        if (resendCooldown > 0) {
            timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
        }
        return () => clearTimeout(timer);
    }, [resendCooldown]);

    const handleResend = async () => {
        if (!email) return;
        setResendStatus('loading');
        try {
            await API.resendVerification(email);
            setResendStatus('success');
            setResendMsg('Verification email resent! Check your inbox.');
            setResendCooldown(60);
        } catch (err: any) {
            setResendStatus('error');
            setResendMsg(err.message || 'Failed to resend. Please try again.');
        }
    };

    const handleForgotSubmit = async () => {
        if (!email) {
            setForgotStatus('error');
            setForgotMsg('Please enter your email address.');
            return;
        }
        setForgotStatus('loading');
        try {
            await API.forgotPassword(email);
            setForgotStatus('success');
            setForgotMsg('If this email is registered, you will receive password reset instructions.');
        } catch (err: any) {
            setForgotStatus('error');
            setForgotMsg('An error occurred. Please try again later.');
        }
    };

    const handleSubmit = async () => {
        setError('');
        setIsLoading(true);

        try {
            if (isLogin) {
                await login(email, password);
            } else {
                await register(email, password);
                setRegistrationSuccess(true);
                setResendCooldown(60);
            }
        } catch (err: any) {
            if (err.message && err.message.toLowerCase().includes('not verified')) {
                setRegistrationSuccess(true);
            }
            setError(err.message || 'An error occurred');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView 
            style={{ flex: 1 }} 
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <LinearGradient colors={['#EFF6FF', '#FFFFFF', '#FAF5FF']} style={{ flex: 1, padding: 24, justifyContent: 'center' }}>
                <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} showsVerticalScrollIndicator={false}>
                    
                    <View className="items-center mb-8">
                        <LinearGradient colors={['#2563EB', '#9333EA']} className="w-16 h-16 rounded-2xl items-center justify-center mb-4">
                            <Text className="text-white text-3xl font-bold">B</Text>
                        </LinearGradient>
                        <Text className="text-3xl font-bold text-slate-900 mb-2">BillProds AI</Text>
                        <Text className="text-slate-600">Smart products & bills tracker</Text>
                    </View>

                    <View className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                        {!registrationSuccess ? (
                            <>
                                <View className="flex-row mb-6 bg-slate-100 p-1 rounded-xl">
                                    <Pressable
                                        onPress={() => { setIsLogin(true); setError(''); setIsForgotPassword(false); setForgotStatus('idle'); setForgotMsg(''); }}
                                        className={`flex-1 py-3 rounded-lg flex-row justify-center items-center gap-2 ${isLogin ? 'bg-white shadow-sm' : ''}`}
                                    >
                                        <LogIn size={16} color={isLogin ? '#2563EB' : '#64748B'} />
                                        <Text className={`font-medium ${isLogin ? 'text-[#2563EB]' : 'text-slate-500'}`}>Login</Text>
                                    </Pressable>
                                    <Pressable
                                        onPress={() => { setIsLogin(false); setError(''); setIsForgotPassword(false); setForgotStatus('idle'); setForgotMsg(''); }}
                                        className={`flex-1 py-3 rounded-lg flex-row justify-center items-center gap-2 ${!isLogin ? 'bg-white shadow-sm' : ''}`}
                                    >
                                        <UserPlus size={16} color={!isLogin ? '#2563EB' : '#64748B'} />
                                        <Text className={`font-medium ${!isLogin ? 'text-[#2563EB]' : 'text-slate-500'}`}>Register</Text>
                                    </Pressable>
                                </View>

                                <View className="space-y-4 flex-col gap-4">
                                    <View>
                                        <Text className="text-sm font-medium text-slate-700 mb-2">Email</Text>
                                        <View className="relative justify-center">
                                            <Mail className="absolute left-3 z-10" size={20} color="#94A3B8" />
                                            <TextInput
                                                value={email}
                                                onChangeText={setEmail}
                                                autoCapitalize="none"
                                                keyboardType="email-address"
                                                className="w-full pl-10 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-[#2563EB]"
                                                placeholder="your@email.com"
                                            />
                                        </View>
                                    </View>

                                    {!isForgotPassword && (
                                        <View>
                                            <Text className="text-sm font-medium text-slate-700 mb-2">Password</Text>
                                            <View className="relative justify-center">
                                                <Lock className="absolute left-3 z-10" size={20} color="#94A3B8" />
                                                <TextInput
                                                    value={password}
                                                    onChangeText={setPassword}
                                                    secureTextEntry
                                                    className="w-full pl-10 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-[#2563EB]"
                                                    placeholder="••••••••"
                                                />
                                            </View>
                                            {!isLogin && <Text className="text-xs text-slate-500 mt-2">Minimum 6 characters</Text>}
                                            {isLogin && (
                                                <Pressable onPress={() => { setIsForgotPassword(true); setError(''); }} className="mt-3 self-end">
                                                    <Text className="text-xs text-[#2563EB] font-medium">Forgot Password?</Text>
                                                </Pressable>
                                            )}
                                        </View>
                                    )}

                                    {!!error && !isForgotPassword && (
                                        <View className="bg-red-50 border border-red-200 p-3 rounded-lg">
                                            <Text className="text-red-700 text-sm">{error}</Text>
                                        </View>
                                    )}

                                    {forgotStatus === 'error' && isForgotPassword && (
                                        <View className="bg-red-50 border border-red-200 p-3 rounded-lg">
                                            <Text className="text-red-700 text-sm">{forgotMsg}</Text>
                                        </View>
                                    )}
                                    {forgotStatus === 'success' && isForgotPassword && (
                                        <View className="bg-green-50 border border-green-200 p-3 rounded-lg flex-row gap-2">
                                            <CheckCircle size={20} color="#15803D" />
                                            <Text className="text-green-700 text-sm flex-1">{forgotMsg}</Text>
                                        </View>
                                    )}

                                    {!isForgotPassword ? (
                                        <Pressable
                                            onPress={handleSubmit}
                                            disabled={isLoading}
                                            className="w-full rounded-xl overflow-hidden mt-2"
                                        >
                                            <LinearGradient colors={['#2563EB', '#9333EA']} className="py-4 items-center flex-row justify-center gap-2">
                                                {isLoading ? <ActivityIndicator color="#fff" /> : <Text className="text-white font-bold text-base">{isLogin ? 'Login' : 'Create Account'}</Text>}
                                            </LinearGradient>
                                        </Pressable>
                                    ) : (
                                        <View className="flex-col gap-3 mt-2">
                                            <Pressable
                                                onPress={handleForgotSubmit}
                                                disabled={forgotStatus === 'loading' || forgotStatus === 'success'}
                                                className="w-full bg-slate-900 py-4 items-center rounded-xl"
                                            >
                                                {forgotStatus === 'loading' ? <ActivityIndicator color="#fff" /> : <Text className="text-white font-bold">Send Reset Link</Text>}
                                            </Pressable>
                                            <Pressable onPress={() => { setIsForgotPassword(false); setForgotStatus('idle'); setForgotMsg(''); }} className="py-3 items-center flex-row justify-center gap-2">
                                                <ArrowLeft size={16} color="#64748B" />
                                                <Text className="text-slate-500 font-medium">Back to Login</Text>
                                            </Pressable>
                                        </View>
                                    )}
                                </View>
                            </>
                        ) : (
                            <View className="items-center py-6">
                                <View className="w-16 h-16 bg-green-100 rounded-full items-center justify-center mb-4">
                                    <Mail size={32} color="#16A34A" />
                                </View>
                                <Text className="text-2xl font-bold text-slate-900 mb-3">Check your inbox</Text>
                                <Text className="text-slate-600 mb-6 text-center">We've sent a verification link to {email}.</Text>

                                {!!resendMsg && (
                                    <View className={`mb-6 p-3 rounded-xl w-full ${resendStatus === 'success' ? 'bg-green-50' : 'bg-red-50'}`}>
                                        <Text className={`text-sm text-center ${resendStatus === 'success' ? 'text-green-700' : 'text-red-700'}`}>{resendMsg}</Text>
                                    </View>
                                )}

                                <View className="w-full flex-col gap-3">
                                    <Pressable
                                        onPress={handleResend}
                                        disabled={resendCooldown > 0 || resendStatus === 'loading'}
                                        className="w-full bg-white border border-slate-200 py-4 rounded-xl items-center justify-center"
                                    >
                                        {resendStatus === 'loading' ? <ActivityIndicator color="#000" /> : <Text className="text-slate-700 font-medium">{resendCooldown > 0 ? `Wait ${resendCooldown}s` : 'Resend Email'}</Text>}
                                    </Pressable>
                                    <Pressable onPress={() => { setRegistrationSuccess(false); setIsLogin(true); setError(''); }} className="py-3 items-center">
                                        <Text className="text-[#2563EB] font-medium">← Back to Login</Text>
                                    </Pressable>
                                </View>
                            </View>
                        )}
                    </View>
                    
                    <Text className="text-center font-bold text-sm text-slate-400 mt-8">🔒 Your data is securely stored</Text>
                </ScrollView>
            </LinearGradient>
        </KeyboardAvoidingView>
    );
}
