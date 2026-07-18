'use client';

import React, { useState, useRef } from 'react';
import { useSimulator } from '@/lib/store';
import { 
  Upload, 
  Download, 
  Printer, 
  Search, 
  Trash2, 
  RefreshCw,
  FileSpreadsheet,
  CheckCircle,
  Database,
  Filter
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import Papa from 'papaparse';
import { SmartBin, WasteType, BinPriority, ZoneName } from '@/lib/mockData';

export const SettingsView: React.FC = () => {
  const { bins, importBinsCSV, resetSimulation, cleanBinDirectly, setAiStatus } = useSimulator();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [zoneFilter, setZoneFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [csvAnalysis, setCsvAnalysis] = useState<{
    wasteHotspots: string[];
    peakCrowdAnalysis: string;
    overflowTrends: string[];
    historicalInsights: string[];
    futurePredictions: string;
    csvAnalytics: string;
    recommendations?: string[];
    metadata?: {
      modelUsed: string;
      confidence: number;
      executionTime: number;
      reasoningLevel: string;
    };
  } | null>(null);
  const [csvLoading, setCsvLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // 1. Filter Bins
  const filteredBins = bins.filter(bin => {
    const matchesSearch = bin.id.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          bin.name.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesZone = zoneFilter === 'all' || bin.zone === zoneFilter;
    const matchesPriority = priorityFilter === 'all' || bin.priority === priorityFilter;
    const matchesType = typeFilter === 'all' || bin.wasteType === typeFilter;

    return matchesSearch && matchesZone && matchesPriority && matchesType;
  });

  // 2. Export Bins as CSV
  const handleExportCSV = () => {
    const csvContent = Papa.unparse(bins);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `ecoflow_telemetry_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 3. Handle CSV File Import
  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadStatus("Processing CSV upload...");
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const parsedData = results.data as any[];
          
          // Basic validation & formatting
          const validatedBins: SmartBin[] = parsedData.map((row, index) => {
            if (!row.id || !row.zone || !row.name || row.fillPercentage === undefined) {
              throw new Error(`Missing key fields at row ${index + 1}`);
            }

            return {
              id: row.id,
              zone: row.zone as ZoneName,
              name: row.name,
              latitude: parseFloat(row.latitude) || 25.4211,
              longitude: parseFloat(row.longitude) || 51.4905,
              fillPercentage: Math.max(0, Math.min(100, parseFloat(row.fillPercentage) || 0)),
              temperature: parseFloat(row.temperature) || 28.5,
              crowdDensity: parseInt(row.crowdDensity) || 50,
              wasteType: (row.wasteType || 'General') as WasteType,
              lastCleaned: row.lastCleaned || new Date().toISOString(),
              predictedOverflowTime: parseInt(row.predictedOverflowTime) || 60,
              priority: (row.priority || 'Stable') as BinPriority,
              fillRate: parseFloat(row.fillRate) || 0.5
            };
          });

          if (validatedBins.length < 5) {
            throw new Error("CSV dataset must contain at least 5 valid smart bin entries.");
          }

          importBinsCSV(validatedBins);
          setUploadStatus(`Success! Imported ${validatedBins.length} smart bins to telemetry database. Processing DeepSeek audit...`);

          setCsvLoading(true);
          setAiStatus(prev => ({ ...prev, deepseek: 'Analyzing CSV with DeepSeek...' }));

          fetch('/api/ai/router', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ bins: validatedBins, binsOnly: validatedBins, intent: 'CSV Analysis' }),
          })
            .then(res => {
              if (!res.ok) throw new Error('Analysis request failed');
              return res.json();
            })
            .then(result => {
              if (result.success) {
                setCsvAnalysis({
                  ...result.data,
                  metadata: result.metadata
                });
                setUploadStatus(`Success! Telemetry dataset verified and audited via DeepSeek V4 Pro.`);
              } else {
                throw new Error(result.error || 'Failed to analyze CSV');
              }
              setTimeout(() => setUploadStatus(null), 8000);
            })
            .catch(err => {
              console.error("DeepSeek CSV analysis failed:", err);
              setUploadStatus(`Telemetry imported, but DeepSeek audit failed. Using local rules.`);
            })
            .finally(() => {
              setCsvLoading(false);
              setAiStatus(prev => ({ ...prev, deepseek: 'Ready' }));
            });
        } catch (err: any) {
          console.error("CSV import error:", err);
          setUploadStatus(`Import Error: ${err.message || 'Malformed CSV format'}`);
        }
      }
    });
  };

  // 4. Download Mock CSV Template
  const handleDownloadTemplate = () => {
    const sampleData = [
      {
        id: "B-88",
        zone: "East Food Court",
        name: "Concession Corridor A",
        latitude: 25.4219,
        longitude: 51.4914,
        fillPercentage: 88,
        temperature: 31.4,
        crowdDensity: 85,
        wasteType: "Organic",
        lastCleaned: new Date().toISOString(),
        predictedOverflowTime: 9,
        priority: "Critical",
        fillRate: 1.2
      },
      {
        id: "B-89",
        zone: "Gate C",
        name: "North Turnstile Egress",
        latitude: 25.4201,
        longitude: 51.4893,
        fillPercentage: 42,
        temperature: 24.5,
        crowdDensity: 40,
        wasteType: "Recyclables",
        lastCleaned: new Date().toISOString(),
        predictedOverflowTime: 110,
        priority: "Stable",
        fillRate: 0.5
      }
    ];
    
    const csvContent = Papa.unparse(sampleData);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `ecoflow_template.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 5. Trigger Browser PDF Print Layout
  const handlePrintPDF = () => {
    window.print();
  };

  return (
    <div className="space-y-6 pb-20 print:bg-white print:text-black">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-white/[0.04] pb-3 print:hidden">
        <div>
          <h2 className="text-2xl font-bold text-white font-mono flex items-center gap-2">
            ADMIN DATA OPERATIONS
          </h2>
          <p className="text-slate-400 text-sm mt-0.5">Upload sensor datasets, audit active telemetry layers, and compile tournament reports.</p>
        </div>
        <div className="flex gap-2 mt-3 sm:mt-0">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleDownloadTemplate}
            className="text-xs font-mono border-white/10 text-slate-300"
          >
            <Download className="h-4 w-4 mr-1" />
            DOWNLOAD CSV TEMPLATE
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handlePrintPDF}
            className="text-xs font-mono border-white/10 text-slate-300"
          >
            <Printer className="h-4 w-4 mr-1" />
            COMPILE OPERATIONS PDF
          </Button>
        </div>
      </div>

      {/* Database control cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 print:hidden">
        
        {/* CSV Import card */}
        <Card className="glass-panel">
          <CardHeader className="py-4 border-b border-white/[0.04]">
            <CardTitle className="text-xs font-mono text-slate-200 flex items-center gap-1.5">
              <Upload className="h-4 w-4 text-cyan-400" />
              CSV DATASET IMPORTER
            </CardTitle>
            <CardDescription className="text-[10px]">Replace live stadium sensor variables using batch data.</CardDescription>
          </CardHeader>
          <CardContent className="p-4 space-y-4">
            <input 
              type="file" 
              accept=".csv" 
              ref={fileInputRef} 
              onChange={handleCSVUpload} 
              className="hidden" 
            />
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="border border-dashed border-white/10 hover:border-cyan-400/50 bg-white/[0.01] hover:bg-cyan-500/[0.02] rounded-xl py-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300"
            >
              <FileSpreadsheet className="h-8 w-8 text-slate-500 mb-2" />
              <span className="text-[10px] font-mono text-slate-300">DRAG CSV OR CLICK TO BROWSE</span>
            </div>

            {uploadStatus && (
              <div className="p-2.5 rounded bg-white/[0.02] border border-white/5 text-[9px] font-mono text-cyan-400 leading-normal">
                {uploadStatus}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Database Stats Card */}
        <Card className="glass-panel">
          <CardHeader className="py-4 border-b border-white/[0.04]">
            <CardTitle className="text-xs font-mono text-slate-200 flex items-center gap-1.5">
              <Database className="h-4.5 w-4.5 text-emerald-400" />
              NODE REGISTRY METADATA
            </CardTitle>
            <CardDescription className="text-[10px]">Database connection payload summaries.</CardDescription>
          </CardHeader>
          <CardContent className="p-4 space-y-3 font-mono text-[10px] text-slate-400">
            <div className="flex justify-between border-b border-white/[0.04] pb-2">
              <span>ACTIVE SCHEMA:</span>
              <span className="text-white font-bold">ECO_FLOW_SMART_BINS</span>
            </div>
            <div className="flex justify-between border-b border-white/[0.04] pb-2">
              <span>REGISTERED NODES:</span>
              <span className="text-white font-bold">{bins.length} Telemetry Nodes</span>
            </div>
            <div className="flex justify-between">
              <span>VERIFIED GPS DRIFT:</span>
              <span className="text-emerald-400 font-bold">± 0.02 meters (RTK)</span>
            </div>
          </CardContent>
        </Card>

        {/* Actions panel */}
        <Card className="glass-panel">
          <CardHeader className="py-4 border-b border-white/[0.04]">
            <CardTitle className="text-xs font-mono text-slate-200 flex items-center gap-1.5">
              <RefreshCw className="h-4.5 w-4.5 text-cyan-400" />
              TELEMETRY LOG OPERATIONS
            </CardTitle>
            <CardDescription className="text-[10px]">Purge logs or backup sensor states.</CardDescription>
          </CardHeader>
          <CardContent className="p-4 space-y-2">
            <Button 
              variant="outline" 
              onClick={handleExportCSV}
              className="w-full text-xs font-mono h-9 justify-start border-white/5"
            >
              <Download className="h-3.5 w-3.5 mr-2 text-cyan-400" />
              BACKUP SENSOR GRID TO CSV
            </Button>
            
            <Button 
              variant="destructive" 
              onClick={resetSimulation}
              className="w-full text-xs font-mono h-9 justify-start"
            >
              <Trash2 className="h-3.5 w-3.5 mr-2" />
              RESET TELEMETRY SIMULATOR
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* DeepSeek CSV Analysis Result Card */}
      {csvAnalysis && (
        <Card className="glass-panel border-cyan-500/20 bg-cyan-950/[0.01] print:hidden">
          <CardHeader className="py-4 border-b border-white/[0.04] flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-xs font-mono text-cyan-400 flex items-center gap-1.5 uppercase">
                <CheckCircle className="h-4.5 w-4.5 text-cyan-400 shrink-0 animate-pulse" />
                DeepSeek V4 Pro - Telemetry Dataset Audit
              </CardTitle>
              <CardDescription className="text-[10px]">
                Machine-learning analysis generated from recently uploaded CSV sensor registry data.
              </CardDescription>
            </div>
            <button 
              onClick={() => setCsvAnalysis(null)}
              className="text-slate-500 hover:text-slate-300 text-xs font-mono px-2 py-1 rounded hover:bg-white/5 cursor-pointer"
            >
              CLEAR
            </button>
          </CardHeader>
          <CardContent className="p-5 font-mono text-[11px] leading-relaxed text-slate-300">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
              {/* Left Column: Metrics and Hotspots */}
              <div className="space-y-4">
                <div>
                  <span className="text-white font-bold block uppercase border-b border-white/[0.04] pb-1 mb-1 text-[10px] tracking-wider text-cyan-400">
                    Waste Hotspots
                  </span>
                  <ul className="list-disc pl-4 space-y-1">
                    {csvAnalysis.wasteHotspots.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <span className="text-white font-bold block uppercase border-b border-white/[0.04] pb-1 mb-1 text-[10px] tracking-wider text-cyan-400">
                    Peak Crowd Analysis
                  </span>
                  <p>{csvAnalysis.peakCrowdAnalysis}</p>
                </div>

                <div>
                  <span className="text-white font-bold block uppercase border-b border-white/[0.04] pb-1 mb-1 text-[10px] tracking-wider text-cyan-400">
                    Future Predictions
                  </span>
                  <span className="text-sm font-bold text-cyan-300 block">{csvAnalysis.futurePredictions}</span>
                </div>
              </div>

              {/* Right Column: Trends and Analytics */}
              <div className="space-y-4">
                <div>
                  <span className="text-white font-bold block uppercase border-b border-white/[0.04] pb-1 mb-1 text-[10px] tracking-wider text-cyan-400">
                    Overflow Rate Trends
                  </span>
                  <ul className="list-disc pl-4 space-y-1">
                    {csvAnalysis.overflowTrends.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>

                {csvAnalysis.historicalInsights && csvAnalysis.historicalInsights.length > 0 && (
                  <div>
                    <span className="text-white font-bold block uppercase border-b border-white/[0.04] pb-1 mb-1 text-[10px] tracking-wider text-cyan-400">
                      Historical Insights
                    </span>
                    <ul className="list-disc pl-4 space-y-1">
                      {csvAnalysis.historicalInsights.map((ins, i) => (
                        <li key={i}>{ins}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <span className="text-white font-bold block uppercase border-b border-white/[0.04] pb-1 mb-1 text-[10px] tracking-wider text-cyan-400">
                    CSV Telemetry Analytics
                  </span>
                  <p>{csvAnalysis.csvAnalytics}</p>
                </div>
              </div>
            </div>

            {/* Response Metadata Banner */}
            {csvAnalysis.metadata && (
              <div className="pt-2.5 border-t border-cyan-500/10 grid grid-cols-2 md:grid-cols-4 gap-y-1.5 gap-x-2.5 text-[8px] font-mono text-slate-500 uppercase">
                <div className="truncate">🤖 Model: <span className="text-cyan-400 font-bold">{csvAnalysis.metadata.modelUsed}</span></div>
                <div>🎯 Confidence: <span className="text-violet-400 font-bold">{csvAnalysis.metadata.confidence}%</span></div>
                <div>⚡ Time: <span className="text-emerald-400 font-bold">{csvAnalysis.metadata.executionTime}s</span></div>
                <div className="truncate">🧠 Level: <span className="text-amber-500 font-bold">{csvAnalysis.metadata.reasoningLevel}</span></div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Printable summary section (displays nice layout on printing) */}
      <div className="hidden print:block space-y-6 p-8 font-mono text-xs">
        <div className="border-b-2 border-black pb-4 text-center">
          <h1 className="text-xl font-bold">ECOFLOW AI - TOURNAMENT OPERATIONS COMPLIANCE SHEET</h1>
          <p className="text-[10px] mt-1">LUSAIL STADIUM OPERATIONS COMMAND CENTER</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>**Active Match:** FIFA World Cup Group Stage</div>
          <div>**Total Reporting Sensors:** {bins.length} Smart Bins</div>
          <div>**Current Average Capacity:** {Math.round(bins.reduce((a,b)=>a+b.fillPercentage,0)/bins.length)}%</div>
          <div>**Outstanding Overflow Threats:** {bins.filter(b=>b.priority==='Critical').length} Critical Nodes</div>
        </div>
        <table className="w-full border-collapse border border-black mt-4">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-black p-1 text-left">ID</th>
              <th className="border border-black p-1 text-left">Zone</th>
              <th className="border border-black p-1 text-left">Capacity</th>
              <th className="border border-black p-1 text-left">Type</th>
              <th className="border border-black p-1 text-left">Priority</th>
            </tr>
          </thead>
          <tbody>
            {bins.slice(0, 20).map(b => (
              <tr key={b.id}>
                <td className="border border-black p-1">{b.id}</td>
                <td className="border border-black p-1">{b.zone}</td>
                <td className="border border-black p-1">{b.fillPercentage}%</td>
                <td className="border border-black p-1">{b.wasteType}</td>
                <td className="border border-black p-1">{b.priority}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[9px] text-gray-500 mt-6 text-center">*** END OF SUMMARIZED REPORT ***</p>
      </div>

      {/* Grid Database Table (Interactive Master) */}
      <Card className="glass-panel print:hidden">
        <CardHeader className="py-4 border-b border-white/[0.04] space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <CardTitle className="text-sm font-mono text-slate-300">MASTER SENSOR REGISTRY DATABASE</CardTitle>
              <CardDescription className="text-xs">
                Query, filter, and manually clear individual connected nodes.
              </CardDescription>
            </div>
            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search Bin ID or Name..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-white/[0.08] hover:border-white/15 focus:border-cyan-500/50 rounded-lg h-9 pl-9 pr-4 text-xs text-slate-200 font-mono focus:outline-none placeholder:text-slate-500"
              />
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap gap-3 text-xs font-mono pt-1">
            <div className="flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-slate-500" />
              <span className="text-[10px] text-slate-400">FILTERS:</span>
            </div>
            
            {/* Zone filter */}
            <select 
              value={zoneFilter} 
              onChange={e => setZoneFilter(e.target.value)}
              className="bg-slate-950 border border-white/10 rounded h-7 px-2 text-[10px] text-slate-300 focus:outline-none"
            >
              <option value="all">All Zones</option>
              <option value="East Food Court">East Food Court</option>
              <option value="Gate C">Gate C</option>
              <option value="North Concours">North Concours</option>
              <option value="VIP Suite">VIP Suite</option>
              <option value="Locker Rooms">Locker Rooms</option>
              <option value="Press Center">Press Center</option>
            </select>

            {/* Priority filter */}
            <select 
              value={priorityFilter} 
              onChange={e => setPriorityFilter(e.target.value)}
              className="bg-slate-950 border border-white/10 rounded h-7 px-2 text-[10px] text-slate-300 focus:outline-none"
            >
              <option value="all">All Priorities</option>
              <option value="Stable">Stable</option>
              <option value="Warning">Warning</option>
              <option value="Critical">Critical</option>
            </select>

            {/* Waste Type filter */}
            <select 
              value={typeFilter} 
              onChange={e => setTypeFilter(e.target.value)}
              className="bg-slate-950 border border-white/10 rounded h-7 px-2 text-[10px] text-slate-300 focus:outline-none"
            >
              <option value="all">All Waste Types</option>
              <option value="Organic">Organic</option>
              <option value="Recyclables">Recyclables</option>
              <option value="Glass">Glass</option>
              <option value="General">General</option>
            </select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono">
              <thead>
                <tr className="border-b border-white/[0.06] bg-white/[0.01] text-[10px] text-slate-500 font-bold uppercase tracking-wider text-left">
                  <th className="p-3">ID</th>
                  <th className="p-3">Name</th>
                  <th className="p-3">Zone</th>
                  <th className="p-3">Fill %</th>
                  <th className="p-3">Temp</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Priority</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {filteredBins.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-slate-500 text-xs">
                      No matching smart nodes found in registry.
                    </td>
                  </tr>
                ) : (
                  filteredBins.map(bin => {
                    const priorityVariant = bin.priority === 'Critical' ? 'critical' : bin.priority === 'Warning' ? 'warning' : 'stable';
                    return (
                      <tr key={bin.id} className="hover:bg-white/[0.01] text-slate-300">
                        <td className="p-3 font-bold text-white">{bin.id}</td>
                        <td className="p-3">{bin.name}</td>
                        <td className="p-3 text-[11px]">{bin.zone}</td>
                        <td className="p-3">
                          <span className={bin.fillPercentage >= 85 ? 'text-red-400 font-bold' : bin.fillPercentage >= 70 ? 'text-amber-400' : 'text-slate-300'}>
                            {bin.fillPercentage}%
                          </span>
                        </td>
                        <td className="p-3">{bin.temperature}°C</td>
                        <td className="p-3">{bin.wasteType}</td>
                        <td className="p-3">
                          <Badge variant={priorityVariant} className="text-[9px] px-2 py-0.2">
                            {bin.priority}
                          </Badge>
                        </td>
                        <td className="p-3 text-right">
                          <Button 
                            variant="destructive" 
                            size="sm" 
                            onClick={() => {
                              cleanBinDirectly(bin.id);
                              alert(`Manually flushed Bin ${bin.id}`);
                            }}
                            className="text-[9px] h-6 font-mono px-2"
                          >
                            CLEAN
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
