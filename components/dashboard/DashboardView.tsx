'use client';

import React from 'react';
import { useSimulator } from '@/lib/store';
import { StaffMember } from '@/lib/mockData';
import { 
  Trash2, 
  AlertTriangle, 
  Users, 
  Leaf, 
  Activity, 
  CheckCircle2, 
  TrendingUp, 
  MapPin,
  Clock,
  Sparkles,
  Zap
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  BarChart, 
  Bar
} from 'recharts';
import { calculateDistanceMeters } from '@/lib/gemini';

export const DashboardView: React.FC = () => {
  const { 
    bins, 
    staff, 
    alerts, 
    totalWasteCollected, 
    co2Saved, 
    ecoScore, 
    dispatchCleaner, 
    cleanBinDirectly,
    setSelectedBinId,
    setActiveTab
  } = useSimulator();

  // 1. Calculate Summary Cards Data
  const totalBins = bins.length;
  const criticalBins = bins.filter(b => b.priority === 'Critical');
  const overflowRisksCount = criticalBins.length;
  const warningBinsCount = bins.filter(b => b.priority === 'Warning').length;
  
  const activeStaffCount = staff.filter(s => s.status !== 'Charging').length;
  const idleStaff = staff.filter(s => s.status === 'Idle');

  // Average fill level of the whole stadium
  const avgFillPercentage = Math.round(
    bins.reduce((acc, b) => acc + b.fillPercentage, 0) / totalBins
  );

  // Efficiency: resolved alerts out of total alerts, or a simulated stable value
  const resolvedAlerts = alerts.filter(a => a.resolved).length;
  const totalAlertsGenerated = alerts.length || 1;
  const completionRate = Math.round((resolvedAlerts / totalAlertsGenerated) * 100);
  const cleaningEfficiency = Math.max(78, Math.min(100, completionRate));

  // 2. Prepare Chart Data
  // Waste Collected Over Time (Synthetic history matching event lifecycle)
  const timelineData = [
    { time: '18:00', waste: 4200, co2: 120 },
    { time: '18:30', waste: 5800, co2: 180 },
    { time: '19:00', waste: 7500, co2: 240 },
    { time: '19:30', waste: 9100, co2: 300 },
    { time: '20:00', waste: 11000, co2: 380 },
    { time: 'Now', waste: totalWasteCollected, co2: Math.round(co2Saved) },
  ];

  // Waste Type Distribution
  const wasteTypes = ['Organic', 'Recyclables', 'Glass', 'General'];
  const wasteTypeColors = {
    Organic: '#10b981',     // Green
    Recyclables: '#06b6d4',  // Cyan
    Glass: '#8b5cf6',        // Violet
    General: '#64748b'       // Slate
  };

  const wasteDistributionData = wasteTypes.map(type => {
    const matchingBins = bins.filter(b => b.wasteType === type);
    // Estimate waste weight in bins based on fill level
    const totalWeight = matchingBins.reduce((acc, b) => acc + (50 * (b.fillPercentage / 100)), 0);
    return {
      name: type,
      value: Math.round(totalWeight) || 10 // default padding
    };
  });

  // Bins with highest overflow risk (to plot in predictions chart)
  const topRiskBins = [...bins]
    .sort((a, b) => b.fillPercentage - a.fillPercentage)
    .slice(0, 6)
    .map(b => ({
      id: b.id,
      fill: b.fillPercentage,
      time: b.predictedOverflowTime
    }));

  // Handle Quick Dispatch for critical alerts
  const handleQuickDispatch = (binId: string) => {
    // Find closest available cleaner
    const bin = bins.find(b => b.id === binId);
    if (!bin) return;

    let closestStaff: StaffMember | null = null;
    let minDistance = Infinity;

    for (const s of staff) {
      if (s.status === 'Idle' && s.battery > 15) {
        const dist = calculateDistanceMeters(bin.latitude, bin.longitude, s.latitude, s.longitude);
        if (dist < minDistance) {
          minDistance = dist;
          closestStaff = s;
        }
      }
    }

    if (closestStaff) {
      dispatchCleaner((closestStaff as StaffMember).id, binId);
      alert(`Dispatched ${(closestStaff as StaffMember).name} to Bin ${binId} successfully!`);
    } else {
      // If no idle, dispatch first available cleaner
      const firstAvailable = staff.find(s => s.status !== 'Charging');
      if (firstAvailable) {
        dispatchCleaner(firstAvailable.id, binId);
        alert(`All primary cleaners busy. Re-routed ${firstAvailable.name} to high priority Bin ${binId}!`);
      } else {
        alert("No cleaners available. Check charging docks!");
      }
    }
  };

  return (
    <div className="space-y-6 pb-20">
      {/* 1. Header Hero Panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0 pb-2 border-b border-white/[0.04]">
        <div>
          <h2 className="text-2xl font-bold text-white font-mono flex items-center gap-2">
            STADIUM COMMAND CENTER 
            <span className="text-xs px-2.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono tracking-widest uppercase">
              Operational
            </span>
          </h2>
          <p className="text-slate-400 text-sm mt-0.5">Real-time predictive telemetry & tournament waste operations dashboard.</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setActiveTab('map')} 
            className="flex items-center gap-1.5 text-xs font-mono text-cyan-400 hover:text-white"
          >
            <MapPin className="h-4 w-4" />
            LIVE MAP VIEW
          </Button>
          <Button 
            variant="glow" 
            size="sm" 
            onClick={() => setActiveTab('assistant')} 
            className="flex items-center gap-1.5 text-xs font-mono"
          >
            <Sparkles className="h-4 w-4" />
            AI AUDIT REPORT
          </Button>
        </div>
      </div>

      {/* 2. Top Summary Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {/* Total Bins */}
        <Card className="glass-panel">
          <CardContent className="p-4 flex flex-col justify-between h-28">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] font-mono tracking-wider">TOTAL BINS</span>
              <Trash2 className="h-4.5 w-4.5 text-slate-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white font-mono">{totalBins}</p>
              <p className="text-[10px] text-slate-400 truncate">Reporting live telemetry</p>
            </div>
          </CardContent>
        </Card>

        {/* Overflow Risks */}
        <Card className={`glass-panel ${overflowRisksCount > 0 ? 'border-red-500/30 bg-red-500/[0.02]' : ''}`}>
          <CardContent className="p-4 flex flex-col justify-between h-28">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] font-mono tracking-wider">OVERFLOW RISKS</span>
              <AlertTriangle className={`h-4.5 w-4.5 ${overflowRisksCount > 0 ? 'text-red-500 animate-pulse' : 'text-slate-400'}`} />
            </div>
            <div>
              <p className={`text-2xl font-bold font-mono ${overflowRisksCount > 0 ? 'text-red-500' : 'text-white'}`}>
                {overflowRisksCount}
              </p>
              <p className="text-[10px] text-slate-400 truncate">{warningBinsCount} near critical limit</p>
            </div>
          </CardContent>
        </Card>

        {/* Waste Collected */}
        <Card className="glass-panel">
          <CardContent className="p-4 flex flex-col justify-between h-28">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] font-mono tracking-wider">WASTE COLLECTED</span>
              <Activity className="h-4.5 w-4.5 text-cyan-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white font-mono">{totalWasteCollected.toLocaleString()} <span className="text-xs text-slate-400">kg</span></p>
              <p className="text-[10px] text-emerald-400 font-mono flex items-center gap-0.5 leading-none mt-1">
                <TrendingUp className="h-3 w-3" /> +12% vs last match
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Active Staff */}
        <Card className="glass-panel">
          <CardContent className="p-4 flex flex-col justify-between h-28">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] font-mono tracking-wider">ACTIVE STAFF</span>
              <Users className="h-4.5 w-4.5 text-emerald-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white font-mono">{activeStaffCount} <span className="text-xs text-slate-400">/ {staff.length}</span></p>
              <p className="text-[10px] text-slate-400 truncate">{idleStaff.length} cleaners currently idle</p>
            </div>
          </CardContent>
        </Card>

        {/* CO2 Saved */}
        <Card className="glass-panel">
          <CardContent className="p-4 flex flex-col justify-between h-28">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] font-mono tracking-wider">CO₂ SAVED</span>
              <Leaf className="h-4.5 w-4.5 text-emerald-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-emerald-400 font-mono">{co2Saved.toLocaleString()} <span className="text-xs text-slate-400">kg</span></p>
              <p className="text-[10px] text-slate-400 truncate">Equivalent to 18 trees planted</p>
            </div>
          </CardContent>
        </Card>

        {/* Cleaning Efficiency */}
        <Card className="glass-panel">
          <CardContent className="p-4 flex flex-col justify-between h-28">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] font-mono tracking-wider">CLEAN EFFICIENCY</span>
              <CheckCircle2 className="h-4.5 w-4.5 text-cyan-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white font-mono">{cleaningEfficiency}%</p>
              <p className="text-[10px] text-slate-400 truncate">Avg response time: 4.8 min</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 3. Real-Time Smart Alerts Feed */}
      <Card className="glass-panel border-white/[0.08] shadow-[inset_0_0_12px_rgba(255,255,255,0.01)]">
        <CardHeader className="py-4 border-b border-white/[0.04] flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="text-sm font-mono text-white tracking-wider flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-amber-400 fill-amber-400 animate-pulse" />
              INTELLIGENT DECISION FEED (OPERATIONAL ALERTS)
            </CardTitle>
            <CardDescription className="text-xs">
              AI generated dispatches and surge alerts. Dynamic updates from sensor matrix.
            </CardDescription>
          </div>
          <Badge variant="outline" className="text-[10px] bg-slate-900 border-white/10 text-slate-400">
            SYSTEM TELEMETRY Ticks: 5s
          </Badge>
        </CardHeader>
        <CardContent className="p-0 max-h-[220px] overflow-y-auto">
          {alerts.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No outstanding risks. Stadium operations are running within optimal limits.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.04]">
              {alerts.map(alert => (
                <div 
                  key={alert.id} 
                  className={`flex flex-col md:flex-row md:items-center justify-between p-4 gap-3 transition-colors ${
                    alert.resolved 
                      ? 'bg-slate-950/20 opacity-60' 
                      : alert.priority === 'High' 
                        ? 'bg-red-500/[0.02] hover:bg-red-500/[0.04]' 
                        : 'bg-amber-500/[0.01] hover:bg-amber-500/[0.03]'
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    <div className="mt-0.5">
                      {alert.resolved ? (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                          ✓
                        </span>
                      ) : alert.priority === 'High' ? (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500/15 border border-red-500/30 text-red-400 text-[10px] font-bold critical-glow">
                          !
                        </span>
                      ) : (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-[10px] font-bold warning-glow">
                          !
                        </span>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-mono font-bold ${alert.resolved ? 'text-slate-400' : 'text-white'}`}>
                          {alert.title}
                        </span>
                        {!alert.resolved && (
                          <span className={`text-[9px] px-1.5 py-0.2 rounded font-mono uppercase ${
                            alert.priority === 'High' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}>
                            {alert.priority} PRIORITY
                          </span>
                        )}
                        <span className="text-[10px] text-slate-500 flex items-center gap-1 font-mono">
                          <Clock className="h-3 w-3" />
                          {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </span>
                      </div>
                      <p className={`text-xs mt-1 leading-relaxed ${alert.resolved ? 'text-slate-500' : 'text-slate-300'}`}>
                        {alert.message}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 md:pl-8">
                    {!alert.resolved ? (
                      <>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => {
                            setSelectedBinId(alert.binId);
                            setActiveTab('map');
                          }}
                          className="text-[10px] h-7 font-mono border border-white/5 hover:bg-white/5 text-slate-400 hover:text-white"
                        >
                          EXPLAIN WHY
                        </Button>
                        <Button 
                          variant="glow" 
                          size="sm" 
                          onClick={() => handleQuickDispatch(alert.binId)}
                          className="text-[10px] h-7 font-mono"
                        >
                          QUICK DISPATCH
                        </Button>
                      </>
                    ) : (
                      <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/5 px-2.5 py-0.5 rounded border border-emerald-500/10">
                        CLEARED & RESOLVED
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. Charts Panels (Responsive Row Layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Chart A: Waste Collected Timeline */}
        <Card className="glass-panel lg:col-span-2">
          <CardHeader className="py-4 border-b border-white/[0.04]">
            <CardTitle className="text-xs font-mono tracking-wider text-slate-300">WASTE ACCUMULATION LOG OVER MATCH TIMELINE (KG)</CardTitle>
            <CardDescription className="text-[11px] text-slate-400">Total stadium waste loads tracking over matching intervals.</CardDescription>
          </CardHeader>
          <CardContent className="pt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorWaste" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" stroke="#475569" fontSize={10} className="font-mono" />
                <YAxis stroke="#475569" fontSize={10} className="font-mono" />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                  labelStyle={{ color: '#fff', fontSize: '11px', fontFamily: 'monospace' }}
                  itemStyle={{ fontSize: '11px', fontFamily: 'monospace' }}
                />
                <Area type="monotone" dataKey="waste" stroke="#06b6d4" strokeWidth={2} fillOpacity={1} fill="url(#colorWaste)" name="Total Waste (kg)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Chart B: Waste Type Distribution */}
        <Card className="glass-panel">
          <CardHeader className="py-4 border-b border-white/[0.04]">
            <CardTitle className="text-xs font-mono tracking-wider text-slate-300">WASTE TYPE RATIO IN STADIUM MATRIX</CardTitle>
            <CardDescription className="text-[11px] text-slate-400">Current allocation of waste streams across reporting nodes.</CardDescription>
          </CardHeader>
          <CardContent className="pt-4 h-64 flex flex-col justify-between">
            <div className="h-44 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={wasteDistributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {wasteDistributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={wasteTypeColors[entry.name as keyof typeof wasteTypeColors]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                    itemStyle={{ fontSize: '11px', fontFamily: 'monospace' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[10px] font-mono tracking-wider text-slate-400">AVG FILL</span>
                <span className="text-2xl font-mono font-bold text-white">{avgFillPercentage}%</span>
              </div>
            </div>
            {/* Legend */}
            <div className="grid grid-cols-2 gap-2 text-[10px] font-mono border-t border-white/[0.04] pt-2">
              {wasteDistributionData.map(entry => (
                <div key={entry.name} className="flex items-center space-x-1.5">
                  <span 
                    className="h-2 w-2 rounded-full shrink-0" 
                    style={{ backgroundColor: wasteTypeColors[entry.name as keyof typeof wasteTypeColors] }} 
                  />
                  <span className="text-slate-400 truncate">{entry.name}:</span>
                  <span className="text-white font-bold ml-auto">{entry.value}kg</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart C: Overflow Predictions */}
        <Card className="glass-panel lg:col-span-2">
          <CardHeader className="py-4 border-b border-white/[0.04]">
            <CardTitle className="text-xs font-mono tracking-wider text-slate-300">CRITICAL TELEMETRY: TOP RISK SMART BINS</CardTitle>
            <CardDescription className="text-[11px] text-slate-400">Current capacity level of the highest reporting bins and predicted time remaining to overflow.</CardDescription>
          </CardHeader>
          <CardContent className="pt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topRiskBins} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="id" stroke="#475569" fontSize={10} className="font-mono" />
                <YAxis stroke="#475569" fontSize={10} className="font-mono" />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                  labelStyle={{ color: '#fff', fontSize: '11px', fontFamily: 'monospace' }}
                  itemStyle={{ fontSize: '11px', fontFamily: 'monospace' }}
                />
                <Bar dataKey="fill" fill="#ef4444" radius={[4, 4, 0, 0]} name="Fill Capacity (%)">
                  {topRiskBins.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.fill >= 85 ? '#ef4444' : '#f59e0b'} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Metric Card: Live Efficiency Leaderboard (From screenshot) */}
        <Card className="glass-panel">
          <CardHeader className="py-4 border-b border-white/[0.04]">
            <CardTitle className="text-xs font-mono tracking-wider text-slate-300">OPERATIONAL TEAM LEADERBOARD</CardTitle>
            <CardDescription className="text-[11px] text-slate-400">Shift cleaning completion rates by zone division.</CardDescription>
          </CardHeader>
          <CardContent className="p-4 space-y-3.5">
            {[
              { rank: '01', team: 'Sector 7-G Team', division: 'North Concours', score: 98, avatar: 'ST7' },
              { rank: '02', team: 'Eco-Warriors', division: 'East Food Court', score: 94, avatar: 'EW' },
              { rank: '03', team: 'Green Fleet Delta', division: 'Gate C Entry', score: 91, avatar: 'GF' },
            ].map(team => (
              <div key={team.rank} className="flex items-center justify-between p-2 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                <div className="flex items-center space-x-3">
                  <span className="text-xs font-mono font-bold text-emerald-400">{team.rank}</span>
                  <div className="h-8 w-8 rounded-full bg-slate-800 border border-white/5 flex items-center justify-center text-[10px] text-slate-400 font-mono font-bold">
                    {team.avatar}
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-white leading-none">{team.team}</h4>
                    <p className="text-[9px] text-slate-500 mt-1">{team.division}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-emerald-400">{team.score}%</span>
                  <p className="text-[8px] text-slate-500 uppercase font-mono">Job Accuracy</p>
                </div>
              </div>
            ))}
            
            <div className="pt-2 border-t border-white/[0.04] text-[10px] text-slate-400 font-mono leading-relaxed">
              <strong>Sustainability Feed:</strong> Sector 7-G team just diverted 500kg of heavy plastic cups. <span className="text-emerald-400">Just now</span>
            </div>
          </CardContent>
        </Card>
      </div>

    </div>
  );
};
