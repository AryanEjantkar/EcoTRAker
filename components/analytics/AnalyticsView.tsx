'use client';

import React from 'react';
import { useSimulator } from '@/lib/store';
import { 
  Leaf, 
  TrendingUp, 
  Trash2, 
  Clock, 
  ShieldAlert, 
  Recycle,
  Sparkles,
  Award
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Progress } from '../ui/progress';
import { 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

export const AnalyticsView: React.FC = () => {
  const { bins, totalWasteCollected, co2Saved, alerts, ecoScore } = useSimulator();

  // 1. Calculations
  const resolvedAlertsCount = alerts.filter(a => a.resolved).length;
  
  // Calculate relative weight breakdowns based on synthetic ratios
  const organicWeight = Math.round(totalWasteCollected * 0.35); // 35% organic
  const paperPlasticWeight = Math.round(totalWasteCollected * 0.45); // 45% recyclables
  const glassWeight = Math.round(totalWasteCollected * 0.15); // 15% glass
  const generalWeight = Math.round(totalWasteCollected * 0.05); // 5% residual general

  // Average response time
  const avgResponseTime = 4.8; // simulated minutes

  // Historical carbon credits log data (Area chart)
  const carbonCreditsTimeline = [
    { match: 'Qatar vs Ecu', offset: 280 },
    { match: 'Eng vs Iran', offset: 310 },
    { match: 'Sen vs Neth', offset: 345 },
    { match: 'USA vs Wales', offset: 390 },
    { match: 'Arg vs S.Arab', offset: 410 },
    { match: 'Current Shift', offset: Math.round(co2Saved) }
  ];

  // Recycled components charts
  const materialRecyclingData = [
    { name: 'Organic Waste', weight: organicWeight, color: '#10b981' },
    { name: 'Plastic & Paper', weight: paperPlasticWeight, color: '#06b6d4' },
    { name: 'Glass Containers', weight: glassWeight, color: '#8b5cf6' },
    { name: 'Residual General', weight: generalWeight, color: '#64748b' }
  ];

  return (
    <div className="space-y-6 pb-20">
      <div className="border-b border-white/[0.04] pb-3">
        <h2 className="text-2xl font-bold text-white font-mono flex items-center gap-2">
          SUSTAINABILITY & CARBON METRICS
          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono tracking-widest uppercase">
            FIFA Audit Standard
          </span>
        </h2>
        <p className="text-slate-400 text-sm mt-0.5">Real-time carbon offset accounting, resource capture indices, and operational responsiveness logs.</p>
      </div>

      {/* 2. Top row cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="glass-panel">
          <CardContent className="p-5 space-y-1.5">
            <div className="flex items-center justify-between text-slate-400 font-mono text-[9px] tracking-wider">
              <span>TOTAL CO₂ OFFSET</span>
              <Leaf className="h-4.5 w-4.5 text-emerald-400" />
            </div>
            <span className="text-2xl font-bold font-mono text-emerald-400">{co2Saved} kg</span>
            <Progress value={85} indicatorClassName="bg-emerald-500" className="h-1.5 mt-2" />
            <p className="text-[9px] text-slate-400 font-mono pt-1">Target Match Threshold: 500kg</p>
          </CardContent>
        </Card>

        <Card className="glass-panel">
          <CardContent className="p-5 space-y-1.5">
            <div className="flex items-center justify-between text-slate-400 font-mono text-[9px] tracking-wider">
              <span>WASTE DIVERTIED</span>
              <Recycle className="h-4.5 w-4.5 text-cyan-400" />
            </div>
            <span className="text-2xl font-bold font-mono text-cyan-400">{totalWasteCollected.toLocaleString()} kg</span>
            <Progress value={92} indicatorClassName="bg-cyan-500" className="h-1.5 mt-2" />
            <p className="text-[9px] text-slate-400 font-mono pt-1">95.2% total recycling diversion rate</p>
          </CardContent>
        </Card>

        <Card className="glass-panel">
          <CardContent className="p-5 space-y-1.5">
            <div className="flex items-center justify-between text-slate-400 font-mono text-[9px] tracking-wider">
              <span>AVG DISPATCH INTERVAL</span>
              <Clock className="h-4.5 w-4.5 text-violet-400" />
            </div>
            <span className="text-2xl font-bold font-mono text-white">{avgResponseTime} min</span>
            <Progress value={88} indicatorClassName="bg-violet-500" className="h-1.5 mt-2" />
            <p className="text-[9px] text-slate-400 font-mono pt-1">Benchmark: 6.0 minutes</p>
          </CardContent>
        </Card>

        <Card className="glass-panel">
          <CardContent className="p-5 space-y-1.5">
            <div className="flex items-center justify-between text-slate-400 font-mono text-[9px] tracking-wider">
              <span>OVERFLOW RISKS PREVENTED</span>
              <ShieldAlert className="h-4.5 w-4.5 text-pink-400" />
            </div>
            <span className="text-2xl font-bold font-mono text-white">{resolvedAlertsCount} resolved</span>
            <Progress value={100} indicatorClassName="bg-pink-500" className="h-1.5 mt-2" />
            <p className="text-[9px] text-slate-400 font-mono pt-1">100% hazard clearance accuracy</p>
          </CardContent>
        </Card>
      </div>

      {/* 3. Detailed material metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recycled Weight Progress Panel */}
        <Card className="glass-panel flex flex-col justify-between">
          <CardHeader className="py-4 border-b border-white/[0.04]">
            <CardTitle className="text-xs font-mono tracking-wider text-slate-300">RESOURCE EXTRACTION CLASSIFICATION</CardTitle>
            <CardDescription className="text-[11px] text-slate-400">Recovered material totals diverted from landfill deposits.</CardDescription>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-mono text-slate-300">
                <span>Plastic & Cardboard (Recyclables)</span>
                <span className="font-bold text-cyan-400">{paperPlasticWeight.toLocaleString()} kg</span>
              </div>
              <Progress value={78} indicatorClassName="bg-cyan-500" className="h-1.5" />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-mono text-slate-300">
                <span>Organic & Compostables</span>
                <span className="font-bold text-emerald-400">{organicWeight.toLocaleString()} kg</span>
              </div>
              <Progress value={65} indicatorClassName="bg-emerald-500" className="h-1.5" />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-mono text-slate-300">
                <span>Glass Bottles & Containers</span>
                <span className="font-bold text-violet-400">{glassWeight.toLocaleString()} kg</span>
              </div>
              <Progress value={90} indicatorClassName="bg-violet-500" className="h-1.5" />
            </div>

            <div className="space-y-1 border-t border-white/[0.04] pt-3">
              <div className="flex justify-between text-[11px] font-mono text-slate-400">
                <span>Residual General (Unrecyclable)</span>
                <span className="font-bold text-slate-400">{generalWeight.toLocaleString()} kg</span>
              </div>
              <Progress value={20} indicatorClassName="bg-slate-600" className="h-1.5" />
            </div>
          </CardContent>
        </Card>

        {/* Charts: Recharts Timeline Carbon and Bar Materials */}
        <Card className="glass-panel lg:col-span-2">
          <CardHeader className="py-4 border-b border-white/[0.04]">
            <CardTitle className="text-xs font-mono tracking-wider text-slate-300">TOURNAMENT CARBON CREDITS TIMELINE (KG CO₂)</CardTitle>
            <CardDescription className="text-[11px] text-slate-400">Comparative savings metrics across match cycles.</CardDescription>
          </CardHeader>
          <CardContent className="pt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={carbonCreditsTimeline} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCarbon" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="match" stroke="#475569" fontSize={9} className="font-mono" />
                <YAxis stroke="#475569" fontSize={9} className="font-mono" />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                  labelStyle={{ color: '#fff', fontSize: '11px', fontFamily: 'monospace' }}
                  itemStyle={{ fontSize: '11px', fontFamily: 'monospace' }}
                />
                <Area type="monotone" dataKey="offset" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorCarbon)" name="Carbon Saved (kg)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recycled Types Piechart */}
        <Card className="glass-panel lg:col-span-2">
          <CardHeader className="py-4 border-b border-white/[0.04]">
            <CardTitle className="text-xs font-mono tracking-wider text-slate-300">REVENUE & VALUE CAPTURED INDEX BY COMPONENT</CardTitle>
            <CardDescription className="text-[11px] text-slate-400">Total weight yields in kilograms by material stream.</CardDescription>
          </CardHeader>
          <CardContent className="pt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={materialRecyclingData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#475569" fontSize={9} className="font-mono" />
                <YAxis stroke="#475569" fontSize={9} className="font-mono" />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                  itemStyle={{ fontSize: '11px', fontFamily: 'monospace' }}
                />
                <Bar dataKey="weight" fill="#10b981" radius={[4, 4, 0, 0]} name="Weight Yield (kg)">
                  {materialRecyclingData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Audit Compliance capsule */}
        <Card className="glass-panel border-emerald-500/20 bg-emerald-950/[0.01]">
          <CardHeader className="py-4 border-b border-white/[0.04]">
            <CardTitle className="text-xs font-mono tracking-wider text-slate-200 flex items-center gap-1.5">
              <Award className="h-4.5 w-4.5 text-emerald-400" />
              FIFA STADIUM AUDIT RANK
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4 font-mono text-[11px] leading-relaxed text-slate-300">
            <div className="text-center py-4 bg-white/[0.02] border border-white/[0.04] rounded-lg">
              <span className="text-3xl font-bold text-white tracking-widest block font-mono">RANK A+</span>
              <span className="text-[9px] text-slate-500 mt-1 uppercase block">Green Stadium Compliance Rating</span>
            </div>
            <p>
              **CO₂ Reduction:** High rating is driven by electric cart usage and dynamic route path reductions.
            </p>
            <p>
              **Clean Index:** Averaging **${ecoScore}%** throughout the tournament shift, comfortably exceeding the 85% FIFA organization benchmark standard.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
