'use client';

import React, { useState } from 'react';
import { useSimulator } from '@/lib/store';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Menu, 
  X,
  MessageSquare,
  Map as MapIcon,
  Sliders,
  LayoutDashboard,
  Route as RouteIcon,
  Users,
  BarChart3,
  Flame,
  Globe
} from 'lucide-react';
import { Button } from '../ui/button';

export const Header: React.FC = () => {
  const { 
    isSimulating, 
    toggleSimulation, 
    resetSimulation, 
    event, 
    activeTab, 
    setActiveTab, 
    alerts 
  } = useSimulator();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const activeAlerts = alerts.filter(a => !a.resolved);

  const mobileTabs = [
    { id: 'dashboard', label: 'Status', icon: LayoutDashboard },
    { id: 'map', label: 'Map', icon: MapIcon },
    { id: 'routes', label: 'Route', icon: RouteIcon },
    { id: 'staff', label: 'Staff', icon: Users },
    { id: 'analytics', label: 'Metrics', icon: BarChart3 },
  ];

  return (
    <>
      {/* Top Header - Desktop & Mobile */}
      <header className="h-16 border-b border-white/[0.06] bg-slate-950/40 backdrop-blur-md flex items-center justify-between px-4 lg:px-8 w-full z-40 sticky top-0">
        {/* Left Side: Mobile Menu Button and Event Summary */}
        <div className="flex items-center space-x-3">
          <button 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden h-9 w-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
          
          <div className="flex items-center space-x-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold text-slate-200 truncate">{event.name}</p>
              <p className="text-[10px] text-slate-400 font-mono">
                {event.stage} — {Math.floor(event.timeRemaining)}m remaining (Density factor: {event.crowdFactor}x)
              </p>
            </div>
            <div className="sm:hidden text-xs font-mono font-bold text-emerald-400">
              {event.stage} ({Math.floor(event.timeRemaining)}m)
            </div>
          </div>
        </div>

        {/* Right Side: Simulation Control Panel */}
        <div className="flex items-center space-x-2">
          {/* Active Alert Capsule */}
          {activeAlerts.length > 0 && (
            <div 
              onClick={() => setActiveTab('dashboard')}
              className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-mono font-bold cursor-pointer hover:bg-red-500/20 transition-all duration-200"
            >
              <Flame className="h-3.5 w-3.5 animate-pulse" />
              <span>{activeAlerts.length} RISKS</span>
            </div>
          )}

          {/* Quick AI Trigger */}
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setActiveTab('assistant')}
            className={`hidden md:flex items-center space-x-1 text-xs font-mono ${activeTab === 'assistant' ? 'border-cyan-400/50 bg-cyan-500/10 text-cyan-400' : ''}`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>AI CO-PILOT</span>
          </Button>

          <div className="h-5 w-[1px] bg-white/10 hidden md:block" />

          {/* Play / Pause Telemetry Simulation */}
          <Button 
            variant="outline" 
            size="sm" 
            onClick={toggleSimulation}
            className="flex items-center space-x-1.5 text-xs font-mono text-slate-300"
            title={isSimulating ? "Pause Live Stadium Telemetry Simulation" : "Start Live Stadium Telemetry Simulation"}
          >
            {isSimulating ? (
              <>
                <Pause className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
                <span className="hidden sm:inline">PAUSE TELEMETRY</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-emerald-400 fill-emerald-400" />
                <span className="hidden sm:inline">LIVE TELEMETRY</span>
              </>
            )}
          </Button>

          {/* Reset State Button */}
          <Button 
            variant="outline" 
            size="icon" 
            onClick={resetSimulation}
            className="h-8 w-8 text-slate-400 hover:text-red-400"
            title="Reset Simulation State & Logs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </header>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          {/* Backdrop */}
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          
          {/* Menu Drawer */}
          <div className="relative w-72 bg-slate-900 border-r border-white/10 h-full flex flex-col p-6 z-10 text-slate-100">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center space-x-2">
                <Globe className="h-5 w-5 text-emerald-400" />
                <span className="font-bold text-white font-mono">ECO-FLOW AI</span>
              </div>
              <button 
                onClick={() => setMobileMenuOpen(false)} 
                className="h-8 w-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2 flex-1">
              {[
                { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                { id: 'map', label: 'Live Stadium Map', icon: MapIcon },
                { id: 'routes', label: 'Cleaning Routes', icon: RouteIcon },
                { id: 'assistant', label: 'AI Assistant', icon: MessageSquare },
                { id: 'analytics', label: 'Analytics & Carbon', icon: BarChart3 },
                { id: 'staff', label: 'Staff Management', icon: Users },
                { id: 'settings', label: 'Admin Settings', icon: Sliders },
              ].map(item => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                      isActive 
                        ? 'bg-emerald-500/10 border-l-4 border-emerald-400 text-white' 
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="border-t border-white/10 pt-4 text-xs font-mono text-slate-500">
              <p>ECO-FLOW AI STADIUM CTRL v1.0.0</p>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Tab Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 lg:hidden h-16 bg-slate-900/90 backdrop-blur-lg border-t border-white/10 flex items-center justify-around px-2 text-slate-200">
        {mobileTabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center flex-1 h-full py-1 transition-all ${
                isActive ? 'text-emerald-400' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="h-5 w-5 mb-1" />
              <span className="text-[10px] font-mono leading-none">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
