import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import {
  handleOwnerAccessLogin,
  handleOwnerAccessLogout,
  isOwnerRequest,
  requireOwnerRequest,
} from "./server/ownerAccess";
import {
  buildKnowledgeDocumentsFromContext,
  persistBusinessKnowledge,
  retrieveRelevantKnowledge,
} from "./server/businessIntelligence";
import { router as businessRouter } from "./server/businessRoutes";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function getRequiredGeminiClient(res: express.Response): GoogleGenAI | null {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(500).json({ error: "GEMINI_API_KEY is not configured." });
    return null;
  }
  return ai;
}

async function generateJsonResponse(ai: GoogleGenAI, prompt: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3.7-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
    },
  });

  return JSON.parse(response.text || "{}");
}

function toPlainObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.post("/api/auth/owner/access", handleOwnerAccessLogin);
app.post("/api/auth/owner/logout", handleOwnerAccessLogout);
app.get("/api/auth/owner/session", (req, res) => {
  res.json({ verified: isOwnerRequest(req) });
});

app.use("/api", businessRouter);

app.post("/api/ai/forecast-inventory", async (req, res) => {
  try {
    const { inventoryData, businessContext } = req.body;
    const ai = getRequiredGeminiClient(res);
    if (!ai) {
      return;
    }

    await persistBusinessKnowledge(
      ai,
      {
        profile: toPlainObject(businessContext),
        products: Array.isArray(inventoryData) ? inventoryData : [],
      },
      false
    );

    const prompt = `You are a world-class supply chain and inventory forecasting AI for small businesses.
Analyze the following inventory items and business context, then return a detailed JSON response forecasting stock needs, stockout risks, safety stock levels, seasonal trends, and recommended reorders.

Business Context: ${JSON.stringify(businessContext || {})}
Inventory Items:
${JSON.stringify(inventoryData, null, 2)}

Provide your response in strictly VALID JSON format without markdown code fences or backticks (or cleanly parsable JSON). The JSON must match this structure:
{
  "summary": "Overall inventory health summary in 2 sentences",
  "totalStockValue": number,
  "criticalAlerts": [
    {
      "productId": "string (or SKU)",
      "productName": "string",
      "severity": "critical" | "warning" | "optimal" | "overstocked",
      "daysUntilStockout": number,
      "recommendedReorderQty": number,
      "recommendedReorderDate": "YYYY-MM-DD",
      "estimatedReorderCost": number,
      "reasoning": "string explanation based on sales velocity and lead time"
    }
  ],
  "seasonalInsights": [
    {
      "category": "string",
      "expectedDemandShift": "string (e.g., +25% in next 30 days)",
      "recommendation": "string"
    }
  ],
  "actionableTips": ["string", "string", "string"]
}`;

    return res.json(await generateJsonResponse(ai, prompt));
  } catch (error: any) {
    console.error("Error in forecast-inventory:", error);
    return res.status(500).json({ error: error.message || "Failed to generate inventory forecast" });
  }
});

app.post("/api/ai/product-insights", async (req, res) => {
  try {
    const { products, salesHistory } = req.body;
    const ai = getRequiredGeminiClient(res);
    if (!ai) {
      return;
    }

    await persistBusinessKnowledge(
      ai,
      {
        products: Array.isArray(products) ? products : [],
      },
      false
    );

    const prompt = `You are an expert retail & commerce profitability strategist.
Analyze these products and sales data to categorize them and produce tactical growth & clearance playbooks:
Products: ${JSON.stringify(products, null, 2)}
Sales Context: ${JSON.stringify(salesHistory || {})}

Return strictly valid JSON with this structure:
{
  "topPerformersAnalysis": "Summary of what's driving profit and volume",
  "deadStockStrategy": [
    {
      "productId": "string",
      "productName": "string",
      "tiedUpCapital": number,
      "suggestedAction": "bundle" | "discount_flash" | "vendor_return" | "rebrand" | "cross_sell",
      "actionTitle": "string",
      "actionPlan": "string detailed actionable steps",
      "projectedRecoveryRate": "e.g. 75% of capital recovered in 14 days"
    }
  ],
  "marginOptimizationSuggestions": [
    {
      "productName": "string",
      "currentMargin": "string",
      "targetMargin": "string",
      "tactic": "string"
    }
  ],
  "bundleRecommendations": [
    {
      "bundleName": "string",
      "includedProducts": ["string", "string"],
      "suggestedBundlePrice": number,
      "expectedLift": "string"
    }
  ]
}`;

    return res.json(await generateJsonResponse(ai, prompt));
  } catch (error: any) {
    console.error("Error in product-insights:", error);
    return res.status(500).json({ error: error.message || "Failed to analyze product insights" });
  }
});

