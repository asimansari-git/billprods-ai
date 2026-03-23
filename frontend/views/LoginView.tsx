import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { LogIn, UserPlus, Mail, Lock, Receipt, Package } from 'lucide-react';

const LoginView: React.FC = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [registrationSuccess, setRegistrationSuccess] = useState(false);

    const { login, register } = useAuth();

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
            }
        } catch (err: any) {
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
                                    onClick={() => { setIsLogin(true); setError(''); }}
                                    className={`flex-1 py-3 px-4 font-medium rounded-lg transition-all ${isLogin
                                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                >
                                    <LogIn className="inline w-4 h-4 mr-2" />
                                    Login
                                </button>
                                <button
                                    onClick={() => { setIsLogin(false); setError(''); }}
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
                                </div>

                                {error && (
                                    <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
                                        {error}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-4 rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isLoading ? 'Please wait...' : isLogin ? 'Login' : 'Create Account'}
                                </button>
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
                            <button
                                onClick={() => { setRegistrationSuccess(false); setIsLogin(true); setError(''); }}
                                className="text-blue-600 font-medium hover:text-blue-800 transition-colors"
                            >
                                ← Back to Login
                            </button>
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
