import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import * as API from '../../services/apiService';
import { LogOut, Zap, CalendarDays, KeyRound, CheckCircle, AlertCircle, Download, Upload } from 'lucide-react-native';

export default function SettingsScreen() {
  const { user, updateUser, logout } = useAuth();
  const [couponCode, setCouponCode] = useState('');
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pasStatus, setPasStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [pasMessage, setPasMessage] = useState('');

  useEffect(() => {
    updateUser();
  }, []);

  const handleExport = async () => {
    // Basic export flow using Alert for currently pure React Native without expo-sharing
    Alert.alert("Export Coming Soon", "Full file exporting requires native FS plugins which will be configured in the next iteration.");
  };

  const handleImportClick = () => {
    Alert.alert("Import Coming Soon", "File importing requires native document picker plugins which will be configured in the next iteration.");
  };

  const handleLogout = () => {
    Alert.alert(
      "Log Out",
      "Are you sure you want to log out?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Log Out", onPress: () => logout(), style: "destructive" }
      ]
    );
  };

  const handleRedeem = async () => {
    if (!couponCode.trim()) return;

    setIsRedeeming(true);
    try {
      const res = await API.authFetch('/billing/redeem', {
        method: 'POST',
        body: JSON.stringify({ code: couponCode.trim() })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Redemption failed');

      Alert.alert("Success", data.message);
      setCouponCode('');
      await updateUser();
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setIsRedeeming(false);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 6) {
        setPasStatus('error');
        setPasMessage('New password must be at least 6 characters.');
        return;
    }
    
    setPasStatus('loading');
    try {
        await API.changePassword(oldPassword, newPassword);
        setPasStatus('success');
        setPasMessage('Password successfully updated.');
        setOldPassword('');
        setNewPassword('');
        setTimeout(() => {
            setShowPasswordChange(false);
            setPasStatus('idle');
            setPasMessage('');
        }, 2000);
    } catch (err: any) {
        setPasStatus('error');
        setPasMessage(err.message || 'Failed to change password.');
    }
  };

  const daysRemaining = () => {
    if (!user?.subscription_end_date) return 0;
    const diff = new Date(user.subscription_end_date).getTime() - new Date().getTime();
    return Math.max(0, Math.ceil(diff / (1000 * 3600 * 24)));
  };

  return (
    <ScrollView className="flex-1 bg-slate-50 pt-12 px-6" contentContainerStyle={{ paddingBottom: 100 }}>
      <Text className="text-2xl font-bold text-slate-900 mb-6">Settings</Text>

      {/* Subscription Card */}
      <View className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden mb-6">
        <View className="p-5 border-b border-slate-50 bg-slate-50 flex-row justify-between items-center">
          <Text className="font-semibold text-slate-800 flex-row items-center">
            Plan: {user?.tier.toUpperCase() || 'FREE'}
          </Text>
        </View>

        <View className="p-5 flex-row gap-4">
          <View className="flex-1 bg-slate-50 rounded-xl p-4 border border-slate-100">
            <Text className="text-slate-500 text-xs font-medium mb-1">AI Credits</Text>
            <Text className="text-xl font-bold text-slate-800">{user?.token_balance.toLocaleString() || 0}</Text>
          </View>
          <View className="flex-1 bg-slate-50 rounded-xl p-4 border border-slate-100">
            <Text className="text-slate-500 text-xs font-medium mb-1">Access</Text>
            <Text className="text-xl font-bold text-slate-800">{daysRemaining()} <Text className="text-sm font-normal text-slate-500">days left</Text></Text>
          </View>
        </View>

        <View className="p-5 border-t border-slate-50 bg-slate-50">
          <View className="flex-row gap-2">
            <TextInput
              placeholder="Enter coupon code..."
              value={couponCode}
              onChangeText={t => setCouponCode(t.toUpperCase())}
              className="flex-1 px-4 py-2 text-sm border border-slate-200 bg-white rounded-xl"
            />
            <Pressable
              onPress={handleRedeem}
              disabled={isRedeeming || !couponCode.trim()}
              className={`px-4 py-3 rounded-xl justify-center ${isRedeeming || !couponCode.trim() ? 'bg-slate-300' : 'bg-blue-600'}`}
            >
              <Text className="text-white font-medium text-sm">{isRedeeming ? '...' : 'Redeem'}</Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Security */}
      <View className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden mb-6">
        <View className="p-4 border-b border-slate-50">
            <Text className="font-semibold text-slate-800">Security</Text>
        </View>
        <View className="p-4">
            {!showPasswordChange ? (
                <Pressable 
                  onPress={() => setShowPasswordChange(true)}
                  className="w-full py-3 px-4 border border-slate-200 rounded-xl items-center"
                >
                    <Text className="text-slate-700 font-medium text-sm">Change Password</Text>
                </Pressable>
            ) : (
                <View className="space-y-4 flex-col gap-4">
                    {pasMessage ? (
                        <View className={`p-3 rounded-xl flex-row gap-2 ${pasStatus === 'success' ? 'bg-green-50' : 'bg-red-50'}`}>
                            <Text className={`text-sm ${pasStatus === 'success' ? 'text-green-700' : 'text-red-700'}`}>{pasMessage}</Text>
                        </View>
                    ) : null}
                    <View>
                        <Text className="text-xs font-medium text-slate-500 mb-1">Old Password</Text>
                        <TextInput
                            secureTextEntry
                            value={oldPassword}
                            onChangeText={setOldPassword}
                            className="w-full px-3 py-3 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                        />
                    </View>
                    <View>
                        <Text className="text-xs font-medium text-slate-500 mb-1">New Password</Text>
                        <TextInput
                            secureTextEntry
                            value={newPassword}
                            onChangeText={setNewPassword}
                            className="w-full px-3 py-3 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                        />
                    </View>
                    <View className="flex-row gap-2 mt-2">
                        <Pressable 
                            onPress={() => setShowPasswordChange(false)}
                            disabled={pasStatus === 'loading'}
                            className="flex-1 py-3 px-4 border border-slate-200 rounded-lg items-center"
                        >
                            <Text className="text-slate-500 font-medium">Cancel</Text>
                        </Pressable>
                        <Pressable 
                            onPress={handleChangePassword}
                            disabled={pasStatus === 'loading'}
                            className="flex-1 py-3 px-4 rounded-lg items-center bg-slate-900"
                        >
                            {pasStatus === 'loading' ? <ActivityIndicator size="small" color="#fff" /> : <Text className="text-white font-medium">Save</Text>}
                        </Pressable>
                    </View>
                </View>
            )}
        </View>
      </View>

      {/* Logout */}
      <View className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden mb-8">
          <Pressable onPress={handleLogout} className="flex-row items-center p-4">
            <View className="bg-red-50 p-2 rounded-lg">
              <LogOut size={20} color="#DC2626" />
            </View>
            <View className="ml-3">
              <Text className="text-sm font-medium text-red-700">Logout</Text>
              <Text className="text-xs text-red-400">Sign out of your account</Text>
            </View>
          </Pressable>
      </View>
    </ScrollView>
  );
}