app.post("/api/ai/simulate-decision", async (req, res) => {
  try {
    const { currentMetrics, simulationParameters } = req.body;
    const ai = getRequiredGeminiClient(res);
    if (!ai) {
      return;
    }

    const prompt = `You are a chief financial officer (CFO) and business decision modeling simulator AI for MSMEs and growing businesses.
Current Business Baseline:
${JSON.stringify(currentMetrics, null, 2)}

Proposed Decision / Scenario Parameters:
${JSON.stringify(simulationParameters, null, 2)}

Perform a mathematical and strategic simulation of this decision over the next 6-12 months.
Consider price elasticity of demand, customer churn risk, hiring overhead vs productivity ramps, inventory carrying costs, working capital drain, and margin effects.

Return strictly valid JSON with this structure:
{
  "scenarioName": "string",
  "executiveVerdict": "Highly Recommended" | "Proceed with Caution" | "Not Recommended" | "High Risk / High Reward",
  "verdictRationale": "2-3 crisp sentences",
  "financialImpact": {
    "projectedMonthlyRevenueDelta": number,
    "projectedMonthlyProfitDelta": number,
    "grossMarginDeltaPercentage": number,
    "paybackPeriodMonths": number,
    "breakEvenUnitsPerMonth": number,
    "cashFlowRunwayImpactMonths": number
  },
  "monthlyProjection": [
    { "month": "Month 1", "revenue": number, "profit": number, "cash": number },
    { "month": "Month 2", "revenue": number, "profit": number, "cash": number },
    { "month": "Month 3", "revenue": number, "profit": number, "cash": number },
    { "month": "Month 4", "revenue": number, "profit": number, "cash": number },
    { "month": "Month 5", "revenue": number, "profit": number, "cash": number },
    { "month": "Month 6", "revenue": number, "profit": number, "cash": number }
  ],
  "pros": ["string", "string", "string"],
  "risks": ["string", "string", "string"],
  "mitigationStrategies": ["string", "string", "string"],
  "recommendedActionChecklist": ["string", "string", "string", "string"]
}`;

    return res.json(await generateJsonResponse(ai, prompt));
  } catch (error: any) {
    console.error("Error in simulate-decision:", error);
    return res.status(500).json({ error: error.message || "Failed to simulate decision" });
  }
});

app.post("/api/ai/tax-advisory", async (req, res) => {
  try {
    if (!requireOwnerRequest(req, res)) {
      return;
    }

    const { invoices, expenses, businessType, state, businessProfile } = req.body;
    const ai = getRequiredGeminiClient(res);
    if (!ai) {
      return;
    }

    await persistBusinessKnowledge(
      ai,
      {
        profile: toPlainObject(businessProfile),
        invoices: Array.isArray(invoices) ? invoices : [],
        expenses: Array.isArray(expenses) ? expenses : [],
      },
      true
    );

    const prompt = `You are a chartered tax consultant & GST compliance advisor for Indian and Global MSMEs.
Business Profile: Type: ${businessType || "Retail & Services"}, State/Region: ${state || "Delhi, India"}
Invoices Summary: ${JSON.stringify(invoices?.slice(0, 10) || [])}
Expenses Summary: ${JSON.stringify(expenses?.slice(0, 15) || [])}

Analyze the tax liability, eligible Input Tax Credit (ITC), reverse charge risks, HSN code best practices, and return actionable advice in strictly valid JSON:
{
  "estimatedOutputGST": number,
  "estimatedInputTaxCredit": number,
  "netPayableGST": number,
  "gstr1FilingReadinessScore": number,
  "gstr3bSummary": "Summary of monthly filing figures and tax heads",
  "taxSavingOpportunities": [
    {
      "category": "string",
      "recommendation": "string",
      "estimatedAnnualSavings": number
    }
  ],
  "complianceChecklist": [
    { "task": "string", "dueDate": "string", "status": "pending" | "urgent" | "completed" }
  ],
  "hsnRecommendations": [
    { "item": "string", "suggestedHsn": "string", "gstRate": "string" }
  ]
}`;

    return res.json(await generateJsonResponse(ai, prompt));
  } catch (error: any) {
    console.error("Error in tax-advisory:", error);
    return res.status(500).json({ error: error.message || "Failed to analyze tax data" });
  }
});

