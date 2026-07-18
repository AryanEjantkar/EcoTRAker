'use client';

import React from 'react';
import { useSimulator } from '@/lib/store';
import { 
  Users, 
  Battery, 
  MapPin, 
  CheckCircle2, 
  TrendingUp, 
  Clock, 
  Sparkles,
  ArrowRight,
  UserCheck,
  Plus
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Progress } from '../ui/progress';

export const StaffView: React.FC = () => {
  const { staff, bins, dispatchCleaner } = useSimulator();

  // 1. Calculations
  const activeStaffCount = staff.filter(s => s.status !== 'Charging').length;
  const criticalCount = bins.filter(b => b.priority === 'Critical').length;
  const loadPercentage = Math.round(
    bins.reduce((acc, b) => acc + b.fillPercentage, 0) / bins.length
  );

  // Group bins in zones to showcase sector capacity (like Sectors in the screenshots)
  const getZoneCapacity = (zonePrefix: string): number => {
    // Find bins in a zone matching prefix
    const matches = bins.filter(b => b.zone.toLowerCase().includes(zonePrefix.toLowerCase()));
    if (matches.length === 0) return 12; // base default
    return Math.round(
      matches.reduce((acc, b) => acc + b.fillPercentage, 0) / matches.length
    );
  };

  const sectors = [
    { id: 'sec-b4', name: 'Sector B-4 (Food Court)', capacity: getZoneCapacity('Food Court'), description: 'DOWNTOWN CONC', staffCount: 2 },
    { id: 'sec-a2', name: 'Sector A-2 (Gate C)', capacity: getZoneCapacity('Gate C'), description: 'RESIDENTIAL EAST', staffCount: 1 },
    { id: 'sec-c1', name: 'Sector C-1 (VIP Lounges)', capacity: getZoneCapacity('VIP'), description: 'INDUSTRIAL PARK', staffCount: 0 }
  ];

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-white/[0.04] pb-3">
        <div>
          <h2 className="text-2xl font-bold text-white font-mono">STAFF DEPLOYMENT HUB</h2>
          <p className="text-slate-400 text-sm mt-0.5">ACTIVE SHIFT: 0800 — 1600 HRS. Manage cleaner tasks and cart dispatch operations.</p>
        </div>
        <div className="flex gap-2 mt-3 sm:mt-0">
          <Button variant="outline" size="sm" className="text-xs font-mono border-white/10 text-slate-300">
            FILTER ZONES
          </Button>
          <Button variant="glow" size="sm" className="text-xs font-mono">
            OPTIMIZE SHIFT NOW
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Col: Prediction details & Sectors */}
        <div className="space-y-6">
          <h3 className="text-xs font-mono tracking-wider text-slate-400 uppercase">STADIUM AREA SECTORS</h3>
          
          {/* Demand Prediction Card */}
          <Card className="glass-panel border-cyan-500/20 bg-cyan-950/[0.02]">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-300 font-bold flex items-center gap-1">
                  <TrendingUp className="h-4 w-4 text-cyan-400" />
                  DEMAND PREDICTION (4H)
                </span>
                <span className="text-cyan-400 font-bold">+24% PEAK</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-slate-400 pt-1">
                <div>Estimated Load:</div>
                <div className="text-white font-bold text-right">1,420 kg</div>
                <div>Optimal Staffing:</div>
                <div className="text-white font-bold text-right">12 Units</div>
                <div>Current Gap:</div>
                <div className="text-red-400 font-bold text-right">-03 Units</div>
              </div>
            </CardContent>
          </Card>

          {/* Sector Fills list (Mirroring screenshot) */}
          <div className="space-y-3">
            {sectors.map(sec => {
              const borderCol = sec.capacity >= 85 ? 'border-red-500/20 bg-red-950/[0.02]' : sec.capacity >= 70 ? 'border-amber-500/20 bg-amber-950/[0.02]' : 'border-white/[0.06]';
              const textCol = sec.capacity >= 85 ? 'text-red-500' : sec.capacity >= 70 ? 'text-amber-500' : 'text-emerald-400';
              return (
                <div 
                  key={sec.id}
                  className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 ${borderCol}`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-xs font-bold text-white font-mono leading-none">{sec.name}</h4>
                      <p className="text-[8px] text-slate-500 mt-1.5 font-mono">{sec.description}</p>
                    </div>
                    <div className="text-right">
                      <span className={`text-sm font-mono font-bold ${textCol}`}>{sec.capacity}%</span>
                      <p className="text-[7px] text-slate-500 uppercase font-mono mt-0.5">CAPACITY</p>
                    </div>
                  </div>

                  {/* Drop zone placeholder */}
                  <div className="border border-dashed border-white/5 bg-slate-950/40 rounded-lg py-4 flex flex-col items-center justify-center text-[10px] text-slate-500 font-mono gap-1 hover:border-white/20 transition-all cursor-pointer">
                    <Plus className="h-4 w-4" />
                    <span>DROP STAFF DEPLOYMENT HERE</span>
                  </div>

                  {/* Allocated Staff Mini Bubble */}
                  <div className="flex items-center justify-between text-[9px] font-mono text-slate-500 pt-1">
                    <span>ALLOCATED UNITS: {sec.staffCount}</span>
                    <span>{sec.capacity >= 85 ? '🚨 CRITICAL OVERLOAD' : 'STABLE'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Col: Staff Pool grid (2/3 width) */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-xs font-mono tracking-wider text-slate-400 uppercase">
            ACTIVE STAFF POOL ({staff.length})
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {staff.map(member => {
              const isCart = member.role.includes("Cart");
              return (
                <Card key={member.id} className="glass-panel hover:bg-slate-900/50 transition-all duration-200">
                  <CardContent className="p-4 flex flex-col justify-between h-44">
                    {/* Top Row: User Avatar and Role */}
                    <div className="flex justify-between items-start">
                      <div className="flex items-center space-x-2.5">
                        <div className="h-9 w-9 rounded-full bg-slate-800 border border-white/5 flex items-center justify-center font-mono text-xs font-bold text-cyan-400">
                          {member.name.split(' ').map(n=>n[0]).join('')}
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-white leading-none font-mono">{member.name}</h4>
                          <p className="text-[9px] text-slate-500 mt-1 font-mono">{member.role}</p>
                        </div>
                      </div>
                      <Badge variant={member.status === 'Idle' ? 'stable' : member.status === 'Charging' ? 'warning' : 'info'} className="text-[8px] px-2.5 py-0.2 font-mono">
                        {member.status.toUpperCase()}
                      </Badge>
                    </div>

                    {/* Middle: Current Task logs */}
                    <div className="py-2.5 border-t border-b border-white/[0.04] text-[10px] font-mono text-slate-400">
                      <div className="flex justify-between items-center">
                        <span>CURRENT TASK:</span>
                        <span className="text-slate-200 truncate font-semibold max-w-[150px]">
                          {member.currentTask || 'Idle Standby'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center mt-1">
                        <span>COMPLETED JOBS:</span>
                        <span className="text-emerald-400 font-bold">{member.completedJobs} cleared</span>
                      </div>
                    </div>

                    {/* Bottom: Battery / Location controls */}
                    <div className="flex items-center justify-between pt-1">
                      {isCart ? (
                        <div className="flex items-center gap-1.5 text-[9px] font-mono text-slate-400">
                          <Battery className={`h-4.5 w-4.5 ${member.battery <= 20 ? 'text-red-500 animate-pulse' : 'text-cyan-400'}`} />
                          <span>CART BATTERY: {member.battery}%</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-[9px] font-mono text-slate-500">
                          <UserCheck className="h-4.5 w-4.5 text-emerald-400" />
                          <span>FOOT PATROL ACTIVE</span>
                        </div>
                      )}

                      <div className="flex items-center gap-1 text-[9px] font-mono text-slate-500">
                        <MapPin className="h-3.5 w-3.5 text-slate-600" />
                        <span>LOC: {member.latitude.toFixed(4)}, {member.longitude.toFixed(4)}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
};
