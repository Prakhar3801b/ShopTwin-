import React, { useState } from "react";
import { useBusiness } from "../context/BusinessContext";
import { AdCampaign } from "../types";
import {
  Megaphone,
  Sparkles,
  TrendingUp,
  Target,
  DollarSign,
  Copy,
  CheckCircle2,
  RefreshCw,
  Plus,
  Zap,
  Tag,
  Layers,
  ArrowUpRight,
  HelpCircle,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import confetti from "canvas-confetti";

export const AdvertisingAdvisoryView: React.FC = () => {
  const {
    adCampaigns,
    addAdCampaign,
    deleteAdCampaign,
    products,
    profile,
    formatCurrency,
  } = useBusiness();

  // Campaign Generator Controls
  const [budget, setBudget] = useState<number>(10000);
  const [goal, setGoal] = useState<string>("Max Direct Orders & Revenue");
  const [targetAudience, setTargetAudience] = useState<string>("Local metro shoppers & organic food lovers");
  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id || "all");
  const [locationScope, setLocationScope] = useState<string>("Local 15km City Radius");

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [aiAdStrategy, setAiAdStrategy] = useState<any | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  // Manual Add Campaign Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newCampaign, setNewCampaign] = useState<{
    name: string;
    platform: AdCampaign["platform"];
    budget: number;
    spend: number;
    status: AdCampaign["status"];
    impressions: number;
    clicks: number;
    conversions: number;
    roas: number;
  }>({
    name: "Summer Promo - Local Meta",
    platform: "Meta (Instagram/Facebook)",
    budget: 5000,
    spend: 2100,
    status: "Active",
    impressions: 14500,
    clicks: 620,
    conversions: 38,
    roas: 3.4,
  });

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  const handleGenerateAiStrategy = async () => {
    setIsGenerating(true);
    try {
      const response = await fetch("/api/ai/advertising-strategy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName: profile.name,
          category: profile.category,
          budget,
          goal,
          targetAudience,
          featuredProduct: selectedProduct ? selectedProduct.name : "Top Best-Sellers",
          locationScope,
        }),
      });

      const data = await response.json();
      setAiAdStrategy(data);
      confetti({ particleCount: 40, spread: 70 });
    } catch (err) {
      console.error("Ad strategy generation failed", err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyText = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleSaveCampaignFromAI = (rec: any) => {
    addAdCampaign({
      name: rec.channelName + " - " + (selectedProduct?.name || "All Products"),
      platform: rec.channelName.includes("Google")
        ? "Google Ads"
        : rec.channelName.includes("WhatsApp")
        ? "WhatsApp Direct"
        : "Meta (Instagram/Facebook)",
      budget: rec.recommendedSpend,
      spend: 0,
      status: "Active",
      impressions: 0,
      clicks: 0,
      conversions: 0,
      roas: 0,
      targetAudience,
      creativeHeadline: aiAdStrategy?.readyToUseAdCopies?.[0]?.headline || "Special Promotion Today",
      creativeBody: aiAdStrategy?.readyToUseAdCopies?.[0]?.primaryText || "",
      startDate: new Date().toISOString().split("T")[0],
    });
    confetti({ particleCount: 25, spread: 50 });
  };

  const handleCreateManualCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    addAdCampaign({
      ...newCampaign,
      startDate: new Date().toISOString().split("T")[0],
    });
    setIsCreateModalOpen(false);
    confetti({ particleCount: 25, spread: 50 });
  };

  return (
    <div id="view-advertising-advisory" className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-900">High-ROI & Low-Cost Advertising Advisor</h2>
            <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-rose-100 text-rose-700 uppercase tracking-wider">
              BUDGET OPTIMIZER
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Discover cheap, high-converting ad avenues (WhatsApp funnels, Hyperlocal Meta Reels, Local SEO, Micro-Influencers) tailored to your exact budget.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Track Campaign</span>
          </button>
        </div>
      </div>

      {/* AI Strategy Generator Input Panel */}
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 text-xs font-bold text-slate-900 uppercase tracking-wider">
          <Sparkles className="h-4 w-4 text-rose-600" />
          <span>Configure AI Campaign Strategist</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {/* Budget Slider */}
          <div>
            <div className="flex justify-between items-center font-medium text-slate-700 mb-1">
              <span>Total Ad Budget</span>
              <span className="font-black text-[#4F46E5] text-sm">{formatCurrency(budget)}</span>
            </div>
            <input
              type="range"
              min="1000"
              max="100000"
              step="1000"
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-[#4F46E5]"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>₹1k (Micro-test)</span>
              <span>₹50k</span>
              <span>₹100k (Full scale)</span>
            </div>
          </div>

          {/* Goal Select */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Primary Campaign Goal</label>
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white font-medium"
            >
              <option value="Max Direct Orders & Revenue">Max Direct Orders & Revenue</option>
              <option value="Local Store Footfall & Walk-ins">Local Store Footfall & Walk-ins</option>
              <option value="B2B Wholesale Inquiries & Leads">B2B Wholesale Inquiries & Leads</option>
              <option value="Clear Slow-Moving Dead Stock">Clear Slow-Moving Dead Stock</option>
              <option value="Brand Awareness in Local Area">Brand Awareness in Local Area</option>
            </select>
          </div>

          {/* Featured Product */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Product to Promote</label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white font-medium"
            >
              <option value="all">Entire Best-Seller Catalog</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({formatCurrency(p.sellingPrice)})
                </option>
              ))}
            </select>
          </div>

          {/* Location Scope */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Geographic Targeting</label>
            <select
              value={locationScope}
              onChange={(e) => setLocationScope(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white font-medium"
            >
              <option value="Local 15km City Radius">Local 15km City Radius</option>
              <option value="Statewide & Tier-1 Cities">Statewide & Tier-1 Cities</option>
              <option value="Pan-India Metro Focus">Pan-India Metro Focus</option>
            </select>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            id="btn-generate-ad-strategy"
            onClick={handleGenerateAiStrategy}
            disabled={isGenerating}
            className="inline-flex items-center space-x-2 px-5 py-2.5 text-xs font-bold text-white bg-[#4F46E5] hover:bg-indigo-700 rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            {isGenerating ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 text-amber-300 animate-pulse" />
            )}
            <span>{isGenerating ? "Analyzing Cost-Effective Channels..." : "GENERATE LOW-COST AD STRATEGY & COPY"}</span>
          </button>
        </div>
      </div>

      {/* AI Strategy Result (if generated) */}
      {aiAdStrategy && (
        <div className="bg-gradient-to-br from-rose-50/70 via-white to-indigo-50/40 p-5 rounded-2xl border border-rose-200 shadow-xs space-y-5 animate-in fade-in duration-300">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sparkles className="h-5 w-5 text-rose-600" />
              <h3 className="text-base font-bold text-slate-900">Custom Ad Budget Allocation & Creative Strategy</h3>
            </div>
            <button onClick={() => setAiAdStrategy(null)} className="text-xs text-slate-400 hover:text-slate-600">
              Dismiss
            </button>
          </div>

          <div className="p-3 bg-white rounded-xl border border-rose-100 text-xs text-slate-700">
            <strong>Strategy Summary:</strong> {aiAdStrategy.overviewStrategy}
          </div>

          {/* Recommended Channels */}
          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide mb-2 flex items-center space-x-1.5">
              <Target className="h-3.5 w-3.5 text-rose-600" />
              <span>Recommended Cheap & High-Impact Ad Channels:</span>
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {aiAdStrategy.recommendedChannels?.map((ch: any, idx: number) => (
                <div key={idx} className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-2 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900">{ch.channelName}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        {ch.projectedRoas}
                      </span>
                    </div>

                    <div className="text-sm font-extrabold text-indigo-700 mt-1">
                      {formatCurrency(ch.recommendedSpend)}
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">{ch.rationale}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">Est. Leads/Orders: {ch.estimatedLeadsOrOrders}</span>
                    <button
                      onClick={() => handleSaveCampaignFromAI(ch)}
                      className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                    >
                      + Save as Campaign
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Ready-to-Use Ad Copy */}
          {aiAdStrategy.readyToUseAdCopies && (
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide mb-2 flex items-center space-x-1.5">
                <Copy className="h-3.5 w-3.5 text-indigo-600" />
                <span>Ready-to-Use High-Converting Ad Copy:</span>
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {aiAdStrategy.readyToUseAdCopies.map((copy: any, idx: number) => (
                  <div key={idx} className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 line-clamp-1">{copy.headline}</span>
                      <button
                        onClick={() => handleCopyText(`${copy.headline}\n\n${copy.primaryText}\n\nCTA: ${copy.callToAction}`, idx)}
                        className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center space-x-1"
                      >
                        {copiedIndex === idx ? (
                          <>
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            <span className="text-emerald-700">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy Ad</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p className="text-slate-600 text-[11px] whitespace-pre-line bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                      {copy.primaryText}
                    </p>

                    <div className="flex items-center justify-between text-[11px] text-indigo-700 font-semibold pt-1">
                      <span>CTA: {copy.callToAction}</span>
                      <span className="text-slate-500 font-normal text-[10px]">Audience: {copy.targetAudienceHook}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Cheap Growth Hacks */}
          {aiAdStrategy.cheapGrowthHacks && (
            <div className="p-4 bg-white rounded-xl border border-indigo-100 space-y-1.5 text-xs">
              <span className="font-bold text-slate-900 flex items-center space-x-1.5">
                <Zap className="h-4 w-4 text-amber-500" />
                <span>Zero-Cost & Low-Cost Organic Growth Hacks:</span>
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-600">
                {aiAdStrategy.cheapGrowthHacks.map((hack: string, idx: number) => (
                  <div key={idx} className="flex items-start space-x-1.5">
                    <span className="text-emerald-500 font-bold">•</span>
                    <span>{hack}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Active Campaigns Tracker */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Megaphone className="h-4 w-4 text-slate-700" />
            <h3 className="text-sm font-bold text-slate-900">Active & Past Ad Campaigns</h3>
          </div>
          <span className="text-xs text-slate-500">{adCampaigns.length} campaigns logged</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Campaign Name & Channel</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Budget / Spend</th>
                <th className="py-3 px-3">Impressions</th>
                <th className="py-3 px-3">Clicks & CTR</th>
                <th className="py-3 px-3">Conversions</th>
                <th className="py-3 px-3">ROAS</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {adCampaigns.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No active campaigns yet. Click "Generate Low-Cost Ad Strategy" or track one manually.
                  </td>
                </tr>
              ) : (
                adCampaigns.map((c) => {
                  const ctr = c.impressions > 0 ? ((c.clicks / c.impressions) * 100).toFixed(1) : "0";
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{c.name}</div>
                        <div className="text-[10px] text-slate-400">{c.platform}</div>
                      </td>

                      <td className="py-3.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            c.status === "Active"
                              ? "bg-emerald-100 text-emerald-800"
                              : c.status === "Paused"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="font-medium text-slate-900">{formatCurrency(c.spend)}</div>
                        <div className="text-[10px] text-slate-400">Budget: {formatCurrency(c.budget)}</div>
                      </td>

                      <td className="py-3.5 px-3 text-slate-600 font-medium">
                        {c.impressions.toLocaleString()}
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="font-medium text-slate-800">{c.clicks.toLocaleString()}</span>
                        <div className="text-[10px] text-slate-400">{ctr}% CTR</div>
                      </td>

                      <td className="py-3.5 px-3 font-semibold text-slate-900">
                        {c.conversions} orders
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="font-bold text-emerald-700">{c.roas}x</span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => deleteAdCampaign(c.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Track Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Track New Ad Campaign</h3>
              <button onClick={() => setIsCreateModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateManualCampaign} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Campaign Title</label>
                <input
                  type="text"
                  required
                  value={newCampaign.name}
                  onChange={(e) => setNewCampaign({ ...newCampaign, name: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Channel / Platform</label>
                  <select
                    value={newCampaign.platform}
                    onChange={(e) => setNewCampaign({ ...newCampaign, platform: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Meta (Instagram/Facebook)">Meta (Instagram/Facebook)</option>
                    <option value="Google Ads">Google Ads</option>
                    <option value="WhatsApp Direct">WhatsApp Direct</option>
                    <option value="Local Print/Flyers">Local Print/Flyers</option>
                    <option value="Influencer Collab">Influencer Collab</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={newCampaign.status}
                    onChange={(e) => setNewCampaign({ ...newCampaign, status: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Paused">Paused</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Budget ({profile.currencySymbol})</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={newCampaign.budget}
                    onChange={(e) => setNewCampaign({ ...newCampaign, budget: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Spend ({profile.currencySymbol})</label>
                  <input
                    type="number"
                    min="0"
                    value={newCampaign.spend}
                    onChange={(e) => setNewCampaign({ ...newCampaign, spend: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Impressions</label>
                  <input
                    type="number"
                    value={newCampaign.impressions}
                    onChange={(e) => setNewCampaign({ ...newCampaign, impressions: Number(e.target.value) })}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Clicks</label>
                  <input
                    type="number"
                    value={newCampaign.clicks}
                    onChange={(e) => setNewCampaign({ ...newCampaign, clicks: Number(e.target.value) })}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">ROAS</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newCampaign.roas}
                    onChange={(e) => setNewCampaign({ ...newCampaign, roas: Number(e.target.value) })}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-lg font-bold"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                >
                  Save Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
