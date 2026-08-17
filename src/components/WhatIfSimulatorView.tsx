import React, { useState } from "react";
import { useBusiness } from "../context/BusinessContext";
import {
  Sparkles,
  TrendingUp,
  TrendingDown,
  Users,
  DollarSign,
  Package,
  Megaphone,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Zap,
  Sliders,
  HelpCircle,
  BarChart2,
} from "lucide-react";
import confetti from "canvas-confetti";

export const WhatIfSimulatorView: React.FC = () => {
  const { products, invoices, expenses, formatCurrency, profile } = useBusiness();

  // Baseline figures
  const currentMonthlyRevenue =
    products.reduce((acc, p) => acc + p.monthlySalesAvg * p.sellingPrice, 0) || 120000;
  const currentMonthlyCOGS =
    products.reduce((acc, p) => acc + p.monthlySalesAvg * p.costPrice, 0) || 45000;
  const currentMonthlyFixedExpenses =
    expenses.reduce((acc, e) => acc + e.amount, 0) || 35000;
  const currentMonthlyProfit = currentMonthlyRevenue - currentMonthlyCOGS - currentMonthlyFixedExpenses;

  // Simulator State Parameters
  const [priceChangePercent, setPriceChangePercent] = useState<number>(10);
  const [newHiresCount, setNewHiresCount] = useState<number>(1);
  const [newHireSalary, setNewHireSalary] = useState<number>(30000);
  const [stockExpansionPercent, setStockExpansionPercent] = useState<number>(25);
  const [marketingBudgetDelta, setMarketingBudgetDelta] = useState<number>(10000);
  const [supplierDiscountPercent, setSupplierDiscountPercent] = useState<number>(5);

  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simulationResult, setSimulationResult] = useState<any | null>(null);

  // Quick preset decision scenarios
  const applyPreset = (preset: string) => {
    if (preset === "hire_sales") {
      setPriceChangePercent(0);
      setNewHiresCount(2);
      setNewHireSalary(35000);
      setStockExpansionPercent(15);
      setMarketingBudgetDelta(5000);
      setSupplierDiscountPercent(0);
    } else if (preset === "price_hike") {
      setPriceChangePercent(12);
      setNewHiresCount(0);
      setStockExpansionPercent(0);
      setMarketingBudgetDelta(0);
      setSupplierDiscountPercent(0);
    } else if (preset === "growth_blitz") {
      setPriceChangePercent(-5);
      setNewHiresCount(2);
      setNewHireSalary(30000);
      setStockExpansionPercent(50);
      setMarketingBudgetDelta(25000);
      setSupplierDiscountPercent(8);
    }
  };

  // Instant Mathematical Projection
  const calculatedPriceMultiplier = 1 + priceChangePercent / 100;
  // Assumed price elasticity of demand (-0.6 for small business goods)
  const estimatedVolumeMultiplier = Math.max(0.4, 1 - (priceChangePercent / 100) * 0.5 + (newHiresCount * 0.15) + (marketingBudgetDelta > 0 ? 0.2 : 0));
  
  const simulatedCostPerUnitMultiplier = 1 - supplierDiscountPercent / 100;
  const simulatedMonthlyRevenue = currentMonthlyRevenue * calculatedPriceMultiplier * estimatedVolumeMultiplier;
  const simulatedMonthlyCOGS = currentMonthlyCOGS * simulatedCostPerUnitMultiplier * estimatedVolumeMultiplier;
  const additionalFixedCosts = newHiresCount * newHireSalary + marketingBudgetDelta;
  const simulatedMonthlyProfit = simulatedMonthlyRevenue - simulatedMonthlyCOGS - (currentMonthlyFixedExpenses + additionalFixedCosts);

  const monthlyProfitDelta = simulatedMonthlyProfit - currentMonthlyProfit;
  const monthlyRevenueDelta = simulatedMonthlyRevenue - currentMonthlyRevenue;

  const handleRunAiSimulation = async () => {
    setIsSimulating(true);
    try {
      const response = await fetch("/api/ai/simulate-decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentMetrics: {
            businessName: profile.name,
            currentMonthlyRevenue,
            currentMonthlyCOGS,
            currentMonthlyFixedExpenses,
            currentMonthlyProfit,
            activeProductsCount: products.length,
          },
          simulationParameters: {
            priceChangePercent,
            newHiresCount,
            newHireMonthlySalary: newHireSalary,
            stockExpansionPercent,
            marketingBudgetDelta,
            supplierDiscountPercent,
          },
        }),
      });

      const data = await response.json();
      setSimulationResult(data);
      confetti({ particleCount: 35, spread: 65 });
    } catch (err) {
      console.error("Simulation failed", err);
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <div id="view-what-if-simulator" className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-900">“What If?” Decision Simulator</h2>
            <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-purple-100 text-purple-700 uppercase tracking-wider">
              CFO SCENARIO ENGINE
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Test business moves (price changes, hiring staff, doubling ad budget, scaling inventory) with Gemini financial modeling.
          </p>
        </div>

        <button
          id="btn-run-cfo-simulation"
          onClick={handleRunAiSimulation}
          disabled={isSimulating}
          className="inline-flex items-center space-x-2 px-5 py-2.5 text-xs font-bold text-white bg-[#4F46E5] hover:bg-indigo-700 rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
        >
          {isSimulating ? (
            <RefreshCw className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4 text-amber-300 animate-pulse" />
          )}
          <span>{isSimulating ? "Simulating 12-Month Impact..." : "RUN AI CFO SCENARIO ANALYSIS"}</span>
        </button>
      </div>

      {/* Quick Scenario Templates */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 text-xs">
        <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider shrink-0">Preset Scenarios:</span>
        <button
          onClick={() => applyPreset("hire_sales")}
          className="px-3.5 py-1.5 bg-white hover:bg-indigo-50 border border-slate-200 rounded-xl text-slate-700 font-bold shrink-0 cursor-pointer transition shadow-2xs"
        >
          👥 Hire 2 Sales Execs (+₹70k/mo)
        </button>
        <button
          onClick={() => applyPreset("price_hike")}
          className="px-3.5 py-1.5 bg-white hover:bg-indigo-50 border border-slate-200 rounded-xl text-slate-700 font-bold shrink-0 cursor-pointer transition shadow-2xs"
        >
          📈 +12% Premium Price Increase
        </button>
        <button
          onClick={() => applyPreset("growth_blitz")}
          className="px-3.5 py-1.5 bg-white hover:bg-indigo-50 border border-slate-200 rounded-xl text-slate-700 font-bold shrink-0 cursor-pointer transition shadow-2xs"
        >
          🚀 2x Growth Blitz (Ad + Stock scale)
        </button>
      </div>

      {/* Strategy Lab Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls Column */}
        <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-5 flex flex-col justify-between">
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-900 uppercase tracking-wider">
            <Sliders className="h-4 w-4 text-[#4F46E5]" />
            <span>Interactive Decision Variables</span>
          </div>

          {/* Slider 1: Price Change */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-700">Product Selling Price Adjustment</span>
              <span
                className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                  priceChangePercent >= 0 ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                }`}
              >
                {priceChangePercent > 0 ? `+${priceChangePercent}%` : `${priceChangePercent}%`}
              </span>
            </div>
            <input
              type="range"
              min="-30"
              max="40"
              step="1"
              value={priceChangePercent}
              onChange={(e) => setPriceChangePercent(Number(e.target.value))}
              className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-[#4F46E5]"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>-30% Discount</span>
              <span>0% (Current)</span>
              <span>+40% Price Rise</span>
            </div>
          </div>

          {/* Slider 2: New Hires */}
          <div className="space-y-1.5 pt-3 border-t border-slate-100">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-700">New Staff / Team Headcount</span>
              <span className="font-bold text-[#4F46E5] bg-indigo-50 px-2 py-0.5 rounded text-[11px]">
                +{newHiresCount} Employees ({formatCurrency(newHiresCount * newHireSalary)}/mo)
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="8"
              step="1"
              value={newHiresCount}
              onChange={(e) => setNewHiresCount(Number(e.target.value))}
              className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-[#4F46E5]"
            />
            <div className="flex items-center space-x-2 mt-1">
              <span className="text-[10px] text-slate-500 font-semibold uppercase">Avg Salary:</span>
              <input
                type="number"
                value={newHireSalary}
                onChange={(e) => setNewHireSalary(Number(e.target.value))}
                className="w-24 px-2 py-1 text-xs border border-slate-200 rounded-lg font-bold text-slate-800"
              />
            </div>
          </div>

          {/* Slider 3: Stock Expansion */}
          <div className="space-y-1.5 pt-3 border-t border-slate-100">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-700">Inventory & Stock Order Expansion</span>
              <span className="font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded text-[11px]">
                +{stockExpansionPercent}% Extra Buffer
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={stockExpansionPercent}
              onChange={(e) => setStockExpansionPercent(Number(e.target.value))}
              className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-purple-600"
            />
            <div className="text-[10px] text-slate-400">
              Increases order bulk volume to prevent stockouts during demand spikes.
            </div>
          </div>

          {/* Slider 4: Marketing Budget & Supplier Discount */}
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100">
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                <span>Extra Ad Spend / Mo</span>
              </div>
              <input
                type="number"
                step="2000"
                value={marketingBudgetDelta}
                onChange={(e) => setMarketingBudgetDelta(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg font-bold"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                <span>Supplier Discount</span>
                <span className="text-emerald-600 font-bold">{supplierDiscountPercent}%</span>
              </div>
              <input
                type="number"
                min="0"
                max="25"
                value={supplierDiscountPercent}
                onChange={(e) => setSupplierDiscountPercent(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg font-bold"
              />
            </div>
          </div>
        </div>

        {/* Deep Indigo Strategy Lab Hero Box */}
        <div className="lg:col-span-7 bg-indigo-900 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden flex flex-col justify-between">
          <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>

          <div className="relative z-10 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-black tracking-tight">'What If?' Strategy Lab</h3>
                <p className="text-xs text-indigo-200 mt-0.5">Real-time financial modeling & projection</p>
              </div>
              <span className="px-3 py-1 bg-white/20 rounded-full text-[10px] font-mono uppercase tracking-widest font-bold">
                Simulation Active
              </span>
            </div>

            <div className="space-y-4">
              {/* Scenario 1 */}
              <div className="p-4 bg-white/10 rounded-2xl border border-white/10">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-semibold text-white/90">
                    Scenario: Product price adjustment ({priceChangePercent > 0 ? `+${priceChangePercent}%` : `${priceChangePercent}%`})
                  </span>
                  <span className={`text-xs font-black ${monthlyRevenueDelta >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {monthlyRevenueDelta >= 0 ? `+${formatCurrency(monthlyRevenueDelta)}` : formatCurrency(monthlyRevenueDelta)}
                  </span>
                </div>
                <div className="h-2 w-full bg-white/15 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(10, 50 + priceChangePercent * 1.2))}%` }}
                  ></div>
                </div>
              </div>

              {/* Scenario 2 */}
              <div className="p-4 bg-white/10 rounded-2xl border border-white/10">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-semibold text-white/90">
                    Scenario: Team Expansion (+{newHiresCount} staff)
                  </span>
                  <span className="text-xs font-black text-rose-400">
                    -{formatCurrency(newHiresCount * newHireSalary)} Cost
                  </span>
                </div>
                <div className="h-2 w-full bg-white/15 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-rose-400 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, (newHiresCount / 8) * 100)}%` }}
                  ></div>
                </div>
              </div>

              {/* Projected Profit Container */}
              <div className="bg-white/15 p-4 rounded-2xl border border-white/20 backdrop-blur-xs">
                <div className="flex justify-between items-end">
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-300">
                      Projected Net Monthly Profit
                    </span>
                    <div className="text-3xl font-black text-white mt-1">
                      {formatCurrency(simulatedMonthlyProfit)}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-indigo-200 block uppercase font-bold">Net Change</span>
                    <span className={`text-sm font-black ${monthlyProfitDelta >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                      {monthlyProfitDelta >= 0 ? `+${formatCurrency(monthlyProfitDelta)}` : formatCurrency(monthlyProfitDelta)}/mo
                    </span>
                  </div>
                </div>

                <div className="pt-3 mt-3 border-t border-white/15 text-xs grid grid-cols-3 gap-2 text-indigo-100">
                  <div>
                    <span className="text-[10px] opacity-70 block">Proj. Revenue:</span>
                    <span className="font-bold text-white">{formatCurrency(simulatedMonthlyRevenue)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] opacity-70 block">Proj. COGS:</span>
                    <span className="font-bold text-white">{formatCurrency(simulatedMonthlyCOGS)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] opacity-70 block">Overhead:</span>
                    <span className="font-bold text-white">{formatCurrency(currentMonthlyFixedExpenses + additionalFixedCosts)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={handleRunAiSimulation}
                className="flex-1 py-3 bg-white text-indigo-950 hover:bg-slate-50 font-black rounded-2xl text-xs uppercase tracking-wider transition shadow-sm cursor-pointer"
              >
                APPLY STRATEGY
              </button>
              <button
                onClick={() => {
                  setPriceChangePercent(0);
                  setNewHiresCount(0);
                  setStockExpansionPercent(0);
                  setMarketingBudgetDelta(0);
                  setSupplierDiscountPercent(0);
                }}
                className="px-4 py-3 bg-indigo-500/30 text-white font-bold rounded-2xl text-xs border border-white/10 hover:bg-indigo-500/40 transition cursor-pointer"
              >
                REFINE PARAMETERS
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* AI CFO Report Output (if loaded) */}
      {simulationResult && (
        <div className="bg-gradient-to-br from-purple-50/80 via-white to-indigo-50/40 p-6 rounded-2xl border border-purple-200 shadow-sm space-y-5 animate-in fade-in duration-300">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-purple-600 text-white">
                <Sparkles className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-lg font-bold text-slate-900">AI CFO Scenario Verdict:</h3>
                  <span
                    className={`px-2.5 py-0.5 rounded text-xs font-bold ${
                      simulationResult.executiveVerdict === "Highly Recommended"
                        ? "bg-emerald-100 text-emerald-800"
                        : simulationResult.executiveVerdict === "Proceed with Caution"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {simulationResult.executiveVerdict}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{simulationResult.verdictRationale}</p>
              </div>
            </div>
          </div>

          {/* 6-Month Revenue & Profit Trajectory */}
          {simulationResult.monthlyProjection && (
            <div className="p-4 bg-white rounded-xl border border-purple-100 space-y-2">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wide block">
                6-Month Financial Trajectory:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                {simulationResult.monthlyProjection.map((m: any, i: number) => (
                  <div key={i} className="p-2.5 bg-slate-50 rounded-lg text-center border border-slate-100">
                    <div className="text-[10px] font-bold text-slate-500">{m.month}</div>
                    <div className="font-bold text-xs text-indigo-700 mt-1">{formatCurrency(m.revenue)}</div>
                    <div className="text-[10px] font-semibold text-emerald-600">Net: {formatCurrency(m.profit)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Pros, Risks & Mitigations */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 bg-white rounded-xl border border-emerald-100 space-y-1.5">
              <span className="font-bold text-emerald-900 flex items-center space-x-1">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Strategic Upsides</span>
              </span>
              <ul className="space-y-1 text-slate-600 text-[11px]">
                {simulationResult.pros?.map((pro: string, idx: number) => (
                  <li key={idx} className="flex items-start space-x-1">
                    <span className="text-emerald-500 font-bold">•</span>
                    <span>{pro}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-3.5 bg-white rounded-xl border border-rose-100 space-y-1.5">
              <span className="font-bold text-rose-900 flex items-center space-x-1">
                <AlertTriangle className="h-4 w-4 text-rose-600" />
                <span>Key Downside Risks</span>
              </span>
              <ul className="space-y-1 text-slate-600 text-[11px]">
                {simulationResult.risks?.map((risk: string, idx: number) => (
                  <li key={idx} className="flex items-start space-x-1">
                    <span className="text-rose-500 font-bold">•</span>
                    <span>{risk}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-3.5 bg-white rounded-xl border border-indigo-100 space-y-1.5">
              <span className="font-bold text-indigo-900 flex items-center space-x-1">
                <Zap className="h-4 w-4 text-indigo-600" />
                <span>Mitigation & Execution</span>
              </span>
              <ul className="space-y-1 text-slate-600 text-[11px]">
                {simulationResult.mitigationStrategies?.map((m: string, idx: number) => (
                  <li key={idx} className="flex items-start space-x-1">
                    <span className="text-indigo-500 font-bold">✓</span>
                    <span>{m}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
