import React, { useState } from "react";
import { useBusiness } from "../context/BusinessContext";
import { apiFetch } from "../utils/api";
import { NetworkPartner } from "../types";
import {
  Globe,
  Sparkles,
  Users,
  Building2,
  Briefcase,
  CheckCircle,
  MessageSquare,
  Search,
  Filter,
  Plus,
  Send,
  X,
  ExternalLink,
  MapPin,
  Star,
  Zap,
} from "lucide-react";
import confetti from "canvas-confetti";

export const NetworkHubView: React.FC = () => {
  const { networkPartners, addNetworkPartner, profile, formatCurrency } = useBusiness();
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [isMatchmaking, setIsMatchmaking] = useState(false);
  const [aiMatches, setAiMatches] = useState<any | null>(null);

  // Inquiry / Connect Modal
  const [inquirePartner, setInquirePartner] = useState<NetworkPartner | null>(null);
  const [inquiryMessage, setInquiryMessage] = useState("");
  const [inquirySent, setInquirySent] = useState(false);

  // Post Listing Modal
  const [isPostListingOpen, setIsPostListingOpen] = useState(false);
  const [newListing, setNewListing] = useState<{
    name: string;
    type: NetworkPartner["type"];
    category: string;
    description: string;
    offerings: string;
    location: string;
    contactEmail: string;
  }>({
    name: profile.name,
    type: "Distributor / Channel Partner",
    category: profile.category,
    description: "Looking for wholesale retail distribution partnerships and supplier connections.",
    offerings: "Fast delivery, local reach, credit terms",
    location: profile.address,
    contactEmail: "biz@" + profile.name.toLowerCase().replace(/\s+/g, "") + ".com",
  });

  const categories = [
    "All",
    "Raw Material Supplier",
    "Packaging & Logistics",
    "Tax & CA Expert",
    "Digital Marketing Agency",
    "B2B Wholesale Buyer",
    "Distributor / Channel Partner",
  ];

  const handleRunAiMatchmaking = async () => {
    setIsMatchmaking(true);
    try {
      const response = await apiFetch("/api/ai/partner-matchmaking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessProfile: profile,
          availablePartners: networkPartners,
        }),
      });

      const data = await response.json();
      setAiMatches(data);
      confetti({ particleCount: 35, spread: 60 });
    } catch (err) {
      console.error("Matchmaking failed", err);
    } finally {
      setIsMatchmaking(false);
    }
  };

  const handleSendInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    setInquirySent(true);
    confetti({ particleCount: 25, spread: 50 });
    setTimeout(() => {
      setInquirySent(false);
      setInquirePartner(null);
      setInquiryMessage("");
    }, 1800);
  };

  const handleCreateListing = (e: React.FormEvent) => {
    e.preventDefault();
    addNetworkPartner({
      name: newListing.name,
      type: newListing.type,
      category: newListing.category,
      description: newListing.description,
      offerings: newListing.offerings.split(",").map((s) => s.trim()),
      location: newListing.location,
      rating: 5.0,
      isVerified: true,
      contactEmail: newListing.contactEmail,
    });
    setIsPostListingOpen(false);
    confetti({ particleCount: 30, spread: 55 });
  };

  const filteredPartners = networkPartners.filter((p) => {
    const matchesCategory = selectedCategory === "All" || p.type === selectedCategory;
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div id="view-network-hub" className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-900">B2B Network & Marketplace Ecosystem</h2>
            <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-700 uppercase tracking-wider">
              VERIFIED PARTNERS
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Connect with verified suppliers, logistics providers, accredited tax CAs, growth agencies, and wholesale buyers.
          </p>
        </div>

        <div className="flex items-center space-x-2 flex-wrap">
          <button
            onClick={handleRunAiMatchmaking}
            disabled={isMatchmaking}
            className="inline-flex items-center space-x-1.5 px-5 py-2.5 text-xs font-bold text-white bg-[#4F46E5] hover:bg-indigo-700 rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4 text-amber-300 animate-pulse" />
            <span>{isMatchmaking ? "Finding Best Matches..." : "AI PARTNER MATCHMAKER"}</span>
          </button>

          <button
            onClick={() => setIsPostListingOpen(true)}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Post Business Listing</span>
          </button>
        </div>
      </div>

      {/* AI Matches Section (if loaded) */}
      {aiMatches && (
        <div className="bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/40 p-5 rounded-2xl border border-emerald-200 shadow-xs space-y-4 animate-in fade-in duration-300">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sparkles className="h-5 w-5 text-emerald-600" />
              <h3 className="text-base font-bold text-slate-900">AI Curated Partner Matches for {profile.name}</h3>
            </div>
            <button onClick={() => setAiMatches(null)} className="text-xs text-slate-400 hover:text-slate-600">
              Dismiss
            </button>
          </div>

          <p className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-emerald-100">
            <strong>Strategic Rationale:</strong> {aiMatches.rationale}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {aiMatches.topMatches?.map((match: any, idx: number) => (
              <div key={idx} className="p-3.5 bg-white rounded-xl border border-emerald-200 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-900">{match.partnerName}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    {match.matchScore}% Match
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">{match.synergyReason}</p>
                <div className="text-[10px] text-indigo-700 font-semibold pt-1 border-t border-slate-100">
                  Opportunity: {match.estimatedCostOrRevenueBenefit}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-xs">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg font-semibold shrink-0 transition cursor-pointer ${
                selectedCategory === cat
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search partners, services..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Partners Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredPartners.map((p) => (
          <div
            key={p.id}
            className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-3 hover:border-emerald-300 transition"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                  {p.type}
                </span>
                <div className="flex items-center space-x-1 text-amber-500 text-xs font-bold">
                  <Star className="h-3.5 w-3.5 fill-amber-400" />
                  <span>{p.rating}</span>
                </div>
              </div>

              <div className="flex items-center space-x-1.5 mt-2">
                <h3 className="font-bold text-slate-900 text-sm">{p.name}</h3>
                {p.isVerified && (
                  <CheckCircle className="h-3.5 w-3.5 text-emerald-600 shrink-0" title="Verified Business" />
                )}
              </div>

              <p className="text-xs text-slate-600 mt-1 line-clamp-2">{p.description}</p>

              {/* Offerings Tags */}
              <div className="flex flex-wrap gap-1 mt-3">
                {p.offerings.map((tag, idx) => (
                  <span
                    key={idx}
                    className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-medium"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <div className="flex items-center space-x-1 text-slate-400 text-[11px]">
                <MapPin className="h-3 w-3" />
                <span className="truncate max-w-[120px]">{p.location}</span>
              </div>

              <button
                onClick={() => {
                  setInquirePartner(p);
                  setInquiryMessage(
                    `Hi ${p.name}, I run ${profile.name}. We are interested in your ${p.offerings[0] || "services"} and would like to request rates & MOQ.`
                  );
                }}
                className="px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg flex items-center space-x-1 cursor-pointer transition"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Connect / Inquire</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Inquire Modal */}
      {inquirePartner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Direct Inquire & RFP</h3>
                <p className="text-xs text-slate-500">To: {inquirePartner.name}</p>
              </div>
              <button onClick={() => setInquirePartner(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="h-5 w-5" />
              </button>
            </div>

            {inquirySent ? (
              <div className="py-8 text-center space-y-2">
                <CheckCircle className="h-10 w-10 text-emerald-600 mx-auto" />
                <h4 className="font-bold text-slate-900 text-sm">Proposal Dispatched!</h4>
                <p className="text-xs text-slate-500">
                  {inquirePartner.name} will receive your RFP at {inquirePartner.contactEmail}.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSendInquiry} className="mt-4 space-y-3 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Your Message / RFQ Requirements</label>
                  <textarea
                    rows={4}
                    required
                    value={inquiryMessage}
                    onChange={(e) => setInquiryMessage(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="p-2.5 bg-slate-50 rounded-lg text-[11px] text-slate-500 space-y-1">
                  <div>Sender: <strong>{profile.name}</strong></div>
                  <div>Direct Phone: {profile.phone}</div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setInquirePartner(null)}
                    className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs flex items-center space-x-1"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Send Inquiry</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Post Listing Modal */}
      {isPostListingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">List Your Business on B2B Hub</h3>
              <button onClick={() => setIsPostListingOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateListing} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Company / Brand Name</label>
                <input
                  type="text"
                  required
                  value={newListing.name}
                  onChange={(e) => setNewListing({ ...newListing, name: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-bold"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Partner Classification</label>
                <select
                  value={newListing.type}
                  onChange={(e) => setNewListing({ ...newListing, type: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Raw Material Supplier">Raw Material Supplier</option>
                  <option value="Packaging & Logistics">Packaging & Logistics</option>
                  <option value="Tax & CA Expert">Tax & CA Expert</option>
                  <option value="Digital Marketing Agency">Digital Marketing Agency</option>
                  <option value="B2B Wholesale Buyer">B2B Wholesale Buyer</option>
                  <option value="Distributor / Channel Partner">Distributor / Channel Partner</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  required
                  value={newListing.description}
                  onChange={(e) => setNewListing({ ...newListing, description: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Key Offerings (Comma separated)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bulk discounts, ISO certified, Same-day dispatch"
                  value={newListing.offerings}
                  onChange={(e) => setNewListing({ ...newListing, offerings: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsPostListingOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs"
                >
                  Publish Listing
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
