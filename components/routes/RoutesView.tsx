'use client';

import React, { useState } from 'react';
import { useSimulator } from '@/lib/store';
import { 
  Clock, 
  MapPin, 
  TrendingUp, 
  Leaf, 
  Truck, 
  Play, 
  RotateCcw,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Progress } from '../ui/progress';

export const RoutesView: React.FC = () => {
  const { bins, staff, routeStats, dispatchCleaner } = useSimulator();
  const [selectedStaffId, setSelectedStaffId] = useState<string>('ST-01');

  const selectedStaff = staff.find(s => s.id === selectedStaffId) || staff[0];

  // Dynamically calculate priority sequence based on bins in their zone
  // Filter bins in the same zone or sort by highest fill capacity
  const matchingBins = [...bins]
    .filter(b => b.fillPercentage >= 40) // only route bins that need cleaning
    .sort((a, b) => b.fillPercentage - a.fillPercentage) // prioritize higher fill
    .slice(0, 4);

  const startRouteDispatch = () => {
    if (matchingBins.length > 0 && selectedStaff) {
      dispatchCleaner(selectedStaff.id, matchingBins[0].id);
      alert(`Optimized routing sequence initiated for ${selectedStaff.name}. Target node: Bin ${matchingBins[0].id}.`);
    } else {
      alert("No critical bins found to route!");
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="border-b border-white/[0.04] pb-3">
        <h2 className="text-2xl font-bold text-white font-mono">SMART CLEANING ROUTES</h2>
        <p className="text-slate-400 text-sm mt-0.5">Dynamic routing optimizer utilizing travel paths and sensor telemetry to calculate carbon offsets.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Fleet Selector */}
        <div className="space-y-4">
          <h3 className="text-xs font-mono tracking-wider text-slate-400 uppercase">ACTIVE OPERATIONS FLEET</h3>
          <div className="space-y-2.5">
            {staff.map(member => {
              const isSelected = member.id === selectedStaffId;
              const isCart = member.role.includes("Cart");
              return (
                <div 
                  key={member.id}
                  onClick={() => setSelectedStaffId(member.id)}
                  className={`p-4 rounded-xl border transition-all duration-200 cursor-pointer flex items-center justify-between ${
                    isSelected 
                      ? 'border-emerald-500/40 bg-emerald-500/[0.03] shadow-[0_0_12px_rgba(16,185,129,0.08)]' 
                      : 'border-white/[0.06] bg-slate-900/40 hover:bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className={`h-9 w-9 rounded-lg border flex items-center justify-center ${
                      isSelected ? 'border-emerald-500/30 text-emerald-400' : 'border-white/10 text-slate-400'
                    }`}>
                      <Truck className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white font-mono">{member.name}</h4>
                      <p className="text-[9px] text-slate-500">{member.role}</p>
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <span className={`text-[10px] uppercase font-bold px-1.5 py-0.2 rounded ${
                      member.status === 'Idle' 
                        ? 'bg-emerald-500/10 text-emerald-400' 
                        : member.status === 'Charging' 
                          ? 'bg-amber-500/10 text-amber-400' 
                          : 'bg-cyan-500/10 text-cyan-400'
                    }`}>
                      {member.status}
                    </span>
                    {isCart && (
                      <p className="text-[9px] text-slate-500 mt-1">BATTERY: {member.battery}%</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Center: Priority Sequence (From Screenshot) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono tracking-wider text-slate-400 uppercase">
              PRIORITY SEQUENCE — {matchingBins.length} STOPS
            </h3>
            <Badge variant="info" className="font-mono text-[9px]">
              OPTIMIZATION CODE: OPT-FLEET-{selectedStaff?.id}
            </Badge>
          </div>

          {/* Navigation Route Stats Header */}
          <div className="grid grid-cols-2 gap-4">
            <Card className="glass-panel">
              <CardContent className="p-4 flex flex-col justify-between">
                <span className="text-[9px] font-mono tracking-wider text-slate-400">EST. TIME</span>
                <span className="text-2xl font-mono font-bold text-cyan-400">{routeStats.estimatedTime}</span>
              </CardContent>
            </Card>
            
            <Card className="glass-panel">
              <CardContent className="p-4 flex flex-col justify-between">
                <span className="text-[9px] font-mono tracking-wider text-slate-400">TOTAL DISTANCE</span>
                <span className="text-2xl font-mono font-bold text-white">
                  {routeStats.totalDistance} <span className="text-xs text-slate-400">km</span>
                </span>
              </CardContent>
            </Card>
          </div>

          {/* Stop Cards */}
          <div className="space-y-3">
            {matchingBins.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-white/10 rounded-xl">
                No active nodes require routing in this sector.
              </div>
            ) : (
              matchingBins.map((bin, index) => {
                const priorityVariant = bin.priority === 'Critical' ? 'critical' : bin.priority === 'Warning' ? 'warning' : 'stable';
                return (
                  <div 
                    key={bin.id}
                    className="p-4 rounded-xl border border-white/[0.06] bg-slate-900/60 backdrop-blur-md flex items-center justify-between relative overflow-hidden"
                  >
                    <div className="flex items-center space-x-3.5">
                      {/* Step index */}
                      <span className="text-xs font-mono font-bold text-slate-500">
                        {(index + 1).toString().padStart(2, '0')}
                      </span>
                      
                      {/* circular percentage display */}
                      <div className="relative h-10 w-10 shrink-0 flex items-center justify-center rounded-full border-2 border-white/5 bg-slate-950 font-mono text-[10px] font-bold text-white">
                        {bin.fillPercentage}%
                        <div 
                          className="absolute inset-[-2px] rounded-full border-2" 
                          style={{ 
                            borderColor: bin.fillPercentage >= 85 ? '#ef4444' : bin.fillPercentage >= 70 ? '#f59e0b' : '#10b981',
                            clipPath: `polygon(50% 50%, 50% 0%, ${bin.fillPercentage >= 25 ? '100% 0%,' : ''} ${bin.fillPercentage >= 50 ? '100% 100%,' : ''} ${bin.fillPercentage >= 75 ? '0% 100%,' : ''} ${bin.fillPercentage >= 100 ? '0% 0%,' : ''} 50% 0%)`
                          }} 
                        />
                      </div>

                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-white font-mono">
                            {bin.zone} — Bin #{bin.id.split('-')[1]}
                          </span>
                          <Badge variant={priorityVariant} className="text-[8px] px-1 py-0 font-mono">
                            {bin.priority.toUpperCase()}
                          </Badge>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1 font-mono">
                          {bin.name} • {bin.wasteType} Waste • {Math.round(20 + index * 45)}m travel distance
                        </p>
                      </div>
                    </div>

                    <div className="text-right text-[10px] font-mono text-slate-400">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-cyan-400" />
                        <span>Est: ~{Math.ceil(bin.predictedOverflowTime / 3)}m</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Environmental impact indicator */}
          <Card className="glass-panel border-emerald-500/20 bg-emerald-950/[0.02]">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-300 flex items-center gap-1.5 font-bold">
                  <Leaf className="h-4 w-4 text-emerald-400" />
                  ENVIRONMENTAL IMPACT DEDUCTION
                </span>
                <span className="text-emerald-400 font-bold">+{routeStats.co2Saved} KG CO₂ SAVED</span>
              </div>
              <Progress value={78} indicatorClassName="bg-emerald-500" className="h-1.5" />
              <p className="text-[10px] font-mono text-slate-400 leading-normal">
                Optimized sweep sequence minimizes electric cart idle runtime, saving approximately **22 minutes of motor load** per crew shift.
              </p>
            </CardContent>
          </Card>

          {/* Start button */}
          <div className="flex gap-3 pt-2">
            <Button 
              variant="glow" 
              size="lg" 
              onClick={startRouteDispatch}
              className="flex-1 font-mono tracking-wider flex items-center justify-center gap-2"
            >
              <Play className="h-4 w-4 fill-slate-950" />
              START OPTIMIZED ROUTE MISSION
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
