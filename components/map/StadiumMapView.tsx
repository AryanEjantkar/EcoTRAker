'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Loader2 } from 'lucide-react';

// Dynamically import the real Leaflet map component without SSR
const StadiumMap = dynamic(
  () => import('./StadiumMap').then(mod => mod.StadiumMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[550px] bg-slate-950 border border-white/5 rounded-xl flex flex-col items-center justify-center space-y-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
        <p className="text-xs text-slate-400 font-mono">LOADING STADIUM SENSOR MATRIX...</p>
      </div>
    )
  }
);

export const StadiumMapView: React.FC = () => {
  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-white/[0.04] pb-3">
        <div>
          <h2 className="text-2xl font-bold text-white font-mono">LIVE STADIUM TELEMETRY MAP</h2>
          <p className="text-slate-400 text-sm mt-0.5">Sensor grid of Lusail FIFA Stadium. Clicking a node triggers Gemini AI reasoning analysis.</p>
        </div>
        <div className="flex items-center gap-3 mt-3 sm:mt-0 text-[10px] font-mono">
          <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500 stable-glow" /> 0-69% (Stable)</div>
          <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500 warning-glow" /> 70-84% (Warning)</div>
          <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-red-500 critical-glow" /> 85-100% (Critical)</div>
        </div>
      </div>

      <Card className="glass-panel overflow-hidden border-white/[0.06]">
        <CardContent className="p-0">
          <StadiumMap />
        </CardContent>
      </Card>
    </div>
  );
};