async function handleAdStrategyRequest(req: express.Request, res: express.Response) {
  try {
    const ai = getRequiredGeminiClient(res);
    if (!ai) {
      return;
    }

    const {
      productOrService,
      monthlyBudget,
      targetAudience,
      businessLocation,
      adObjective,
      businessName,
      category,
      budget,
      goal,
      featuredProduct,
      locationScope,
    } = req.body || {};

    const resolvedProductOrService = productOrService || featuredProduct || "General Store / D2C Products";
    const resolvedBudget = monthlyBudget || budget || 5000;
    const resolvedAudience = targetAudience || "Local residents, homeowners, young professionals";
    const resolvedLocation = businessLocation || locationScope || "5km radius hyperlocal";
    const resolvedObjective = adObjective || goal || "Store visits & WhatsApp Inquiries";

    await persistBusinessKnowledge(
      ai,
      {
        profile: {
          name: businessName || "Shop Twin Business",
          category: category || "Retail",
        },
        products: [
          {
            id: resolvedProductOrService,
            name: resolvedProductOrService,
            category: category || "General",
          },
        ],
      },
      false
    );

    const prompt = `You are a hyper-frugal, high-ROI performance marketing expert for small businesses.
Goal: Provide cheap, ultra-cost-effective, and highly relevant advertising strategies, channels, ad copies, and campaign plans for a small business.

Details:
- Product/Service: ${resolvedProductOrService}
- Monthly Ad Budget: ${resolvedBudget} (Currency units)
- Target Audience: ${resolvedAudience}
- Location/Reach: ${resolvedLocation}
- Objective: ${resolvedObjective}

Return strictly valid JSON with this structure:
{
  "strategySummary": "Overview of frugal growth playbook",
  "budgetAllocation": [
    {
      "channel": "WhatsApp Broadcasts / Catalog",
      "allocatedBudget": number,
      "percentage": number,
      "costEfficiency": "Extremely High (₹0 - ₹0.10/contact)",
      "whyItWorks": "Direct 98% open rate for repeat buyers",
      "tacticalSteps": ["string", "string"]
    }
  ],
  "creativeAdCopies": [
    {
      "platform": "Instagram / Facebook Ad",
      "headline": "string",
      "primaryText": "string",
      "callToAction": "string",
      "visualIdea": "string"
    }
  ],
  "estimatedOutcomes": {
    "estimatedReach": "e.g. 15,000 - 25,000 people",
    "estimatedLeadsOrClicks": "e.g. 350 - 600 inquiries",
    "estimatedCPA": "e.g. ₹12 - ₹25 per qualified customer",
    "projectedRevenueLift": "e.g. ₹35,000 - ₹60,000"
  },
  "frugalGrowthHacks": ["string", "string", "string", "string"],
  "recommendedChannels": [
    {
      "channelName": "string",
      "recommendedSpend": number,
      "projectedRoas": "string",
      "estimatedLeadsOrOrders": "string",
      "rationale": "string"
    }
  ],
  "readyToUseAdCopies": [
    {
      "headline": "string",
      "primaryText": "string",
      "callToAction": "string",
      "targetAudienceHook": "string"
    }
  ],
  "cheapGrowthHacks": ["string", "string", "string"]
}`;

    return res.json(await generateJsonResponse(ai, prompt));
  } catch (error: any) {
    console.error("Error in ad strategy:", error);
    return res.status(500).json({ error: error.message || "Failed to generate ad strategy" });
  }
}

app.post("/api/ai/ad-campaign", handleAdStrategyRequest);
app.post("/api/ai/advertising-strategy", handleAdStrategyRequest);
app.post("/api/ai/ad-strategy", handleAdStrategyRequest);

app.post("/api/ai/generate-sop", async (req, res) => {
  try {
    const { title, department, objective, keySteps } = req.body;
    const ai = getRequiredGeminiClient(res);
    if (!ai) {
      return;
    }

    const prompt = `You are a master of business operations, Six Sigma, and standard operating procedures (SOPs).
Create a professional, bulletproof Standard Operating Procedure (SOP) document for a growing business.

Topic: ${title}
Department: ${department || "Operations"}
Objective: ${objective || "Ensure standard execution and quality"}
Notes/Key elements: ${keySteps || "Standard retail and operations workflow"}

Return strictly valid JSON:
{
  "sopCode": "SOP-${department?.slice(0, 3)?.toUpperCase() || "OPS"}-${Math.floor(100 + Math.random() * 900)}",
  "title": "${title}",
  "department": "${department}",
  "effectiveDate": "${new Date().toISOString().split("T")[0]}",
  "version": "1.0",
  "purpose": "Clear explanation of the goal",
  "scope": "Who and what this applies to",
  "responsibilities": [
    { "role": "string", "responsibility": "string" }
  ],
  "stepByStepProcedures": [
    {
      "stepNumber": 1,
      "action": "string title",
      "details": "detailed instructions",
      "qualityCheck": "string verification criteria"
    }
  ],
  "checklist": ["string", "string", "string"],
  "commonMistakesToAvoid": ["string", "string"]
}`;

    return res.json(await generateJsonResponse(ai, prompt));
  } catch (error: any) {
    console.error("Error in generate-sop:", error);
    return res.status(500).json({ error: error.message || "Failed to create SOP" });
  }
});

