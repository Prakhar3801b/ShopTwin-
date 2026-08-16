import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Initialize Gemini Client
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

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// 1. AI Inventory Forecasting
app.post("/api/ai/forecast-inventory", async (req, res) => {
  try {
    const { inventoryData, businessContext } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.status(500).json({
        error: "GEMINI_API_KEY is not configured.",
      });
    }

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

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const text = response.text || "{}";
    const parsed = JSON.parse(text);
    return res.json(parsed);
  } catch (error: any) {
    console.error("Error in forecast-inventory:", error);
    return res.status(500).json({ error: error.message || "Failed to generate inventory forecast" });
  }
});

// 2. AI Product Performance & Dead-Stock Liquidation Matrix
app.post("/api/ai/product-insights", async (req, res) => {
  try {
    const { products, salesHistory } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not configured." });
    }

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

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    return res.json(parsed);
  } catch (error: any) {
    console.error("Error in product-insights:", error);
    return res.status(500).json({ error: error.message || "Failed to analyze product insights" });
  }
});

// 3. AI "What If?" Scenario Decision Simulator
app.post("/api/ai/simulate-decision", async (req, res) => {
  try {
    const { currentMetrics, simulationParameters } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not configured." });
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

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    return res.json(parsed);
  } catch (error: any) {
    console.error("Error in simulate-decision:", error);
    return res.status(500).json({ error: error.message || "Failed to simulate decision" });
  }
});

// 4. AI Tax & GST Advisory & Invoice Assistant
app.post("/api/ai/tax-advisory", async (req, res) => {
  try {
    const { invoices, expenses, businessType, state } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not configured." });
    }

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

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    return res.json(parsed);
  } catch (error: any) {
    console.error("Error in tax-advisory:", error);
    return res.status(500).json({ error: error.message || "Failed to analyze tax data" });
  }
});

// 5. AI Smart Advertising & Cheap High-ROI Ads Engine
app.post("/api/ai/ad-campaign", async (req, res) => {
  try {
    const { productOrService, monthlyBudget, targetAudience, businessLocation, adObjective } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not configured." });
    }

    const prompt = `You are a hyper-frugal, high-ROI performance marketing expert for small businesses.
Goal: Provide cheap, ultra-cost-effective, and highly relevant advertising strategies, channels, ad copies, and campaign plans for a small business.

Details:
- Product/Service: ${productOrService || "General Store / D2C Products"}
- Monthly Ad Budget: ${monthlyBudget || 5000} (Currency units)
- Target Audience: ${targetAudience || "Local residents, homeowners, young professionals"}
- Location/Reach: ${businessLocation || "5km radius hyperlocal"}
- Objective: ${adObjective || "Store visits & WhatsApp Inquiries"}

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
    },
    {
      "channel": "Meta (Instagram/FB) Micro-Targeted Local Ads",
      "allocatedBudget": number,
      "percentage": number,
      "costEfficiency": "High (₹15 - ₹35 CPM)",
      "whyItWorks": "Pin-code radius targeting with WhatsApp click-to-chat",
      "tacticalSteps": ["string", "string"]
    },
    {
      "channel": "Google Business Profile & Local Search SEO",
      "allocatedBudget": number,
      "percentage": number,
      "costEfficiency": "Free to Very Low (Organic Local SEO)",
      "whyItWorks": "Captures high-intent nearby searchers",
      "tacticalSteps": ["string", "string"]
    },
    {
      "channel": "Hyper-local Guerrilla & Barter (Flyers/Cross-promo)",
      "allocatedBudget": number,
      "percentage": number,
      "costEfficiency": "Very High ROI",
      "whyItWorks": "Community partner co-branding with zero ad fee",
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
    },
    {
      "platform": "WhatsApp Message Template",
      "headline": "string",
      "primaryText": "string",
      "callToAction": "string",
      "visualIdea": "string"
    },
    {
      "platform": "Google Local Ad / Search snippet",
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
  "frugalGrowthHacks": ["string", "string", "string", "string"]
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    return res.json(parsed);
  } catch (error: any) {
    console.error("Error in ad-campaign:", error);
    return res.status(500).json({ error: error.message || "Failed to generate ad strategy" });
  }
});

// 6. AI SOP & Process Playbook Generator
app.post("/api/ai/generate-sop", async (req, res) => {
  try {
    const { title, department, objective, keySteps } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not configured." });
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

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    return res.json(parsed);
  } catch (error: any) {
    console.error("Error in generate-sop:", error);
    return res.status(500).json({ error: error.message || "Failed to create SOP" });
  }
});

// 7. AI Business Copilot Chat
app.post("/api/ai/business-chat", async (req, res) => {
  try {
    const { message, contextData, chatHistory } = req.body;
    const ai = getGeminiClient();

    if (!ai) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not configured." });
    }

    const systemPrompt = `You are Shop Twin AI, an intelligent, trusted business advisor and co-pilot embedded inside the user's business operating system.
You have real-time access to the user's business context:
- Products, Inventory levels, and Stock values
- Invoices, Revenue, Pending Collections (Udhar/Khata)
- Top selling products & slow moving stock
- Suppliers & Customers

Business Context:
${JSON.stringify(contextData || {}, null, 2)}

Provide concise, highly actionable, friendly, and practical business advice, numbers analysis, calculation assistance, tax guidance, or strategic suggestions. Use bullet points and bold highlights for readability.`;

    const chat = ai.chats.create({
      model: "gemini-3.7-flash",
      config: {
        systemInstruction: systemPrompt,
      },
    });

    // Send the user message
    const response = await chat.sendMessage({ message: message });
    return res.json({ reply: response.text });
  } catch (error: any) {
    console.error("Error in business-chat:", error);
    return res.status(500).json({ error: error.message || "Failed to process chat message" });
  }
});

// Vite middleware & Static Serving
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
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Shop Twin AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
