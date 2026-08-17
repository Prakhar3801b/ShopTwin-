import React from "react";
import { useBusiness } from "../context/BusinessContext";
import {
  LayoutDashboard,
  Package,
  BarChart3,
  Receipt,
  Sparkles,
  BrainCircuit,
  Globe2,
  Megaphone,
  ChevronRight,
  Zap,
} from "lucide-react";

export const Sidebar: React.FC = () => {
  const { activeTab, setActiveTab, products, invoices, setIsAiDrawerOpen } = useBusiness();

  const lowStockCount = products.filter((p) => p.currentStock <= p.minStockLevel).length;
  const unpaidInvoicesCount = invoices.filter((inv) => inv.status === "unpaid" || inv.status === "overdue").length;

  const essentialItems = [
    {
      id: "overview",
      label: "⚡ Quick POS & Home",
      icon: LayoutDashboard,
      badge: "Easy",
      badgeColor: "bg-amber-400 text-amber-950 font-black",
      description: "1-Click billing & stock +/-",
    },
    {
      id: "inventory",
      label: "📦 Stock & Items",
      icon: Package,
      badge: lowStockCount > 0 ? `${lowStockCount} Low` : undefined,
      badgeColor: "bg-rose-500 text-white font-bold",
      description: "Manage product stock & reorder",
    },
    {
      id: "finance",
      label: "🧾 Bills & Invoices",
      icon: Receipt,
      badge: unpaidInvoicesCount > 0 ? `${unpaidInvoicesCount} Due` : undefined,
      badgeColor: "bg-amber-400 text-amber-950 font-bold",
      description: "Sales bills, GST & expenses",
    },
    {
      id: "knowledge",
      label: "📒 Customer Khata",
      icon: BrainCircuit,
      badge: "Udhar",
      badgeColor: "bg-emerald-400 text-emerald-950 font-bold",
      description: "Customer credit & WhatsApp reminders",
    },
  ];

  const proItems = [
    {
      id: "analytics",
      label: "📊 Profit & Dead Stock",
      icon: BarChart3,
      description: "Best sellers & profit margins",
    },
    {
      id: "whatif",
      label: '🔮 "What If" Simulator',
      icon: Sparkles,
      badge: "Pro",
      badgeColor: "bg-white/20 text-white font-bold",
      description: "Price & growth projection",
    },
    {
      id: "network",
      label: "🌐 B2B Suppliers",
      icon: Globe2,
      description: "Wholesale suppliers & deals",
    },
    {
      id: "advertising",
      label: "📢 Local Shop Ads",
      icon: Megaphone,
      description: "Low-cost local marketing",
    },
  ];

  return (
    <aside
      id="app-sidebar"
      className="w-full md:w-64 bg-[#4F46E5] text-white flex-shrink-0 flex flex-col justify-between p-4 md:p-5 rounded-3xl shadow-md space-y-4"
    >
      <div className="space-y-4">
        {/* Brand Header */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-white text-[#4F46E5] rounded-xl flex items-center justify-center font-black shadow-xs">
              <Zap className="h-5 w-5 fill-[#4F46E5]" />
            </div>
            <div>
              <span className="text-base font-black tracking-tight leading-none block text-white">Shop Twin</span>
              <span className="text-[10px] font-bold text-amber-300 tracking-wider uppercase">Easy Business POS</span>
            </div>
          </div>
        </div>

        {/* Daily Essentials Section */}
        <div className="space-y-1">
          <div className="px-2 pt-1 pb-1 text-[10px] font-black text-indigo-200 uppercase tracking-widest flex items-center justify-between">
            <span>Daily Essentials</span>
            <span className="text-[9px] bg-white/15 text-white px-1.5 py-0.2 rounded font-bold">Simple</span>
          </div>

          <nav className="space-y-1">
            {essentialItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-${item.id}`}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-2xl text-left transition-all text-xs font-bold cursor-pointer ${
                    isActive
                      ? "bg-white text-[#4F46E5] shadow-md font-black"
                      : "text-white/90 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="truncate pr-1">{item.label}</span>

                  <div className="flex items-center space-x-1 shrink-0">
                    {item.badge && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] uppercase tracking-wider ${
                          item.badgeColor || "bg-white/20 text-white"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    {isActive && <ChevronRight className="h-3.5 w-3.5 text-[#4F46E5]" />}
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Pro Business Tools Section */}
        <div className="space-y-1 pt-1 border-t border-white/15">
          <div className="px-2 pt-1 pb-1 text-[10px] font-black text-indigo-200 uppercase tracking-widest">
            <span>Growth & Analytics</span>
          </div>

          <nav className="space-y-1">
            {proItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-${item.id}`}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition-all text-xs font-medium cursor-pointer ${
                    isActive
                      ? "bg-white/25 text-white font-bold border border-white/30"
                      : "text-white/70 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="truncate pr-1">{item.label}</span>
                  {item.badge && (
                    <span
                      className={`px-1.5 py-0.2 rounded text-[9px] uppercase tracking-wider ${
                        item.badgeColor || "bg-white/20 text-white"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* AI Copilot Quick Launcher Button */}
      <button
        onClick={() => setIsAiDrawerOpen(true)}
        className="w-full p-3 bg-white/15 hover:bg-white/25 rounded-2xl border border-white/20 text-white text-left transition cursor-pointer flex items-center justify-between group shadow-sm"
      >
        <div className="flex items-center space-x-2">
          <div className="p-1.5 bg-amber-400 text-slate-900 rounded-lg">
            <Sparkles className="h-3.5 w-3.5 animate-pulse" />
          </div>
          <div>
            <div className="text-xs font-black text-white">Ask AI Assistant</div>
            <div className="text-[10px] text-indigo-200">Instant plain-Hindi/English advice</div>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 opacity-70 group-hover:translate-x-0.5 transition" />
      </button>
    </aside>
  );
};
