import React, { useState } from "react";
import { useBusiness } from "../context/BusinessContext";
import { useOwnerAccess } from "../context/OwnerAccessContext";
import { apiFetch } from "../utils/api";
import { Invoice, InvoiceItem, Expense } from "../types";
import {
  Receipt,
  Plus,
  Printer,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  FileText,
  DollarSign,
  Download,
  Trash2,
  X,
  CreditCard,
  Building,
  TrendingDown,
  TrendingUp,
  Percent,
} from "lucide-react";
import confetti from "canvas-confetti";

export const FinanceGstView: React.FC = () => {
  const {
    profile,
    invoices,
    createInvoice,
    updateInvoiceStatus,
    deleteInvoice,
    expenses,
    addExpense,
    deleteExpense,
    products,
    customers,
    formatCurrency,
  } = useBusiness();
  const { isOwnerVerified, isCheckingOwnerAccess, requestOwnerAccess } = useOwnerAccess();

  const [activeSubTab, setActiveSubTab] = useState<"invoices" | "expenses" | "tax_summary">("invoices");
  const [isNewInvoiceOpen, setIsNewInvoiceOpen] = useState(false);
  const [isNewExpenseOpen, setIsNewExpenseOpen] = useState(false);
  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null);
  const [isAiTaxLoading, setIsAiTaxLoading] = useState(false);
  const [aiTaxReport, setAiTaxReport] = useState<any | null>(null);

  // New Invoice Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(customers[0]?.id || "");
  const [isInterstate, setIsInterstate] = useState<boolean>(false);
  const [invoiceDueDate, setInvoiceDueDate] = useState<string>(
    new Date(Date.now() + 15 * 86400000).toISOString().split("T")[0]
  );
  const [invoiceNotes, setInvoiceNotes] = useState<string>("Thank you for doing business with us.");
  const [invoiceItems, setInvoiceItems] = useState<
    Array<{
      productId: string;
      quantity: number;
    }>
  >([{ productId: products[0]?.id || "", quantity: 10 }]);

  // New Expense Form State
  const [newExpense, setNewExpense] = useState<{
    category: Expense["category"];
    description: string;
    amount: number;
    gstPaid: number;
    isItcEligible: boolean;
    paymentMode: Expense["paymentMode"];
    vendorName: string;
  }>({
    category: "Rent",
    description: "Office & Operations Space",
    amount: 15000,
    gstPaid: 2700,
    isItcEligible: true,
    paymentMode: "Bank Transfer",
    vendorName: "Commercial Plaza",
  });

  // Calculate taxes and revenue
  const totalBilled = invoices.reduce((acc, inv) => acc + inv.totalAmount, 0);
  const totalCollected = invoices.reduce((acc, inv) => acc + inv.amountPaid, 0);
  const totalPending = totalBilled - totalCollected;

  const totalOutputGst = invoices.reduce((acc, inv) => acc + inv.totalTax, 0);
  const totalEligibleItc = expenses
    .filter((e) => e.isItcEligible)
    .reduce((acc, e) => acc + e.gstPaid, 0);
  const netGstPayable = Math.max(0, totalOutputGst - totalEligibleItc);

  const handleAddItemToInvoice = () => {
    setInvoiceItems([...invoiceItems, { productId: products[0]?.id || "", quantity: 5 }]);
  };

  const handleRemoveInvoiceItem = (index: number) => {
    setInvoiceItems(invoiceItems.filter((_, i) => i !== index));
  };

  const handleCreateInvoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find((c) => c.id === selectedCustomerId);
    if (!cust) return;

    let subtotal = 0;
    let totalTax = 0;

    const formattedItems: InvoiceItem[] = invoiceItems.map((item, idx) => {
      const prod = products.find((p) => p.id === item.productId);
      const unitPrice = prod?.sellingPrice || 100;
      const hsnCode = prod?.hsnCode || "999999";
      const gstRate = prod?.gstRate || 18;
      const taxableAmount = unitPrice * item.quantity;
      const taxRateDecimal = gstRate / 100;
      const taxAmount = taxableAmount * taxRateDecimal;

      let cgst = 0;
      let sgst = 0;
      let igst = 0;

      if (isInterstate) {
        igst = taxAmount;
      } else {
        cgst = taxAmount / 2;
        sgst = taxAmount / 2;
      }

      subtotal += taxableAmount;
      totalTax += taxAmount;

      return {
        id: `item-${idx + 1}`,
        productId: prod?.id || "prod-unknown",
        productName: prod?.name || "Product Item",
        hsnCode,
        quantity: item.quantity,
        unitPrice,
        gstRate,
        taxableAmount,
        cgstAmount: cgst,
        sgstAmount: sgst,
        igstAmount: igst,
        totalAmount: taxableAmount + taxAmount,
      };
    });

    const newInv = createInvoice({
      customerId: cust.id,
      customerName: cust.name,
      customerGstin: cust.gstin,
      customerPhone: cust.phone,
      customerAddress: cust.address,
      date: new Date().toISOString().split("T")[0],
      dueDate: invoiceDueDate,
      isInterstate,
      items: formattedItems,
      subtotal,
      totalTax,
      totalAmount: subtotal + totalTax,
      status: "unpaid",
      amountPaid: 0,
      notes: invoiceNotes,
    });

    setIsNewInvoiceOpen(false);
    setViewingInvoice(newInv);
    confetti({ particleCount: 30, spread: 60 });
  };

  const handleCreateExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addExpense({
      ...newExpense,
      date: new Date().toISOString().split("T")[0],
    });
    setIsNewExpenseOpen(false);
    confetti({ particleCount: 20, spread: 45 });
  };

  const handleRunAiTaxAdvisory = async () => {
    setIsAiTaxLoading(true);
    try {
      const response = await apiFetch("/api/ai/tax-advisory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoices,
          expenses,
          businessType: profile.category,
          state: "Delhi / Pan-India",
          businessProfile: profile,
        }),
      });
      if (response.status === 401) {
        await requestOwnerAccess();
        return;
      }
      const data = await response.json();
      setAiTaxReport(data);
      confetti({ particleCount: 35, spread: 60 });
    } catch (err) {
      console.error("AI tax report failed", err);
    } finally {
      setIsAiTaxLoading(false);
    }
  };

  if (!isOwnerVerified) {
    return (
      <div id="view-finance-gst" className="space-y-6">
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm text-center space-y-3">
          <h2 className="text-xl font-bold text-slate-900">Finance & GST is owner-only</h2>
          <p className="text-sm text-slate-500 max-w-xl mx-auto">
            Invoice totals, GST liabilities, ITC details, and expense ledgers stay locked until the business owner unlocks access.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => requestOwnerAccess()}
              disabled={isCheckingOwnerAccess}
              className="px-5 py-2.5 text-xs font-bold text-white bg-[#4F46E5] hover:bg-indigo-700 rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
            >
              {isCheckingOwnerAccess ? "Checking owner access..." : "Unlock Finance Data"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id="view-finance-gst" className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-900">GST, Invoices, Expenses & Tax Compliance</h2>
            <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-700 uppercase tracking-wider">
              GSTR-1 & 3B READY
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Generate GST tax invoices, track input tax credit (ITC) on expenses, and calculate net tax liabilities automatically.
          </p>
        </div>

        <div className="flex items-center space-x-2 flex-wrap">
          <button
            onClick={handleRunAiTaxAdvisory}
            disabled={isAiTaxLoading}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition cursor-pointer"
          >
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <span>{isAiTaxLoading ? "Analyzing Taxes..." : "AI Tax & ITC Audit"}</span>
          </button>

          <button
            onClick={() => setIsNewExpenseOpen(true)}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Log Expense</span>
          </button>

          <button
            onClick={() => setIsNewInvoiceOpen(true)}
            className="inline-flex items-center space-x-1.5 px-5 py-2.5 text-xs font-bold text-white bg-[#4F46E5] hover:bg-indigo-700 rounded-xl shadow-xs transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Create GST Invoice</span>
          </button>
        </div>
      </div>

      {/* Tax Overview KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 font-bold uppercase tracking-wider">
            <span>Total Invoiced</span>
            <Receipt className="h-4 w-4 text-[#4F46E5]" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{formatCurrency(totalBilled)}</div>
          <div className="text-[11px] text-slate-400 mt-1">Across {invoices.length} billing cycles</div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between text-xs text-amber-700 font-bold uppercase tracking-wider">
            <span>Output GST (Sales)</span>
            <TrendingUp className="h-4 w-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-700 mt-2">{formatCurrency(totalOutputGst)}</div>
          <div className="text-[11px] text-slate-400 mt-1">Payable on taxable supply</div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between text-xs text-emerald-700 font-bold uppercase tracking-wider">
            <span>Eligible ITC (Expense GST)</span>
            <TrendingDown className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700 mt-2">{formatCurrency(totalEligibleItc)}</div>
          <div className="text-[11px] text-emerald-600 mt-1">Input tax credit to offset</div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between text-xs text-rose-700 font-bold uppercase tracking-wider">
            <span>Net GST (GSTR-3B)</span>
            <Percent className="h-4 w-4 text-rose-600" />
          </div>
          <div className="text-2xl font-black text-rose-700 mt-2">{formatCurrency(netGstPayable)}</div>
          <div className="text-[11px] text-slate-400 mt-1">Output GST minus Input ITC</div>
        </div>
      </div>

      {/* AI Tax Advisor Panel (if loaded) */}
      {aiTaxReport && (
        <div className="bg-gradient-to-br from-indigo-50/70 via-white to-violet-50/40 p-5 rounded-2xl border border-indigo-200 shadow-xs space-y-3.5 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sparkles className="h-5 w-5 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900">AI Tax Audit & Deductions Analysis</h3>
            </div>
            <button onClick={() => setAiTaxReport(null)} className="text-xs text-slate-400 hover:text-slate-600">
              Dismiss
            </button>
          </div>

          <div className="p-3 bg-white rounded-xl border border-indigo-100 text-xs text-slate-700">
            <strong>Filing Health:</strong> {aiTaxReport.gstr3bSummary}
          </div>

          {aiTaxReport.taxSavingOpportunities && (
            <div>
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wide block mb-1.5">
                Tax Saving & ITC Maximization Tips:
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {aiTaxReport.taxSavingOpportunities.map((t: any, idx: number) => (
                  <div key={idx} className="p-3 bg-white rounded-xl border border-slate-200 text-xs">
                    <div className="font-bold text-emerald-800 flex items-center justify-between">
                      <span>{t.category}</span>
                      <span className="text-[11px] font-semibold bg-emerald-100 px-2 py-0.5 rounded">
                        Est. Save: {formatCurrency(t.estimatedAnnualSavings || 12000)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">{t.recommendation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sub Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveSubTab("invoices")}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
            activeSubTab === "invoices" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          GST Invoices ({invoices.length})
        </button>

        <button
          onClick={() => setActiveSubTab("expenses")}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
            activeSubTab === "expenses" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Expenses & ITC ({expenses.length})
        </button>

        <button
          onClick={() => setActiveSubTab("tax_summary")}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
            activeSubTab === "tax_summary" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          GSTR-1 & GSTR-3B Tax Sheet
        </button>
      </div>

      {/* SubTab 1: Invoices List */}
      {activeSubTab === "invoices" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Invoice # & Date</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Taxable Value</th>
                  <th className="py-3 px-3">GST Tax</th>
                  <th className="py-3 px-3">Total Amount</th>
                  <th className="py-3 px-3">Payment Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      No invoices created yet.
                    </td>
                  </tr>
                ) : (
                  invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{inv.invoiceNumber}</div>
                        <div className="text-[10px] text-slate-400">
                          {inv.date} (Due: {inv.dueDate})
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="font-medium text-slate-800">{inv.customerName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {inv.customerGstin || "Unregistered Buyer"}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 font-medium text-slate-700">
                        {formatCurrency(inv.subtotal)}
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="text-amber-700 font-medium">{formatCurrency(inv.totalTax)}</span>
                        <div className="text-[10px] text-slate-400">
                          {inv.isInterstate ? "IGST (Interstate)" : "CGST + SGST"}
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="font-bold text-slate-900">{formatCurrency(inv.totalAmount)}</div>
                        {inv.amountPaid > 0 && inv.status !== "paid" && (
                          <div className="text-[10px] text-emerald-600">
                            Paid: {formatCurrency(inv.amountPaid)}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-3">
                        <select
                          value={inv.status}
                          onChange={(e) => updateInvoiceStatus(inv.id, e.target.value as any)}
                          className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                            inv.status === "paid"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : inv.status === "partially_paid"
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                        >
                          <option value="unpaid">Unpaid</option>
                          <option value="partially_paid">Partially Paid</option>
                          <option value="paid">Paid</option>
                          <option value="overdue">Overdue</option>
                        </select>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center space-x-2">
                          <button
                            onClick={() => setViewingInvoice(inv)}
                            className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                            title="View / Print Tax Invoice"
                          >
                            <FileText className="h-4 w-4" />
                          </button>

                          <button
                            onClick={() => {
                              if (confirm("Delete this invoice record?")) deleteInvoice(inv.id);
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="Delete Invoice"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SubTab 2: Expenses & ITC */}
      {activeSubTab === "expenses" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Expense & Vendor</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Date & Mode</th>
                  <th className="py-3 px-3">Gross Amount</th>
                  <th className="py-3 px-3">GST Paid</th>
                  <th className="py-3 px-3">ITC Eligibility</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{e.description}</div>
                      <div className="text-[10px] text-slate-400">{e.vendorName || "General Vendor"}</div>
                    </td>

                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded text-[11px] bg-slate-100 text-slate-700 font-medium">
                        {e.category}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-slate-600">
                      <div>{e.date}</div>
                      <div className="text-[10px] text-slate-400">{e.paymentMode}</div>
                    </td>

                    <td className="py-3 px-3 font-semibold text-slate-900">
                      {formatCurrency(e.amount)}
                    </td>

                    <td className="py-3 px-3 font-semibold text-emerald-700">
                      {formatCurrency(e.gstPaid)}
                    </td>

                    <td className="py-3 px-3">
                      {e.isItcEligible ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          ITC Claimable
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-500">
                          Non-ITC
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => deleteExpense(e.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SubTab 3: GSTR Tax Sheet */}
      {activeSubTab === "tax_summary" && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">GSTR-1 & GSTR-3B Tax Liability Computation</h3>
                <p className="text-slate-500 text-[11px]">Period: Current Financial Quarter</p>
              </div>
              <span className="px-2.5 py-1 rounded bg-indigo-50 text-indigo-700 font-mono text-xs font-semibold">
                GSTIN: {profile.gstin || "07AAAAA0000A1Z5"}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 rounded-xl space-y-2 border border-slate-200">
                <span className="font-bold text-slate-900 text-xs uppercase tracking-wide">
                  1. Outward Taxable Supplies (GSTR-1)
                </span>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-600">Total Taxable Turnover:</span>
                  <span className="font-semibold">{formatCurrency(invoices.reduce((a, b) => a + b.subtotal, 0))}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-600">Total Output GST (CGST + SGST + IGST):</span>
                  <span className="font-bold text-amber-700">{formatCurrency(totalOutputGst)}</span>
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl space-y-2 border border-slate-200">
                <span className="font-bold text-slate-900 text-xs uppercase tracking-wide">
                  2. Eligible Input Tax Credit (ITC - GSTR-3B)
                </span>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-600">ITC on Raw Materials & Rent:</span>
                  <span className="font-semibold">{formatCurrency(totalEligibleItc)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-600">Net Tax Payable (Output - ITC):</span>
                  <span className="font-bold text-rose-700">{formatCurrency(netGstPayable)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create New Invoice Modal */}
      {isNewInvoiceOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Create GST Compliant Invoice</h3>
              <button onClick={() => setIsNewInvoiceOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateInvoiceSubmit} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Select Customer / Client</label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.gstin ? "GSTIN: " + c.gstin : "B2C"})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Payment Due Date</label>
                  <input
                    type="date"
                    required
                    value={invoiceDueDate}
                    onChange={(e) => setInvoiceDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="interstate-check"
                  checked={isInterstate}
                  onChange={(e) => setIsInterstate(e.target.checked)}
                  className="h-4 w-4 text-indigo-600 rounded border-slate-300"
                />
                <label htmlFor="interstate-check" className="font-medium text-slate-700 cursor-pointer">
                  Interstate Supply (Charge IGST instead of CGST + SGST)
                </label>
              </div>

              {/* Line Items */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">Invoice Line Items</span>
                  <button
                    type="button"
                    onClick={handleAddItemToInvoice}
                    className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold flex items-center space-x-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                {invoiceItems.map((item, idx) => (
                  <div key={idx} className="flex items-center space-x-2 bg-slate-50 p-2.5 rounded-xl">
                    <select
                      value={item.productId}
                      onChange={(e) => {
                        const newArr = [...invoiceItems];
                        newArr[idx].productId = e.target.value;
                        setInvoiceItems(newArr);
                      }}
                      className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — {formatCurrency(p.sellingPrice)} (Stock: {p.currentStock})
                        </option>
                      ))}
                    </select>

                    <div className="w-24">
                      <input
                        type="number"
                        min="1"
                        placeholder="Qty"
                        value={item.quantity}
                        onChange={(e) => {
                          const newArr = [...invoiceItems];
                          newArr[idx].quantity = Number(e.target.value);
                          setInvoiceItems(newArr);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg text-center"
                      />
                    </div>

                    {invoiceItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveInvoiceItem(idx)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Notes / Terms</label>
                <input
                  type="text"
                  value={invoiceNotes}
                  onChange={(e) => setInvoiceNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsNewInvoiceOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                >
                  Generate Tax Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Expense Modal */}
      {isNewExpenseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Record Business Expense</h3>
              <button onClick={() => setIsNewExpenseOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateExpenseSubmit} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Expense Description</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Courier charges or Packing box raw materials"
                  value={newExpense.description}
                  onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={newExpense.category}
                    onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Rent">Rent</option>
                    <option value="Salaries">Salaries</option>
                    <option value="Logistics">Logistics / Freight</option>
                    <option value="Raw Materials">Raw Materials</option>
                    <option value="Marketing">Marketing / Ads</option>
                    <option value="Utilities">Utilities & Power</option>
                    <option value="Software">Software & Subscriptions</option>
                    <option value="Miscellaneous">Miscellaneous</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Vendor / Payee</label>
                  <input
                    type="text"
                    placeholder="Vendor name"
                    value={newExpense.vendorName}
                    onChange={(e) => setNewExpense({ ...newExpense, vendorName: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Amount ({profile.currencySymbol})</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={newExpense.amount}
                    onChange={(e) => {
                      const amt = Number(e.target.value);
                      setNewExpense({
                        ...newExpense,
                        amount: amt,
                        gstPaid: Math.round(amt * 0.18),
                      });
                    }}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-bold"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">GST Component ({profile.currencySymbol})</label>
                  <input
                    type="number"
                    min="0"
                    value={newExpense.gstPaid}
                    onChange={(e) => setNewExpense({ ...newExpense, gstPaid: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="itc-check"
                  checked={newExpense.isItcEligible}
                  onChange={(e) => setNewExpense({ ...newExpense, isItcEligible: e.target.checked })}
                  className="h-4 w-4 text-indigo-600 rounded border-slate-300"
                />
                <label htmlFor="itc-check" className="font-medium text-slate-700 cursor-pointer">
                  Eligible for GST Input Tax Credit (ITC)
                </label>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsNewExpenseOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                >
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable / Exportable GST Tax Invoice Modal */}
      {viewingInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 border border-slate-200 max-h-[95vh] overflow-y-auto print:m-0 print:p-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 print:hidden">
              <div className="flex items-center space-x-2">
                <FileText className="h-5 w-5 text-indigo-600" />
                <span className="font-bold text-slate-900">Tax Invoice Preview</span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg flex items-center space-x-1.5 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print Invoice</span>
                </button>
                <button
                  onClick={() => setViewingInvoice(null)}
                  className="text-slate-400 hover:text-slate-600 p-1"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Tax Invoice Document */}
            <div className="mt-4 space-y-4 text-xs font-sans text-slate-800">
              {/* Header */}
              <div className="flex justify-between items-start border-b border-slate-200 pb-4">
                <div>
                  <h1 className="text-base font-bold text-slate-900">{profile.name}</h1>
                  <p className="text-[11px] text-slate-500">{profile.address}</p>
                  <p className="text-[11px] text-slate-500 font-mono">
                    GSTIN: {profile.gstin || "07AAAAA0000A1Z5"} • Ph: {profile.phone}
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-block px-2.5 py-0.5 bg-slate-900 text-white font-bold text-[11px] rounded uppercase">
                    Tax Invoice
                  </span>
                  <div className="font-mono font-bold text-sm text-slate-900 mt-1">
                    {viewingInvoice.invoiceNumber}
                  </div>
                  <div className="text-[11px] text-slate-500">Date: {viewingInvoice.date}</div>
                </div>
              </div>

              {/* Bill to */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div className="text-[10px] uppercase font-bold text-slate-400">Billed To (Customer):</div>
                <div className="font-bold text-slate-900 text-sm">{viewingInvoice.customerName}</div>
                <div className="text-[11px] text-slate-600">{viewingInvoice.customerAddress}</div>
                <div className="text-[11px] text-slate-600 font-mono">
                  GSTIN: {viewingInvoice.customerGstin || "Unregistered"} • Ph: {viewingInvoice.customerPhone}
                </div>
              </div>

              {/* Items Table */}
              <table className="w-full text-left border-collapse text-xs border border-slate-200">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-[10px] font-bold text-slate-600 uppercase">
                    <th className="p-2">Item Description</th>
                    <th className="p-2">HSN</th>
                    <th className="p-2 text-center">Qty</th>
                    <th className="p-2 text-right">Rate</th>
                    <th className="p-2 text-right">GST %</th>
                    <th className="p-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {viewingInvoice.items.map((item, i) => (
                    <tr key={i}>
                      <td className="p-2 font-medium">{item.productName}</td>
                      <td className="p-2 font-mono text-slate-500">{item.hsnCode}</td>
                      <td className="p-2 text-center">{item.quantity}</td>
                      <td className="p-2 text-right">{formatCurrency(item.unitPrice)}</td>
                      <td className="p-2 text-right">{item.gstRate}%</td>
                      <td className="p-2 text-right font-semibold">{formatCurrency(item.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Totals */}
              <div className="flex justify-end pt-2">
                <div className="w-64 space-y-1.5 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="flex justify-between text-slate-600">
                    <span>Taxable Subtotal:</span>
                    <span>{formatCurrency(viewingInvoice.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Total GST:</span>
                    <span>{formatCurrency(viewingInvoice.totalTax)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-slate-900 border-t border-slate-200 pt-1.5">
                    <span>Grand Total:</span>
                    <span className="text-indigo-700">{formatCurrency(viewingInvoice.totalAmount)}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 text-[10px] text-slate-400 border-t border-slate-100">
                Notes: {viewingInvoice.notes}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
