'use client';

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { 
  SmartBin, 
  StaffMember, 
  StadiumEvent, 
  OperationalAlert, 
  generateInitialBins, 
  initialStaff, 
  initialEvent,
  WasteType,
  BinPriority,
  ZoneName,
  LUSAIL_STADIUM_CENTER
} from './mockData';

interface RouteStats {
  estimatedTime: string;
  totalDistance: number; // km
  co2Saved: number; // kg
}

interface SimulatorContextType {
  bins: SmartBin[];
  staff: StaffMember[];
  event: StadiumEvent;
  alerts: OperationalAlert[];
  isSimulating: boolean;
  totalWasteCollected: number; // kg
  co2Saved: number; // kg
  ecoScore: number;
  routeStats: RouteStats;
  dispatchCleaner: (staffId: string, binId: string) => void;
  cleanBinDirectly: (binId: string) => void;
  toggleSimulation: () => void;
  resetSimulation: () => void;
  importBinsCSV: (newBins: SmartBin[]) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  selectedBinId: string | null;
  setSelectedBinId: (id: string | null) => void;
  aiStatus: {
    geminiFlash: string;
    geminiPro: string;
    deepseek: string;
    nemotron: string;
  };
  setAiStatus: React.Dispatch<React.SetStateAction<{
    geminiFlash: string;
    geminiPro: string;
    deepseek: string;
    nemotron: string;
  }>>;
}

const SimulatorContext = createContext<SimulatorContextType | undefined>(undefined);

