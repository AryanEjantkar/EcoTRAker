export type WasteType = 'Organic' | 'Recyclables' | 'Glass' | 'General';
export type BinPriority = 'Stable' | 'Warning' | 'Critical';
export type ZoneName = 'North Concours' | 'East Food Court' | 'Gate C' | 'VIP Suite' | 'Locker Rooms' | 'Press Center';

export interface SmartBin {
  id: string;
  zone: ZoneName;
  name: string;
  latitude: number;
  longitude: number;
  fillPercentage: number;
  temperature: number;
  crowdDensity: number;
  wasteType: WasteType;
  lastCleaned: string; // ISO String
  predictedOverflowTime: number; // minutes remaining
  priority: BinPriority;
  fillRate: number; // % increase per minute
}

export type StaffStatus = 'Idle' | 'En Route' | 'Cleaning' | 'Charging';

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  status: StaffStatus;
  battery: number; // for electric cart, 0-100
  latitude: number;
  longitude: number;
  completedJobs: number;
  currentTask: string | null;
  targetBinId: string | null;
  speed: number; // degrees per minute for simple simulation moving
}

export interface StadiumEvent {
  name: string;
  timeRemaining: number; // minutes until event change
  stage: 'Pre-Match' | 'First Half' | 'Halftime' | 'Second Half' | 'Post-Match';
  crowdFactor: number; // multiplier for fill rate
}

export interface OperationalAlert {
  id: string;
  timestamp: string;
  priority: 'High' | 'Medium' | 'Low';
  title: string;
  message: string;
  binId: string;
  resolved: boolean;
}

// Center of Lusail Stadium, Qatar (FIFA World Cup 2022 Final Venue)
export const LUSAIL_STADIUM_CENTER = {
  lat: 25.4211,
  lng: 51.4905
};

