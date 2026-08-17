export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP";

export interface BusinessProfile {
  name: string;
  tagline: string;
  category: string;
  gstin?: string;
  address: string;
  phone: string;
  email: string;
  currency: CurrencyCode;
  currencySymbol: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  currentStock: number;
  minStockLevel: number; // Reorder point
  maxStockLevel: number;
  costPrice: number; // Purchase price
  sellingPrice: number; // Retail price
  hsnCode: string;
  gstRate: number; // e.g. 18 (%)
  supplierId: string;
  supplierName: string;
  leadTimeDays: number;
  monthlySalesAvg: number; // Monthly units sold average
  totalUnitsSold: number;
  lastRestockedDate: string;
  unit: string; // "pcs", "kg", "boxes", "litres"
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  type: "in" | "out" | "adjustment" | "return";
  quantity: number;
  previousStock: number;
  newStock: number;
  reason: string;
  date: string;
  referenceNumber?: string;
}

export interface InvoiceItem {
  id: string;
  productId: string;
  productName: string;
  hsnCode: string;
  quantity: number;
  unitPrice: number;
  gstRate: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalAmount: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  customerGstin?: string;
  customerPhone?: string;
  customerAddress?: string;
  date: string;
  dueDate: string;
  isInterstate: boolean;
  items: InvoiceItem[];
  subtotal: number;
  totalTax: number;
  totalAmount: number;
  status: "paid" | "unpaid" | "partially_paid" | "overdue";
  amountPaid: number;
  notes?: string;
}

export interface Expense {
  id: string;
  category: "Rent" | "Salaries" | "Utilities" | "Raw Materials" | "Marketing" | "Logistics" | "Software" | "Miscellaneous";
  description: string;
  amount: number;
  gstPaid: number;
  isItcEligible: boolean; // Input Tax Credit
  date: string;
  paymentMode: "Bank Transfer" | "UPI" | "Cash" | "Credit Card";
  vendorName?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  gstin?: string;
  address: string;
  totalPurchases: number;
  creditBalance: number; // Udhar / unpaid balance
  creditLimit: number;
  customerTier: "VIP" | "Regular" | "New" | "At-Risk";
  lastOrderDate: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  category: string;
  leadTimeDays: number;
  minOrderValue: number;
  rating: number; // 1 to 5
  paymentTerms: string;
  currentPayable: number;
  address: string;
}

export interface SopDocument {
  id: string;
  sopCode: string;
  title: string;
  department: string;
  effectiveDate: string;
  version: string;
  purpose: string;
  scope: string;
  responsibilities: { role: string; responsibility: string }[];
  stepByStepProcedures: {
    stepNumber: number;
    action: string;
    details: string;
    qualityCheck?: string;
  }[];
  checklist: string[];
  commonMistakesToAvoid: string[];
}

export interface NetworkPartner {
  id: string;
  name: string;
  type: "Raw Material Supplier" | "Packaging & Logistics" | "Tax & CA Expert" | "Digital Marketing Agency" | "B2B Wholesale Buyer" | "Distributor / Channel Partner";
  category: string;
  description: string;
  offerings: string[];
  location: string;
  rating: number;
  isVerified: boolean;
  contactEmail: string;
}

export interface B2BListing {
  id: string;
  type: "supplier" | "expert" | "partner_pool" | "wholesale_buyer";
  title: string;
  companyName: string;
  location: string;
  category: string;
  verified: boolean;
  rating: number;
  reviewCount: number;
  description: string;
  specialOffer?: string;
  contactEmail: string;
  contactPhone: string;
  badge?: string;
}

export interface AdCampaign {
  id: string;
  name: string;
  platform: "Meta (Instagram/Facebook)" | "Google Ads" | "WhatsApp Direct" | "Local Print/Flyers" | "Influencer Collab";
  budget: number;
  spend: number;
  status: "Active" | "Paused" | "Completed";
  impressions: number;
  clicks: number;
  conversions: number;
  roas: number;
  targetAudience?: string;
  creativeHeadline?: string;
  creativeBody?: string;
  startDate: string;
}

export interface AdCampaignPlan {
  id: string;
  campaignName: string;
  productOrService: string;
  monthlyBudget: number;
  targetAudience: string;
  strategySummary: string;
  budgetAllocation: {
    channel: string;
    allocatedBudget: number;
    percentage: number;
    costEfficiency: string;
    whyItWorks: string;
    tacticalSteps: string[];
  }[];
  creativeAdCopies: {
    platform: string;
    headline: string;
    primaryText: string;
    callToAction: string;
    visualIdea: string;
  }[];
  estimatedOutcomes: {
    estimatedReach: string;
    estimatedLeadsOrClicks: string;
    estimatedCPA: string;
    projectedRevenueLift: string;
  };
  frugalGrowthHacks: string[];
  createdAt: string;
}
