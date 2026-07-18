'use client';

import React from 'react';
import { useSimulator } from '@/lib/store';
import { Sidebar } from '@/components/sidebar/Sidebar';
import { Header } from '@/components/sidebar/Header';
import { DashboardView } from '@/components/dashboard/DashboardView';
import { StadiumMapView } from '@/components/map/StadiumMapView';
import { RoutesView } from '@/components/routes/RoutesView';
import { AIAssistantView } from '@/components/assistant/AIAssistantView';
import { AnalyticsView } from '@/components/analytics/AnalyticsView';
import { StaffView } from '@/components/staff/StaffView';
import { SettingsView } from '@/components/settings/SettingsView';

export default function Home() {
  const { activeTab } = useSimulator();

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView />;
      case 'map':
        return <StadiumMapView />;
      case 'routes':
        return <RoutesView />;
      case 'assistant':
        return <AIAssistantView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'staff':
        return <StaffView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="flex h-screen w-full bg-slate-950 text-slate-100 overflow-hidden">
      {/* 1. Left Fixed Sidebar (Desktop only) */}
      <Sidebar />

      {/* 2. Main Content viewport */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Header / Sim controls / Mobile Hamburger */}
        <Header />

        {/* Dynamic content scroll frame */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-10 select-none max-w-[1600px] w-full mx-auto print:p-0 print:overflow-visible">
          {renderActiveView()}
        </main>
      </div>
    </div>
  );
}
