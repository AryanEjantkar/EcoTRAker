'use client';

import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useSimulator } from '@/lib/store';
import { SmartBin, StaffMember, LUSAIL_STADIUM_CENTER } from '@/lib/mockData';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Progress } from '../ui/progress';
import { 
  Sparkles, 
  Clock, 
  Thermometer, 
  Users, 
  Trash2, 
  ShieldAlert, 
  ArrowRight,
  Battery,
  MapPin,
  Bot
} from 'lucide-react';

// 1. Helper component to auto-pan map when selected bin changes
const MapController: React.FC<{ selectedBin: SmartBin | null }> = ({ selectedBin }) => {
  const map = useMap();
  useEffect(() => {
    if (selectedBin) {
      map.setView([selectedBin.latitude, selectedBin.longitude], 18, { animate: true });
    }
  }, [selectedBin, map]);
  return null;
};

export const StadiumMap: React.FC = () => {
  const { 
    bins, 
    staff, 
    selectedBinId, 
    setSelectedBinId, 
    dispatchCleaner, 
    cleanBinDirectly,
    event,
    setAiStatus
  } = useSimulator();

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiReasoning, setAiReasoning] = useState<{
    predictionText?: string;
    reasons?: string[];
    recommendedAction?: string;
    priorityBins?: string[];
    cleaningRoute?: string[];
    assignedStaff?: string;
    riskLevel?: string;
    expectedOverflowTime?: string;
    operationalRecommendations?: string;
    reasoning?: string;
    confidenceScore?: number;
    whyOptimal?: string;
    metadata?: {
      modelUsed: string;
      confidence: number;
      executionTime: number;
      reasoningLevel: string;
    };
  } | null>(null);

  // Retrieve current active selected bin
  const selectedBin = bins.find(b => b.id === selectedBinId) || null;

  // 2. Fetch AI reasoning when selected bin changes
  useEffect(() => {
    if (!selectedBin) {
      setAiReasoning(null);
      setAiError(null);
      return;
    }

    const fetchExplanation = async () => {
      setAiLoading(true);
      setAiError(null);
      setAiReasoning(null);
      setAiStatus(prev => ({ ...prev, nemotron: 'Analyzing with Nemotron...' }));
      try {
        const response = await fetch('/api/ai/router', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            bin: selectedBin,
            allBins: bins,
            staff,
            event
          }),
        });

        if (!response.ok) {
          throw new Error('API request failed');
        }

        const result = await response.json();
        if (result.success) {
          setAiReasoning({
            ...result.data,
            metadata: result.metadata
          });
        } else {
          throw new Error(result.error || 'Failed to route AI reasoning');
        }
      } catch (err: any) {
        console.error("Error fetching AI reasoning:", err);
        setAiError("Failed to synthesize AI reasoning. Check internet/Gemini key.");
      } finally {
        setAiLoading(false);
        setAiStatus(prev => ({ ...prev, nemotron: 'Ready' }));
      }
    };

    fetchExplanation();
  }, [selectedBinId, selectedBin?.fillPercentage]); // Re-fetch on bin changes or capacity fluctuations

  // 3. Create Custom Markers
  // Color coding maps: Green, Yellow, Orange, Red
  const getBinMarkerHTML = (bin: SmartBin) => {
    let color = '#10b981'; // green
    let glowClass = 'stable-glow';

    if (bin.fillPercentage >= 85) {
      color = '#ef4444'; // red
      glowClass = 'critical-glow';
    } else if (bin.fillPercentage >= 70) {
      color = '#f59e0b'; // orange
      glowClass = 'warning-glow';
    } else if (bin.fillPercentage >= 50) {
      color = '#eab308'; // yellow
    }

    const isSelected = bin.id === selectedBinId;

    return `
      <div style="position: relative; display: flex; align-items: center; justify-center: center;">
        <div class="h-6 w-6 rounded-full flex items-center justify-center ${glowClass} transition-all duration-300" style="
          background-color: rgba(10, 15, 30, 0.9);
          border: 2.5px solid ${color};
          transform: scale(${isSelected ? 1.25 : 1});
          box-shadow: ${isSelected ? `0 0 16px ${color}` : ''};
        ">
          <span style="font-size: 8px; font-weight: bold; font-family: monospace; color: white;">
            ${bin.id.split('-')[1]}
          </span>
        </div>
      </div>
    `;
  };

  // Staff custom icon
  const getStaffMarkerHTML = (cleaner: StaffMember) => {
    const isCart = cleaner.role.includes("Cart");
    return `
      <div class="h-6 px-1.5 rounded bg-slate-900 border border-cyan-400/80 shadow-[0_0_8px_rgba(6,182,212,0.3)] flex items-center justify-center space-x-1" style="white-space: nowrap;">
        <span style="font-size: 8px; color: #22d3ee; font-weight: bold; font-family: monospace;">
          ${isCart ? '⚡' : '👤'} ${cleaner.name.split(' ')[1] || cleaner.name}
        </span>
      </div>
    `;
  };

  const handleManualClean = () => {
    if (selectedBin) {
      cleanBinDirectly(selectedBin.id);
      alert(`Manual clearance triggered for Bin ${selectedBin.id}!`);
    }
  };

  const handleDispatch = (staffId: string) => {
    if (selectedBin) {
      dispatchCleaner(staffId, selectedBin.id);
      alert(`Successfully dispatched cleaner to Bin ${selectedBin.id}!`);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-[600px] w-full">
      {/* Left Area: Map Canvas */}
      <div className="flex-1 relative min-h-[350px] lg:h-full">
        <MapContainer
          center={[LUSAIL_STADIUM_CENTER.lat, LUSAIL_STADIUM_CENTER.lng]}
          zoom={17}
          maxZoom={19}
          minZoom={15}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />

          {/* Render Bins */}
          {bins.map(bin => (
            <Marker
              key={bin.id}
              position={[bin.latitude, bin.longitude]}
              icon={L.divIcon({
                html: getBinMarkerHTML(bin),
                className: 'custom-bin-marker',
                iconSize: [24, 24],
                iconAnchor: [12, 12]
              })}
              eventHandlers={{
                click: () => {
                  setSelectedBinId(bin.id);
                },
              }}
            >
              <Popup>
                <div className="text-xs space-y-1 font-mono p-1">
                  <div className="font-bold text-white flex justify-between gap-3">
                    <span>BIN {bin.id}</span>
                    <span className="text-emerald-400">{bin.fillPercentage}%</span>
                  </div>
                  <div className="text-slate-400">{bin.name}</div>
                  <div className="text-slate-500 text-[10px]">{bin.zone}</div>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Render Cleaners */}
          {staff.map(cleaner => (
            <Marker
              key={cleaner.id}
              position={[cleaner.latitude, cleaner.longitude]}
              icon={L.divIcon({
                html: getStaffMarkerHTML(cleaner),
                className: 'custom-staff-marker',
                iconSize: [60, 24],
                iconAnchor: [30, 12]
              })}
            >
              <Popup>
                <div className="text-xs space-y-1 font-mono p-1 text-slate-100">
                  <div className="font-bold text-cyan-400">{cleaner.name}</div>
                  <div className="text-slate-400 text-[10px]">{cleaner.role}</div>
                  <div className="text-slate-400">Status: {cleaner.status}</div>
                  {cleaner.role.includes("Cart") && (
                    <div className="text-slate-400">Battery: {cleaner.battery}%</div>
                  )}
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Map controller to pan coordinates */}
          <MapController selectedBin={selectedBin} />
        </MapContainer>
      </div>

      {/* Right Area: Control Panel & AI Reasoning */}
      <div className="w-full lg:w-[380px] bg-slate-900 border-t lg:border-t-0 lg:border-l border-white/[0.08] flex flex-col h-full overflow-y-auto">
        {selectedBin ? (
          <div className="p-5 flex-1 flex flex-col justify-between">
            {/* Header info */}
            <div>
              <div className="flex items-center justify-between">
                <Badge variant={selectedBin.priority === 'Critical' ? 'critical' : selectedBin.priority === 'Warning' ? 'warning' : 'stable'}>
                  {selectedBin.priority.toUpperCase()} CAPACITY
                </Badge>
                <span className="text-xs text-slate-400 font-mono">BIN {selectedBin.id}</span>
              </div>
              
              <h3 className="text-lg font-bold text-white font-mono mt-2 tracking-wide">{selectedBin.name}</h3>
              <p className="text-xs text-slate-400 font-mono mt-0.5">{selectedBin.zone}</p>

              {/* Stats telemetry layout */}
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="p-2.5 rounded-lg border border-white/[0.04] bg-white/[0.02] space-y-1">
                  <div className="flex items-center text-[10px] text-slate-400 font-mono gap-1">
                    <Trash2 className="h-3 w-3 text-cyan-400" />
                    <span>FILL CAPACITY</span>
                  </div>
                  <span className="text-lg font-mono font-bold text-white">{selectedBin.fillPercentage}%</span>
                  <Progress value={selectedBin.fillPercentage} className="h-1 mt-1" />
                </div>
                
                <div className="p-2.5 rounded-lg border border-white/[0.04] bg-white/[0.02] space-y-1">
                  <div className="flex items-center text-[10px] text-slate-400 font-mono gap-1">
                    <Clock className="h-3 w-3 text-emerald-400" />
                    <span>OVERFLOW IN</span>
                  </div>
                  <span className="text-lg font-mono font-bold text-white">
                    {selectedBin.predictedOverflowTime} <span className="text-[10px] text-slate-400">min</span>
                  </span>
                </div>

                <div className="p-2.5 rounded-lg border border-white/[0.04] bg-white/[0.02] space-y-1">
                  <div className="flex items-center text-[10px] text-slate-400 font-mono gap-1">
                    <Thermometer className="h-3 w-3 text-violet-400" />
                    <span>TEMPERATURE</span>
                  </div>
                  <span className="text-base font-mono font-bold text-white">{selectedBin.temperature}°C</span>
                </div>

                <div className="p-2.5 rounded-lg border border-white/[0.04] bg-white/[0.02] space-y-1">
                  <div className="flex items-center text-[10px] text-slate-400 font-mono gap-1">
                    <Users className="h-3 w-3 text-pink-400" />
                    <span>CROWD FACTOR</span>
                  </div>
                  <span className="text-base font-mono font-bold text-white">{selectedBin.crowdDensity}%</span>
                </div>
              </div>

              {/* Gemini AI Reasoning Engine Block */}
              <div className="mt-5 p-3 rounded-lg border border-cyan-500/20 bg-cyan-950/10 space-y-3">
                <div className="flex items-center space-x-2 text-cyan-400 font-mono text-xs font-bold border-b border-cyan-500/10 pb-1.5">
                  <Bot className="h-4 w-4 animate-pulse" />
                  <span>GEMINI CO-PILOT REASONING</span>
                </div>

                {aiLoading ? (
                  <div className="space-y-2 py-2">
                    <div className="h-3 bg-white/5 rounded w-3/4 animate-pulse" />
                    <div className="h-2 bg-white/5 rounded w-5/6 animate-pulse" />
                    <div className="h-2 bg-white/5 rounded w-4/6 animate-pulse" />
                    <div className="h-2 bg-white/5 rounded w-1/2 animate-pulse" />
                  </div>
                ) : aiError ? (
                  <p className="text-[10px] font-mono text-red-400 leading-normal">{aiError}</p>
                ) : aiReasoning ? (
                  <div className="space-y-2.5">
                    <p className="text-[11px] text-slate-200 leading-relaxed font-semibold">
                      {aiReasoning.predictionText || `Bin ${selectedBin?.id} Operations Reasoning`}
                    </p>
                    
                    {aiReasoning.reasons && aiReasoning.reasons.length > 0 && (
                      <ul className="space-y-1 text-[10px] text-slate-300 font-mono leading-relaxed">
                        {aiReasoning.reasons.map((r, i) => (
                          <li key={i} className="flex items-start gap-1">
                            <span className="text-cyan-400">•</span>
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {aiReasoning.reasoning && (
                      <p className="text-[10px] text-slate-300 font-mono leading-relaxed bg-white/[0.01] p-2 rounded border border-white/[0.04]">
                        {aiReasoning.reasoning}
                      </p>
                    )}

                    <div className="text-[10px] text-slate-400 border-t border-cyan-500/10 pt-2 font-mono flex items-center gap-1.5 leading-relaxed">
                      <ShieldAlert className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      <div>
                        <strong>Recommended Action:</strong> {aiReasoning.operationalRecommendations || aiReasoning.recommendedAction}
                      </div>
                    </div>

                    <div className="mt-2.5 pt-2.5 border-t border-white/[0.06] space-y-1.5 text-[9px] font-mono text-slate-400">
                      {aiReasoning.riskLevel && (
                        <div className="flex justify-between">
                          <span>RISK LEVEL:</span>
                          <span className={`font-bold ${
                            aiReasoning.riskLevel === 'Critical' ? 'text-red-400 animate-pulse' :
                            aiReasoning.riskLevel === 'High' ? 'text-orange-400' :
                            aiReasoning.riskLevel === 'Medium' ? 'text-yellow-400' : 'text-emerald-400'
                          }`}>{aiReasoning.riskLevel}</span>
                        </div>
                      )}
                      
                      {aiReasoning.expectedOverflowTime && (
                        <div className="flex justify-between">
                          <span>EXPECTED OVERFLOW:</span>
                          <span className="text-white font-bold">{aiReasoning.expectedOverflowTime}</span>
                        </div>
                      )}
                      
                      {aiReasoning.assignedStaff && (
                        <div className="flex justify-between">
                          <span>OPTIMIZED STAFF:</span>
                          <span className="text-cyan-400 font-bold">{aiReasoning.assignedStaff}</span>
                        </div>
                      )}

                      {aiReasoning.priorityBins && aiReasoning.priorityBins.length > 0 && (
                        <div className="flex justify-between">
                          <span>PRIORITY BINS:</span>
                          <span className="text-slate-300 font-bold">{aiReasoning.priorityBins.join(", ")}</span>
                        </div>
                      )}
                      
                      {aiReasoning.cleaningRoute && aiReasoning.cleaningRoute.length > 0 && (
                        <div>
                          <span className="block mb-0.5">OPTIMIZED ROUTE:</span>
                          <span className="text-emerald-400 font-semibold block truncate">
                            {aiReasoning.cleaningRoute.join(" → ")}
                          </span>
                        </div>
                      )}
                      
                      {aiReasoning.whyOptimal && (
                        <div className="bg-white/[0.02] border border-white/[0.04] p-1.5 rounded text-slate-300 mt-1 leading-normal">
                          <strong className="text-cyan-400 uppercase text-[8px] block mb-0.5">Allocation Reason:</strong>
                          {aiReasoning.whyOptimal}
                        </div>
                      )}
                    </div>

                    {/* Response Metadata Banner */}
                    {aiReasoning.metadata && (
                      <div className="mt-2.5 pt-2.5 border-t border-cyan-500/10 grid grid-cols-2 gap-y-1 gap-x-2 text-[8px] font-mono text-slate-500 uppercase">
                        <div className="truncate">🤖 Model: <span className="text-cyan-400 font-bold">{aiReasoning.metadata.modelUsed}</span></div>
                        <div>🎯 Conf: <span className="text-violet-400 font-bold">{aiReasoning.metadata.confidence}%</span></div>
                        <div>⚡ Time: <span className="text-emerald-400 font-bold">{aiReasoning.metadata.executionTime}s</span></div>
                        <div className="truncate">🧠 Level: <span className="text-amber-500 font-bold">{aiReasoning.metadata.reasoningLevel}</span></div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[10px] font-mono text-slate-500">Awaiting sensor data verification...</p>
                )}
              </div>
            </div>

            {/* Actions Footer */}
            <div className="pt-6 border-t border-white/[0.06] mt-4 space-y-2">
              <div className="text-[10px] text-slate-400 font-mono uppercase mb-1">Dispatch Cleaning Staff:</div>
              <div className="grid grid-cols-2 gap-2">
                {staff
                  .filter(c => c.status === 'Idle')
                  .slice(0, 2)
                  .map(cleaner => (
                    <Button
                      key={cleaner.id}
                      variant="outline"
                      size="sm"
                      onClick={() => handleDispatch(cleaner.id)}
                      className="text-[10px] font-mono justify-start h-8 px-2 border-white/5"
                    >
                      <ArrowRight className="h-3 w-3 text-cyan-400 mr-1 shrink-0" />
                      <span>{cleaner.name.split(' ')[1]}</span>
                    </Button>
                  ))}
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleManualClean}
                  className="flex-1 text-xs font-mono h-9 border-white/5 text-slate-400"
                >
                  MANUAL FLUSH
                </Button>
                <Button 
                  variant="glow" 
                  size="sm"
                  onClick={() => setSelectedBinId(null)}
                  className="flex-1 text-xs font-mono h-9"
                >
                  DESELECT
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 text-center flex flex-col items-center justify-center h-full text-slate-500 space-y-3 font-mono">
            <MapPin className="h-8 w-8 text-slate-700 animate-bounce" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-400">NO BIN SELECTED</p>
              <p className="text-[10px] max-w-[220px] mx-auto leading-normal">
                Click a bin node on the sensor grid layout map to inspect diagnostics and generate AI reasoning reports.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
