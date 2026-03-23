import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { LogIn, UserPlus, Mail, Lock, Receipt, Package, ArrowLeft, Loader2, CheckCircle } from 'lucide-react';
import { resendVerification, forgotPassword } from '../services/apiService';

const LoginView: React.FC = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [registrationSuccess, setRegistrationSuccess] = useState(false);

    // Forgot Password State
    const [isForgotPassword, setIsForgotPassword] = useState(false);
    const [forgotStatus, setForgotStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [forgotMsg, setForgotMsg] = useState('');

    // Resend Verification State
    const [resendCooldown, setResendCooldown] = useState(0);
    const [resendStatus, setResendStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [resendMsg, setResendMsg] = useState('');

    const { login, register } = useAuth();

    React.useEffect(() => {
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
            await resendVerification(email);
            setResendStatus('success');
            setResendMsg('Verification email resent! Check your inbox.');
            setResendCooldown(60);
        } catch (err: any) {
            setResendStatus('error');
            setResendMsg(err.message || 'Failed to resend. Please try again.');
        }
    };

    const handleForgotSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email) {
            setForgotStatus('error');
            setForgotMsg('Please enter your email address.');
            return;
        }
        setForgotStatus('loading');
        try {
            await forgotPassword(email);
            setForgotStatus('success');
            setForgotMsg('If this email is registered, you will receive password reset instructions.');
        } catch (err: any) {
            setForgotStatus('error');
            setForgotMsg('An error occurred. Please try again later.');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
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
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                {/* Logo/Header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl mb-4 text-white shadow-lg space-x-0.5">
                        <img src='/logo.webp' style={{ height: '48px', borderRadius: '8px', verticalAlign: 'middle', border: '1px solid rgba(255,255,255,0.2)' }} />
                        {/* <Package className="w-7 h-7" /> */}
                    </div>
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">BillProds AI</h1>
                    <p className="text-gray-600">Smart products & bills tracker</p>
                </div>

                {/* Login/Register Form */}
                <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
                    {!registrationSuccess ? (
                        <>
                            <div className="flex mb-6">
                                <button
                                    onClick={() => { setIsLogin(true); setError(''); setIsForgotPassword(false); setForgotStatus('idle'); setForgotMsg(''); }}
                                    className={`flex-1 py-3 px-4 font-medium rounded-lg transition-all ${isLogin
                                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                >
                                    <LogIn className="inline w-4 h-4 mr-2" />
                                    Login
                                </button>
                                <button
                                    onClick={() => { setIsLogin(false); setError(''); setIsForgotPassword(false); setForgotStatus('idle'); setForgotMsg(''); }}
                                    className={`flex-1 py-3 px-4 font-medium rounded-lg transition-all ml-2 ${!isLogin
                                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                >
                                    <UserPlus className="inline w-4 h-4 mr-2" />
                                    Register
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Email
                                    </label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-3.5 h-5 w-5 text-gray-400" />
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            required
                                            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                            placeholder="your@email.com"
                                        />
                                    </div>
                                </div>

                                {/* Show password only if NOT in forgot password mode */}
                                {!isForgotPassword && (
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Password
                                        </label>
                                        <div className="relative">
                                            <Lock className="absolute left-3 top-3.5 h-5 w-5 text-gray-400" />
                                            <input
                                                type="password"
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                required
                                                minLength={6}
                                                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                                placeholder="••••••••"
                                            />
                                        </div>
                                        {!isLogin && (
                                            <p className="text-xs text-gray-500 mt-1">Minimum 6 characters</p>
                                        )}
                                        {isLogin && (
                                            <div className="flex justify-end mt-2">
                                                <button type="button" onClick={() => { setIsForgotPassword(true); setError(''); }} className="text-xs text-blue-600 font-medium hover:text-blue-800 transition-colors">
                                                    Forgot Password?
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {error && !isForgotPassword && (
                                    <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
                                        {error}
                                    </div>
                                )}

                                {forgotStatus === 'error' && isForgotPassword && (
                                    <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
                                        {forgotMsg}
                                    </div>
                                )}
                                {forgotStatus === 'success' && isForgotPassword && (
                                    <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg text-sm flex gap-2">
                                        <CheckCircle className="w-5 h-5 shrink-0" />
                                        <span>{forgotMsg}</span>
                                    </div>
                                )}

                                {!isForgotPassword ? (
                                    <button
                                        type="submit"
                                        disabled={isLoading}
                                        className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-4 rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center"
                                    >
                                        {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : (isLogin ? 'Login' : 'Create Account')}
                                    </button>
                                ) : (
                                    <div className="space-y-3">
                                        <button
                                            type="button"
                                            onClick={handleForgotSubmit}
                                            disabled={forgotStatus === 'loading' || forgotStatus === 'success'}
                                            className="w-full bg-slate-900 text-white py-3 px-4 rounded-lg font-medium hover:bg-slate-800 transition-all shadow-lg disabled:opacity-50 flex justify-center items-center"
                                        >
                                            {forgotStatus === 'loading' ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Send Reset Link'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => { setIsForgotPassword(false); setForgotStatus('idle'); setForgotMsg(''); }}
                                            className="w-full flex items-center justify-center py-3 text-slate-500 hover:text-slate-700 text-sm font-medium transition-colors"
                                        >
                                            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Login
                                        </button>
                                    </div>
                                )}
                            </form>
                        </>
                    ) : (
                        <div className="text-center py-6">
                            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
                                <Mail className="w-8 h-8 text-green-600" />
                            </div>
                            <h2 className="text-2xl font-bold text-gray-900 mb-3">Check your inbox</h2>
                            <p className="text-gray-600 mb-6">
                                We've sent a verification link to <strong>{email}</strong>. Please click the link to activate your account.
                            </p>

                            {resendMsg && (
                                <div className={`mb-6 p-3 rounded-xl text-sm ${resendStatus === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
                                    {resendMsg}
                                </div>
                            )}

                            <div className="flex flex-col gap-3">
                                <button
                                    onClick={handleResend}
                                    disabled={resendCooldown > 0 || resendStatus === 'loading'}
                                    className="w-full bg-white border border-slate-200 text-slate-700 py-3 px-4 rounded-lg font-medium hover:bg-slate-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center shadow-sm"
                                >
                                    {resendStatus === 'loading' ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                                        resendCooldown > 0 ? `Wait ${resendCooldown}s to Resend` : 'Resend Verification Email'
                                    )}
                                </button>
                                <button
                                    onClick={() => { setRegistrationSuccess(false); setIsLogin(true); setError(''); setResendStatus('idle'); setResendMsg(''); setResendCooldown(0); }}
                                    className="text-blue-600 font-medium hover:text-blue-800 transition-colors"
                                >
                                    ← Back to Login
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="mt-6 text-center text-sm text-gray-600">
                        <p>🔒 Your data is securely stored and encrypted</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LoginView;
