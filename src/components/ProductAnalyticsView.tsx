import React, { useState } from "react";
import { useBusiness } from "../context/BusinessContext";
import {
  BarChart3,
  TrendingUp,
  Award,
  Sparkles,
  AlertCircle,
  Package,
  Layers,
  ArrowRight,
  RefreshCw,
  Zap,
  Tag,
  DollarSign,
} from "lucide-react";
import confetti from "canvas-confetti";

export const ProductAnalyticsView: React.FC = () => {
  const { products, formatCurrency, adjustStock } = useBusiness();
  const [isAiAnalysisLoading, setIsAiAnalysisLoading] = useState(false);
  const [aiInsights, setAiInsights] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<"all" | "top" | "high_margin" | "slow_moving">("all");

  // Computed matrix categorizations
  const productsWithMetrics = products.map((p) => {
    const margin = p.sellingPrice - p.costPrice;
    const marginPercent = Math.round((margin / p.sellingPrice) * 100);
    const estimatedMonthlyRevenue = p.monthlySalesAvg * p.sellingPrice;
    const estimatedMonthlyProfit = p.monthlySalesAvg * margin;
    const tiedUpCapital = p.currentStock * p.costPrice;

    // Classification
    let classification: "Star" | "Cash Cow" | "High Potential" | "Dead Stock" = "Star";
    if (p.monthlySalesAvg >= 100 && marginPercent >= 40) {
      classification = "Star";
    } else if (p.monthlySalesAvg >= 100 && marginPercent < 40) {
      classification = "Cash Cow";
    } else if (p.monthlySalesAvg < 30 && p.currentStock > p.minStockLevel * 2) {
      classification = "Dead Stock";
    } else {
      classification = "High Potential";
    }

    return {
      ...p,
      margin,
      marginPercent,
      estimatedMonthlyRevenue,
      estimatedMonthlyProfit,
      tiedUpCapital,
      classification,
    };
  });

  const topSellers = [...productsWithMetrics].sort((a, b) => b.totalUnitsSold - a.totalUnitsSold);
  const highMarginStars = [...productsWithMetrics].sort((a, b) => b.marginPercent - a.marginPercent);
  const deadStockItems = productsWithMetrics.filter((p) => p.classification === "Dead Stock");
  const totalTiedUpCapital = deadStockItems.reduce((acc, p) => acc + p.tiedUpCapital, 0);

  const handleRunAiProductInsights = async () => {
    setIsAiAnalysisLoading(true);
    try {
      const response = await fetch("/api/ai/product-insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          products: productsWithMetrics.map((p) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            currentStock: p.currentStock,
            costPrice: p.costPrice,
            sellingPrice: p.sellingPrice,
            marginPercent: p.marginPercent,
            monthlySalesAvg: p.monthlySalesAvg,
            totalUnitsSold: p.totalUnitsSold,
            tiedUpCapital: p.tiedUpCapital,
            classification: p.classification,
          })),
        }),
      });

      const data = await response.json();
      setAiInsights(data);
      confetti({ particleCount: 35, spread: 60 });
    } catch (err) {
      console.error("AI product analysis failed", err);
    } finally {
      setIsAiAnalysisLoading(false);
    }
  };

  const displayedList =
    activeTab === "top"
      ? topSellers.slice(0, 5)
      : activeTab === "high_margin"
      ? highMarginStars.slice(0, 5)
      : activeTab === "slow_moving"
      ? deadStockItems
      : productsWithMetrics;

  return (
    <div id="view-product-analytics" className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-900">Product Profitability & Performance Matrix</h2>
            <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-indigo-100 text-indigo-700 uppercase tracking-wider">
              BCG MATRIX
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Discover your highest-margin growth drivers, cash cows, and AI-recommended liquidation playbooks for slow stock.
          </p>
        </div>

        <button
          id="btn-run-matrix-insights"
          onClick={handleRunAiProductInsights}
          disabled={isAiAnalysisLoading}
          className="inline-flex items-center space-x-2 px-5 py-2.5 text-xs font-bold text-white bg-[#4F46E5] hover:bg-indigo-700 rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
        >
          {isAiAnalysisLoading ? (
            <RefreshCw className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4 text-amber-300 animate-pulse" />
          )}
          <span>{isAiAnalysisLoading ? "Analyzing Matrix..." : "AI LIQUIDATION & MARGIN PLAYBOOK"}</span>
        </button>
      </div>

      {/* 3 Core Highlights (Top Seller, Margin Star, Dead Stock Alert) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Top Seller Card */}
        <div className="bg-white p-6 rounded-3xl border border-emerald-100 shadow-sm bg-gradient-to-br from-emerald-50/40 to-white flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider flex items-center space-x-1">
                <Award className="h-4 w-4 text-emerald-600" />
                <span>#1 Top Selling Star</span>
              </span>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                {topSellers[0]?.totalUnitsSold || 0} Units Sold
              </span>
            </div>
            <div className="mt-3 font-black text-base text-slate-900 line-clamp-1">{topSellers[0]?.name}</div>
          </div>
          <div className="text-xs text-slate-500 mt-3 pt-3 border-t border-emerald-100/60 flex items-center justify-between">
            <span>Price: {formatCurrency(topSellers[0]?.sellingPrice || 0)}</span>
            <span className="font-bold text-emerald-700">Margin: {topSellers[0]?.marginPercent}%</span>
          </div>
        </div>

        {/* Highest Margin Card */}
        <div className="bg-white p-6 rounded-3xl border border-indigo-100 shadow-sm bg-gradient-to-br from-indigo-50/40 to-white flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-indigo-800 uppercase tracking-wider flex items-center space-x-1">
                <TrendingUp className="h-4 w-4 text-indigo-600" />
                <span>Highest Gross Margin</span>
              </span>
              <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-md">
                {highMarginStars[0]?.marginPercent}% Margin
              </span>
            </div>
            <div className="mt-3 font-black text-base text-slate-900 line-clamp-1">{highMarginStars[0]?.name}</div>
          </div>
          <div className="text-xs text-slate-500 mt-3 pt-3 border-t border-indigo-100/60 flex items-center justify-between">
            <span>Profit/Unit: +{formatCurrency(highMarginStars[0]?.margin || 0)}</span>
            <span className="text-slate-600 font-medium">Velocity: {highMarginStars[0]?.monthlySalesAvg}/mo</span>
          </div>
        </div>

        {/* Dead Stock / Tied Capital Card */}
        <div className="bg-white p-6 rounded-3xl border border-rose-100 shadow-sm bg-gradient-to-br from-rose-50/40 to-white flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wider flex items-center space-x-1">
                <AlertCircle className="h-4 w-4 text-rose-600" />
                <span>Slow-Moving Dead Stock</span>
              </span>
              <span className="text-[10px] font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-md">
                {deadStockItems.length} SKUs Identified
              </span>
            </div>
            <div className="mt-2 text-2xl font-black text-rose-700">{formatCurrency(totalTiedUpCapital)}</div>
          </div>
          <div className="text-[11px] text-slate-500 mt-2 pt-2 border-t border-rose-100/60">
            Tied up working capital in low-velocity inventory
          </div>
        </div>
      </div>

      {/* AI Playbook Output Drawer (if loaded) */}
      {aiInsights && (
        <div className="bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/40 p-5 rounded-2xl border border-indigo-200 shadow-xs space-y-4 animate-in fade-in duration-200">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-2">
              <Sparkles className="h-5 w-5 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900">AI Clearance & Profit Maximization Playbook</h3>
            </div>
            <button onClick={() => setAiInsights(null)} className="text-xs text-slate-400 hover:text-slate-600">
              Dismiss
            </button>
          </div>

          <p className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-indigo-100">
            <strong>Executive Takeaway:</strong> {aiInsights.topPerformersAnalysis}
          </p>

          {/* Dead stock liquidation tactics */}
          {aiInsights.deadStockStrategy && aiInsights.deadStockStrategy.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide mb-2 flex items-center space-x-1">
                <Tag className="h-3.5 w-3.5 text-rose-600" />
                <span>Dead-Stock Capital Recovery Actions:</span>
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {aiInsights.deadStockStrategy.map((s: any, idx: number) => (
                  <div key={idx} className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">{s.productName}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                        {s.actionTitle}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{s.actionPlan}</p>
                    <div className="text-[11px] text-emerald-700 font-semibold pt-1 border-t border-slate-100 flex items-center justify-between">
                      <span>Tied Capital: {formatCurrency(s.tiedUpCapital)}</span>
                      <span>Target: {s.projectedRecoveryRate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bundle Recommendations */}
          {aiInsights.bundleRecommendations && aiInsights.bundleRecommendations.length > 0 && (
            <div className="pt-2">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide mb-2 flex items-center space-x-1">
                <Layers className="h-3.5 w-3.5 text-indigo-600" />
                <span>High-Margin Bundle Packages to Launch:</span>
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {aiInsights.bundleRecommendations.map((b: any, idx: number) => (
                  <div key={idx} className="p-3 bg-white rounded-xl border border-indigo-100 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-indigo-950">{b.bundleName}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Includes: {b.includedProducts.join(" + ")}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-indigo-700 text-sm">{formatCurrency(b.suggestedBundlePrice)}</div>
                      <div className="text-[10px] text-emerald-600 font-medium">{b.expectedLift}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab Filter Toolbar */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab("all")}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
            activeTab === "all" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          All Catalog ({productsWithMetrics.length})
        </button>

        <button
          onClick={() => setActiveTab("top")}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center space-x-1 ${
            activeTab === "top" ? "bg-emerald-700 text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Award className="h-3.5 w-3.5" />
          <span>Top Sellers ({topSellers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("high_margin")}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center space-x-1 ${
            activeTab === "high_margin" ? "bg-indigo-700 text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <TrendingUp className="h-3.5 w-3.5" />
          <span>High-Margin Stars</span>
        </button>

        <button
          onClick={() => setActiveTab("slow_moving")}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center space-x-1 ${
            activeTab === "slow_moving" ? "bg-rose-700 text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <AlertCircle className="h-3.5 w-3.5" />
          <span>Slow / Dead Stock ({deadStockItems.length})</span>
        </button>
      </div>

      {/* BCG Product Matrix Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {displayedList.map((p) => (
          <div
            key={p.id}
            className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between space-y-3 hover:border-indigo-200 transition"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-slate-400 font-medium">{p.sku}</span>
                <span
                  className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold ${
                    p.classification === "Star"
                      ? "bg-indigo-100 text-indigo-700"
                      : p.classification === "Cash Cow"
                      ? "bg-emerald-100 text-emerald-800"
                      : p.classification === "Dead Stock"
                      ? "bg-rose-100 text-rose-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {p.classification}
                </span>
              </div>

              <h4 className="font-bold text-slate-900 text-sm mt-2 line-clamp-1">{p.name}</h4>
              <p className="text-xs text-slate-500 font-medium">{p.category}</p>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-2xl text-xs">
              <div>
                <span className="text-slate-400 text-[10px] block font-bold uppercase">Gross Margin</span>
                <span className="font-black text-[#4F46E5] text-sm">{p.marginPercent}%</span>
                <span className="text-[10px] text-slate-500 block">+{formatCurrency(p.margin)}/unit</span>
              </div>

              <div>
                <span className="text-slate-400 text-[10px] block font-bold uppercase">Monthly Est. Profit</span>
                <span className="font-black text-emerald-700 text-sm">
                  {formatCurrency(p.estimatedMonthlyProfit)}
                </span>
                <span className="text-[10px] text-slate-500 block">{p.monthlySalesAvg} units/mo</span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <div>
                <span className="text-slate-400 text-[10px] block">Stock on Hand</span>
                <span className="font-semibold text-slate-800">{p.currentStock} {p.unit}</span>
              </div>

              <div className="text-right">
                <span className="text-slate-400 text-[10px] block">Tied Capital</span>
                <span className="font-semibold text-slate-800">{formatCurrency(p.tiedUpCapital)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