// Generate realistic bin names and offsets
const binLocations: { name: string; zone: ZoneName; latOffset: number; lngOffset: number; wasteType: WasteType }[] = [
  // East Food Court (High food waste - organic/recyclables)
  { name: "Food Court Entrance A", zone: "East Food Court", latOffset: 0.0008, lngOffset: 0.0009, wasteType: "Organic" },
  { name: "Burger Station Queue", zone: "East Food Court", latOffset: 0.0009, lngOffset: 0.0006, wasteType: "Recyclables" },
  { name: "Beverage Bar East", zone: "East Food Court", latOffset: 0.0007, lngOffset: 0.0008, wasteType: "Glass" },
  { name: "Shawarma Corner", zone: "East Food Court", latOffset: 0.0006, lngOffset: 0.0011, wasteType: "Organic" },
  { name: "Dessert Stall Lounge", zone: "East Food Court", latOffset: 0.0011, lngOffset: 0.0008, wasteType: "General" },
  { name: "Food Court Restrooms", zone: "East Food Court", latOffset: 0.0012, lngOffset: 0.0005, wasteType: "General" },
  { name: "East Dining Area 1", zone: "East Food Court", latOffset: 0.0005, lngOffset: 0.0013, wasteType: "Organic" },
  { name: "East Dining Area 2", zone: "East Food Court", latOffset: 0.0004, lngOffset: 0.0010, wasteType: "Recyclables" },
  
  // Gate C (High traffic, high bottles/general waste)
  { name: "Gate C Turnstiles 1-10", zone: "Gate C", latOffset: -0.0012, lngOffset: -0.0009, wasteType: "Recyclables" },
  { name: "Gate C Ticket Office", zone: "Gate C", latOffset: -0.0015, lngOffset: -0.0007, wasteType: "General" },
  { name: "Security Checkpoint C", zone: "Gate C", latOffset: -0.0010, lngOffset: -0.0012, wasteType: "General" },
  { name: "Gate C Information Desk", zone: "Gate C", latOffset: -0.0008, lngOffset: -0.0010, wasteType: "Recyclables" },
  { name: "Gate C Merch Booth", zone: "Gate C", latOffset: -0.0014, lngOffset: -0.0011, wasteType: "Glass" },
  { name: "Gate C Plaza Restrooms", zone: "Gate C", latOffset: -0.0009, lngOffset: -0.0014, wasteType: "General" },
  { name: "Gate C Escalator Entry", zone: "Gate C", latOffset: -0.0007, lngOffset: -0.0009, wasteType: "Recyclables" },
  
  // North Concours (General traffic)
  { name: "North Concours Section 102", zone: "North Concours", latOffset: 0.0014, lngOffset: -0.0005, wasteType: "General" },
  { name: "North Concours Section 105", zone: "North Concours", latOffset: 0.0015, lngOffset: -0.0001, wasteType: "Recyclables" },
  { name: "North Merch Megastore", zone: "North Concours", latOffset: 0.0012, lngOffset: -0.0008, wasteType: "General" },
  { name: "North Concours Concession", zone: "North Concours", latOffset: 0.0013, lngOffset: -0.0003, wasteType: "Organic" },
  { name: "North Concours Restrooms", zone: "North Concours", latOffset: 0.0016, lngOffset: -0.0006, wasteType: "General" },
  { name: "North Ramp Stairs", zone: "North Concours", latOffset: 0.0010, lngOffset: -0.0007, wasteType: "Recyclables" },
  { name: "Section 108 Entry", zone: "North Concours", latOffset: 0.0008, lngOffset: -0.0011, wasteType: "Glass" },
  { name: "North First Aid", zone: "North Concours", latOffset: 0.0009, lngOffset: -0.0004, wasteType: "General" },

  // VIP Suite (High recyclables/glass, cleaner general)
  { name: "VIP Lounge East Entrance", zone: "VIP Suite", latOffset: 0.0002, lngOffset: 0.0006, wasteType: "Glass" },
  { name: "VIP Lounge West Entrance", zone: "VIP Suite", latOffset: 0.0003, lngOffset: -0.0005, wasteType: "Glass" },
  { name: "Skybox Corridor North", zone: "VIP Suite", latOffset: 0.0004, lngOffset: 0.0002, wasteType: "Recyclables" },
  { name: "Skybox Corridor South", zone: "VIP Suite", latOffset: -0.0004, lngOffset: -0.0002, wasteType: "Recyclables" },
  { name: "Presidential Suite Lobby", zone: "VIP Suite", latOffset: 0.0001, lngOffset: 0.0001, wasteType: "General" },
  { name: "VIP Bar & Dining Room", zone: "VIP Suite", latOffset: -0.0001, lngOffset: 0.0004, wasteType: "Organic" },
  { name: "VIP Cigar Terrace", zone: "VIP Suite", latOffset: -0.0002, lngOffset: 0.0005, wasteType: "General" },
  { name: "VIP Champagne Lounge", zone: "VIP Suite", latOffset: 0.0000, lngOffset: -0.0004, wasteType: "Glass" },

  // Locker Rooms (Staff/teams, high plastic/organic)
  { name: "Home Team Dressing Room", zone: "Locker Rooms", latOffset: -0.0006, lngOffset: 0.0005, wasteType: "Organic" },
  { name: "Away Team Dressing Room", zone: "Locker Rooms", latOffset: -0.0007, lngOffset: -0.0005, wasteType: "Organic" },
  { name: "Referees Dressing Room", zone: "Locker Rooms", latOffset: -0.0008, lngOffset: 0.0000, wasteType: "Recyclables" },
  { name: "Medical/Physio Center", zone: "Locker Rooms", latOffset: -0.0005, lngOffset: 0.0003, wasteType: "General" },
  { name: "Warm-up Area North", zone: "Locker Rooms", latOffset: -0.0004, lngOffset: 0.0004, wasteType: "Recyclables" },
  { name: "Warm-up Area South", zone: "Locker Rooms", latOffset: -0.0004, lngOffset: -0.0004, wasteType: "Recyclables" },

  // Press Center (High paper, plastic, coffee cups)
  { name: "Media Workroom Center", zone: "Press Center", latOffset: -0.0003, lngOffset: -0.0009, wasteType: "Recyclables" },
  { name: "Press Conference Stage Left", zone: "Press Center", latOffset: -0.0004, lngOffset: -0.0011, wasteType: "General" },
  { name: "Media Lounge Coffee Bar", zone: "Press Center", latOffset: -0.0002, lngOffset: -0.0010, wasteType: "Organic" },
  { name: "Broadcast Booth Corridor", zone: "Press Center", latOffset: -0.0005, lngOffset: -0.0008, wasteType: "Recyclables" },
  { name: "Photographers Lounge", zone: "Press Center", latOffset: -0.0001, lngOffset: -0.0012, wasteType: "General" },
  { name: "Media Restrooms", zone: "Press Center", latOffset: -0.0006, lngOffset: -0.0010, wasteType: "General" },
];