export const SimulatorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [bins, setBins] = useState<SmartBin[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [event, setEvent] = useState<StadiumEvent>(initialEvent);
  const [alerts, setAlerts] = useState<OperationalAlert[]>([]);
  const [isSimulating, setIsSimulating] = useState(true);
  const [totalWasteCollected, setTotalWasteCollected] = useState(12490); // starting base kg
  const [co2Saved, setCo2Saved] = useState(428.4); // starting base kg
  const [ecoScore, setEcoScore] = useState(88);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedBinId, setSelectedBinId] = useState<string | null>(null);

  const [aiStatus, setAiStatus] = useState({
    geminiFlash: 'Ready',
    geminiPro: 'Ready',
    deepseek: 'Ready',
    nemotron: 'Ready'
  });

  // Stats for the active route
  const [routeStats, setRouteStats] = useState<RouteStats>({
    estimatedTime: "4m 20s",
    totalDistance: 1.4,
    co2Saved: 12.4
  });

  // Track if initial load is done to avoid server/client hydration mismatch
  const [isLoaded, setIsLoaded] = useState(false);

  // Initialize state
  useEffect(() => {
    // Load from local storage or defaults
    const localBins = localStorage.getItem('ecoflow_bins');
    const localStaff = localStorage.getItem('ecoflow_staff');
    const localEvent = localStorage.getItem('ecoflow_event');
    const localAlerts = localStorage.getItem('ecoflow_alerts');
    const localStats = localStorage.getItem('ecoflow_stats');

    if (localBins) {
      setBins(JSON.parse(localBins));
    } else {
      setBins(generateInitialBins());
    }

    if (localStaff) {
      setStaff(JSON.parse(localStaff));
    } else {
      setStaff(initialStaff);
    }

    if (localEvent) {
      setEvent(JSON.parse(localEvent));
    } else {
      setEvent(initialEvent);
    }

    if (localAlerts) {
      setAlerts(JSON.parse(localAlerts));
    } else {
      // Generate some default active alerts
      const initialAlerts: OperationalAlert[] = [
        {
          id: "alt-01",
          timestamp: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
          priority: "High",
          title: "Critical Level Sector 7G",
          message: "Bin B-03 (East Dining Area 1) is at 90% fill. Organic Waste surge detected near Shawarma Corner.",
          binId: "B-03",
          resolved: false
        },
        {
          id: "alt-02",
          timestamp: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
          priority: "Medium",
          title: "Warning: Gate C Surge",
          message: "Bin B-09 (Gate C Turnstiles 1-10) reached 78% capacity. Rapid plastic cup accumulation.",
          binId: "B-09",
          resolved: false
        }
      ];
      setAlerts(initialAlerts);
    }

    if (localStats) {
      const stats = JSON.parse(localStats);
      setTotalWasteCollected(stats.totalWasteCollected);
      setCo2Saved(stats.co2Saved);
      setEcoScore(stats.ecoScore);
    }

    setIsLoaded(true);
  }, []);

  // Save changes to local storage
  useEffect(() => {
    if (!isLoaded) return;
    localStorage.setItem('ecoflow_bins', JSON.stringify(bins));
    localStorage.setItem('ecoflow_staff', JSON.stringify(staff));
    localStorage.setItem('ecoflow_event', JSON.stringify(event));
    localStorage.setItem('ecoflow_alerts', JSON.stringify(alerts));
    localStorage.setItem('ecoflow_stats', JSON.stringify({ totalWasteCollected, co2Saved, ecoScore }));
  }, [bins, staff, event, alerts, totalWasteCollected, co2Saved, ecoScore, isLoaded]);

  // Main simulation loop (Runs every 5 seconds)
  useEffect(() => {
    if (!isSimulating || !isLoaded) return;

    const interval = setInterval(() => {
      // 1. Advance Stadium Event Timer
      setEvent(prev => {
        let newTime = prev.timeRemaining - (5 / 60);
        let newStage = prev.stage;
        let newCrowdFactor = prev.crowdFactor;

        if (newTime <= 0) {
          // Cycle through stages
          if (prev.stage === 'Pre-Match') {
            newStage = 'First Half';
            newTime = 45;
            newCrowdFactor = 1.3;
          } else if (prev.stage === 'First Half') {
            newStage = 'Halftime';
            newTime = 15;
            newCrowdFactor = 2.1; // Halftime food/drink surge!
          } else if (prev.stage === 'Halftime') {
            newStage = 'Second Half';
            newTime = 45;
            newCrowdFactor = 1.2;
          } else if (prev.stage === 'Second Half') {
            newStage = 'Post-Match';
            newTime = 60;
            newCrowdFactor = 1.8; // Post-match departure surge!
          } else {
            newStage = 'Pre-Match';
            newTime = 30;
            newCrowdFactor = 0.8;
          }
        }

        return {
          ...prev,
          timeRemaining: Number(newTime.toFixed(2)),
          stage: newStage,
          crowdFactor: newCrowdFactor
        };
      });

      // 2. Update Bins State
      setBins(prevBins => {
        return prevBins.map(bin => {
          // Crowd density fluctuates slightly (-3% to +3%)
          const densityChange = Math.floor(Math.random() * 7) - 3;
          const newCrowdDensity = Math.max(10, Math.min(100, bin.crowdDensity + densityChange));
          
          // Temperature fluctuates slightly (-0.5C to +0.5C)
          const tempChange = (Math.random() * 1.0) - 0.5;
          const newTemp = Number(Math.max(15, Math.min(48, bin.temperature + tempChange)).toFixed(1));

          // Calculate how much the bin fills in 5 seconds
          // base rate * crowd density factor * event factor
          // We adjust the multiplier to fit a 5-sec step
          const densityMultiplier = newCrowdDensity / 50;
          const tickIncrease = (bin.fillRate * event.crowdFactor * densityMultiplier) * (5 / 60) * 4; // amplified for faster demonstration
          const newFill = Number(Math.min(100, bin.fillPercentage + tickIncrease).toFixed(1));

          // Priority logic
          let priority: BinPriority = 'Stable';
          if (newFill >= 85) priority = 'Critical';
          else if (newFill >= 70) priority = 'Warning';

          // Predicted minutes to overflow
          const effectiveFillRate = bin.fillRate * event.crowdFactor * densityMultiplier;
          const newPredict = effectiveFillRate > 0 
            ? Math.max(1, Math.ceil((100 - newFill) / effectiveFillRate)) 
            : 999;

          // Alert generation if it just became Critical
          if (newFill >= 85 && bin.fillPercentage < 85) {
            triggerAlert(bin.id, newFill, bin.zone, bin.name);
          }

          return {
            ...bin,
            fillPercentage: newFill,
            crowdDensity: newCrowdDensity,
            temperature: newTemp,
            priority,
            predictedOverflowTime: newPredict
          };
        });
      });

      // 3. Update Staff State and Movement
      setStaff(prevStaff => {
        return prevStaff.map(cleaner => {
          let { status, latitude, longitude, battery, completedJobs, currentTask, targetBinId } = cleaner;

          // Handle Cart Charging
          if (status === 'Charging') {
            const newBattery = Math.min(100, battery + 5);
            const isDone = newBattery >= 100;
            return {
              ...cleaner,
              battery: newBattery,
              status: isDone ? 'Idle' : 'Charging',
              currentTask: isDone ? null : 'Cart Charging at Base'
            };
          }

          // Handle Cleaners En Route
          if (status === 'En Route' && targetBinId) {
            // Find bin location
            // Using a ref or setting state, we get it from inside. Since we map over bins, we'll retrieve it:
            // But we don't have direct access here easily unless we fetch it from the previous state bins.
            // Let's find it.
            let targetBin: SmartBin | undefined;
            setBins(currentBins => {
              targetBin = currentBins.find(b => b.id === targetBinId);
              return currentBins;
            });

            if (targetBin) {
              const dLat = targetBin.latitude - latitude;
              const dLng = targetBin.longitude - longitude;
              const distance = Math.sqrt(dLat * dLat + dLng * dLng);

              // Battery drain (electric carts drain battery while moving)
              const newBattery = cleaner.role.includes("Cart") 
                ? Math.max(0, battery - 0.2) 
                : battery;

              if (distance < 0.00015) {
                // Arrived!
                status = 'Cleaning';
                currentTask = `Clearing ${targetBin.name}`;
              } else {
                // Move towards target
                const step = cleaner.speed;
                const ratio = Math.min(1, step / distance);
                latitude += dLat * ratio;
                longitude += dLng * ratio;
              }

              return {
                ...cleaner,
                latitude: Number(latitude.toFixed(6)),
                longitude: Number(longitude.toFixed(6)),
                status,
                battery: Number(newBattery.toFixed(1)),
                currentTask
              };
            }
          }

          // Handle Cleaners Cleaning
          if (status === 'Cleaning' && targetBinId) {
            // Clean the bin
            setBins(currentBins => {
              return currentBins.map(b => {
                if (b.id === targetBinId) {
                  // Track waste collected
                  const binWaste = Math.round(50 * (b.fillPercentage / 100)); // ~50kg max cap
                  setTotalWasteCollected(w => w + binWaste);
                  // Recycle / CO2 Saved calculations
                  const co2Multiplier = b.wasteType === 'Recyclables' ? 1.5 : b.wasteType === 'Organic' ? 0.8 : b.wasteType === 'Glass' ? 1.2 : 0.4;
                  setCo2Saved(c => Number((c + binWaste * co2Multiplier * 0.1).toFixed(1)));
                  
                  return {
                    ...b,
                    fillPercentage: 0,
                    priority: 'Stable',
                    lastCleaned: new Date().toISOString(),
                    predictedOverflowTime: 120
                  };
                }
                return b;
              });
            });

            // Mark alert as resolved
            setAlerts(currAlerts => {
              return currAlerts.map(alt => {
                if (alt.binId === targetBinId && !alt.resolved) {
                  return { ...alt, resolved: true };
                }
                return alt;
              });
            });

            // Increment cleaner status
            return {
              ...cleaner,
              status: 'Idle',
              currentTask: null,
              targetBinId: null,
              completedJobs: completedJobs + 1
            };
          }

          // Automatically direct low battery carts to charge
          if (cleaner.role.includes("Cart") && battery < 15 && status !== 'En Route') {
            return {
              ...cleaner,
              status: 'Charging',
              currentTask: 'Cart Charging at Base',
              targetBinId: null,
              // Move back to charger base coords
              latitude: LUSAIL_STADIUM_CENTER.lat - 0.0009,
              longitude: LUSAIL_STADIUM_CENTER.lng + 0.0002
            };
          }

          return cleaner;
        });
      });

      // 4. Slightly modulate Eco Score based on average fill percentage of the stadium
      setBins(currBins => {
        const avgFill = currBins.reduce((acc, b) => acc + b.fillPercentage, 0) / currBins.length;
        const criticalCount = currBins.filter(b => b.priority === 'Critical').length;
        let score = 98 - (avgFill * 0.2) - (criticalCount * 2);
        setEcoScore(Math.max(50, Math.min(100, Math.round(score))));
        return currBins;
      });

    }, 5000);

    return () => clearInterval(interval);
  }, [isSimulating, event, isLoaded]);

  // Trigger real-time intelligent alert
  const triggerAlert = (binId: string, fill: number, zone: ZoneName, name: string) => {
    const alertId = `alt-${Date.now()}`;
    const newAlert: OperationalAlert = {
      id: alertId,
      timestamp: new Date().toISOString(),
      priority: "High",
      title: `Critical Alert: ${binId} Overflow Risk`,
      message: `Bin ${binId} (${name}) in ${zone} is at ${fill}% capacity. A sudden influx has occurred due to nearby crowd dynamics. Immediate dispatch required.`,
      binId,
      resolved: false
    };

    setAlerts(prev => [newAlert, ...prev].slice(0, 30)); // limit to 30 history
  };

  // Dispatch a cleaner to a specific bin
  const dispatchCleaner = (staffId: string, binId: string) => {
    setStaff(prevStaff => {
      return prevStaff.map(cleaner => {
        if (cleaner.id === staffId) {
          // If cleaner is busy, don't allow double tasking unless resetting
          return {
            ...cleaner,
            status: 'En Route',
            targetBinId: binId,
            currentTask: `Responding to Bin ${binId}`
          };
        }
        return cleaner;
      });
    });

    // Update alert status or message log
    setAlerts(prev => {
      return prev.map(alt => {
        if (alt.binId === binId && !alt.resolved) {
          return {
            ...alt,
            message: `${alt.message} [DISPATCHED: ${staffId}]`
          };
        }
        return alt;
      });
    });

    // Re-calculate mock routing metrics for priority sequence display
    const dist = Number((0.5 + Math.random() * 1.5).toFixed(1));
    const timeMins = Math.ceil(dist / 0.3); // simple routing math
    const carbon = Number((dist * 0.6).toFixed(1));

    setRouteStats({
      estimatedTime: `${timeMins}m ${Math.floor(Math.random() * 60)}s`,
      totalDistance: dist,
      co2Saved: carbon
    });
  };

  // Immediate Clean for testing
  const cleanBinDirectly = (binId: string) => {
    setBins(prevBins => {
      return prevBins.map(bin => {
        if (bin.id === binId) {
          const binWaste = Math.round(50 * (bin.fillPercentage / 100));
          setTotalWasteCollected(w => w + binWaste);
          const co2Multiplier = bin.wasteType === 'Recyclables' ? 1.5 : bin.wasteType === 'Organic' ? 0.8 : bin.wasteType === 'Glass' ? 1.2 : 0.4;
          setCo2Saved(c => Number((c + binWaste * co2Multiplier * 0.1).toFixed(1)));
          return {
            ...bin,
            fillPercentage: 0,
            priority: 'Stable',
            lastCleaned: new Date().toISOString(),
            predictedOverflowTime: 120
          };
        }
        return bin;
      });
    });

    setAlerts(prev => {
      return prev.map(alt => {
        if (alt.binId === binId && !alt.resolved) {
          return { ...alt, resolved: true };
        }
        return alt;
      });
    });
  };

  const toggleSimulation = () => setIsSimulating(!isSimulating);

  const resetSimulation = () => {
    localStorage.removeItem('ecoflow_bins');
    localStorage.removeItem('ecoflow_staff');
    localStorage.removeItem('ecoflow_event');
    localStorage.removeItem('ecoflow_alerts');
    localStorage.removeItem('ecoflow_stats');
    setBins(generateInitialBins());
    setStaff(initialStaff);
    setEvent(initialEvent);
    setAlerts([]);
    setTotalWasteCollected(12490);
    setCo2Saved(428.4);
    setEcoScore(88);
  };

  const importBinsCSV = (newBins: SmartBin[]) => {
    setBins(newBins);
  };

  return (
    <SimulatorContext.Provider value={{
      bins,
      staff,
      event,
      alerts,
      isSimulating,
      totalWasteCollected,
      co2Saved,
      ecoScore,
      routeStats,
      dispatchCleaner,
      cleanBinDirectly,
      toggleSimulation,
      resetSimulation,
      importBinsCSV,
      activeTab,
      setActiveTab,
      selectedBinId,
      setSelectedBinId,
      aiStatus,
      setAiStatus
    }}>
      {isLoaded && children}
    </SimulatorContext.Provider>
  );
};

export const useSimulator = () => {
  const context = useContext(SimulatorContext);
  if (!context) {
    throw new Error('useSimulator must be used within a SimulatorProvider');
  }
  return context;
};
