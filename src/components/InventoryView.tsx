import React, { useState } from "react";
import { useBusiness } from "../context/BusinessContext";
import { Product } from "../types";
import {
  Package,
  AlertTriangle,
  Plus,
  ArrowDownRight,
  ArrowUpRight,
  Sparkles,
  Search,
  Filter,
  RefreshCw,
  TrendingDown,
  Calendar,
  Truck,
  CheckCircle2,
  X,
  History,
  Info,
} from "lucide-react";
import confetti from "canvas-confetti";

export const InventoryView: React.FC = () => {
  const {
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    adjustStock,
    suppliers,
    formatCurrency,
    stockMovements,
    profile,
  } = useBusiness();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [isForecastLoading, setIsForecastLoading] = useState(false);
  const [forecastResult, setForecastResult] = useState<any | null>(null);
  const [adjustingProduct, setAdjustingProduct] = useState<Product | null>(null);
  const [adjustQty, setAdjustQty] = useState<number>(10);
  const [adjustType, setAdjustType] = useState<"in" | "out" | "adjustment" | "return">("in");
  const [adjustReason, setAdjustReason] = useState<string>("Supplier Restock Inward");
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  // New Product Form State
  const [newProduct, setNewProduct] = useState({
    sku: `APX-${Math.floor(1000 + Math.random() * 9000)}`,
    name: "",
    category: "Personal Care",
    currentStock: 50,
    minStockLevel: 20,
    maxStockLevel: 200,
    costPrice: 100,
    sellingPrice: 250,
    hsnCode: "33049910",
    gstRate: 18,
    supplierId: suppliers[0]?.id || "sup-1",
    supplierName: suppliers[0]?.name || "Vedic Botanicals Ltd.",
    leadTimeDays: 7,
    monthlySalesAvg: 40,
    unit: "pcs",
    lastRestockedDate: new Date().toISOString().split("T")[0],
  });

  const categories = ["All", ...Array.from(new Set(products.map((p) => p.category)))];

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "All" || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const totalStockValue = products.reduce((acc, p) => acc + p.currentStock * p.costPrice, 0);
  const lowStockItems = products.filter((p) => p.currentStock <= p.minStockLevel);
  const criticalStockItems = products.filter((p) => p.currentStock <= Math.floor(p.minStockLevel * 0.4));

  // Run AI Inventory Forecasting
  const handleRunAiForecast = async () => {
    setIsForecastLoading(true);
    try {
      const response = await fetch("/api/ai/forecast-inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inventoryData: products.map((p) => ({
            id: p.id,
            sku: p.sku,
            name: p.name,
            currentStock: p.currentStock,
            minStockLevel: p.minStockLevel,
            monthlySalesAvg: p.monthlySalesAvg,
            leadTimeDays: p.leadTimeDays,
            costPrice: p.costPrice,
            sellingPrice: p.sellingPrice,
            category: p.category,
          })),
          businessContext: {
            businessName: profile.name,
            category: profile.category,
            currentMonth: "August 2026",
          },
        }),
      });

      const data = await response.json();
      setForecastResult(data);
      confetti({ particleCount: 40, spread: 70 });
    } catch (err) {
      console.error("Forecast failed", err);
    } finally {
      setIsForecastLoading(false);
    }
  };

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const sup = suppliers.find((s) => s.id === newProduct.supplierId);
    addProduct({
      ...newProduct,
      supplierName: sup ? sup.name : newProduct.supplierName,
    });
    setIsAddModalOpen(false);
    confetti({ particleCount: 30, spread: 60 });
    // Reset form
    setNewProduct({
      sku: `APX-${Math.floor(1000 + Math.random() * 9000)}`,
      name: "",
      category: "Personal Care",
      currentStock: 50,
      minStockLevel: 20,
      maxStockLevel: 200,
      costPrice: 100,
      sellingPrice: 250,
      hsnCode: "33049910",
      gstRate: 18,
      supplierId: suppliers[0]?.id || "sup-1",
      supplierName: suppliers[0]?.name || "Vedic Botanicals Ltd.",
      leadTimeDays: 7,
      monthlySalesAvg: 40,
      unit: "pcs",
      lastRestockedDate: new Date().toISOString().split("T")[0],
    });
  };

  const handleStockAdjustmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingProduct) return;
    const delta = adjustType === "in" || adjustType === "return" ? Math.abs(adjustQty) : -Math.abs(adjustQty);
    adjustStock(adjustingProduct.id, delta, adjustReason, adjustType);
    setIsAdjustModalOpen(false);
    setAdjustingProduct(null);
  };

  return (
    <div id="view-inventory" className="space-y-6">
      {/* Top Banner & AI Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-900">Inventory & Stock Forecasting</h2>
            <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Live Stock Engine
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time multi-SKU inventory tracking, automated reorder triggers, and Gemini-powered demand prediction.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2.5">
          <button
            id="btn-stock-history"
            onClick={() => setShowHistoryModal(true)}
            className="inline-flex items-center space-x-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
          >
            <History className="h-4 w-4 text-slate-500" />
            <span>Audit Log ({stockMovements.length})</span>
          </button>

          <button
            id="btn-run-ai-forecast"
            onClick={handleRunAiForecast}
            disabled={isForecastLoading}
            className="inline-flex items-center space-x-2 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            {isForecastLoading ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 animate-bounce" />
            )}
            <span>{isForecastLoading ? "Analyzing Demand..." : "Run AI Stock Forecast"}</span>
          </button>

          <button
            id="btn-add-product"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add New Product</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Total Catalog SKUs</span>
            <Package className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{products.length} Products</div>
          <div className="text-[11px] text-slate-400 mt-1">
            Across {categories.length - 1} distinct categories
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Total Warehouse Value</span>
            <TrendingDown className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-2">{formatCurrency(totalStockValue)}</div>
          <div className="text-[11px] text-slate-400 mt-1">At landed cost price basis</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Low Stock Warnings</span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-600 mt-2">{lowStockItems.length} SKUs</div>
          <div className="text-[11px] text-amber-700 mt-1">Below configured reorder threshold</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Critical Stockout Risk</span>
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold text-rose-600 mt-2">{criticalStockItems.length} SKUs</div>
          <div className="text-[11px] text-rose-500 mt-1">
            {criticalStockItems.length > 0 ? "Immediate reorder required" : "Healthy runway"}
          </div>
        </div>
      </div>

      {/* AI Forecasting Report Panel (if loaded) */}
      {forecastResult && (
        <div className="bg-gradient-to-br from-indigo-50/70 via-violet-50/40 to-white p-5 rounded-2xl border border-indigo-200 shadow-xs animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="p-2 rounded-xl bg-indigo-600 text-white">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  AI Stock Need Predictions & Purchase Plan
                </h3>
                <p className="text-xs text-slate-600">{forecastResult.summary}</p>
              </div>
            </div>
            <button
              onClick={() => setForecastResult(null)}
              className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Critical Alerts Table */}
          {forecastResult.criticalAlerts && forecastResult.criticalAlerts.length > 0 && (
            <div className="mt-4">
              <div className="text-xs font-semibold text-slate-800 mb-2 uppercase tracking-wide">
                Priority Purchase Orders Recommended:
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {forecastResult.criticalAlerts.map((alert: any, i: number) => (
                  <div
                    key={i}
                    className="p-3.5 bg-white rounded-xl border border-indigo-100 shadow-xs flex flex-col justify-between space-y-2"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-xs text-slate-900">{alert.productName}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            alert.severity === "critical"
                              ? "bg-rose-100 text-rose-700"
                              : alert.severity === "warning"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {alert.severity}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 leading-snug">{alert.reasoning}</p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                      <div>
                        <div className="text-[10px] text-slate-400">Order by: {alert.recommendedReorderDate}</div>
                        <div className="font-semibold text-indigo-700">
                          Qty: {alert.recommendedReorderQty} units ({formatCurrency(alert.estimatedReorderCost)})
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          const prod = products.find((p) => p.name === alert.productName || p.id === alert.productId);
                          if (prod) {
                            adjustStock(
                              prod.id,
                              alert.recommendedReorderQty,
                              `AI Suggested Reorder PO applied`,
                              "in"
                            );
                            confetti({ particleCount: 25, spread: 50 });
                          }
                        }}
                        className="px-2.5 py-1 text-[11px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer transition"
                      >
                        1-Click Restock
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Seasonal Insights & Actionable tips */}
          {forecastResult.seasonalInsights && forecastResult.seasonalInsights.length > 0 && (
            <div className="mt-4 pt-3 border-t border-indigo-100/80 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="bg-white/80 p-3 rounded-xl border border-indigo-50">
                <span className="font-semibold text-indigo-900 block mb-1">Seasonal Demand Projections:</span>
                <ul className="space-y-1 text-slate-600 text-[11px]">
                  {forecastResult.seasonalInsights.map((s: any, idx: number) => (
                    <li key={idx} className="flex items-start space-x-1.5">
                      <span className="text-indigo-500 font-bold">•</span>
                      <span>
                        <strong className="text-slate-800">{s.category}:</strong> {s.expectedDemandShift} — {s.recommendation}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-white/80 p-3 rounded-xl border border-indigo-50">
                <span className="font-semibold text-indigo-900 block mb-1">CFO Action Items:</span>
                <ul className="space-y-1 text-slate-600 text-[11px]">
                  {forecastResult.actionableTips?.map((tip: string, idx: number) => (
                    <li key={idx} className="flex items-start space-x-1.5">
                      <span className="text-emerald-500 font-bold">✓</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Filter and Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search product name or SKU..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <Filter className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-xs text-slate-500">Category:</span>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 cursor-pointer"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Live Inventory Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">SKU / Product</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Stock Level</th>
                <th className="py-3 px-3">Est. Runway</th>
                <th className="py-3 px-3">Cost / Sell Price</th>
                <th className="py-3 px-3">Gross Margin</th>
                <th className="py-3 px-3">Supplier & Lead Time</th>
                <th className="py-3 px-4 text-right">Stock Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No products found matching your search.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const isLow = p.currentStock <= p.minStockLevel;
                  const isCritical = p.currentStock <= Math.floor(p.minStockLevel * 0.4);
                  const marginPercent = Math.round(((p.sellingPrice - p.costPrice) / p.sellingPrice) * 100);
                  const dailyRunwayDays =
                    p.monthlySalesAvg > 0 ? Math.round((p.currentStock / (p.monthlySalesAvg / 30))) : 999;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{p.name}</div>
                        <div className="text-[10px] font-mono text-slate-400 flex items-center space-x-2 mt-0.5">
                          <span>{p.sku}</span>
                          <span>•</span>
                          <span>HSN: {p.hsnCode}</span>
                          <span>•</span>
                          <span>GST: {p.gstRate}%</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[11px] bg-slate-100 text-slate-700 font-medium">
                          {p.category}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-center space-x-2">
                          <span
                            className={`font-bold ${
                              isCritical ? "text-rose-600" : isLow ? "text-amber-600" : "text-slate-800"
                            }`}
                          >
                            {p.currentStock} {p.unit}
                          </span>
                          {isCritical ? (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700">
                              Stockout Risk
                            </span>
                          ) : isLow ? (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-100 text-amber-700">
                              Low Stock
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-700 font-medium">
                              Optimal
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">Min: {p.minStockLevel} {p.unit}</div>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-center space-x-1 font-medium text-slate-700">
                          <Calendar className="h-3 w-3 text-slate-400" />
                          <span>~{dailyRunwayDays} days</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">Avg {p.monthlySalesAvg}/mo</div>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="font-semibold text-slate-900">{formatCurrency(p.sellingPrice)}</div>
                        <div className="text-[10px] text-slate-400">Cost: {formatCurrency(p.costPrice)}</div>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-center space-x-1">
                          <span
                            className={`font-bold text-xs ${
                              marginPercent >= 50
                                ? "text-emerald-700"
                                : marginPercent >= 25
                                ? "text-indigo-700"
                                : "text-amber-700"
                            }`}
                          >
                            {marginPercent}%
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          +{formatCurrency(p.sellingPrice - p.costPrice)}/unit
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="text-slate-800 font-medium truncate max-w-[140px]">{p.supplierName}</div>
                        <div className="text-[10px] text-slate-400 flex items-center space-x-1 mt-0.5">
                          <Truck className="h-3 w-3" />
                          <span>Lead: {p.leadTimeDays} days</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center space-x-1.5">
                          <button
                            onClick={() => {
                              setAdjustingProduct(p);
                              setAdjustType("in");
                              setAdjustReason("Supplier Inward Batch");
                              setAdjustQty(p.minStockLevel * 2 || 20);
                              setIsAdjustModalOpen(true);
                            }}
                            title="Quick Stock Inward (+)"
                            className="p-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg transition cursor-pointer font-medium text-[11px] flex items-center space-x-1"
                          >
                            <ArrowDownRight className="h-3.5 w-3.5" />
                            <span>+ In</span>
                          </button>

                          <button
                            onClick={() => {
                              setAdjustingProduct(p);
                              setAdjustType("out");
                              setAdjustReason("Direct Dispatch / Sale");
                              setAdjustQty(5);
                              setIsAdjustModalOpen(true);
                            }}
                            title="Quick Stock Outward (-)"
                            className="p-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg transition cursor-pointer font-medium text-[11px] flex items-center space-x-1"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" />
                            <span>- Out</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Product Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-xl w-full p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Package className="h-5 w-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">Add New Catalog Product</h3>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">Product Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Organic Rose Water (200ml)"
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">SKU Code</label>
                  <input
                    type="text"
                    required
                    value={newProduct.sku}
                    onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Category</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Personal Care"
                    value={newProduct.category}
                    onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Unit Type</label>
                  <select
                    value={newProduct.unit}
                    onChange={(e) => setNewProduct({ ...newProduct, unit: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="pcs">Pieces (pcs)</option>
                    <option value="bottles">Bottles</option>
                    <option value="sets">Sets</option>
                    <option value="boxes">Boxes</option>
                    <option value="kg">Kilograms (kg)</option>
                    <option value="litres">Litres</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Cost Price ({profile.currencySymbol})</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={newProduct.costPrice}
                    onChange={(e) => setNewProduct({ ...newProduct, costPrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Selling Price ({profile.currencySymbol})</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={newProduct.sellingPrice}
                    onChange={(e) => setNewProduct({ ...newProduct, sellingPrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 font-semibold text-indigo-700"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Est. Margin</label>
                  <div className="px-3 py-2 bg-slate-100 rounded-lg text-slate-700 font-bold">
                    {newProduct.sellingPrice > 0
                      ? `${Math.round(((newProduct.sellingPrice - newProduct.costPrice) / newProduct.sellingPrice) * 100)}%`
                      : "0%"}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Initial Stock Count</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={newProduct.currentStock}
                    onChange={(e) => setNewProduct({ ...newProduct, currentStock: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Min Reorder Level</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={newProduct.minStockLevel}
                    onChange={(e) => setNewProduct({ ...newProduct, minStockLevel: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Monthly Sales Avg</label>
                  <input
                    type="number"
                    min="0"
                    value={newProduct.monthlySalesAvg}
                    onChange={(e) => setNewProduct({ ...newProduct, monthlySalesAvg: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">HSN Code</label>
                  <input
                    type="text"
                    value={newProduct.hsnCode}
                    onChange={(e) => setNewProduct({ ...newProduct, hsnCode: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">GST Tax Rate</label>
                  <select
                    value={newProduct.gstRate}
                    onChange={(e) => setNewProduct({ ...newProduct, gstRate: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value={0}>0% (Exempt)</option>
                    <option value={5}>5%</option>
                    <option value={12}>12%</option>
                    <option value={18}>18% (Standard)</option>
                    <option value={28}>28%</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Lead Time (Days)</label>
                  <input
                    type="number"
                    value={newProduct.leadTimeDays}
                    onChange={(e) => setNewProduct({ ...newProduct, leadTimeDays: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Assigned Wholesale Supplier</label>
                <select
                  value={newProduct.supplierId}
                  onChange={(e) => {
                    const sup = suppliers.find((s) => s.id === e.target.value);
                    setNewProduct({
                      ...newProduct,
                      supplierId: e.target.value,
                      supplierName: sup ? sup.name : "",
                    });
                  }}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.category}) - {s.leadTimeDays}d lead
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                >
                  Add to Inventory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {isAdjustModalOpen && adjustingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Stock Inward / Outward Adjustment</h3>
                <p className="text-xs text-slate-500">{adjustingProduct.name}</p>
              </div>
              <button
                onClick={() => setIsAdjustModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleStockAdjustmentSubmit} className="mt-4 space-y-3.5 text-xs">
              <div className="flex rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAdjustType("in");
                    setAdjustReason("Supplier Inward Restock");
                  }}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition ${
                    adjustType === "in" ? "bg-white text-emerald-700 shadow-xs" : "text-slate-600"
                  }`}
                >
                  + Inward (Stock In)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdjustType("out");
                    setAdjustReason("Direct Sale / Dispatch");
                  }}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition ${
                    adjustType === "out" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                  }`}
                >
                  - Outward (Stock Out)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdjustType("return");
                    setAdjustReason("Customer Return / Restock");
                  }}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition ${
                    adjustType === "return" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600"
                  }`}
                >
                  Return
                </button>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Quantity ({adjustingProduct.unit})
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Reason / Reference</label>
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="p-3 bg-slate-50 rounded-xl text-slate-600 flex justify-between items-center text-xs">
                <span>Current Stock: <strong>{adjustingProduct.currentStock}</strong></span>
                <span>→</span>
                <span>
                  New Stock:{" "}
                  <strong className="text-indigo-700">
                    {adjustType === "in" || adjustType === "return"
                      ? adjustingProduct.currentStock + adjustQty
                      : Math.max(0, adjustingProduct.currentStock - adjustQty)}
                  </strong>
                </span>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsAdjustModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                >
                  Confirm Movement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Audit Log History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <History className="h-5 w-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">Inventory Movement Audit Trail</h3>
              </div>
              <button
                onClick={() => setShowHistoryModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto divide-y divide-slate-100 text-xs">
              {stockMovements.length === 0 ? (
                <div className="py-8 text-center text-slate-400">No stock movements logged yet.</div>
              ) : (
                stockMovements.map((m) => (
                  <div key={m.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-900">{m.productName}</div>
                      <div className="text-[11px] text-slate-500">{m.reason} • {m.date}</div>
                    </div>
                    <div className="text-right">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
                          m.type === "in" || m.type === "return"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-800"
                        }`}
                      >
                        {m.type === "in" || m.type === "return" ? `+${m.quantity}` : `-${m.quantity}`} units
                      </span>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {m.previousStock} → {m.newStock}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
