import React, { useRef, useState } from 'react';
import { Bill } from '../types';
import { Download, Upload, LogOut, CreditCard, Zap, CalendarDays, KeyRound, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import * as Storage from '../services/storageService';
import { authFetch, exportAllBills, changePassword } from '../services/apiService';

interface SettingsViewProps {
  onImport: (bills: Bill[]) => void;
  onLogout: () => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ onImport, onLogout }) => {
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [couponCode, setCouponCode] = useState('');
  const [redeemStatus, setRedeemStatus] = useState<{ type: 'error' | 'success', text: string } | null>(null);
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Security UI State
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pasStatus, setPasStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [pasMessage, setPasMessage] = useState('');

  React.useEffect(() => {
    // Refresh user profile when entering Settings to keep tokens in sync
    updateUser();
  }, []);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      // Fetch all bills for backup using the dedicated export endpoint
      const allBills = await exportAllBills();

      const dataStr = JSON.stringify(allBills, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

      const exportFileDefaultName = `billprod_backup_${new Date().toISOString().slice(0, 10)}.json`;

      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    } catch (e) {
      console.error("Export failed", e);
      alert("Failed to export bills. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (e) => {
        try {
          if (e.target?.result) {
            const parsed = JSON.parse(e.target.result as string);
            if (Array.isArray(parsed)) {
              if (confirm(`Found ${parsed.length} bills in backup. Overwrite current data?`)) {
                onImport(parsed);
                alert('Import successful!');
              }
            } else {
              alert('Invalid backup file format.');
            }
          }
        } catch (err) {
          alert('Error parsing backup file.');
          console.error(err);
        }
      };
    }
  };

  const handleLogout = () => {
    if (confirm('Are you sure you want to sign out?')) {
      onLogout();
    }
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;

    setIsRedeeming(true);
    setRedeemStatus(null);
    try {
      const res = await authFetch('/billing/redeem', {
        method: 'POST',
        body: JSON.stringify({ code: couponCode.trim() })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Redemption failed');

      setRedeemStatus({ type: 'success', text: data.message });
      setCouponCode('');
      await updateUser();
    } catch (err: any) {
      setRedeemStatus({ type: 'error', text: err.message });
    } finally {
      setIsRedeeming(false);
    }
  };

  const daysRemaining = () => {
    if (!user?.subscription_end_date) return 0;
    const diff = new Date(user.subscription_end_date).getTime() - new Date().getTime();
    return Math.max(0, Math.ceil(diff / (1000 * 3600 * 24)));
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
        setPasStatus('error');
        setPasMessage('New password must be at least 6 characters.');
        return;
    }
    
    setPasStatus('loading');
    try {
        await changePassword(oldPassword, newPassword);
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
        setPasMessage(err.message || 'Failed to change password. Make sure the old password is correct.');
    }
  };

  return (
    <div className="pb-24 px-6 pt-6">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Settings</h1>

      {/* Subscription & Quota Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden mb-6">
        <div className="p-5 border-b border-slate-50 bg-gradient-to-r from-slate-50 to-white flex justify-between items-center">
          <div>
            <h2 className="font-semibold text-slate-800 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" />
              Plan: {user?.tier.toUpperCase()}
            </h2>
          </div>
        </div>

        <div className="p-5 grid grid-cols-2 gap-4">
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
            <div className="text-slate-500 text-xs font-medium mb-1 flex items-center gap-1"><Zap className="w-3 h-3" /> AI Credits</div>
            <div className="text-xl font-bold text-slate-800">{user?.token_balance.toLocaleString() || 0}</div>
          </div>
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
            <div className="text-slate-500 text-xs font-medium mb-1 flex items-center gap-1"><CalendarDays className="w-3 h-3" /> Access</div>
            <div className="text-xl font-bold text-slate-800">{daysRemaining()} <span className="text-sm font-normal text-slate-500">days left</span></div>
          </div>
        </div>

        <div className="p-5 border-t border-slate-50 bg-slate-50/50">
          <form onSubmit={handleRedeem} className="flex gap-2">
            <div className="relative flex-1">
              <CreditCard className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Enter coupon code..."
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isRedeeming || !couponCode.trim()}
              className="px-4 py-2 shadow bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-medium rounded-xl hover:from-blue-700 hover:to-purple-700 disabled:shadow-none disabled:from-slate-100 disabled:to-slate-100 disabled:text-slate-400 transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              {isRedeeming ? '...' : 'Redeem'}
            </button>
          </form>
          {redeemStatus && (
            <p className={`text-xs mt-2 ${redeemStatus.type === 'error' ? 'text-red-500' : 'text-green-600'}`}>
              {redeemStatus.text}
            </p>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-4 border-b border-slate-50">
          <h2 className="font-semibold text-slate-800">Data Management</h2>
          <p className="text-xs text-slate-500 mt-1">
            Your data is stored locally on this device. Create backups regularly.
          </p>
        </div>

        <div className="divide-y divide-slate-50">
          <button 
            onClick={handleExport} 
            disabled={isExporting}
            className="w-full flex items-center p-4 hover:bg-slate-50 transition-colors text-left group disabled:opacity-50"
          >
            <div className="flex items-center gap-3">
              <div className="bg-blue-50 text-blue-600 p-2 rounded-lg group-hover:bg-blue-100 transition-colors">
                {isExporting ? <Zap className="w-5 h-5 animate-pulse" /> : <Download size={20} />}
              </div>
              <div>
                <span className="block text-sm font-medium text-slate-700">
                  {isExporting ? 'Preparing Backup...' : 'Export Backup'}
                </span>
                <span className="block text-xs text-slate-400">Save all bills as a JSON file</span>
              </div>
            </div>
          </button>

          <button onClick={handleImportClick} className="w-full flex items-center p-4 hover:bg-slate-50 transition-colors text-left group">
            <div className="flex items-center gap-3">
              <div className="bg-green-50 text-green-600 p-2 rounded-lg group-hover:bg-green-100 transition-colors">
                <Upload size={20} />
              </div>
              <div>
                <span className="block text-sm font-medium text-slate-700">Import Backup</span>
                <span className="block text-xs text-slate-400">Restore from a previous file</span>
              </div>
            </div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".json"
              className="hidden"
            />
          </button>

        </div>
      </div>
      
      {/* Security Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden mt-6">
        <div className="p-4 border-b border-slate-50 flex justify-between items-center">
          <div>
              <h2 className="font-semibold text-slate-800 flex items-center gap-2">Security</h2>
              <p className="text-xs text-slate-500 mt-1">Manage your password.</p>
          </div>
        </div>

        <div className="p-4">
            {!showPasswordChange ? (
                <button 
                  onClick={() => setShowPasswordChange(true)}
                  className="w-full py-2 px-4 shadow-sm border border-slate-200 bg-white text-slate-700 font-medium text-sm rounded-xl hover:bg-slate-50 focus:outline-none transition-colors flex justify-center items-center gap-2"
                >
                    <KeyRound className="w-4 h-4" /> Change Password
                </button>
            ) : (
                <form onSubmit={handleChangePassword} className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
                    {pasMessage && (
                        <div className={`p-3 rounded-xl text-sm flex items-start gap-2 ${pasStatus === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
                            {pasStatus === 'success' ? <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                            <span>{pasMessage}</span>
                        </div>
                    )}
                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Old Password</label>
                        <input
                            type="password"
                            required
                            value={oldPassword}
                            onChange={(e) => setOldPassword(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">New Password</label>
                        <input
                            type="password"
                            required
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <div className="flex gap-2">
                        <button 
                            type="button" 
                            onClick={() => setShowPasswordChange(false)}
                            disabled={pasStatus === 'loading'}
                            className="flex-1 py-2 px-4 text-xs font-medium border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button 
                            type="submit"
                            disabled={pasStatus === 'loading'}
                            className="flex-1 py-2 px-4 text-xs font-medium border border-transparent rounded-lg text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 flex justify-center items-center"
                        >
                            {pasStatus === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Change'}
                        </button>
                    </div>
                </form>
            )}
        </div>
      </div>

      {/* Logout Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden mt-6 divide-y divide-slate-50">
          <button onClick={handleLogout} className="w-full flex items-center p-4 hover:bg-red-50 transition-colors text-left group">
            <div className="flex items-center gap-3">
              <div className="bg-red-50 text-red-600 p-2 rounded-lg group-hover:bg-red-100 transition-colors">
                <LogOut size={20} />
              </div>
              <div>
                <span className="block text-sm font-medium text-red-700">Logout</span>
                <span className="block text-xs text-red-400">Sign out of your account</span>
              </div>
            </div>
          </button>
      </div>

      <div className="mt-8 text-center">
        <p className="text-xs text-slate-300">BillProd AI v1.0.0</p>
      </div>
    </div>
  );
};

export default SettingsView;