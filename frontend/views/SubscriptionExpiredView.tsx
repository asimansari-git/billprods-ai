import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { authFetch } from '../services/apiService';
import { Lock, CreditCard, ChevronRight, Loader2 } from 'lucide-react';

const SubscriptionExpiredView: React.FC = () => {
    const { logout, updateUser } = useAuth();
    const [couponCode, setCouponCode] = useState('');
    const [isRedeeming, setIsRedeeming] = useState(false);
    const [message, setMessage] = useState<{ type: 'error' | 'success', text: string } | null>(null);

    const handleRedeem = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!couponCode.trim()) return;

        setIsRedeeming(true);
        setMessage(null);

        try {
            const res = await authFetch('/billing/redeem', {
                method: 'POST',
                body: JSON.stringify({ code: couponCode.trim() })
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.detail || 'Failed to redeem coupon');
            }

            setMessage({ type: 'success', text: data.message });
            setCouponCode('');
            
            // Wait a moment then refresh the user profile to unlock the app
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
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-xl max-w-md w-full overflow-hidden border border-slate-200">
                {/* Header Profile */}
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-8 text-center text-white">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 backdrop-blur-md rounded-full mb-4">
                        <Lock className="w-8 h-8 text-white" />
                    </div>
                    <h2 className="text-2xl font-bold mb-2">Subscription Expired</h2>
                    <p className="text-blue-100 text-sm">Your trial or subscription has ended. Please redeem a code to restore access.</p>
                </div>

                <div className="p-8">
                    <form onSubmit={handleRedeem} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">
                                Redeem Coupon Code
                            </label>
                            <div className="relative">
                                <CreditCard className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="BILL-XXXXXXXXX"
                                    value={couponCode}
                                    onChange={(e) => setCouponCode(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all uppercase"
                                    required
                                />
                            </div>
                        </div>

                        {message && (
                            <div className={`p-3 rounded-lg text-sm border ${message.type === 'error' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-green-50 text-green-700 border-green-200'}`}>
                                {message.text}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={isRedeeming || !couponCode.trim()}
                            className="w-full flex items-center justify-center py-3 px-4 rounded-xl font-medium transition-all disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow hover:shadow-lg hover:from-blue-700 hover:to-purple-700"
                        >
                            {isRedeeming ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <>
                                    Unlock Application
                                    <ChevronRight className="w-4 h-4 ml-1" />
                                </>
                            )}
                        </button>
                    </form>

                    <div className="mt-8 pt-6 border-t border-slate-100 flex justify-between items-center text-sm">
                        <span className="text-slate-500">Need a code?</span>
                        <button className="text-blue-600 font-medium hover:underline">Contact Support</button>
                    </div>
                    
                    <button
                        onClick={logout}
                        className="w-full mt-4 py-2 text-sm text-slate-500 hover:text-slate-800 transition-colors"
                    >
                        Sign out instead
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SubscriptionExpiredView;
