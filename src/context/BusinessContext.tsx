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
  CurrencyCode,
} from "../types";
import {
  initialBusinessProfile,
  initialProducts,
  initialCustomers,
  initialSuppliers,
  initialInvoices,
  initialExpenses,
  initialSops,
  initialB2BListings,
  initialNetworkPartners,
  initialAdCampaigns,
} from "../mockData";

interface BusinessContextType {
  profile: BusinessProfile;
  updateProfile: (profile: Partial<BusinessProfile>) => void;
  products: Product[];
  addProduct: (product: Omit<Product, "id" | "totalUnitsSold">) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  adjustStock: (productId: string, qtyDelta: number, reason: string, type: "in" | "out" | "adjustment" | "return") => void;
  stockMovements: StockMovement[];
  invoices: Invoice[];
  createInvoice: (invoice: Omit<Invoice, "id" | "invoiceNumber">) => Invoice;
  updateInvoiceStatus: (id: string, status: Invoice["status"], amountPaid?: number) => void;
  deleteInvoice: (id: string) => void;
  expenses: Expense[];
  addExpense: (expense: Omit<Expense, "id">) => void;
  deleteExpense: (id: string) => void;
  customers: Customer[];
  addCustomer: (customer: Omit<Customer, "id" | "totalPurchases">) => void;
  updateCustomer: (id: string, updates: Partial<Customer>) => void;
  recordCustomerPayment: (customerId: string, amount: number) => void;
  suppliers: Supplier[];
  addSupplier: (supplier: Omit<Supplier, "id">) => void;
  updateSupplier: (id: string, updates: Partial<Supplier>) => void;
  sops: SopDocument[];
  addSop: (sop: SopDocument) => void;
  updateSop: (id: string, updates: Partial<SopDocument>) => void;
  deleteSop: (id: string) => void;
  b2bListings: B2BListing[];
  networkPartners: NetworkPartner[];
  addNetworkPartner: (partner: Omit<NetworkPartner, "id">) => void;
  adCampaigns: AdCampaign[];
  addAdCampaign: (campaign: Omit<AdCampaign, "id">) => void;
  deleteAdCampaign: (id: string) => void;
  saveAdCampaign: (campaign: AdCampaignPlan) => void;
  formatCurrency: (amount: number) => string;
  resetToDefaultData: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isAiDrawerOpen: boolean;
  setIsAiDrawerOpen: (open: boolean) => void;
  quickAiPrompt: string | null;
  setQuickAiPrompt: (prompt: string | null) => void;
}

const BusinessContext = createContext<BusinessContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY_PREFIX = "shoptwin_ai_state_v3_";

function safeGetItem<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY_PREFIX + key);
    if (!saved) return fallback;
    return JSON.parse(saved);
  } catch (err) {
    console.warn(`Failed to parse localStorage key ${key}, falling back to defaults`, err);
    return fallback;
  }
}

