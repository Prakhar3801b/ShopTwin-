import React, { useState } from "react";
import { useBusiness } from "../context/BusinessContext";
import {
  Zap,
  ShoppingBag,
  Package,
  Wallet,
  Users,
  TrendingUp,
  AlertTriangle,
  Plus,
  Minus,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Receipt,
  Search,
  MessageCircle,
  Clock,
  Printer,
  ChevronRight,
  ShieldCheck,
  RefreshCw,
  Share2,
  Eye,
  X,
  PhoneCall,
} from "lucide-react";
import confetti from "canvas-confetti";
import { Invoice } from "../types";

export const SimpleOverviewView: React.FC = () => {
  const {
    profile,
    products,
    invoices,
    customers,
    formatCurrency,
    adjustStock,
    createInvoice,
    recordCustomerPayment,
    addProduct,
    setActiveTab,
    setIsAiDrawerOpen,
    setQuickAiPrompt,
  } = useBusiness();

  // Modals state
  const [isQuickSaleOpen, setIsQuickSaleOpen] = useState(false);
  const [isQuickAddStockOpen, setIsQuickAddStockOpen] = useState(false);
  const [isQuickKhataPayOpen, setIsQuickKhataPayOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<Invoice | null>(null);

  // Search & Category filters
  const [stockSearchQuery, setStockSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  // Quick Sale form state
  const [saleProductId, setSaleProductId] = useState(products[0]?.id || "");
  const [saleQty, setSaleQty] = useState(1);
  const [saleCustomerName, setSaleCustomerName] = useState("");
  const [saleCustomerPhone, setSaleCustomerPhone] = useState("");
  const [salePaymentMethod, setSalePaymentMethod] = useState<"cash" | "upi" | "credit">("cash");
  const [saleSuccessInvoice, setSaleSuccessInvoice] = useState<Invoice | null>(null);

  // Quick Add Product form state
  const [newProdName, setNewProdName] = useState("");
  const [newProdPrice, setNewProdPrice] = useState("");
  const [newProdCost, setNewProdCost] = useState("");
  const [newProdStock, setNewProdStock] = useState("");
  const [newProdCategory, setNewProdCategory] = useState("General");

  // Quick Khata state
  const [selectedKhataCustomer, setSelectedKhataCustomer] = useState(customers[0]?.id || "");
  const [khataPayAmount, setKhataPayAmount] = useState("");

  // Computed Business Metrics
  const lowStockProducts = products.filter((p) => p.currentStock <= p.minStockLevel);
  const totalStockUnits = products.reduce((acc, p) => acc + p.currentStock, 0);
  const totalStockValue = products.reduce((acc, p) => acc + p.currentStock * p.costPrice, 0);

  const totalSalesRevenue = invoices
    .filter((i) => i.status === "paid" || i.status === "partially_paid")
    .reduce((acc, i) => acc + i.amountPaid, 0);

  const totalUdharReceivable = customers.reduce((acc, c) => acc + c.creditBalance, 0);
  const customersWithUdhar = customers.filter((c) => c.creditBalance > 0);

  // Categories list
  const categories = ["All", "Low Stock", ...Array.from(new Set(products.map((p) => p.category)))];

  // Handle 1-Click Quick Sale
  const handleCompleteQuickSale = (e: React.FormEvent) => {
    e.preventDefault();
    const product = products.find((p) => p.id === saleProductId);
    if (!product || saleQty <= 0) return;

    if (product.currentStock < saleQty) {
      alert(`⚠️ Only ${product.currentStock} units in stock for ${product.name}!`);
      return;
    }

    const subtotal = product.sellingPrice * saleQty;
    const taxRate = product.gstRate || 18;
    const taxAmount = (subtotal * taxRate) / 100;
    const totalAmount = subtotal + taxAmount;

    const newInvoice: Invoice = {
      id: "INV-" + (invoices.length + 1001),
      invoiceNumber: "",
      customerId: "",
      customerName: saleCustomerName.trim() || "Walk-in Customer",
      customerPhone: saleCustomerPhone.trim() || "9876543210",
      customerGstin: "",
      customerAddress: "Local Store",
      date: new Date().toISOString().split("T")[0],
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      isInterstate: false,
      items: [
        {
          id: `item-${Date.now()}`,
          productId: product.id,
          productName: product.name,
          quantity: saleQty,
          unitPrice: product.sellingPrice,
          gstRate: taxRate,
          hsnCode: product.hsnCode || "9999",
          taxableAmount: subtotal,
          cgstAmount: taxAmount / 2,
          sgstAmount: taxAmount / 2,
          igstAmount: 0,
          totalAmount,
        },
      ],
      subtotal,
      totalTax: taxAmount,
      totalAmount,
      amountPaid: salePaymentMethod === "credit" ? 0 : totalAmount,
      status: salePaymentMethod === "credit" ? "unpaid" : "paid",
      notes: `Quick Sale (${salePaymentMethod.toUpperCase()})`,
    };

    createInvoice(newInvoice);

    // Reduce stock
    adjustStock(product.id, -saleQty, `Quick Sale to ${saleCustomerName || "Walk-in"}`, "out");

    setSaleSuccessInvoice(newInvoice);
    confetti({ particleCount: 50, spread: 80 });
  };

  // Handle Quick Add Product
  const handleAddQuickProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim() || !newProdPrice) return;

    addProduct({
      sku: "SKU-" + Math.floor(1000 + Math.random() * 9000),
      name: newProdName.trim(),
      category: newProdCategory,
      sellingPrice: parseFloat(newProdPrice) || 0,
      costPrice: parseFloat(newProdCost) || parseFloat(newProdPrice) * 0.7,
      currentStock: parseInt(newProdStock, 10) || 10,
      minStockLevel: 5,
      unit: "pcs",
      gstRate: 18,
      hsnCode: "8471",
      supplierId: "sup-1",
      leadTimeDays: 3,
      monthlySalesAvg: 15,
      isSlowMoving: false,
    });

    confetti({ particleCount: 30, spread: 60 });
    setIsQuickAddStockOpen(false);
    setNewProdName("");
    setNewProdPrice("");
    setNewProdCost("");
    setNewProdStock("");
  };

  // Handle Quick Khata Payment
  const handleKhataPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(khataPayAmount);
    if (!selectedKhataCustomer || isNaN(amount) || amount <= 0) return;

    recordCustomerPayment(selectedKhataCustomer, amount);
    confetti({ particleCount: 35, spread: 65 });
    setIsQuickKhataPayOpen(false);
    setKhataPayAmount("");
  };

  // Filtered Stock list
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(stockSearchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(stockSearchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(stockSearchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (selectedCategory === "All") return true;
    if (selectedCategory === "Low Stock") return p.currentStock <= p.minStockLevel;
    return p.category === selectedCategory;
  });

  return (
    <div id="view-simple-overview" className="space-y-6 animate-in fade-in duration-300">
      {/* Friendly Shop Welcome Banner */}
      <div className="bg-gradient-to-r from-[#4F46E5] via-indigo-600 to-indigo-700 rounded-3xl p-6 md:p-7 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 bg-white/20 rounded-full text-xs font-black tracking-wider uppercase backdrop-blur-xs mb-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Shop Open & Ready</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight">
              {profile.name || "My Business Store"}
            </h2>
            <p className="text-xs md:text-sm text-indigo-100 mt-1 max-w-xl font-medium">
              Create customer bills in 5 seconds, update stock with 1-tap, and track customer Udhar without complications.
            </p>
          </div>

          {/* Big Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              id="btn-simple-new-sale"
              onClick={() => {
                setSaleSuccessInvoice(null);
                setIsQuickSaleOpen(true);
              }}
              className="px-5 py-3.5 bg-amber-400 hover:bg-amber-300 text-amber-950 font-black rounded-2xl text-xs uppercase tracking-wider shadow-lg flex items-center space-x-2 transition cursor-pointer active:scale-95"
            >
              <Zap className="h-4 w-4 fill-amber-950" />
              <span>⚡ CREATE NEW BILL</span>
            </button>

            <button
              id="btn-simple-add-item"
              onClick={() => setIsQuickAddStockOpen(true)}
              className="px-4 py-3.5 bg-white text-[#4F46E5] hover:bg-slate-50 font-black rounded-2xl text-xs flex items-center space-x-2 transition cursor-pointer active:scale-95 shadow-md"
            >
              <Plus className="h-4 w-4" />
              <span>+ Add Item</span>
            </button>

            <button
              id="btn-simple-khata"
              onClick={() => setIsQuickKhataPayOpen(true)}
              className="px-4 py-3.5 bg-white/20 hover:bg-white/30 text-white font-bold rounded-2xl text-xs border border-white/20 flex items-center space-x-2 transition cursor-pointer"
            >
              <Wallet className="h-4 w-4" />
              <span>Settle Udhar</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 Big Simple Business Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Sales */}
        <div
          onClick={() => setActiveTab("finance")}
          className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm hover:border-indigo-300 transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Sales</span>
            <div className="p-2.5 rounded-2xl bg-emerald-50 text-emerald-600 group-hover:scale-110 transition">
              <ShoppingBag className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900">{formatCurrency(totalSalesRevenue)}</div>
          <div className="text-xs text-emerald-600 font-bold mt-1 flex items-center space-x-1">
            <TrendingUp className="h-3.5 w-3.5" />
            <span>{invoices.length} Bills generated</span>
          </div>
        </div>

        {/* Card 2: Stock Units */}
        <div
          onClick={() => setActiveTab("inventory")}
          className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm hover:border-indigo-300 transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Items Stock</span>
            <div className="p-2.5 rounded-2xl bg-indigo-50 text-[#4F46E5] group-hover:scale-110 transition">
              <Package className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900">{totalStockUnits} Units</div>
          <div className="text-xs text-slate-500 font-medium mt-1">
            Worth {formatCurrency(totalStockValue)} in inventory
          </div>
        </div>

        {/* Card 3: Customer Udhar */}
        <div
          onClick={() => setActiveTab("knowledge")}
          className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm hover:border-amber-300 transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Customer Udhar</span>
            <div className="p-2.5 rounded-2xl bg-amber-50 text-amber-600 group-hover:scale-110 transition">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-amber-600">{formatCurrency(totalUdharReceivable)}</div>
          <div className="text-xs text-amber-700 font-bold mt-1">
            {customersWithUdhar.length} customers have balance
          </div>
        </div>

        {/* Card 4: Low Stock Alert */}
        <div
          onClick={() => {
            setSelectedCategory("Low Stock");
          }}
          className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm hover:border-rose-300 transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Low Stock Warnings</span>
            <div className="p-2.5 rounded-2xl bg-rose-50 text-rose-600 group-hover:scale-110 transition">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-rose-600">
            {lowStockProducts.length} Items Low
          </div>
          <div className="text-xs text-rose-600 font-semibold mt-1">
            {lowStockProducts.length > 0 ? "Click to view & restock" : "All stock levels good"}
          </div>
        </div>
      </div>

      {/* Main Grid: 1-Tap Stock Manager & Quick Customer Udhar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: 1-Tap Stock Counter */}
        <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center space-x-2">
                <span>📦 1-Tap Stock Counter</span>
                <span className="text-[10px] bg-emerald-50 text-emerald-700 font-black px-2 py-0.5 rounded-md">
                  FAST POS
                </span>
              </h3>
              <p className="text-xs text-slate-400">Click + to restock or - to record an immediate counter sale</p>
            </div>

            {/* Quick Search */}
            <div className="relative w-full sm:w-48">
              <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search items..."
                value={stockSearchQuery}
                onChange={(e) => setStockSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-indigo-400 font-medium"
              />
            </div>
          </div>

          {/* Category Filter Chips */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 text-xs">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-[#4F46E5] text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {cat} {cat === "Low Stock" && lowStockProducts.length > 0 && `(${lowStockProducts.length})`}
              </button>
            ))}
          </div>

          {/* Product Items List */}
          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {filteredProducts.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                No items found for this search or category.
              </div>
            ) : (
              filteredProducts.map((p) => {
                const isLow = p.currentStock <= p.minStockLevel;
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-3.5 bg-slate-50 hover:bg-indigo-50/40 rounded-2xl border border-slate-100 transition"
                  >
                    <div className="flex-1 min-w-0 pr-3">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-sm text-slate-900 truncate">{p.name}</span>
                        {isLow && (
                          <span className="px-2 py-0.5 rounded text-[9px] font-black bg-rose-100 text-rose-700 uppercase">
                            Low Stock
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 flex items-center space-x-3">
                        <span className="font-black text-[#4F46E5]">{formatCurrency(p.sellingPrice)}</span>
                        <span className="text-slate-400 text-[11px]">• SKU: {p.sku}</span>
                        <span className="text-slate-400 text-[11px]">• {p.category}</span>
                      </div>
                    </div>

                    {/* Quick Plus / Minus Stepper */}
                    <div className="flex items-center space-x-2 bg-white px-2 py-1 rounded-xl border border-slate-200 shadow-2xs">
                      <button
                        onClick={() => {
                          if (p.currentStock > 0) {
                            adjustStock(p.id, -1, "Manual 1-Tap Counter Sell", "out");
                          }
                        }}
                        disabled={p.currentStock <= 0}
                        title="Sell 1 unit (-1)"
                        className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-rose-100 hover:text-rose-700 flex items-center justify-center font-bold text-slate-700 transition cursor-pointer disabled:opacity-30"
                      >
                        <Minus className="h-4 w-4" />
                      </button>

                      <div className="w-12 text-center">
                        <span
                          className={`text-sm font-black ${
                            isLow ? "text-rose-600" : "text-slate-900"
                          }`}
                        >
                          {p.currentStock}
                        </span>
                        <span className="text-[9px] text-slate-400 block -mt-1">{p.unit}</span>
                      </div>

                      <button
                        onClick={() => adjustStock(p.id, 1, "Manual 1-Tap Restock", "in")}
                        title="Add 1 unit (+1)"
                        className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-emerald-100 hover:text-emerald-700 flex items-center justify-center font-bold text-slate-700 transition cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="pt-2 flex justify-between items-center text-xs">
            <span className="text-slate-400">Showing {filteredProducts.length} items</span>
            <button
              onClick={() => setActiveTab("inventory")}
              className="text-[#4F46E5] font-bold hover:underline flex items-center space-x-1 cursor-pointer"
            >
              <span>Go to Full Inventory Management</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Right Column: Customer Khata & Recent Bills */}
        <div className="lg:col-span-5 space-y-6">
          {/* Customer Udhar Khata Card */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center space-x-1.5">
                  <span>📒 Customer Udhar (Khata)</span>
                </h3>
                <p className="text-xs text-slate-400">Who owes money to your store</p>
              </div>

              <button
                onClick={() => setIsQuickKhataPayOpen(true)}
                className="px-3 py-1.5 bg-amber-100 text-amber-900 hover:bg-amber-200 rounded-xl text-xs font-black transition cursor-pointer"
              >
                + Settle Money
              </button>
            </div>

            <div className="space-y-2.5 max-h-[170px] overflow-y-auto pr-1">
              {customersWithUdhar.length === 0 ? (
                <div className="text-center py-4 text-xs text-slate-400">
                  🎉 No pending customer credit! All accounts cleared.
                </div>
              ) : (
                customersWithUdhar.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between p-3 bg-amber-50/50 rounded-2xl border border-amber-100/60"
                  >
                    <div>
                      <div className="font-bold text-xs text-slate-900">{c.name}</div>
                      <div className="text-[10px] text-slate-500">{c.phone}</div>
                    </div>

                    <div className="text-right flex items-center space-x-2">
                      <div>
                        <div className="font-black text-xs text-amber-800">{formatCurrency(c.creditBalance)}</div>
                        <div className="text-[9px] text-slate-400">Pending</div>
                      </div>

                      <a
                        href={`https://wa.me/91${c.phone.replace(/\D/g, "")}?text=Namaste%20${encodeURIComponent(
                          c.name
                        )},%20this%20is%20a%20reminder%20from%20${encodeURIComponent(
                          profile.name
                        )}%20regarding%20your%20pending%20balance%20of%20${formatCurrency(
                          c.creditBalance
                        )}.%20Thank%20you!`}
                        target="_blank"
                        rel="noreferrer"
                        title="Send WhatsApp Payment Reminder"
                        className="p-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-xl transition cursor-pointer"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </a>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 flex justify-between text-xs">
              <span className="text-slate-400 font-medium">Total Pending Udhar:</span>
              <span className="font-black text-amber-700">{formatCurrency(totalUdharReceivable)}</span>
            </div>
          </div>

          {/* Recent Bills / Receipts */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center space-x-1.5">
                  <span>🧾 Recent Sales & Bills</span>
                </h3>
                <p className="text-xs text-slate-400">View or reprint customer receipts</p>
              </div>

              <button
                onClick={() => setActiveTab("finance")}
                className="text-xs font-bold text-[#4F46E5] hover:underline"
              >
                All Bills →
              </button>
            </div>

            <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
              {invoices.slice(0, 4).map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between p-2.5 bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-100 text-xs transition"
                >
                  <div>
                    <div className="font-bold text-slate-900">{inv.customerName}</div>
                    <div className="text-[10px] text-slate-400">
                      {inv.id} • {inv.billingDate}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="font-black text-[#4F46E5]">{formatCurrency(inv.totalAmount)}</span>
                    <button
                      onClick={() => setSelectedReceipt(inv)}
                      title="View / Print Receipt"
                      className="p-1.5 bg-white hover:bg-indigo-50 text-indigo-700 rounded-lg border border-slate-200 shadow-2xs transition cursor-pointer"
                    >
                      <Printer className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Ask AI in 1-Click */}
          <div className="bg-gradient-to-br from-[#4F46E5] to-indigo-900 p-6 rounded-3xl text-white shadow-md space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="p-2 rounded-xl bg-white/20">
                  <Sparkles className="h-4 w-4 text-amber-300" />
                </div>
                <div>
                  <h4 className="font-black text-sm text-white">Ask AI in Plain English</h4>
                  <p className="text-[10px] text-indigo-200">No complicated setup needed</p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {[
                "📊 How is my business doing today?",
                "📦 Which items should I reorder urgently?",
                "📈 How can I increase my profit margin?",
              ].map((prompt, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setQuickAiPrompt(prompt.slice(3));
                    setIsAiDrawerOpen(true);
                  }}
                  className="w-full text-left p-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-xs text-white font-medium transition cursor-pointer flex items-center justify-between border border-white/10"
                >
                  <span className="truncate pr-2">{prompt}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-70" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Sale / New Bill Modal */}
      {isQuickSaleOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-amber-100 text-amber-900 rounded-xl">
                  <Zap className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-900">Create New Bill</h3>
                  <p className="text-xs text-slate-400">Sell an item & generate receipt</p>
                </div>
              </div>
              <button
                onClick={() => setIsQuickSaleOpen(false)}
                className="text-slate-400 hover:text-slate-700 font-bold p-1 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {saleSuccessInvoice ? (
              <div className="space-y-4 text-center py-2">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div>
                  <h4 className="text-lg font-black text-slate-900">Bill Created Successfully!</h4>
                  <p className="text-xs text-slate-500">
                    {saleSuccessInvoice.customerName} • {formatCurrency(saleSuccessInvoice.totalAmount)}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    onClick={() => {
                      setSelectedReceipt(saleSuccessInvoice);
                      setIsQuickSaleOpen(false);
                    }}
                    className="px-4 py-2.5 bg-[#4F46E5] hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center space-x-1.5 shadow-sm"
                  >
                    <Printer className="h-4 w-4" />
                    <span>Print / View Receipt</span>
                  </button>

                  <button
                    onClick={() => {
                      setSaleSuccessInvoice(null);
                      setSaleQty(1);
                      setSaleCustomerName("");
                      setSaleCustomerPhone("");
                    }}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl"
                  >
                    + Another Bill
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCompleteQuickSale} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Select Product *</label>
                  <select
                    value={saleProductId}
                    onChange={(e) => setSaleProductId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-bold text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {formatCurrency(p.sellingPrice)} ({p.currentStock} in stock)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Quantity</label>
                    <input
                      type="number"
                      min="1"
                      value={saleQty}
                      onChange={(e) => setSaleQty(parseInt(e.target.value, 10) || 1)}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Payment Method</label>
                    <select
                      value={salePaymentMethod}
                      onChange={(e) => setSalePaymentMethod(e.target.value as any)}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 text-xs"
                    >
                      <option value="cash">💵 Cash Payment</option>
                      <option value="upi">📱 UPI / QR Scan</option>
                      <option value="credit">📒 Udhar (Credit)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Customer Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Ramesh Kumar"
                      value={saleCustomerName}
                      onChange={(e) => setSaleCustomerName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs"
                      required={salePaymentMethod === "credit"}
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
                    <input
                      type="text"
                      placeholder="e.g. 9876543210"
                      value={saleCustomerPhone}
                      onChange={(e) => setSaleCustomerPhone(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs"
                    />
                  </div>
                </div>

                {/* Bill Summary */}
                {saleProductId && (
                  <div className="p-3 bg-indigo-50/60 rounded-2xl border border-indigo-100 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-indigo-900 uppercase">Total Bill Amount:</span>
                      <div className="text-xl font-black text-[#4F46E5]">
                        {formatCurrency(
                          ((products.find((p) => p.id === saleProductId)?.sellingPrice || 0) * saleQty) * 1.18
                        )}
                      </div>
                    </div>
                    <span className="text-[10px] text-indigo-600 font-semibold">(Includes 18% GST)</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3.5 bg-[#4F46E5] hover:bg-indigo-700 text-white font-black rounded-2xl text-xs uppercase tracking-wider shadow-md transition cursor-pointer active:scale-98"
                >
                  ✓ Complete Sale & Save Bill
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Printable Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200 text-slate-800">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Printer className="h-5 w-5 text-[#4F46E5]" />
                <h3 className="font-black text-base text-slate-900">Tax Invoice / Receipt</h3>
              </div>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Receipt Body */}
            <div className="border border-dashed border-slate-300 rounded-2xl p-4 space-y-3 bg-slate-50/50 text-xs">
              <div className="text-center pb-2 border-b border-slate-200">
                <div className="font-black text-base text-slate-900">{profile.name}</div>
                <div className="text-[10px] text-slate-500">{profile.address} • Phone: {profile.phone}</div>
                <div className="text-[10px] text-slate-500 font-semibold">GSTIN: {profile.gstin}</div>
              </div>

              <div className="flex justify-between text-[11px] text-slate-600">
                <span>Bill: <strong>{selectedReceipt.id}</strong></span>
                <span>Date: <strong>{selectedReceipt.billingDate}</strong></span>
              </div>
              <div className="text-[11px] text-slate-600">
                Customer: <strong>{selectedReceipt.customerName}</strong> ({selectedReceipt.customerPhone})
              </div>

              {/* Items Table */}
              <div className="space-y-1.5 pt-2 border-t border-slate-200">
                <div className="flex justify-between font-bold text-slate-500 text-[10px] uppercase">
                  <span>Item</span>
                  <span>Qty × Price</span>
                  <span>Total</span>
                </div>
                {selectedReceipt.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center text-xs font-semibold text-slate-800">
                    <span className="truncate max-w-[150px]">{item.productName}</span>
                    <span>{item.quantity} × {formatCurrency(item.unitPrice)}</span>
                    <span>{formatCurrency(item.total)}</span>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="pt-2 border-t border-slate-200 space-y-1 text-right text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal:</span>
                  <span>{formatCurrency(selectedReceipt.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>GST Tax:</span>
                  <span>{formatCurrency(selectedReceipt.totalGst)}</span>
                </div>
                <div className="flex justify-between font-black text-sm text-slate-900 pt-1 border-t border-slate-200">
                  <span>Total Paid:</span>
                  <span className="text-[#4F46E5]">{formatCurrency(selectedReceipt.totalAmount)}</span>
                </div>
                <div className="text-[10px] text-emerald-600 font-bold uppercase pt-0.5">
                  Payment: {selectedReceipt.paymentMethod.toUpperCase()} ({selectedReceipt.status.toUpperCase()})
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <button
                onClick={() => {
                  window.print();
                }}
                className="flex-1 py-2.5 bg-[#4F46E5] hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 shadow-sm transition"
              >
                <Printer className="h-4 w-4" />
                <span>Print Bill</span>
              </button>

              <a
                href={`https://wa.me/91${selectedReceipt.customerPhone.replace(/\D/g, "")}?text=Hello%20${encodeURIComponent(
                  selectedReceipt.customerName
                )},%20here%20is%20your%20receipt%20for%20bill%20${selectedReceipt.id}%20of%20total%20${formatCurrency(
                  selectedReceipt.totalAmount
                )}%20from%20${encodeURIComponent(profile.name)}.%20Thank%20you!`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-1.5 transition text-center"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Share WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Quick Add Product Modal */}
      {isQuickAddStockOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-indigo-100 text-[#4F46E5] rounded-xl">
                  <Plus className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-900">Add New Item</h3>
                  <p className="text-xs text-slate-400">Quick product catalog setup</p>
                </div>
              </div>
              <button
                onClick={() => setIsQuickAddStockOpen(false)}
                className="text-slate-400 hover:text-slate-700 font-bold p-1 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddQuickProduct} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Item / Product Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Basmati Rice 5kg / Wireless Mouse"
                  value={newProdName}
                  onChange={(e) => setNewProdName(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Selling Price (₹) *</label>
                  <input
                    type="number"
                    placeholder="999"
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Cost Price (₹)</label>
                  <input
                    type="number"
                    placeholder="750"
                    value={newProdCost}
                    onChange={(e) => setNewProdCost(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Opening Stock Qty</label>
                  <input
                    type="number"
                    placeholder="25"
                    value={newProdStock}
                    onChange={(e) => setNewProdStock(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={newProdCategory}
                    onChange={(e) => setNewProdCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800"
                  >
                    <option value="Electronics">Electronics</option>
                    <option value="Grocery">Grocery</option>
                    <option value="Apparel">Apparel</option>
                    <option value="Stationery">Stationery</option>
                    <option value="General">General</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-[#4F46E5] hover:bg-indigo-700 text-white font-black rounded-2xl text-xs uppercase tracking-wider shadow-md transition cursor-pointer mt-2"
              >
                + Save Product to Store
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Quick Khata Payment Modal */}
      {isQuickKhataPayOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-amber-100 text-amber-800 rounded-xl">
                  <Wallet className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-900">Record Customer Payment</h3>
                  <p className="text-xs text-slate-400">Clear customer credit / Udhar</p>
                </div>
              </div>
              <button
                onClick={() => setIsQuickKhataPayOpen(false)}
                className="text-slate-400 hover:text-slate-700 font-bold p-1 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleKhataPayment} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Customer</label>
                <select
                  value={selectedKhataCustomer}
                  onChange={(e) => setSelectedKhataCustomer(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (Udhar Balance: {formatCurrency(c.creditBalance)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Amount Received (₹)</label>
                <input
                  type="number"
                  placeholder="e.g. 5000"
                  value={khataPayAmount}
                  onChange={(e) => setKhataPayAmount(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-black text-emerald-700 text-sm"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl text-xs uppercase tracking-wider shadow-md transition cursor-pointer"
              >
                ✓ Clear Udhar & Update Ledger
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
