import React, { useState } from 'react';
import { BarChart3, RotateCcw, Database } from 'lucide-react';
import AnalyticsTab from './AnalyticsTab';
import RefundQueueTab from './RefundQueueTab';
import DataManagementTab from './DataManagementTab';

export default function AdminPortal() {
  const [activeTab, setActiveTab] = useState<'analytics' | 'refunds' | 'data'>('analytics');

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Sub-navigation tabs for admin actions */}
      <div className="flex border-b border-gray-800/80">
        <button
          onClick={() => setActiveTab('analytics')}
          className={`py-4 px-6 font-semibold text-sm flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'analytics'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <BarChart3 className="w-4 h-4" /> System Analytics
        </button>
        <button
          onClick={() => setActiveTab('refunds')}
          className={`py-4 px-6 font-semibold text-sm flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'refunds'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <RotateCcw className="w-4 h-4" /> Refund Queue
        </button>
        <button
          onClick={() => setActiveTab('data')}
          className={`py-4 px-6 font-semibold text-sm flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'data'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <Database className="w-4 h-4" /> Data Management
        </button>
      </div>

      {/* Render active sub-tab component */}
      <div className="pt-2">
        {activeTab === 'analytics' && <AnalyticsTab />}
        {activeTab === 'refunds' && <RefundQueueTab />}
        {activeTab === 'data' && <DataManagementTab />}
      </div>
    </div>
  );
}
