import React, { useRef, useState } from 'react';
import { Bill } from '../types';
import {
  Download,
  Upload,
  LogOut,
  CreditCard,
  Zap,
  CalendarDays,
  KeyRound,
  Loader2,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  ShieldCheck,
  FileSpreadsheet
} from '../components/Icons';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../components/Toast';
import { authFetch, exportAllBills, exportBillsCSV, changePassword } from '../services/apiService';

interface SettingsViewProps {
  onImport: (bills: Bill[]) => void;
  onLogout: () => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ onImport, onLogout }) => {
  const { user, updateUser } = useAuth();
  const { showToast, showConfirm } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [couponCode, setCouponCode] = useState('');
  const [redeemStatus, setRedeemStatus] = useState<{ type: 'error' | 'success', text: string } | null>(null);
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingCSV, setIsExportingCSV] = useState(false);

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
      showToast('JSON backup exported successfully', 'success');
    } catch (e) {
      console.error("Export failed", e);
      showToast('Failed to export bills. Please try again.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      setIsExportingCSV(true);
      await exportBillsCSV();
      showToast('CSV spreadsheet downloaded successfully', 'success');
    } catch (e) {
      console.error("CSV Export failed", e);
      showToast('Failed to export CSV. Please try again.', 'error');
    } finally {
      setIsExportingCSV(false);
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = async (e) => {
        try {
          if (e.target?.result) {
            const parsed = JSON.parse(e.target.result as string);
            if (Array.isArray(parsed)) {
              const confirmed = await showConfirm({
                title: 'Restore Backup',
                message: `Found ${parsed.length} bills in backup. Overwrite current data?`,
                confirmText: 'Restore',
                isDestructive: true
              });
              if (confirmed) {
                onImport(parsed);
                showToast('Backup imported successfully!', 'success');
              }
            } else {
              showToast('Invalid backup file format.', 'error');
            }
          }
        } catch (err) {
          showToast('Error parsing backup file.', 'error');
          console.error(err);
        }
      };
    }
  };

  const handleLogout = async () => {
    const confirmed = await showConfirm({
      title: 'Sign Out',
      message: 'Are you sure you want to sign out of your account?',
      confirmText: 'Sign Out',
      isDestructive: true
    });
    if (confirmed) {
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
    <div className="pb-24 px-4 sm:px-6 pt-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="mb-5">
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">Settings</h1>
        <p className="text-xs text-slate-400 mt-0.5">Account preferences and data management</p>
      </div>

      {/* Subscription & Quota Card */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-100 overflow-hidden mb-5">
        <div className="p-4 border-b border-slate-100/80 bg-slate-50/50 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100/60">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-slate-900 text-sm leading-tight">Membership & Usage</h2>
              <p className="text-[11px] text-slate-400">Current plan balance</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200/60 shadow-2xs">
            {user?.tier?.toUpperCase() || 'FREE'}
          </span>
        </div>

        <div className="p-4 grid grid-cols-2 gap-3">
          <div className="bg-slate-50/80 rounded-xl p-3.5 border border-slate-100">
            <div className="text-slate-500 text-[11px] font-semibold uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span>AI Credits</span>
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-slate-900">
              {user?.token_balance?.toLocaleString() || 0}
            </div>
          </div>
          <div className="bg-slate-50/80 rounded-xl p-3.5 border border-slate-100">
            <div className="text-slate-500 text-[11px] font-semibold uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5 text-primary-600" />
              <span>Access Left</span>
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-slate-900">
              {daysRemaining()} <span className="text-xs font-normal text-slate-400">days</span>
            </div>
          </div>
        </div>

        {/* Redeem Coupon Form */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/40">
          <form onSubmit={handleRedeem} className="flex gap-2">
            <div className="relative flex-1">
              <CreditCard className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Enter coupon code..."
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm bg-white border border-slate-200/80 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none shadow-2xs font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={isRedeeming || !couponCode.trim()}
              className="px-4 py-2.5 bg-primary-600 hover:bg-primary-700 active:scale-95 text-white text-xs font-semibold rounded-xl shadow-xs transition-all disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center shrink-0"
            >
              {isRedeeming ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Redeem'}
            </button>
          </form>
          {redeemStatus && (
            <div className={`mt-2.5 p-2.5 rounded-xl text-xs flex items-center gap-2 ${
              redeemStatus.type === 'error'
                ? 'bg-red-50 text-red-700 border border-red-100'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
            }`}>
              {redeemStatus.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle className="w-4 h-4 shrink-0" />}
              <span>{redeemStatus.text}</span>
            </div>
          )}
        </div>
      </div>

      {/* Data Management Section */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-100 overflow-hidden mb-5">
        <div className="p-4 border-b border-slate-100/80 bg-slate-50/50">
          <h2 className="font-bold text-slate-900 text-sm">Data Management</h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Export and restore your receipt archives.
          </p>
        </div>

        <div className="divide-y divide-slate-50">
          <button
            onClick={handleExport}
            disabled={isExporting}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50/80 transition-colors text-left group disabled:opacity-50"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-primary-600 flex items-center justify-center border border-blue-100/50 group-hover:bg-blue-100/70 transition-colors">
                {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download size={18} />}
              </div>
              <div>
                <span className="block text-xs sm:text-sm font-semibold text-slate-800">
                  {isExporting ? 'Preparing Backup...' : 'Export Backup (JSON)'}
                </span>
                <span className="block text-[11px] text-slate-400">Save complete archive for migration & restore</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-500 transition-colors" />
          </button>

          <button
            onClick={handleExportCSV}
            disabled={isExportingCSV}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50/80 transition-colors text-left group disabled:opacity-50"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center border border-teal-100/50 group-hover:bg-teal-100/70 transition-colors">
                {isExportingCSV ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet size={18} />}
              </div>
              <div>
                <span className="block text-xs sm:text-sm font-semibold text-slate-800">
                  {isExportingCSV ? 'Generating CSV...' : 'Export as CSV (Excel / Sheets)'}
                </span>
                <span className="block text-[11px] text-slate-400">Download formatted spreadsheet with all receipt items</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-500 transition-colors" />
          </button>

          <button
            onClick={handleImportClick}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50/80 transition-colors text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100/50 group-hover:bg-emerald-100/70 transition-colors">
                <Upload size={18} />
              </div>
              <div>
                <span className="block text-xs sm:text-sm font-semibold text-slate-800">Import Backup</span>
                <span className="block text-[11px] text-slate-400">Restore from a previous file</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-500 transition-colors" />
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
      <div className="bg-white rounded-2xl shadow-xs border border-slate-100 overflow-hidden mb-5">
        <div className="p-4 border-b border-slate-100/80 bg-slate-50/50 flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-bold text-slate-900 text-sm leading-tight">Security</h2>
            <p className="text-[11px] text-slate-400">Update account password</p>
          </div>
        </div>

        <div className="p-4">
          {!showPasswordChange ? (
            <button
              onClick={() => setShowPasswordChange(true)}
              className="w-full py-2.5 px-4 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-700 font-semibold text-xs sm:text-sm rounded-xl focus:outline-none transition-colors flex justify-center items-center gap-2 shadow-2xs"
            >
              <KeyRound className="w-4 h-4 text-slate-500" />
              <span>Change Password</span>
            </button>
          ) : (
            <form onSubmit={handleChangePassword} className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
              {pasMessage && (
                <div className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
                  pasStatus === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-600 border border-red-100'
                }`}>
                  {pasStatus === 'success' ? <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                  <span>{pasMessage}</span>
                </div>
              )}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Old Password</label>
                <input
                  type="password"
                  required
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowPasswordChange(false)}
                  disabled={pasStatus === 'loading'}
                  className="flex-1 py-2 px-3 text-xs font-semibold border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pasStatus === 'loading'}
                  className="flex-1 py-2 px-3 text-xs font-semibold rounded-xl text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 flex justify-center items-center transition-colors shadow-2xs"
                >
                  {pasStatus === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Change'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Logout Section */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-100 overflow-hidden mb-6">
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-between p-4 hover:bg-red-50/60 transition-colors text-left group"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center border border-red-100/50 group-hover:bg-red-100/70 transition-colors">
              <LogOut size={18} />
            </div>
            <div>
              <span className="block text-xs sm:text-sm font-semibold text-red-700">Sign Out</span>
              <span className="block text-[11px] text-red-400">Log out of your session</span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-red-300 group-hover:text-red-500 transition-colors" />
        </button>
      </div>

      <div className="text-center pb-4">
        <p className="text-[11px] text-slate-300 font-medium tracking-wider">BILLPRODS AI • v1.0.0</p>
      </div>
    </div>
  );
};

export default SettingsView;