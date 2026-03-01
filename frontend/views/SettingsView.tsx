import React, { useRef } from 'react';
import { Bill } from '../types';
import { Download, Upload, Trash2, Check } from '../components/Icons';
import * as Storage from '../services/storageService';

interface SettingsViewProps {
  bills: Bill[];
  onImport: (bills: Bill[]) => void;
  onClear: () => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ bills, onImport, onClear }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const dataStr = JSON.stringify(bills, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `billmind_backup_${new Date().toISOString().slice(0,10)}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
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

  const handleClearData = () => {
    if (confirm('Are you sure? This will delete ALL your saved bills permanently. This action cannot be undone.')) {
      onClear();
    }
  };

  return (
    <div className="pb-24 px-6 pt-12">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Settings</h1>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-4 border-b border-slate-50">
            <h2 className="font-semibold text-slate-800">Data Management</h2>
            <p className="text-xs text-slate-500 mt-1">
                Your data is stored locally on this device. Create backups regularly.
            </p>
        </div>

        <div className="divide-y divide-slate-50">
            <button onClick={handleExport} className="w-full flex items-center p-4 hover:bg-slate-50 transition-colors text-left group">
                <div className="flex items-center gap-3">
                    <div className="bg-blue-50 text-blue-600 p-2 rounded-lg group-hover:bg-blue-100 transition-colors">
                        <Download size={20} />
                    </div>
                    <div>
                        <span className="block text-sm font-medium text-slate-700">Export Backup</span>
                        <span className="block text-xs text-slate-400">Save your bills as a JSON file</span>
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

             <button onClick={handleClearData} className="w-full flex items-center p-4 hover:bg-red-50 transition-colors text-left group">
                <div className="flex items-center gap-3">
                    <div className="bg-red-50 text-red-600 p-2 rounded-lg group-hover:bg-red-100 transition-colors">
                        <Trash2 size={20} />
                    </div>
                    <div>
                        <span className="block text-sm font-medium text-red-600">Reset App Data</span>
                        <span className="block text-xs text-red-400">Delete all bills and reset app</span>
                    </div>
                </div>
            </button>
        </div>
      </div>
      
      <div className="mt-8 text-center">
          <p className="text-xs text-slate-300">BillMind AI v1.0.0</p>
      </div>
    </div>
  );
};

export default SettingsView;