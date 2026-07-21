import React, { useState, useRef } from 'react';
import axios from 'axios';
import { UploadCloud, FileSpreadsheet, FileCheck, CheckCircle2, AlertCircle, HelpCircle, Loader } from 'lucide-react';

export default function DataManagementTab() {
  const [seedType, setSeedType] = useState<'products' | 'users'>('products');
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    message: string;
    processedCount?: number;
    createdCount?: number;
    updatedCount?: number;
    errors?: string[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (file: File) => {
    setError(null);
    setResult(null);
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError("Invalid file type. Only .csv files are supported.");
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      // Endpoint: /api/seed/products or /api/seed/users
      // Vite proxy forwards to http://localhost:8081
      const res = await axios.post(`/api/seed/${seedType}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (res.data) {
        setResult({
          success: true,
          message: res.data.message || "CSV Seeded successfully!",
          processedCount: res.data.processedCount || res.data.totalRecords || 0,
          createdCount: res.data.createdCount || res.data.insertedCount || 0,
          updatedCount: res.data.updatedCount || 0,
          errors: res.data.errors || []
        });
        setSelectedFile(null);
      }
    } catch (err: any) {
      console.error(err);
      const msg = err.response?.data?.message || err.message || "Failed to upload file.";
      setError(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="space-y-1">
        <h3 className="text-xl font-bold text-white flex items-center gap-2">
          Bulk Database Seeder
        </h3>
        <p className="text-gray-400 text-xs">
          Upload structured CSV files to seed mock product and user directories into the inventory service.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Dropzone Area - 2 Cols */}
        <div className="lg:col-span-2 space-y-6">
          {/* Seed Type Selection Toggle */}
          <div className="flex gap-4">
            <button
              onClick={() => { setSeedType('products'); setSelectedFile(null); setError(null); setResult(null); }}
              className={`flex-1 py-3 px-5 rounded-xl border font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-300 ${
                seedType === 'products'
                  ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400'
                  : 'border-gray-800 bg-gray-900/50 text-gray-400 hover:text-gray-200'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" /> Seed Products
            </button>
            <button
              onClick={() => { setSeedType('users'); setSelectedFile(null); setError(null); setResult(null); }}
              className={`flex-1 py-3 px-5 rounded-xl border font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-300 ${
                seedType === 'users'
                  ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400'
                  : 'border-gray-800 bg-gray-900/50 text-gray-400 hover:text-gray-200'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" /> Seed Users
            </button>
          </div>

          {/* Drag & Drop Area */}
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={triggerFileInput}
            className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-300 flex flex-col items-center justify-center min-h-[300px] ${
              dragActive 
                ? 'border-indigo-500 bg-indigo-500/5 shadow-[0_0_15px_rgba(99,102,241,0.05)]' 
                : 'border-gray-800 hover:border-gray-700 bg-gray-900/10'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".csv"
              onChange={handleFileChange}
            />

            {selectedFile ? (
              <div className="space-y-4 animate-scale-up">
                <div className="p-4 bg-indigo-500/10 text-indigo-400 rounded-full w-16 h-16 flex items-center justify-center mx-auto border border-indigo-500/20">
                  <FileCheck className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-gray-200 text-sm">{selectedFile.name}</h4>
                  <p className="text-gray-500 text-xs font-mono">{(selectedFile.size / 1024).toFixed(2)} KB</p>
                </div>
                <p className="text-[10px] text-indigo-400">Click to change file</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 bg-gray-800 text-gray-400 rounded-full w-16 h-16 flex items-center justify-center mx-auto">
                  <UploadCloud className="w-8 h-8" />
                </div>
                <div className="space-y-1.5">
                  <h4 className="font-bold text-gray-300 text-sm">Drag and drop your CSV file here</h4>
                  <p className="text-gray-500 text-xs">or click to browse from files</p>
                </div>
                <span className="inline-block px-3 py-1 bg-gray-900 text-gray-500 text-[10px] uppercase tracking-wider rounded-md font-semibold">
                  Only .csv files supported
                </span>
              </div>
            )}
          </div>

          {/* Action button */}
          {selectedFile && (
            <button
              onClick={handleUpload}
              disabled={uploading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-50 transition-all shadow-lg shadow-indigo-600/10"
            >
              {uploading ? (
                <>
                  <Loader className="w-4 h-4 animate-spin" /> Uploading and Seeding...
                </>
              ) : (
                'Seed Database'
              )}
            </button>
          )}

          {/* Messages */}
          {error && (
            <div className="p-4 bg-rose-950/60 border border-rose-500/20 text-rose-300 rounded-xl flex items-center gap-3 text-xs leading-relaxed">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className="p-6 bg-emerald-950/60 border border-emerald-500/20 text-emerald-300 rounded-xl space-y-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                <div>
                  <h4 className="font-bold text-sm text-gray-100">{result.message}</h4>
                  <p className="text-[10px] text-gray-400">Inventory seeding successfully completed.</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-emerald-500/10 font-mono text-xs">
                <div className="bg-emerald-950/20 p-3 rounded-lg border border-emerald-500/5">
                  <span className="text-gray-400 block text-[10px] uppercase tracking-wider mb-1">Processed</span>
                  <span className="text-lg font-bold text-white">{result.processedCount} rows</span>
                </div>
                <div className="bg-emerald-950/20 p-3 rounded-lg border border-emerald-500/5">
                  <span className="text-gray-400 block text-[10px] uppercase tracking-wider mb-1">Created / Saved</span>
                  <span className="text-lg font-bold text-white">{result.createdCount} products</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* CSV Format Schema Guide - 1 Col */}
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-indigo-400" />
            <h3 className="text-xl font-bold">CSV Specifications</h3>
          </div>

          <div className="rounded-2xl glass-panel p-6 space-y-6">
            {seedType === 'products' ? (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h5 className="font-bold text-xs uppercase text-indigo-300 tracking-wider">Products Format</h5>
                  <p className="text-[10px] text-gray-400">CSV file must include the following header columns:</p>
                </div>

                <div className="space-y-2.5">
                  <div className="bg-gray-900/60 p-3 rounded-xl border border-gray-800/40 text-xs font-mono text-gray-300 select-all leading-relaxed">
                    sku,name,description,price,quantity
                  </div>
                  
                  <div className="bg-gray-900/30 p-4 rounded-xl border border-gray-800/20 text-[11px] leading-relaxed text-gray-400 font-mono space-y-1">
                    <p>PROD100,Laptop,M2 holographic chip,2499.99,25</p>
                    <p>PROD200,VR Goggles,Spatial headset,899.00,40</p>
                  </div>
                </div>
                
                <div className="space-y-1 text-xs text-gray-500 leading-relaxed pt-2">
                  <p>&bull; **SKU** must be a unique string identifier.</p>
                  <p>&bull; **Price** should be a positive decimal.</p>
                  <p>&bull; **Quantity** must be an integer count.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-1">
                  <h5 className="font-bold text-xs uppercase text-indigo-300 tracking-wider">Users Format</h5>
                  <p className="text-[10px] text-gray-400">CSV file must include the following header columns:</p>
                </div>

                <div className="space-y-2.5">
                  <div className="bg-gray-900/60 p-3 rounded-xl border border-gray-800/40 text-xs font-mono text-gray-300 select-all leading-relaxed">
                    username,email,role
                  </div>

                  <div className="bg-gray-900/30 p-4 rounded-xl border border-gray-800/20 text-[11px] leading-relaxed text-gray-400 font-mono space-y-1">
                    <p>cyberuser,cyberuser@example.com,CUSTOMER</p>
                    <p>cyberadmin,cyberadmin@example.com,ADMIN</p>
                  </div>
                </div>

                <div className="space-y-1 text-xs text-gray-500 leading-relaxed pt-2">
                  <p>&bull; **Username** must be a unique lowercase string.</p>
                  <p>&bull; **Email** must be a valid email format.</p>
                  <p>&bull; **Role** must be CUSTOMER or ADMIN.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
