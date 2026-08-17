import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import {
  BusinessProfile,
  Product,
  StockMovement,
  Invoice,
  Expense,
  Customer,
  Supplier,
  SopDocument,
  B2BListing,
  NetworkPartner,
  AdCampaign,
  AdCampaignPlan,
} from "../types";
import {
  initialBusinessProfile,
  initialB2BListings,
  initialNetworkPartners,
} from "../mockData";
import { useOwnerAccess } from "./OwnerAccessContext";
import { apiFetch } from "../utils/api";

interface BusinessContextType {
  profile: BusinessProfile;
  updateProfile: (profile: Partial<BusinessProfile>) => Promise<void>;
  products: Product[];
  addProduct: (product: Omit<Product, "id" | "totalUnitsSold">) => Promise<void>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  adjustStock: (productId: string, qtyDelta: number, reason: string, type: "in" | "out" | "adjustment" | "return") => Promise<void>;
  stockMovements: StockMovement[];
  invoices: Invoice[];
  createInvoice: (invoice: Omit<Invoice, "id" | "invoiceNumber">) => Promise<Invoice>;
  updateInvoiceStatus: (id: string, status: Invoice["status"], amountPaid?: number) => Promise<void>;
  deleteInvoice: (id: string) => Promise<void>;
  expenses: Expense[];
  addExpense: (expense: Omit<Expense, "id">) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  customers: Customer[];
  addCustomer: (customer: Omit<Customer, "id" | "totalPurchases">) => Promise<void>;
  updateCustomer: (id: string, updates: Partial<Customer>) => Promise<void>;
  recordCustomerPayment: (customerId: string, amount: number) => Promise<void>;
  suppliers: Supplier[];
  addSupplier: (supplier: Omit<Supplier, "id">) => Promise<void>;
  updateSupplier: (id: string, updates: Partial<Supplier>) => Promise<void>;
  sops: SopDocument[];
  addSop: (sop: SopDocument) => Promise<void>;
  updateSop: (id: string, updates: Partial<SopDocument>) => Promise<void>;
  deleteSop: (id: string) => Promise<void>;
  b2bListings: B2BListing[];
  networkPartners: NetworkPartner[];
  addNetworkPartner: (partner: Omit<NetworkPartner, "id">) => void;
  adCampaigns: AdCampaign[];
  addAdCampaign: (campaign: Omit<AdCampaign, "id">) => Promise<void>;
  deleteAdCampaign: (id: string) => Promise<void>;
  saveAdCampaign: (campaign: AdCampaignPlan) => void;
  formatCurrency: (amount: number) => string;
  resetToDefaultData: () => Promise<void>;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isAiDrawerOpen: boolean;
  setIsAiDrawerOpen: (open: boolean) => void;
  quickAiPrompt: string | null;
  setQuickAiPrompt: (prompt: string | null) => void;
}

const BusinessContext = createContext<BusinessContextType | undefined>(undefined);

const normalizeBusinessId = (name: string): string => {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "default-business";
};

