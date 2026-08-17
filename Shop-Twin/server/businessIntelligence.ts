import { GoogleGenAI } from "@google/genai";
import crypto from "crypto";
import { KnowledgeDocument, listKnowledgeDocuments, upsertKnowledgeDocuments } from "./secureBusinessStore";

function stableId(parts: string[]): string {
  return crypto.createHash("sha1").update(parts.join("::")).digest("hex");
}

function asCurrency(value: unknown): string {
  return typeof value === "number" ? value.toFixed(2) : "0.00";
}

function normalizeBusinessId(profile: Record<string, unknown> | undefined): string {
  const name = typeof profile?.name === "string" ? profile.name : "default-business";
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "default-business";
}

function safeArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export function buildKnowledgeDocumentsFromContext(
  contextData: Record<string, unknown>,
  includeFinancialData: boolean
): { businessId: string; documents: KnowledgeDocument[] } {
  const profile = (contextData.profile || contextData.businessProfile || {}) as Record<string, unknown>;
  const businessId = normalizeBusinessId(profile);
  const now = new Date().toISOString();
  const documents: KnowledgeDocument[] = [];

  if (typeof profile.name === "string") {
    documents.push({
      id: stableId([businessId, "profile", "core"]),
      businessId,
      title: "Business profile",
      text: [
        `Business name: ${String(profile.name)}`,
        `Category: ${String(profile.category || "Unknown")}`,
        `Tagline: ${String(profile.tagline || "")}`,
        `Address: ${String(profile.address || "")}`,
      ].join("\n"),
      scope: "operations",
      requiresOwner: false,
      sourceType: "profile",
      sourceId: "core",
      updatedAt: now,
    });
  }

  for (const product of safeArray<Record<string, unknown>>(contextData.products)) {
    const productId = String(product.id || product.sku || product.name || crypto.randomUUID());
    documents.push({
      id: stableId([businessId, "product", productId]),
      businessId,
      title: `Product: ${String(product.name || productId)}`,
      text: [
        `SKU: ${String(product.sku || "N/A")}`,
        `Category: ${String(product.category || "N/A")}`,
        `Current stock: ${String(product.currentStock || 0)}`,
        `Minimum stock level: ${String(product.minStockLevel || 0)}`,
        `Monthly sales average: ${String(product.monthlySalesAvg || 0)}`,
        `Supplier: ${String(product.supplierName || "N/A")}`,
      ].join("\n"),
      scope: "operations",
      requiresOwner: false,
      sourceType: "product",
      sourceId: productId,
      updatedAt: now,
    });
  }

  for (const customer of safeArray<Record<string, unknown>>(contextData.customers)) {
    const customerId = String(customer.id || customer.name || crypto.randomUUID());
    documents.push({
      id: stableId([businessId, "customer", customerId]),
      businessId,
      title: `Customer: ${String(customer.name || customerId)}`,
      text: [
        `Tier: ${String(customer.customerTier || "Regular")}`,
        `Address: ${String(customer.address || "")}`,
        `Phone: ${String(customer.phone || "")}`,
      ].join("\n"),
      scope: "relationship",
      requiresOwner: false,
      sourceType: "customer",
      sourceId: customerId,
      updatedAt: now,
    });
  }

  if (includeFinancialData) {
    for (const invoice of safeArray<Record<string, unknown>>(contextData.invoices)) {
      const invoiceId = String(invoice.id || invoice.invoiceNumber || crypto.randomUUID());
      documents.push({
        id: stableId([businessId, "invoice", invoiceId]),
        businessId,
        title: `Invoice: ${String(invoice.invoiceNumber || invoiceId)}`,
        text: [
          `Customer: ${String(invoice.customerName || "Unknown")}`,
          `Date: ${String(invoice.date || "")}`,
          `Status: ${String(invoice.status || "")}`,
          `Total amount: ${asCurrency(invoice.totalAmount)}`,
          `Total tax: ${asCurrency(invoice.totalTax)}`,
          `Amount paid: ${asCurrency(invoice.amountPaid)}`,
        ].join("\n"),
        scope: "financial",
        requiresOwner: true,
        sourceType: "invoice",
        sourceId: invoiceId,
        updatedAt: now,
      });
    }

    for (const expense of safeArray<Record<string, unknown>>(contextData.expenses)) {
      const expenseId = String(expense.id || expense.description || crypto.randomUUID());
      documents.push({
        id: stableId([businessId, "expense", expenseId]),
        businessId,
        title: `Expense: ${String(expense.description || expenseId)}`,
        text: [
          `Category: ${String(expense.category || "Miscellaneous")}`,
          `Amount: ${asCurrency(expense.amount)}`,
          `GST paid: ${asCurrency(expense.gstPaid)}`,
          `ITC eligible: ${String(Boolean(expense.isItcEligible))}`,
        ].join("\n"),
        scope: "financial",
        requiresOwner: true,
        sourceType: "expense",
        sourceId: expenseId,
        updatedAt: now,
      });
    }
  }

  return { businessId, documents };
}

