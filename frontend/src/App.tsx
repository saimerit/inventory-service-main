import React, { useState } from 'react';
import { Layout, Shield, User } from 'lucide-react';
import CustomerPortal from './components/CustomerPortal';
import AdminPortal from './components/AdminPortal';

export default function App() {
  const [viewMode, setViewMode] = useState<'customer' | 'admin'>('customer');

  return (
    <div className="min-h-screen bg-[#0B0F19] text-[#F3F4F6] relative overflow-hidden flex flex-col justify-between">
      {/* Background Decorative Blurs */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-500/5 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Main Header / Navigation */}
      <header className="sticky top-0 z-40 bg-[#0B0F19]/80 backdrop-blur-md border-b border-gray-800/80 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-tr from-indigo-600 to-purple-600 rounded-xl shadow-lg shadow-indigo-600/20">
              <Layout className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-extrabold text-lg text-white tracking-tight">Microservices Hub</h1>
              <p className="text-[10px] text-gray-500 font-mono tracking-wider uppercase">Event-Driven Control Panel</p>
            </div>
          </div>

          {/* Customer / Admin Switch Toggle */}
          <div className="flex bg-gray-950 p-1 rounded-xl border border-gray-800/50">
            <button
              onClick={() => setViewMode('customer')}
              className={`px-4 py-2 rounded-lg font-semibold text-xs transition-all duration-300 flex items-center gap-1.5 ${
                viewMode === 'customer'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <User className="w-3.5 h-3.5" /> Customer View
            </button>
            <button
              onClick={() => setViewMode('admin')}
              className={`px-4 py-2 rounded-lg font-semibold text-xs transition-all duration-300 flex items-center gap-1.5 ${
                viewMode === 'admin'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Shield className="w-3.5 h-3.5" /> Admin Dashboard
            </button>
          </div>

        </div>
      </header>

      {/* Main Container Content */}
      <main className="max-w-7xl mx-auto px-6 py-8 flex-1 w-full relative">
        {viewMode === 'customer' ? <CustomerPortal /> : <AdminPortal />}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-900 bg-gray-950/40 py-6 px-6 mt-12">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-gray-500">
          <p>&copy; 2026 Microservices Hub. All rights reserved.</p>
          <div className="flex gap-4 font-mono text-[10px] uppercase">
            <span>Inventory (8081)</span>
            <span>Booking (8082)</span>
            <span>Invoice (8083)</span>
            <span>Refund (8084)</span>
            <span>Analytics (8085)</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