export const BusinessProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isOwnerVerified } = useOwnerAccess();

  const [profile, setProfile] = useState<BusinessProfile>(initialBusinessProfile);
  const [products, setProducts] = useState<Product[]>([]);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [sops, setSops] = useState<SopDocument[]>([]);
  const [b2bListings] = useState<B2BListing[]>(initialB2BListings);
  const [networkPartners, setNetworkPartners] = useState<NetworkPartner[]>(initialNetworkPartners);
  const [adCampaigns, setAdCampaigns] = useState<AdCampaign[]>([]);

  const [activeTab, setActiveTab] = useState<string>("overview");
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState<boolean>(false);
  const [quickAiPrompt, setQuickAiPrompt] = useState<string | null>(null);

  const businessId = profile ? normalizeBusinessId(profile.name) : "default-business";

  const getHeaders = () => ({
    "Content-Type": "application/json",
    "x-business-id": businessId,
  });

  // Load public data on mount
  useEffect(() => {
    const loadPublicData = async () => {
      try {
        const headers = getHeaders();
        
        // 1. Profile
        const resProfile = await apiFetch("/api/profile", { headers });
        const dataProfile = await resProfile.json();
        if (dataProfile && dataProfile.name) {
          setProfile(dataProfile);
        } else {
          // Initialize profile on backend if not found
          await apiFetch("/api/profile", {
            method: "PATCH",
            headers,
            body: JSON.stringify(initialBusinessProfile),
          });
          setProfile(initialBusinessProfile);
        }

        // 2. Products
        const resProducts = await apiFetch("/api/products", { headers });
        const dataProducts = await resProducts.json();
        setProducts(dataProducts);

        // 3. Customers
        const resCustomers = await apiFetch("/api/customers", { headers });
        const dataCustomers = await resCustomers.json();
        setCustomers(dataCustomers);

        // 4. Suppliers
        const resSuppliers = await apiFetch("/api/suppliers", { headers });
        const dataSuppliers = await resSuppliers.json();
        setSuppliers(dataSuppliers);

        // 5. SOPs
        const resSops = await apiFetch("/api/sops", { headers });
        const dataSops = await resSops.json();
        setSops(dataSops);

        // 6. Ad Campaigns
        const resAdCampaigns = await apiFetch("/api/ad-campaigns", { headers });
        const dataAdCampaigns = await resAdCampaigns.json();
        setAdCampaigns(dataAdCampaigns);

        // 7. Movements
        const resMovements = await apiFetch("/api/inventory/movements", { headers });
        const dataMovements = await resMovements.json();
        setStockMovements(dataMovements);
      } catch (err) {
        console.error("Failed to load public data", err);
      }
    };

    loadPublicData();
  }, []);

  // Load private financial data when owner access is verified
  useEffect(() => {
    if (!isOwnerVerified) {
      setInvoices([]);
      setExpenses([]);
      return;
    }

    const loadPrivateData = async () => {
      try {
        const headers = getHeaders();
        const resInvoices = await apiFetch("/api/invoices", { headers });
        if (resInvoices.ok) {
          setInvoices(await resInvoices.json());
        }
        
        const resExpenses = await apiFetch("/api/expenses", { headers });
        if (resExpenses.ok) {
          setExpenses(await resExpenses.json());
        }
      } catch (err) {
        console.error("Failed to load private data", err);
      }
    };

    loadPrivateData();
  }, [isOwnerVerified]);

  const updateProfile = async (updates: Partial<BusinessProfile>) => {
    const updated = { ...profile, ...updates };
    setProfile(updated);
    try {
      await apiFetch("/api/profile", {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify(updates),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const addProduct = async (productData: Omit<Product, "id" | "totalUnitsSold">) => {
    try {
      const res = await apiFetch("/api/products", {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(productData),
      });
      const newProduct = await res.json();
      setProducts((prev) => [newProduct, ...prev]);

      const resMovements = await apiFetch("/api/inventory/movements", { headers: getHeaders() });
      setStockMovements(await resMovements.json());
    } catch (err) {
      console.error(err);
    }
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
    try {
      await apiFetch(`/api/products/${id}`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify(updates),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const deleteProduct = async (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    try {
      await apiFetch(`/api/products/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const adjustStock = async (
    productId: string,
    qtyDelta: number,
    reason: string,
    type: "in" | "out" | "adjustment" | "return"
  ) => {
    try {
      const res = await apiFetch("/api/inventory/movements", {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ productId, qtyDelta, reason, type }),
      });
      
      if (res.ok) {
        const resProducts = await apiFetch("/api/products", { headers: getHeaders() });
        setProducts(await resProducts.json());

        const resMovements = await apiFetch("/api/inventory/movements", { headers: getHeaders() });
        setStockMovements(await resMovements.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  const createInvoice = async (invoiceData: Omit<Invoice, "id" | "invoiceNumber">): Promise<Invoice> => {
    try {
      const res = await apiFetch("/api/invoices", {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(invoiceData),
      });
      const newInvoice = await res.json();
      setInvoices((prev) => [newInvoice, ...prev]);

      const resProducts = await apiFetch("/api/products", { headers: getHeaders() });
      setProducts(await resProducts.json());

      const resCustomers = await apiFetch("/api/customers", { headers: getHeaders() });
      setCustomers(await resCustomers.json());

      const resMovements = await apiFetch("/api/inventory/movements", { headers: getHeaders() });
      setStockMovements(await resMovements.json());

      return newInvoice;
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const updateInvoiceStatus = async (id: string, status: Invoice["status"], amountPaid?: number) => {
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.id === id) {
          const updatedPaid = amountPaid !== undefined ? amountPaid : status === "paid" ? inv.totalAmount : inv.amountPaid;
          return {
            ...inv,
            status,
            amountPaid: updatedPaid,
          };
        }
        return inv;
      })
    );

    try {
      await apiFetch(`/api/invoices/${id}/status`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify({ status, amountPaid }),
      });

      const resCustomers = await apiFetch("/api/customers", { headers: getHeaders() });
      setCustomers(await resCustomers.json());
    } catch (err) {
      console.error(err);
    }
  };

  const deleteInvoice = async (id: string) => {
    setInvoices((prev) => prev.filter((i) => i.id !== id));
    try {
      await apiFetch(`/api/invoices/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const addExpense = async (expenseData: Omit<Expense, "id">) => {
    try {
      const res = await apiFetch("/api/expenses", {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(expenseData),
      });
      const newExp = await res.json();
      setExpenses((prev) => [newExp, ...prev]);
    } catch (err) {
      console.error(err);
    }
  };

  const deleteExpense = async (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    try {
      await apiFetch(`/api/expenses/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const addCustomer = async (customerData: Omit<Customer, "id" | "totalPurchases">) => {
    try {
      const res = await apiFetch("/api/customers", {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(customerData),
      });
      const newCustomer = await res.json();
      setCustomers((prev) => [newCustomer, ...prev]);
    } catch (err) {
      console.error(err);
    }
  };

  const updateCustomer = async (id: string, updates: Partial<Customer>) => {
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    try {
      await apiFetch(`/api/customers/${id}`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify(updates),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const recordCustomerPayment = async (customerId: string, amount: number) => {
    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id === customerId) {
          return {
            ...c,
            creditBalance: Math.max(0, c.creditBalance - amount),
          };
        }
        return c;
      })
    );

    try {
      await apiFetch(`/api/customers/${customerId}/payments`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ amount }),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const addSupplier = async (supplierData: Omit<Supplier, "id">) => {
    try {
      const res = await apiFetch("/api/suppliers", {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(supplierData),
      });
      const newSupplier = await res.json();
      setSuppliers((prev) => [newSupplier, ...prev]);
    } catch (err) {
      console.error(err);
    }
  };

  const updateSupplier = async (id: string, updates: Partial<Supplier>) => {
    setSuppliers((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
    try {
      await apiFetch(`/api/suppliers/${id}`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify(updates),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const addSop = async (sop: SopDocument) => {
    try {
      const res = await apiFetch("/api/sops", {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(sop),
      });
      const newSop = await res.json();
      setSops((prev) => [newSop, ...prev]);
    } catch (err) {
      console.error(err);
    }
  };

  const updateSop = async (id: string, updates: Partial<SopDocument>) => {
    setSops((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
    try {
      await apiFetch(`/api/sops/${id}`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify(updates),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const deleteSop = async (id: string) => {
    setSops((prev) => prev.filter((s) => s.id !== id));
    try {
      await apiFetch(`/api/sops/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const addNetworkPartner = (partner: Omit<NetworkPartner, "id">) => {
    const newPartner: NetworkPartner = {
      ...partner,
      id: "net-" + Date.now(),
    };
    setNetworkPartners((prev) => [newPartner, ...prev]);
  };

  const addAdCampaign = async (campaign: Omit<AdCampaign, "id">) => {
    try {
      const res = await apiFetch("/api/ad-campaigns", {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(campaign),
      });
      const newCampaign = await res.json();
      setAdCampaigns((prev) => [newCampaign, ...prev]);
    } catch (err) {
      console.error(err);
    }
  };

  const deleteAdCampaign = async (id: string) => {
    setAdCampaigns((prev) => prev.filter((c) => c.id !== id));
    try {
      await apiFetch(`/api/ad-campaigns/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const saveAdCampaign = (campaign: AdCampaignPlan) => {
    addAdCampaign({
      name: campaign.campaignName,
      platform: "Meta (Instagram/Facebook)",
      budget: campaign.monthlyBudget,
      spend: 0,
      status: "Active",
      impressions: 0,
      clicks: 0,
      conversions: 0,
      roas: 0,
      targetAudience: campaign.targetAudience,
      startDate: new Date().toISOString().split("T")[0],
    });
  };

  const formatCurrency = (amount: number): string => {
    const sym = profile.currencySymbol || "₹";
    return `${sym} ${amount.toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;
  };

  const resetToDefaultData = async () => {
    try {
      await apiFetch("/api/admin/reset-demo", {
        method: "POST",
        headers: getHeaders(),
      });
      window.location.reload();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <BusinessContext.Provider
      value={{
        profile,
        updateProfile,
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        adjustStock,
        stockMovements,
        invoices,
        createInvoice,
        updateInvoiceStatus,
        deleteInvoice,
        expenses,
        addExpense,
        deleteExpense,
        customers,
        addCustomer,
        updateCustomer,
        recordCustomerPayment,
        suppliers,
        addSupplier,
        updateSupplier,
        sops,
        addSop,
        updateSop,
        deleteSop,
        b2bListings,
        networkPartners,
        addNetworkPartner,
        adCampaigns,
        addAdCampaign,
        deleteAdCampaign,
        saveAdCampaign,
        formatCurrency,
        resetToDefaultData,
        activeTab,
        setActiveTab,
        isAiDrawerOpen,
        setIsAiDrawerOpen,
        quickAiPrompt,
        setQuickAiPrompt,
      }}
    >
      {children}
    </BusinessContext.Provider>
  );
};

export const useBusiness = () => {
  const context = useContext(BusinessContext);
  if (!context) {
    throw new Error("useBusiness must be used within a BusinessProvider");
  }
  return context;
};
