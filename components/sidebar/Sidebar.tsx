'use client';

import React from 'react';
import { useSimulator } from '@/lib/store';
import { 
  LayoutDashboard, 
  Map as MapIcon, 
  Route, 
  MessageSquare, 
  BarChart3, 
  Users, 
  Sliders, 
  Cpu, 
  AlertCircle,
  TrendingUp
} from 'lucide-react';

interface SidebarProps {}

export const Sidebar: React.FC<SidebarProps> = () => {
  const { activeTab, setActiveTab, alerts, ecoScore, event, aiStatus } = useSimulator();

  const activeAlertsCount = alerts.filter(a => !a.resolved).length;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'map', label: 'Live Stadium Map', icon: MapIcon },
    { id: 'routes', label: 'Cleaning Routes', icon: Route },
    { id: 'assistant', label: 'AI Assistant', icon: MessageSquare },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'staff', label: 'Staff Management', icon: Users },
    { id: 'settings', label: 'Admin Settings', icon: Sliders },
  ];

  return (
    <aside className="hidden lg:flex flex-col w-64 bg-slate-950/80 backdrop-blur-xl border-r border-white/[0.06] h-screen sticky top-0 shrink-0">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-white/[0.06]">
        <div className="flex items-center space-x-2">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-emerald-500 to-cyan-400 flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.3)]">
            <Cpu className="h-4 w-4 text-slate-950 font-bold" />
          </div>
          <div>
            <h1 className="font-bold text-white tracking-wide text-sm font-mono">ECO-SYNC <span className="text-emerald-400">OPS</span></h1>
            <p className="text-[10px] text-cyan-400 font-mono tracking-widest leading-none">FIFA STADIUM CTRL</p>
          </div>
        </div>
      </div>

      {/* Profile summary */}
      <div className="p-4 mx-3 my-4 rounded-xl border border-white/[0.04] bg-white/[0.02] flex items-center space-x-3">
        <div className="relative h-10 w-10 rounded-full overflow-hidden border border-emerald-500/30">
          {/* Default avatar image */}
          <div className="h-full w-full bg-slate-800 flex items-center justify-center text-sm font-mono text-emerald-400 font-bold">
            FC
          </div>
          <div className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 border border-slate-950" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-white truncate font-mono">F. Al-Khelaifi</p>
          <p className="text-[9px] text-slate-400 truncate">Operations Director</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 space-y-1.5 overflow-y-auto">
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer ${
                isActive 
                  ? 'bg-gradient-to-r from-emerald-500/10 to-cyan-500/5 border-l-2 border-emerald-400 text-white font-mono shadow-[inset_0_0_12px_rgba(16,185,129,0.05)]' 
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.03] border-l-2 border-transparent'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Icon className={`h-4.5 w-4.5 ${isActive ? 'text-emerald-400' : 'text-slate-400 group-hover:text-white'}`} />
                <span>{item.label}</span>
              </div>
              {item.id === 'dashboard' && activeAlertsCount > 0 && (
                <span className="flex h-5 px-1.5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white critical-glow">
                  {activeAlertsCount}
                </span>
              )}
              {item.id === 'assistant' && (
                <span className="flex h-4 px-1 items-center justify-center rounded-md bg-cyan-500/15 border border-cyan-500/30 text-[9px] font-mono text-cyan-400">
                  AI
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* AI Engine Status Widget */}
      <div className="p-4 mx-3 mb-4 rounded-xl border border-white/[0.04] bg-white/[0.01] space-y-2.5 font-mono text-[10px] select-none">
        <div className="text-[9px] text-slate-500 font-bold uppercase tracking-wider border-b border-white/[0.04] pb-1.5 flex items-center justify-between">
          <span>AI Engine Status</span>
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${aiStatus.geminiFlash.includes('Thinking') ? 'bg-emerald-400 animate-ping' : 'bg-emerald-500'}`} />
              <span className="text-slate-400">Gemini Flash</span>
            </div>
            <span className={`text-[9px] font-bold ${aiStatus.geminiFlash.includes('Thinking') ? 'text-emerald-400 animate-pulse' : 'text-slate-600'}`}>
              {aiStatus.geminiFlash.includes('Thinking') ? 'Thinking...' : 'Ready'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${aiStatus.geminiPro.includes('Generating') ? 'bg-violet-400 animate-ping' : 'bg-violet-500'}`} />
              <span className="text-slate-400">Gemini Pro</span>
            </div>
            <span className={`text-[9px] font-bold ${aiStatus.geminiPro.includes('Generating') ? 'text-violet-400 animate-pulse' : 'text-slate-600'}`}>
              {aiStatus.geminiPro.includes('Generating') ? 'Reporting...' : 'Ready'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${aiStatus.deepseek.includes('Analyzing') ? 'bg-cyan-400 animate-ping' : 'bg-cyan-500'}`} />
              <span className="text-slate-400">DeepSeek</span>
            </div>
            <span className={`text-[9px] font-bold ${aiStatus.deepseek.includes('Analyzing') ? 'text-cyan-400 animate-pulse' : 'text-slate-600'}`}>
              {aiStatus.deepseek.includes('Analyzing') ? 'Analyzing...' : 'Ready'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${aiStatus.nemotron.includes('Analyzing') ? 'bg-amber-400 animate-ping' : 'bg-amber-500'}`} />
              <span className="text-slate-400">Nemotron</span>
            </div>
            <span className={`text-[9px] font-bold ${aiStatus.nemotron.includes('Analyzing') ? 'text-amber-400 animate-pulse' : 'text-slate-600'}`}>
              {aiStatus.nemotron.includes('Analyzing') ? 'Reasoning...' : 'Ready'}
            </span>
          </div>
        </div>
        {/* Active Action Display */}
        {Object.values(aiStatus).some(val => val !== 'Ready') && (
          <div className="pt-1.5 border-t border-white/[0.04] text-[9px] text-cyan-400 font-bold truncate leading-none animate-pulse">
            {Object.values(aiStatus).find(val => val !== 'Ready')}
          </div>
        )}
      </div>

      {/* Bottom Live Metrics Bumper */}
      <div className="p-4 border-t border-white/[0.06] space-y-3 font-mono text-xs">
        <div className="flex items-center justify-between">
          <span className="text-slate-400 text-[10px] tracking-wider">ECO SCORE</span>
          <div className="flex items-center space-x-1.5 text-emerald-400 font-bold">
            <TrendingUp className="h-3 w-3" />
            <span>{ecoScore}%</span>
          </div>
        </div>
        <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden border border-white/5">
          <div className="h-full bg-gradient-to-r from-cyan-500 to-emerald-500 rounded-full" style={{ width: `${ecoScore}%` }} />
        </div>
        <div className="flex items-center justify-between text-[10px] text-slate-400 leading-none pt-1">
          <span>MATCH STATUS:</span>
          <span className="text-cyan-400 truncate max-w-[120px] text-right font-semibold">
            {event.stage} ({Math.floor(event.timeRemaining)}m)
          </span>
        </div>
      </div>
    </aside>
  );
};