export const BusinessProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<BusinessProfile>(() => {
    return safeGetItem("profile", initialBusinessProfile);
  });

  const [products, setProducts] = useState<Product[]>(() => {
    return safeGetItem("products", initialProducts);
  });

  const [stockMovements, setStockMovements] = useState<StockMovement[]>(() => {
    return safeGetItem("stockMovements", []);
  });

  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    return safeGetItem("invoices", initialInvoices);
  });

  const [expenses, setExpenses] = useState<Expense[]>(() => {
    return safeGetItem("expenses", initialExpenses);
  });

  const [customers, setCustomers] = useState<Customer[]>(() => {
    return safeGetItem("customers", initialCustomers);
  });

  const [suppliers, setSuppliers] = useState<Supplier[]>(() => {
    return safeGetItem("suppliers", initialSuppliers);
  });

  const [sops, setSops] = useState<SopDocument[]>(() => {
    return safeGetItem("sops", initialSops);
  });

  const [b2bListings] = useState<B2BListing[]>(initialB2BListings);

  const [networkPartners, setNetworkPartners] = useState<NetworkPartner[]>(() => {
    return safeGetItem("networkPartners", initialNetworkPartners);
  });

  const [adCampaigns, setAdCampaigns] = useState<AdCampaign[]>(() => {
    return safeGetItem("adCampaigns", initialAdCampaigns);
  });

  const [activeTab, setActiveTab] = useState<string>("overview");
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState<boolean>(false);
  const [quickAiPrompt, setQuickAiPrompt] = useState<string | null>(null);

  // Persistence effects
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + "profile", JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + "products", JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + "stockMovements", JSON.stringify(stockMovements));
  }, [stockMovements]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + "invoices", JSON.stringify(invoices));
  }, [invoices]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + "expenses", JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + "customers", JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + "suppliers", JSON.stringify(suppliers));
  }, [suppliers]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + "sops", JSON.stringify(sops));
  }, [sops]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + "networkPartners", JSON.stringify(networkPartners));
  }, [networkPartners]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY_PREFIX + "adCampaigns", JSON.stringify(adCampaigns));
  }, [adCampaigns]);

  const updateProfile = (updates: Partial<BusinessProfile>) => {
    setProfile((prev) => ({ ...prev, ...updates }));
  };

  const addProduct = (productData: Omit<Product, "id" | "totalUnitsSold">) => {
    const newProduct: Product = {
      ...productData,
      id: "prod-" + Date.now(),
      totalUnitsSold: 0,
    };
    setProducts((prev) => [newProduct, ...prev]);

    if (newProduct.currentStock > 0) {
      const movement: StockMovement = {
        id: "mov-" + Date.now(),
        productId: newProduct.id,
        productName: newProduct.name,
        type: "in",
        quantity: newProduct.currentStock,
        previousStock: 0,
        newStock: newProduct.currentStock,
        reason: "Initial inventory setup",
        date: new Date().toISOString().split("T")[0],
      };
      setStockMovements((prev) => [movement, ...prev]);
    }
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
  };

  const deleteProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const adjustStock = (
    productId: string,
    qtyDelta: number,
    reason: string,
    type: "in" | "out" | "adjustment" | "return"
  ) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id === productId) {
          const prevStock = p.currentStock;
          const newStock = Math.max(0, prevStock + qtyDelta);
          const movement: StockMovement = {
            id: "mov-" + Date.now(),
            productId: p.id,
            productName: p.name,
            type,
            quantity: Math.abs(qtyDelta),
            previousStock: prevStock,
            newStock,
            reason,
            date: new Date().toISOString().split("T")[0],
          };
          setStockMovements((m) => [movement, ...m]);
          return {
            ...p,
            currentStock: newStock,
            lastRestockedDate: qtyDelta > 0 ? new Date().toISOString().split("T")[0] : p.lastRestockedDate,
          };
        }
        return p;
      })
    );
  };

  const createInvoice = (invoiceData: Omit<Invoice, "id" | "invoiceNumber">): Invoice => {
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(invoices.length + 101).padStart(3, "0")}`;
    const newInvoice: Invoice = {
      ...invoiceData,
      id: "inv-" + Date.now(),
      invoiceNumber,
    };

    setInvoices((prev) => [newInvoice, ...prev]);

    newInvoice.items.forEach((item) => {
      adjustStock(item.productId, -item.quantity, `Invoice ${invoiceNumber} created`, "out");
    });

    if (newInvoice.customerId) {
      setCustomers((prev) =>
        prev.map((c) => {
          if (c.id === newInvoice.customerId) {
            const unpaidAmount = newInvoice.totalAmount - newInvoice.amountPaid;
            return {
              ...c,
              totalPurchases: c.totalPurchases + newInvoice.totalAmount,
              creditBalance: c.creditBalance + unpaidAmount,
              lastOrderDate: newInvoice.date,
            };
          }
          return c;
        })
      );
    }

    return newInvoice;
  };

  const updateInvoiceStatus = (id: string, status: Invoice["status"], amountPaid?: number) => {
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
  };

  const deleteInvoice = (id: string) => {
    setInvoices((prev) => prev.filter((i) => i.id !== id));
  };

  const addExpense = (expenseData: Omit<Expense, "id">) => {
    const newExp: Expense = {
      ...expenseData,
      id: "exp-" + Date.now(),
    };
    setExpenses((prev) => [newExp, ...prev]);
  };

  const deleteExpense = (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  };

  const addCustomer = (customerData: Omit<Customer, "id" | "totalPurchases">) => {
    const newCustomer: Customer = {
      ...customerData,
      id: "cust-" + Date.now(),
      totalPurchases: 0,
    };
    setCustomers((prev) => [newCustomer, ...prev]);
  };

  const updateCustomer = (id: string, updates: Partial<Customer>) => {
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
  };

  const recordCustomerPayment = (customerId: string, amount: number) => {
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
  };

  const addSupplier = (supplierData: Omit<Supplier, "id">) => {
    const newSupplier: Supplier = {
      ...supplierData,
      id: "sup-" + Date.now(),
    };
    setSuppliers((prev) => [newSupplier, ...prev]);
  };

  const updateSupplier = (id: string, updates: Partial<Supplier>) => {
    setSuppliers((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
  };

  const addSop = (sop: SopDocument) => {
    setSops((prev) => [sop, ...prev]);
  };

  const updateSop = (id: string, updates: Partial<SopDocument>) => {
    setSops((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
  };

  const deleteSop = (id: string) => {
    setSops((prev) => prev.filter((s) => s.id !== id));
  };

  const addNetworkPartner = (partner: Omit<NetworkPartner, "id">) => {
    const newPartner: NetworkPartner = {
      ...partner,
      id: "net-" + Date.now(),
    };
    setNetworkPartners((prev) => [newPartner, ...prev]);
  };

  const addAdCampaign = (campaign: Omit<AdCampaign, "id">) => {
    const newCampaign: AdCampaign = {
      ...campaign,
      id: "ad-" + Date.now(),
    };
    setAdCampaigns((prev) => [newCampaign, ...prev]);
  };

  const deleteAdCampaign = (id: string) => {
    setAdCampaigns((prev) => prev.filter((c) => c.id !== id));
  };

  const saveAdCampaign = (campaign: AdCampaignPlan) => {
    // Also save into campaigns table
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

  const resetToDefaultData = () => {
    setProfile(initialBusinessProfile);
    setProducts(initialProducts);
    setCustomers(initialCustomers);
    setSuppliers(initialSuppliers);
    setInvoices(initialInvoices);
    setExpenses(initialExpenses);
    setSops(initialSops);
    setStockMovements([]);
    setNetworkPartners(initialNetworkPartners);
    setAdCampaigns(initialAdCampaigns);
    localStorage.clear();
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