export const generateInitialBins = (): SmartBin[] => {
  const bins: SmartBin[] = [];
  
  // We need at least 50 bins. We have 43 names mapped. Let's fill the rest dynamically.
  const fullLocations = [...binLocations];
  let extraCount = 1;
  while (fullLocations.length < 52) {
    const template = binLocations[fullLocations.length % binLocations.length];
    fullLocations.push({
      name: `${template.name} - Unit ${extraCount}`,
      zone: template.zone,
      latOffset: template.latOffset + (Math.random() - 0.5) * 0.0003,
      lngOffset: template.lngOffset + (Math.random() - 0.5) * 0.0003,
      wasteType: template.wasteType
    });
    extraCount++;
  }

  fullLocations.forEach((loc, index) => {
    const id = `B-${(index + 1).toString().padStart(2, '0')}`;
    
    // Give some bins higher initial fill levels for realistic dashboard risks
    let fillPercentage = Math.floor(Math.random() * 65) + 10; // 10% to 75%
    if (index === 2 || index === 8 || index === 15 || index === 25) {
      fillPercentage = Math.floor(Math.random() * 15) + 80; // 80% to 95%
    }

    const crowdDensity = Math.floor(Math.random() * 50) + 30; // 30% to 80%
    const temperature = Math.floor(Math.random() * 15) + 22; // 22C to 37C
    
    // Determine priority
    let priority: BinPriority = 'Stable';
    if (fillPercentage >= 85) priority = 'Critical';
    else if (fillPercentage >= 70) priority = 'Warning';

    // Base fill rate (% per minute)
    let fillRate = 0.2 + Math.random() * 0.8;
    if (loc.zone === 'East Food Court' || loc.zone === 'Gate C') {
      fillRate += 0.5; // faster filling in high-traffic zones
    }

    // Predict overflow time in minutes: (100 - fillPercentage) / fillRate
    const predictedOverflowTime = Math.ceil((100 - fillPercentage) / fillRate);

    // Last cleaned within past 1 to 4 hours
    const lastCleanedDate = new Date();
    lastCleanedDate.setMinutes(lastCleanedDate.getMinutes() - (60 + Math.floor(Math.random() * 180)));

    bins.push({
      id,
      zone: loc.zone,
      name: loc.name,
      latitude: LUSAIL_STADIUM_CENTER.lat + loc.latOffset,
      longitude: LUSAIL_STADIUM_CENTER.lng + loc.lngOffset,
      fillPercentage,
      temperature,
      crowdDensity,
      wasteType: loc.wasteType,
      lastCleaned: lastCleanedDate.toISOString(),
      predictedOverflowTime,
      priority,
      fillRate
    });
  });

  return bins;
};

export const initialStaff: StaffMember[] = [
  {
    id: "ST-01",
    name: "J. Morrison",
    role: "Senior Cleaner (Cart 1)",
    status: "Idle",
    battery: 92,
    latitude: LUSAIL_STADIUM_CENTER.lat - 0.001,
    longitude: LUSAIL_STADIUM_CENTER.lng - 0.001,
    completedJobs: 14,
    currentTask: null,
    targetBinId: null,
    speed: 0.0004 // moves fast (cart)
  },
  {
    id: "ST-02",
    name: "A. Vance",
    role: "Lead Cleaner (Cart 2)",
    status: "Cleaning",
    battery: 68,
    latitude: LUSAIL_STADIUM_CENTER.lat + 0.0008,
    longitude: LUSAIL_STADIUM_CENTER.lng + 0.0009,
    completedJobs: 18,
    currentTask: "Clearing Food Court Entrance A",
    targetBinId: "B-01",
    speed: 0.0004
  },
  {
    id: "ST-03",
    name: "K. Chen",
    role: "Cleaner (Foot Patrol)",
    status: "Idle",
    battery: 100, // No cart battery, or full stamina
    latitude: LUSAIL_STADIUM_CENTER.lat + 0.0002,
    longitude: LUSAIL_STADIUM_CENTER.lng - 0.0003,
    completedJobs: 9,
    currentTask: null,
    targetBinId: null,
    speed: 0.00015 // slower foot speed
  },
  {
    id: "ST-04",
    name: "T. Harper",
    role: "Cleaner (Foot Patrol)",
    status: "En Route",
    battery: 100,
    latitude: LUSAIL_STADIUM_CENTER.lat - 0.0005,
    longitude: LUSAIL_STADIUM_CENTER.lng + 0.0005,
    completedJobs: 11,
    currentTask: "Responding to Bin B-09",
    targetBinId: "B-09",
    speed: 0.00015
  },
  {
    id: "ST-05",
    name: "M. Rossi",
    role: "Senior Cleaner (Cart 3)",
    status: "Idle",
    battery: 84,
    latitude: LUSAIL_STADIUM_CENTER.lat - 0.0002,
    longitude: LUSAIL_STADIUM_CENTER.lng - 0.0008,
    completedJobs: 15,
    currentTask: null,
    targetBinId: null,
    speed: 0.0004
  },
  {
    id: "ST-06",
    name: "S. Al-Thani",
    role: "Locker Room Specialist",
    status: "Charging",
    battery: 22, // Low battery, currently docked at charger
    latitude: LUSAIL_STADIUM_CENTER.lat - 0.0009,
    longitude: LUSAIL_STADIUM_CENTER.lng + 0.0002,
    completedJobs: 7,
    currentTask: "Cart Charging at Base",
    targetBinId: null,
    speed: 0
  }
];

export const initialEvent: StadiumEvent = {
  name: "FIFA World Cup Qatar vs Ecuador",
  timeRemaining: 15,
  stage: "First Half",
  crowdFactor: 1.2
};
