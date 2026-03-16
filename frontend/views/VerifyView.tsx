import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Loader2, Check, X } from 'lucide-react';

const VerifyView: React.FC = () => {
    const { verify } = useAuth();
    const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
    const [errorMessage, setErrorMessage] = useState('');
    const hasVerified = useRef(false);

    useEffect(() => {
        const verifyEmail = async () => {
            if (hasVerified.current) return;
            hasVerified.current = true;

            const urlParams = new URLSearchParams(window.location.search);
            const token = urlParams.get('token');

            if (!token) {
                setStatus('error');
                setErrorMessage('No verification token found in URL.');
                return;
            }

            try {
                await verify(token);
                setStatus('success');
                // The AuthContext will automatically redirect to home since isAuthenticated becomes true
                // However, because the URL remains /verify?token=..., App.tsx will prioritize the VerifyView
                // over the Dashboard. We need a hard redirect here to clear the URL path.
                setTimeout(() => {
                    window.location.href = '/';
                }, 2000);
            } catch (err: any) {
                setStatus('error');
                setErrorMessage(err.message || 'Verification failed. The link might be expired or invalid.');
            }
        };

        verifyEmail();
    }, [verify]);

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border border-gray-100 text-center">
                
                {status === 'verifying' && (
                    <div className="flex flex-col items-center justify-center py-6">
                        <Loader2 className="animate-spin w-12 h-12 text-blue-600 mb-4" />
                        <h2 className="text-xl font-bold text-gray-900 mb-2">Verifying your email</h2>
                        <p className="text-gray-600">Please wait while we securely verify your account...</p>
                    </div>
                )}

                {status === 'success' && (
                    <div className="flex flex-col items-center justify-center py-6">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
                            <Check className="w-8 h-8 text-green-600" />
                        </div>
                        <h2 className="text-xl font-bold text-gray-900 mb-2">Email Verified!</h2>
                        <p className="text-gray-600 mb-2">Your account is now active.</p>
                        <p className="text-sm text-gray-500">Redirecting you to the dashboard...</p>
                    </div>
                )}

                {status === 'error' && (
                    <div className="flex flex-col items-center justify-center py-6">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
                            <X className="w-8 h-8 text-red-600" />
                        </div>
                        <h2 className="text-xl font-bold text-gray-900 mb-2">Verification Failed</h2>
                        <p className="text-red-600 mb-6 bg-red-50 p-3 rounded-lg border border-red-100 block w-full text-sm">
                            {errorMessage}
                        </p>
                        <button
                            onClick={() => window.location.href = '/'}
                            className="bg-gray-100 text-gray-700 font-medium py-2 px-6 rounded-lg hover:bg-gray-200 transition-colors"
                        >
                            Return to Login
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default VerifyView;
