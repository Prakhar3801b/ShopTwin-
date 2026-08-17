import React, { useState } from "react";
import { useBusiness } from "../context/BusinessContext";
import { useOwnerAccess } from "../context/OwnerAccessContext";
import { Customer, Supplier, SopDocument } from "../types";
import {
  BrainCircuit,
  Users,
  Truck,
  BookOpen,
  Plus,
  Sparkles,
  Search,
  CheckCircle2,
  FileText,
  Phone,
  Mail,
  MapPin,
  X,
  CreditCard,
  AlertCircle,
  Clock,
  Printer,
  Trash2,
} from "lucide-react";
import confetti from "canvas-confetti";

export const KnowledgeBaseView: React.FC = () => {
  const {
    customers,
    addCustomer,
    recordCustomerPayment,
    suppliers,
    addSupplier,
    sops,
    addSop,
    deleteSop,
    formatCurrency,
    profile,
  } = useBusiness();
  const { isOwnerVerified, requestOwnerAccess } = useOwnerAccess();

  const [activeTab, setActiveTab] = useState<"customers" | "suppliers" | "sops">("customers");
  const [searchTerm, setSearchTerm] = useState("");

  // Customer Modal States
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const [payingCustomer, setPayingCustomer] = useState<Customer | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(5000);

  // Supplier Modal States
  const [isAddSupplierOpen, setIsAddSupplierOpen] = useState(false);

  // SOP Modal States
  const [isGenerateSopOpen, setIsGenerateSopOpen] = useState(false);
  const [isGeneratingSop, setIsGeneratingSop] = useState(false);
  const [viewingSop, setViewingSop] = useState<SopDocument | null>(null);

  // New Customer Form State
  const [newCust, setNewCust] = useState({
    name: "",
    phone: "+91 ",
    email: "",
    gstin: "",
    address: "",
    creditBalance: 0,
    creditLimit: 50000,
    customerTier: "Regular" as Customer["customerTier"],
    lastOrderDate: new Date().toISOString().split("T")[0],
  });

  // New Supplier Form State
  const [newSup, setNewSup] = useState({
    name: "",
    contactPerson: "",
    phone: "+91 ",
    email: "",
    category: "Raw Materials",
    leadTimeDays: 7,
    minOrderValue: 15000,
    rating: 4.8,
    paymentTerms: "Net 15 Days",
    currentPayable: 0,
    address: "",
  });

  // AI SOP Form State
  const [sopPrompt, setSopPrompt] = useState({
    title: "Customer Return, Replacement & Refund Policy",
    department: "Customer Support & Warehouse",
    objective: "Streamline customer returns within 7 days and inspect returned goods safely",
    keySteps: "Receive return request, verify invoice, inspect condition, issue refund or replacement",
  });

  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    addCustomer(newCust);
    setIsAddCustomerOpen(false);
    confetti({ particleCount: 25, spread: 50 });
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingCustomer) return;
    recordCustomerPayment(payingCustomer.id, paymentAmount);
    setPayingCustomer(null);
    confetti({ particleCount: 30, spread: 60 });
  };

  const handleCreateSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    addSupplier(newSup);
    setIsAddSupplierOpen(false);
    confetti({ particleCount: 25, spread: 50 });
  };

  const handleGenerateAiSop = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGeneratingSop(true);
    try {
      const response = await fetch("/api/ai/generate-sop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sopPrompt),
      });

      const data = await response.json();
      const newSopDoc: SopDocument = {
        ...data,
        id: "sop-" + Date.now(),
      };
      addSop(newSopDoc);
      setIsGenerateSopOpen(false);
      setViewingSop(newSopDoc);
      confetti({ particleCount: 35, spread: 65 });
    } catch (err) {
      console.error("Failed to generate SOP", err);
    } finally {
      setIsGeneratingSop(false);
    }
  };

  const filteredCustomers = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.includes(searchTerm) ||
      (c.gstin && c.gstin.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const filteredSuppliers = suppliers.filter(
    (s) =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredSops = sops.filter(
    (sop) =>
      sop.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sop.department.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const visibleOrMasked = (value: string) => (isOwnerVerified ? value : "Owner only");

  return (
    <div id="view-knowledge-base" className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-900">Business Knowledge, CRM & Operating Playbooks</h2>
            <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-indigo-100 text-indigo-700 uppercase tracking-wider">
              BRAIN CORE
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Maintain your customer Khata ledger, supplier contacts, and generate standardized operating procedures (SOPs).
          </p>
        </div>

        <div className="flex items-center space-x-2 flex-wrap">
          {activeTab === "customers" && (
            <button
              onClick={() => setIsAddCustomerOpen(true)}
              className="inline-flex items-center space-x-1.5 px-5 py-2.5 text-xs font-bold text-white bg-[#4F46E5] hover:bg-indigo-700 rounded-xl shadow-xs transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Customer</span>
            </button>
          )}

          {activeTab === "suppliers" && (
            <button
              onClick={() => setIsAddSupplierOpen(true)}
              className="inline-flex items-center space-x-1.5 px-5 py-2.5 text-xs font-bold text-white bg-[#4F46E5] hover:bg-indigo-700 rounded-xl shadow-xs transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Supplier</span>
            </button>
          )}

          {activeTab === "sops" && (
            <button
              onClick={() => setIsGenerateSopOpen(true)}
              className="inline-flex items-center space-x-2 px-5 py-2.5 text-xs font-bold text-white bg-[#4F46E5] hover:bg-indigo-700 rounded-xl shadow-xs transition cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-amber-300 animate-pulse" />
              <span>GENERATE AI SOP PLAYBOOK</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab("customers")}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center space-x-1.5 ${
              activeTab === "customers" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Customers & Khata ({customers.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("suppliers")}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center space-x-1.5 ${
              activeTab === "suppliers" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Truck className="h-3.5 w-3.5" />
            <span>Suppliers Directory ({suppliers.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("sops")}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer flex items-center space-x-1.5 ${
              activeTab === "sops" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>SOP Playbooks & Processes ({sops.length})</span>
          </button>
        </div>

        <div className="relative w-48 sm:w-64">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Tab 1: Customers & Khata */}
      {activeTab === "customers" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCustomers.map((c) => (
            <div
              key={c.id}
              className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-3"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      c.customerTier === "VIP"
                        ? "bg-purple-100 text-purple-800"
                        : c.customerTier === "At-Risk"
                        ? "bg-rose-100 text-rose-800"
                        : "bg-blue-100 text-blue-800"
                    }`}
                  >
                    {c.customerTier} Customer
                  </span>
                  <span className="text-[10px] text-slate-400">Last order: {c.lastOrderDate}</span>
                </div>

                <h3 className="font-bold text-slate-900 text-sm mt-1">{c.name}</h3>

                <div className="mt-2 space-y-1 text-xs text-slate-600">
                  <div className="flex items-center space-x-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{c.phone}</span>
                  </div>
                  {c.email && (
                    <div className="flex items-center space-x-1.5">
                      <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{c.email}</span>
                    </div>
                  )}
                  {c.gstin && (
                    <div className="text-[10px] font-mono text-slate-500">GSTIN: {c.gstin}</div>
                  )}
                </div>
              </div>

              {/* Khata Balance Card */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase font-medium">Pending Khata (Udhar)</span>
                  <span
                    className={`text-sm font-bold ${
                      c.creditBalance > 0 ? "text-amber-700" : "text-emerald-700"
                    }`}
                  >
                    {visibleOrMasked(formatCurrency(c.creditBalance))}
                  </span>
                  <div className="text-[10px] text-slate-400">Limit: {visibleOrMasked(formatCurrency(c.creditLimit))}</div>
                </div>

                {isOwnerVerified && c.creditBalance > 0 && (
                  <button
                    onClick={() => {
                      setPayingCustomer(c);
                      setPaymentAmount(c.creditBalance);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 rounded-lg cursor-pointer transition"
                  >
                    Settle Khata
                  </button>
                )}
                {!isOwnerVerified && (
                  <button
                    onClick={() => requestOwnerAccess()}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition"
                  >
                    Unlock Khata
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Suppliers */}
      {activeTab === "suppliers" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSuppliers.map((s) => (
            <div
              key={s.id}
              className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-3"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700">
                    {s.category}
                  </span>
                  <span className="text-xs font-bold text-amber-600">★ {s.rating}</span>
                </div>

                <h3 className="font-bold text-slate-900 text-sm mt-1">{s.name}</h3>
                <p className="text-xs text-slate-500">Contact: {s.contactPerson}</p>

                <div className="mt-2 space-y-1 text-xs text-slate-600">
                  <div className="flex items-center space-x-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{s.phone}</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{s.email}</span>
                  </div>
                  <div className="flex items-center space-x-1.5 text-[11px] text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{s.address}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs text-slate-600">
                <div>
                  <span className="text-[10px] text-slate-400 block">Lead Time</span>
                  <span className="font-semibold">{s.leadTimeDays} Days</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Payment Terms</span>
                  <span className="font-semibold">{s.paymentTerms}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: SOPs */}
      {activeTab === "sops" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSops.map((sop) => (
            <div
              key={sop.id}
              className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-3"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                    {sop.sopCode}
                  </span>
                  <span className="text-[10px] text-slate-400">v{sop.version}</span>
                </div>

                <h3 className="font-bold text-slate-900 text-sm mt-1.5">{sop.title}</h3>
                <p className="text-xs text-slate-500 font-medium">{sop.department}</p>
                <p className="text-xs text-slate-600 mt-2 line-clamp-2">{sop.purpose}</p>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-[11px] text-slate-500">
                  {sop.stepByStepProcedures.length} Action Steps • {sop.checklist.length} Checklist items
                </span>

                <div className="flex space-x-1">
                  <button
                    onClick={() => setViewingSop(sop)}
                    className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg text-xs cursor-pointer"
                  >
                    View SOP
                  </button>

                  <button
                    onClick={() => {
                      if (confirm("Delete this SOP?")) deleteSop(sop.id);
                    }}
                    className="p-1 text-slate-400 hover:text-rose-600 rounded"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Settle Khata Modal */}
      {payingCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Record Khata Payment</h3>
              <button onClick={() => setPayingCustomer(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="mt-4 space-y-3.5 text-xs">
              <p className="text-slate-600">
                Customer: <strong>{payingCustomer.name}</strong>
              </p>
              <p className="text-slate-600">
                Current Due Balance: <strong className="text-amber-700">{formatCurrency(payingCustomer.creditBalance)}</strong>
              </p>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Payment Received Amount</label>
                <input
                  type="number"
                  min="1"
                  max={payingCustomer.creditBalance}
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg text-emerald-700"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setPayingCustomer(null)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  Confirm Settle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Customer Modal */}
      {isAddCustomerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Add Customer to CRM</h3>
              <button onClick={() => setIsAddCustomerOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomer} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Customer / Business Name</label>
                <input
                  type="text"
                  required
                  value={newCust.name}
                  onChange={(e) => setNewCust({ ...newCust, name: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    required
                    value={newCust.phone}
                    onChange={(e) => setNewCust({ ...newCust, phone: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={newCust.email}
                    onChange={(e) => setNewCust({ ...newCust, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">GSTIN (Optional for B2B)</label>
                <input
                  type="text"
                  value={newCust.gstin}
                  onChange={(e) => setNewCust({ ...newCust, gstin: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono uppercase"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Billing & Delivery Address</label>
                <textarea
                  rows={2}
                  value={newCust.address}
                  onChange={(e) => setNewCust({ ...newCust, address: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsAddCustomerOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Supplier Modal */}
      {isAddSupplierOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Add Wholesale Supplier</h3>
              <button onClick={() => setIsAddSupplierOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSupplier} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Supplier Company Name</label>
                <input
                  type="text"
                  required
                  value={newSup.name}
                  onChange={(e) => setNewSup({ ...newSup, name: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Contact Person</label>
                  <input
                    type="text"
                    required
                    value={newSup.contactPerson}
                    onChange={(e) => setNewSup({ ...newSup, contactPerson: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Category / Item Supply</label>
                  <input
                    type="text"
                    required
                    value={newSup.category}
                    onChange={(e) => setNewSup({ ...newSup, category: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    required
                    value={newSup.phone}
                    onChange={(e) => setNewSup({ ...newSup, phone: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Lead Time (Days)</label>
                  <input
                    type="number"
                    value={newSup.leadTimeDays}
                    onChange={(e) => setNewSup({ ...newSup, leadTimeDays: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Payment Terms</label>
                <input
                  type="text"
                  placeholder="e.g. Net 15 Days, 50% Advance"
                  value={newSup.paymentTerms}
                  onChange={(e) => setNewSup({ ...newSup, paymentTerms: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsAddSupplierOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                >
                  Save Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Generate SOP Modal */}
      {isGenerateSopOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Sparkles className="h-5 w-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">AI Standard Operating Procedure (SOP)</h3>
              </div>
              <button onClick={() => setIsGenerateSopOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleGenerateAiSop} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">SOP Topic / Procedure Title</label>
                <input
                  type="text"
                  required
                  value={sopPrompt.title}
                  onChange={(e) => setSopPrompt({ ...sopPrompt, title: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-semibold"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Department / Operations Area</label>
                <input
                  type="text"
                  required
                  value={sopPrompt.department}
                  onChange={(e) => setSopPrompt({ ...sopPrompt, department: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Key Objective</label>
                <textarea
                  rows={2}
                  value={sopPrompt.objective}
                  onChange={(e) => setSopPrompt({ ...sopPrompt, objective: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsGenerateSopOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isGeneratingSop}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 rounded-lg shadow-xs disabled:opacity-50"
                >
                  {isGeneratingSop ? "Creating SOP Document..." : "Generate SOP with Gemini"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SOP Document Viewer Modal */}
      {viewingSop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 border border-slate-200 max-h-[90vh] overflow-y-auto print:p-2">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 print:hidden">
              <div className="flex items-center space-x-2">
                <BookOpen className="h-5 w-5 text-indigo-600" />
                <span className="font-bold text-slate-900">{viewingSop.sopCode}</span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg flex items-center space-x-1.5"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print SOP</span>
                </button>
                <button onClick={() => setViewingSop(null)} className="text-slate-400 hover:text-slate-600 p-1">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-4 text-xs font-sans text-slate-800">
              <div>
                <h1 className="text-base font-bold text-slate-900">{viewingSop.title}</h1>
                <p className="text-xs text-indigo-700 font-medium mt-0.5">{viewingSop.department} • v{viewingSop.version}</p>
                <p className="text-slate-600 mt-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  <strong>Purpose:</strong> {viewingSop.purpose}
                </p>
              </div>

              {/* Step by step */}
              <div>
                <h3 className="font-bold text-slate-900 uppercase text-xs tracking-wide mb-2">
                  Step-by-Step Procedure:
                </h3>
                <div className="space-y-2">
                  {viewingSop.stepByStepProcedures.map((s, idx) => (
                    <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-white space-y-1">
                      <div className="font-bold text-slate-900 flex items-center space-x-2">
                        <span className="h-5 w-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px]">
                          {s.stepNumber}
                        </span>
                        <span>{s.action}</span>
                      </div>
                      <p className="text-slate-600 text-[11px] pl-7">{s.details}</p>
                      {s.qualityCheck && (
                        <div className="text-[10px] text-emerald-700 pl-7 font-medium">
                          ✓ Quality Criteria: {s.qualityCheck}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Checklist */}
              {viewingSop.checklist && (
                <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-100">
                  <h4 className="font-bold text-emerald-950 text-xs mb-1">Execution Checklist:</h4>
                  <ul className="space-y-1 text-[11px] text-emerald-900">
                    {viewingSop.checklist.map((item, idx) => (
                      <li key={idx} className="flex items-center space-x-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