function cosineSimilarity(a: number[], b: number[]): number {
  const size = Math.min(a.length, b.length);
  if (size === 0) {
    return 0;
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let index = 0; index < size; index += 1) {
    const left = a[index] || 0;
    const right = b[index] || 0;
    dot += left * right;
    normA += left * left;
    normB += right * right;
  }

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

async function embedTexts(ai: GoogleGenAI, texts: string[]): Promise<number[][]> {
  const result = (await ai.models.embedContent({
    model: "gemini-embedding-001",
    contents: texts,
    config: {
      outputDimensionality: 128,
    },
  })) as unknown as {
    embeddings?: Array<{ values?: number[] }>;
    embedding?: { values?: number[] };
  };

  if (Array.isArray(result.embeddings)) {
    return result.embeddings.map((item) => item.values || []);
  }

  if (result.embedding?.values) {
    return [result.embedding.values];
  }

  return texts.map(() => []);
}

export async function persistBusinessKnowledge(
  ai: GoogleGenAI | null,
  contextData: Record<string, unknown>,
  includeFinancialData: boolean
): Promise<{ businessId: string; documentCount: number }> {
  const { businessId, documents } = buildKnowledgeDocumentsFromContext(contextData, includeFinancialData);
  if (documents.length === 0) {
    return { businessId, documentCount: 0 };
  }

  const enrichedDocuments = [...documents];
  if (ai) {
    const embeddings = await embedTexts(
      ai,
      documents.map((document) => `${document.title}\n${document.text}`)
    );

    embeddings.forEach((embedding, index) => {
      enrichedDocuments[index] = {
        ...enrichedDocuments[index],
        embedding,
      };
    });
  }

  await upsertKnowledgeDocuments(enrichedDocuments);
  return { businessId, documentCount: enrichedDocuments.length };
}

export async function retrieveRelevantKnowledge(
  ai: GoogleGenAI | null,
  businessId: string,
  query: string,
  includeFinancialData: boolean,
  limit = 6
): Promise<KnowledgeDocument[]> {
  const allDocuments = await listKnowledgeDocuments(businessId);
  const accessibleDocuments = allDocuments.filter((document) => includeFinancialData || !document.requiresOwner);
  if (accessibleDocuments.length === 0) {
    return [];
  }

  if (!ai) {
    return accessibleDocuments
      .map((document) => {
        const haystack = `${document.title}\n${document.text}`.toLowerCase();
        const score = query
          .toLowerCase()
          .split(/\s+/)
          .filter(Boolean)
          .reduce((sum, token) => sum + (haystack.includes(token) ? 1 : 0), 0);
        return { document, score };
      })
      .sort((left, right) => right.score - left.score)
      .slice(0, limit)
      .map((entry) => entry.document);
  }

  const [queryEmbedding] = await embedTexts(ai, [query]);
  return accessibleDocuments
    .map((document) => ({
      document,
      score: cosineSimilarity(queryEmbedding, document.embedding || []),
    }))
    .sort((left, right) => right.score - left.score)
    .slice(0, limit)
    .map((entry) => entry.document);
}
