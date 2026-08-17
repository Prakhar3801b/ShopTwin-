import React, { useState } from "react";
import { useBusiness } from "../context/BusinessContext";
import { useOwnerAccess } from "../context/OwnerAccessContext";
import {
  Sparkles,
  Building2,
  AlertTriangle,
  TrendingUp,
  Package,
  Wallet,
  Settings,
  RotateCcw,
  CheckCircle2,
  X,
  Zap,
} from "lucide-react";
import confetti from "canvas-confetti";

export const Header: React.FC = () => {
  const {
    profile,
    updateProfile,
    products,
    invoices,
    customers,
    formatCurrency,
    resetToDefaultData,
    setIsAiDrawerOpen,
    setQuickAiPrompt,
    setActiveTab,
  } = useBusiness();
  const { isOwnerVerified, requestOwnerAccess, logoutOwnerAccess } = useOwnerAccess();

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [tempProfile, setTempProfile] = useState(profile);

  // Computed metrics
  const totalStockValue = products.reduce((acc, p) => acc + p.currentStock * p.costPrice, 0);
  const lowStockCount = products.filter((p) => p.currentStock <= p.minStockLevel).length;
  const totalRevenueThisMonth = invoices
    .filter((inv) => inv.status === "paid" || inv.status === "partially_paid")
    .reduce((acc, inv) => acc + inv.amountPaid, 0);
  const totalReceivables = customers.reduce((acc, c) => acc + c.creditBalance, 0);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(tempProfile);
    setIsSettingsOpen(false);
    confetti({ particleCount: 30, spread: 60 });
  };

  const [quickSearch, setQuickSearch] = useState("");

  const handleQuickAiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickSearch.trim()) return;
    setQuickAiPrompt(quickSearch);
    setIsAiDrawerOpen(true);
    setQuickSearch("");
  };

  const getInitials = (name: string) => {
    const parts = name.split(" ").filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return (name.slice(0, 2) || "JD").toUpperCase();
  };

  const visibleOrMasked = (value: string) => (isOwnerVerified ? value : "Owner only");

  return (
    <header id="app-header" className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Business Info & Branding */}
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-xl bg-[#4F46E5] flex items-center justify-center text-white font-bold text-lg shadow-sm">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-lg font-bold text-slate-900 leading-none">
                  {profile.name}
                </h1>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 text-[#4F46E5] border border-indigo-100 uppercase tracking-wider">
                  {profile.category}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 truncate max-w-xs md:max-w-md">
                {profile.tagline}
              </p>
            </div>
          </div>

          {/* Search Pill Input & Metrics */}
          <div className="hidden lg:flex items-center space-x-4">
            <form onSubmit={handleQuickAiSubmit} className="relative w-72">
              <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none text-slate-400">
                <Sparkles className="w-4 h-4 text-[#4F46E5]" />
              </div>
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Ask AI anything..."
                className="w-full pl-10 pr-4 py-2 bg-slate-100 focus:bg-white rounded-full border border-transparent focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100 text-xs text-slate-800 placeholder-slate-400 transition outline-none"
              />
            </form>

            <div className="flex items-center space-x-4 bg-slate-50 px-4 py-2 rounded-2xl border border-slate-100 text-xs">
              <div className="flex items-center space-x-1.5">
                <Package className="h-3.5 w-3.5 text-slate-400" />
                <span className="text-slate-400 text-[10px] uppercase font-bold">Stock:</span>
                <span className="font-black text-slate-800">{formatCurrency(totalStockValue)}</span>
              </div>

              <div className="w-px h-3 bg-slate-200" />

              <div className="flex items-center space-x-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                <span className="text-slate-400 text-[10px] uppercase font-bold">Net Sales:</span>
                <span className="font-black text-emerald-600">{visibleOrMasked(formatCurrency(totalRevenueThisMonth))}</span>
              </div>

              <div className="w-px h-3 bg-slate-200" />

              <div className="flex items-center space-x-1.5">
                <Wallet className="h-3.5 w-3.5 text-amber-500" />
                <span className="text-slate-400 text-[10px] uppercase font-bold">Udhar:</span>
                <span className="font-black text-amber-600">{visibleOrMasked(formatCurrency(totalReceivables))}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons & Avatar */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            <button
              onClick={() => setActiveTab("overview")}
              title="Go to Easy Dashboard"
              className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-black border border-amber-200 transition cursor-pointer"
            >
              <Zap className="h-3.5 w-3.5 text-amber-600 fill-amber-600" />
              <span className="hidden sm:inline">⚡ QUICK POS</span>
            </button>

            <button
              id="btn-open-ai-copilot"
              onClick={() => setIsAiDrawerOpen(true)}
              className="inline-flex items-center space-x-1.5 sm:space-x-2 px-3 sm:px-4 py-2 rounded-xl bg-[#4F46E5] hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 animate-pulse text-amber-300" />
              <span>AI COPILOT</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (isOwnerVerified) {
                  logoutOwnerAccess();
                } else {
                  requestOwnerAccess();
                }
              }}
              className={`inline-flex items-center px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                isOwnerVerified
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {isOwnerVerified ? "OWNER UNLOCKED" : "UNLOCK FINANCE"}
            </button>

            <button
              id="btn-open-settings"
              onClick={() => {
                setTempProfile(profile);
                setIsSettingsOpen(true);
              }}
              title="Business Settings"
              className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>

            <div
              title={profile.name}
              className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-[#4F46E5] font-black text-xs border-2 border-indigo-200 shrink-0 cursor-default"
            >
              {getInitials(profile.name)}
            </div>
          </div>
        </div>
      </div>

      {/* Business Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Settings className="h-5 w-5 text-indigo-600" />
                <h2 className="text-lg font-semibold text-slate-900">Business Profile & Settings</h2>
              </div>
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Business Name</label>
                <input
                  type="text"
                  required
                  value={tempProfile.name}
                  onChange={(e) => setTempProfile({ ...tempProfile, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Business Type / Category</label>
                  <input
                    type="text"
                    value={tempProfile.category}
                    onChange={(e) => setTempProfile({ ...tempProfile, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Currency Symbol</label>
                  <select
                    value={tempProfile.currencySymbol}
                    onChange={(e) =>
                      setTempProfile({
                        ...tempProfile,
                        currencySymbol: e.target.value,
                        currency: e.target.value === "₹" ? "INR" : e.target.value === "$" ? "USD" : "EUR",
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                  >
                    <option value="₹">₹ (INR - Indian Rupee)</option>
                    <option value="$">$ (USD - US Dollar)</option>
                    <option value="€">€ (EUR - Euro)</option>
                    <option value="£">£ (GBP - British Pound)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tagline / Motto</label>
                <input
                  type="text"
                  value={tempProfile.tagline}
                  onChange={(e) => setTempProfile({ ...tempProfile, tagline: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">GSTIN / Tax ID</label>
                  <input
                    type="text"
                    value={tempProfile.gstin || ""}
                    onChange={(e) => setTempProfile({ ...tempProfile, gstin: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 uppercase font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={tempProfile.phone}
                    onChange={(e) => setTempProfile({ ...tempProfile, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Registered Address</label>
                <textarea
                  rows={2}
                  value={tempProfile.address}
                  onChange={(e) => setTempProfile({ ...tempProfile, address: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    if (confirm("Reset all data back to the demo store initial state? This clears changes.")) {
                      resetToDefaultData();
                      setIsSettingsOpen(false);
                    }
                  }}
                  className="text-xs text-rose-600 hover:text-rose-700 inline-flex items-center space-x-1"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset Demo Data</span>
                </button>

                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => setIsSettingsOpen(false)}
                    className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
};
