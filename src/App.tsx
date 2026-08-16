import React, { useState } from "react";
import { BusinessProvider, useBusiness } from "./context/BusinessContext";
import { Header } from "./components/Header";
import { Sidebar } from "./components/Sidebar";
import { SimpleOverviewView } from "./components/SimpleOverviewView";
import { InventoryView } from "./components/InventoryView";
import { ProductAnalyticsView } from "./components/ProductAnalyticsView";
import { FinanceGstView } from "./components/FinanceGstView";
import { WhatIfSimulatorView } from "./components/WhatIfSimulatorView";
import { KnowledgeBaseView } from "./components/KnowledgeBaseView";
import { NetworkHubView } from "./components/NetworkHubView";
import { AdvertisingAdvisoryView } from "./components/AdvertisingAdvisoryView";
import { AiCopilotDrawer } from "./components/AiCopilotDrawer";

export default function App() {
  const { activeTab, setActiveTab, isAiDrawerOpen, setIsAiDrawerOpen } = useBusiness();

  return (
    <div id="bizsphere-app" className="min-h-screen bg-[#F3F4F6] flex flex-col font-sans text-slate-800 selection:bg-[#4F46E5] selection:text-white">
      {/* Persistent Top Header */}
      <Header />

      <div className="flex-1 flex flex-col md:flex-row max-w-7xl w-full mx-auto p-4 md:p-6 gap-6">
        {/* Main Module Navigation Sidebar */}
        <aside className="w-full md:w-64 shrink-0">
          <Sidebar />
        </aside>

        {/* Active Module Viewport */}
        <main className="flex-1 min-w-0">
          {activeTab === "overview" && <SimpleOverviewView />}
          {activeTab === "inventory" && <InventoryView />}
          {activeTab === "analytics" && <ProductAnalyticsView />}
          {activeTab === "finance" && <FinanceGstView />}
          {activeTab === "whatif" && <WhatIfSimulatorView />}
          {activeTab === "knowledge" && <KnowledgeBaseView />}
          {activeTab === "network" && <NetworkHubView />}
          {activeTab === "advertising" && <AdvertisingAdvisoryView />}
        </main>
      </div>

      {/* Global AI Business Copilot Drawer */}
      <AiCopilotDrawer
        isOpen={isAiDrawerOpen}
        onClose={() => setIsAiDrawerOpen(false)}
      />
    </div>
  );
}