async function handlePartnerMatchmaking(req: express.Request, res: express.Response) {
  try {
    const ai = getRequiredGeminiClient(res);
    if (!ai) {
      return;
    }

    const { businessProfile, availablePartners } = req.body || {};
    await persistBusinessKnowledge(
      ai,
      {
        profile: toPlainObject(businessProfile),
      },
      false
    );

    const prompt = `You are a B2B ecosystem growth advisor for small businesses.
Match this business with the most relevant partners from the available marketplace.

Business Profile:
${JSON.stringify(businessProfile || {}, null, 2)}

Available Partners:
${JSON.stringify(availablePartners || [], null, 2)}

Return strictly valid JSON in this structure:
{
  "rationale": "2-3 sentences",
  "topMatches": [
    {
      "partnerName": "string",
      "matchScore": number,
      "synergyReason": "string",
      "estimatedCostOrRevenueBenefit": "string"
    }
  ]
}`;

    return res.json(await generateJsonResponse(ai, prompt));
  } catch (error: any) {
    console.error("Error in matchmake:", error);
    return res.status(500).json({ error: error.message || "Failed to find partner matches" });
  }
}

app.post("/api/ai/matchmake", handlePartnerMatchmaking);
app.post("/api/ai/partner-matchmaking", handlePartnerMatchmaking);

app.post("/api/ai/business-chat", async (req, res) => {
  try {
    const { message, contextData, chatHistory } = req.body || {};
    const ai = getRequiredGeminiClient(res);
    if (!ai) {
      return;
    }

    const ownerVerified = isOwnerRequest(req);
    const rawContextObject = toPlainObject(contextData);
    const safeContextObject = ownerVerified
      ? rawContextObject
      : {
          profile: rawContextObject.profile,
          products: rawContextObject.products,
          suppliers: rawContextObject.suppliers,
          customers: Array.isArray(rawContextObject.customers)
            ? rawContextObject.customers.map((customer) => {
                const entry = toPlainObject(customer);
                return {
                  id: entry.id,
                  name: entry.name,
                  customerTier: entry.customerTier,
                  address: entry.address,
                };
              })
            : [],
        };
    const { businessId } = buildKnowledgeDocumentsFromContext(safeContextObject, ownerVerified);
    await persistBusinessKnowledge(ai, safeContextObject, ownerVerified);

    const retrievedDocuments = await retrieveRelevantKnowledge(
      ai,
      businessId,
      typeof message === "string" ? message : "",
      ownerVerified,
      6
    );

    const systemPrompt = `You are Shop Twin AI, an intelligent, trusted business advisor and co-pilot embedded inside the user's business operating system.
Use the retrieved business snippets below as the highest-priority factual context for your answer.
Only use financial details when owner access is verified.

Owner access verified: ${ownerVerified ? "yes" : "no"}

Retrieved business knowledge:
${retrievedDocuments.map((document) => `### ${document.title}\n${document.text}`).join("\n\n")}

Live request context:
${JSON.stringify(safeContextObject, null, 2)}

Conversation history:
${JSON.stringify(Array.isArray(chatHistory) ? chatHistory.slice(-8) : [], null, 2)}

Respond with concise, practical advice. When citing business facts, rely on the retrieved knowledge first.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: `${systemPrompt}\n\nUser question:\n${String(message || "")}`,
    });

    return res.json({
      reply: response.text,
      ownerVerified,
      storage: {
        encryptedAtRest: true,
        ragEnabled: true,
      },
      retrievedSources: retrievedDocuments.map((document) => document.title),
    });
  } catch (error: any) {
    console.error("Error in business-chat:", error);
    return res.status(500).json({ error: error.message || "Failed to process chat message" });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  if (process.env.NODE_ENV !== "production") {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Shop Twin AI server running on http://0.0.0.0:${PORT}`);
    });
  }
}

startServer();

import { onRequest } from "firebase-functions/v2/https";
export const api = onRequest(
  {
    cors: true,
    secrets: ["GEMINI_API_KEY", "OWNER_ACCESS_CODE", "OWNER_SESSION_SECRET", "DATA_ENCRYPTION_KEY"],
  },
  app
);
