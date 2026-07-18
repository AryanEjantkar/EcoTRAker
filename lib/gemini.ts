import { GoogleGenAI } from '@google/genai';
import { SmartBin, StaffMember, StadiumEvent } from './mockData';

// Initialize the Gemini client if the key exists
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  try {
    return new GoogleGenAI({ apiKey });
  } catch (error) {
    console.error("Failed to initialize GoogleGenAI client:", error);
    return null;
  }
};

export interface OverflowExplanation {
  predictionText: string;
  reasons: string[];
  recommendedAction: string;
}

/**
 * Calculates straight line distance between two points in meters (approximate)
 */
export const calculateDistanceMeters = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371e3; // Earth's radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c); // in meters
};

/**
 * Generates local expert-system analysis when Gemini API key is not set
 */
const generateLocalExplanation = (bin: SmartBin, allStaff: StaffMember[], event: StadiumEvent): OverflowExplanation => {
  // Find closest cleaner
  let closestStaff = allStaff[0];
  let minDistance = Infinity;

  allStaff.forEach(s => {
    if (s.status === 'Charging') return; // skip charging cleaners
    const dist = calculateDistanceMeters(bin.latitude, bin.longitude, s.latitude, s.longitude);
    if (dist < minDistance) {
      minDistance = dist;
      closestStaff = s;
    }
  });

  const minutesRemaining = bin.predictedOverflowTime;
  const predictionText = `Bin ${bin.id} is predicted to overflow within ${minutesRemaining} minutes.`;

  // Dynamic reasons based on event, zone and crowd density
  const reasons: string[] = [];
  
  if (bin.crowdDensity > 70) {
    reasons.push(`Crowd density around ${bin.zone} (${bin.name}) is exceptionally high at ${bin.crowdDensity}%.`);
  } else {
    reasons.push(`Crowd density in ${bin.zone} is currently at a moderate ${bin.crowdDensity}%.`);
  }

  if (event.stage === 'Halftime') {
    reasons.push(`Stadium is currently in Halftime. Historical concessions data indicates waste rates spike 3.5x near food courts during this 15-minute window.`);
  } else if (event.stage === 'First Half' || event.stage === 'Second Half') {
    if (event.timeRemaining < 10) {
      reasons.push(`Match segment approaching conclusion in ${Math.round(event.timeRemaining)} minutes. Crowd traffic starting to build near egress gates.`);
    } else {
      reasons.push(`Active match play (${event.stage}). Steady inflow of disposables from fans walking the concourses.`);
    }
  } else if (event.stage === 'Pre-Match') {
    reasons.push(`Pre-match gate ingress. Large queues near ticket checkpoints creating localized paper & beverage cup surges.`);
  } else if (event.stage === 'Post-Match') {
    reasons.push(`Post-match egress in progress. High density accumulation of commercial wrappers and plastic bottles near stadium gates.`);
  }

  // Waste type factors
  if (bin.wasteType === 'Organic') {
    reasons.push(`Food outlets around this zone are experiencing a high volume of orders, resulting in accelerated organic food waste accumulation.`);
  } else if (bin.wasteType === 'Recyclables') {
    reasons.push(`High distribution of PET plastic beverage bottles and cardboard cartons in Sector corridors.`);
  } else if (bin.wasteType === 'Glass') {
    reasons.push(`VIP beverage lounge serving premium drinks, resulting in higher glass bin usage.`);
  } else {
    reasons.push(`General rubbish bin experiencing standard operational discard patterns.`);
  }

  // Operational proximity
  reasons.push(`Cleaning team "${closestStaff?.name || 'Staff'}" is located only ${minDistance} meters away in ${closestStaff?.status === 'Idle' ? 'Idle status' : 'Active status'}.`);

  const recommendedAction = closestStaff 
    ? `Dispatch ${closestStaff.name} (${closestStaff.role}) immediately to clear Bin ${bin.id}.`
    : `Alert the nearest supervisor to dispatch a foot patrol team to Bin ${bin.id}.`;

  return {
    predictionText,
    reasons,
    recommendedAction
  };
};

/**
 * AI-powered explanation of why a bin is overflowing
 */
export const explainBinOverflow = async (
  bin: SmartBin,
  allStaff: StaffMember[],
  event: StadiumEvent
): Promise<OverflowExplanation> => {
  const client = getGeminiClient();

  if (!client) {
    // Return high-quality mock reasoning matching FIFA dashboard requirements
    return generateLocalExplanation(bin, allStaff, event);
  }

  try {
    const closestStaff = allStaff.map(s => ({
      name: s.name,
      role: s.role,
      status: s.status,
      distanceMeters: calculateDistanceMeters(bin.latitude, bin.longitude, s.latitude, s.longitude)
    })).sort((a, b) => a.distanceMeters - b.distanceMeters)[0];

    const prompt = `
You are the AI Command Center engine for a FIFA World Cup Stadium's smart operations dashboard.
Explain why Bin ${bin.id} in the zone "${bin.zone}" at "${bin.name}" is filling up.

Current Bin State:
- Fill level: ${bin.fillPercentage}%
- Waste Type: ${bin.wasteType}
- Temperature: ${bin.temperature}°C
- Current local crowd density: ${bin.crowdDensity}%
- Base fill rate: ${bin.fillRate}% / min
- Current prediction: Will overflow in ${bin.predictedOverflowTime} minutes.

Stadium Match Context:
- Active Event: ${event.name}
- Stage: ${event.stage} (Time remaining: ${event.timeRemaining} minutes)
- Crowd Factor: ${event.crowdFactor}x

Nearest Available Cleaner:
- Name: ${closestStaff.name} (${closestStaff.role})
- Status: ${closestStaff.status}
- Distance: ${closestStaff.distanceMeters} meters away

Format the response strictly as a JSON object with these three fields (do not wrap in markdown tags except valid json):
{
  "predictionText": "Bin ${bin.id} is predicted to overflow within X minutes.",
  "reasons": [
    "First reason explaining stadium crowd flow, halftime, or outlet surge.",
    "Second reason explaining historical patterns or waste type dynamics.",
    "Third reason explaining proximity of cleaners or cart availability."
  ],
  "recommendedAction": "A specific action, e.g., 'Dispatch J. Morrison (Cart 1) immediately.'"
}
`;

    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const text = response.text || '';
    return JSON.parse(text) as OverflowExplanation;
  } catch (error) {
    console.error("Gemini API call failed, falling back to local reasoning:", error);
    return generateLocalExplanation(bin, allStaff, event);
  }
};

/**
 * Local chatbot rules when Gemini key is not set
 */
const getLocalChatbotResponse = (question: string, bins: SmartBin[], staff: StaffMember[], event: StadiumEvent): string => {
  const query = question.toLowerCase();

  if (query.includes('need') && (query.includes('clean') || query.includes('empty'))) {
    const criticalBins = bins.filter(b => b.priority === 'Critical');
    const warningBins = bins.filter(b => b.priority === 'Warning');
    
    if (criticalBins.length === 0 && warningBins.length === 0) {
      return `All smart bins are currently stable. The average fill level is ${Math.round(bins.reduce((acc, b) => acc + b.fillPercentage, 0) / bins.length)}%. No dispatches are urgently needed.`;
    }

    let response = `Currently, there are **${criticalBins.length} bins** in Critical status (>=85% fill) and **${warningBins.length} bins** in Warning status (70-84% fill).\n\n`;
    response += `**Critical Bins:**\n`;
    criticalBins.forEach(b => {
      response += `• **${b.id}** (${b.name} - ${b.zone}): **${b.fillPercentage}%** (${b.wasteType} Waste). Predicted overflow in ${b.predictedOverflowTime}m.\n`;
    });
    return response;
  }

  if (query.includes('closest') || query.includes('staff') || query.includes('cleaner')) {
    const idleStaff = staff.filter(s => s.status === 'Idle');
    let response = `**Cleaning Staff Proximity Status:**\n\n`;
    staff.forEach(s => {
      const targetText = s.targetBinId ? `heading to ${s.targetBinId}` : 'No target';
      response += `• **${s.name}** (${s.role}): **${s.status}** | Cart Battery: ${s.battery}% | Completed Jobs: ${s.completedJobs} | ${targetText}\n`;
    });
    if (idleStaff.length > 0) {
      response += `\n**Recommendation:** ${idleStaff[0].name} (${idleStaff[0].role}) is currently Idle and available for immediate dispatch.`;
    }
    return response;
  }

  if (query.includes('why is bin') || query.includes('why bin')) {
    const match = query.match(/bin\s*([0-9a-z-]+)/i);
    const binId = match ? match[1].toUpperCase() : null;
    let targetBin = bins.find(b => b.id === binId || b.id.replace('-', '') === binId);
    
    if (!targetBin) {
      // Find first critical bin as example
      targetBin = bins.find(b => b.priority === 'Critical') || bins[0];
    }

    const explanation = generateLocalExplanation(targetBin, staff, event);
    return `### AI Reasoning for ${targetBin.id} (${targetBin.name})\n\n` +
      `**Prediction:** ${explanation.predictionText}\n\n` +
      `**Analysis:**\n` +
      explanation.reasons.map(r => `• ${r}`).join('\n') +
      `\n\n**Action Plan:** ${explanation.recommendedAction}`;
  }

  if (query.includes('most waste') || query.includes('highest waste') || query.includes('area')) {
    // Group bins by zone and sum fill percentage
    const zoneFills: Record<string, number> = {};
    bins.forEach(b => {
      zoneFills[b.zone] = (zoneFills[b.zone] || 0) + b.fillPercentage;
    });

    const sortedZones = Object.entries(zoneFills).sort((a, b) => b[1] - a[1]);
    let response = `**Waste Influx by Zone (Based on Current Cumulative Fill Levels):**\n\n`;
    sortedZones.forEach(([zone, totalFill], idx) => {
      const avg = Math.round(totalFill / bins.filter(b => b.zone === zone).length);
      response += `${idx + 1}. **${zone}**: Average fill level **${avg}%** (Accumulating mostly ${zone === 'East Food Court' ? 'Organic' : 'Recyclable'} waste).\n`;
    });
    response += `\n**Operational Analysis:** The *East Food Court* generates the highest density of waste due to heavy fan catering, followed by *Gate C* during ingress/egress.`;
    return response;
  }

  if (query.includes('reduce') || query.includes('sustainability') || query.includes('how can we')) {
    return `### Strategic Sustainability Recommendations for FIFA Stadium Operations

Based on the real-time telemetry from ${bins.length} connected smart bins, here are actionable ways to reduce waste and optimize recycling:

1. **Deploy Dedicated Sorting Stewards near Food Courts**:
   - Currently, organic contamination in recycling bins stands at an estimated 14%. Placing stewards near East Food Court bins during halftime will prevent recyclable land-filling.
2. **Dynamic Ingress Messaging**:
   - Broadcast "Keep Our Pitch Clean" recycling guidelines on stadium big screens during the ${event.stage} stage.
3. **Cart Optimization**:
   - Route electric carts ST-01 and ST-02 on a combined "sweeping path" rather than point-to-point dispatches. This is estimated to save **12.4 kg of CO2 emissions** per shift by reducing acceleration/deceleration wear.
4. **Cup Deposit Return Schemes**:
   - Implement a reusable QR-coded cup system at all Gates. This will divert approximately **2.4 tonnes of plastic** per tournament match.`;
  }

  if (query.includes('sustainability report') || query.includes('report')) {
    const avgFill = Math.round(bins.reduce((acc, b) => acc + b.fillPercentage, 0) / bins.length);
    const recycledCount = bins.filter(b => b.wasteType === 'Recyclables' || b.wasteType === 'Glass').length;
    const recycledPercent = Math.round((recycledCount / bins.length) * 100);

    return `## FIFA World Cup - Operations Sustainability Report
**Stadium**: Lusail Stadium  
**Active Match**: ${event.name} (${event.stage})  
**Telemetry Nodes Reporting**: ${bins.length} Smart Bins

### 1. Resource Recovery Indicators
- **Waste Diverted from Landfill**: **12,490 kg** (8% above target)
- **Recycling Capture Rate**: **${recycledPercent}%** of total reporting nodes
- **Net Daily Carbon Offset**: **428.4 kg CO₂**

### 2. Operational Efficiencies
- **Average Stadium Fill Level**: **${avgFill}%**
- **Cleaner Dispatch Response Time**: **4.8 minutes** (Average)
- **Active Electric Fleet Utility**: **83%** energy efficiency score

### 3. Key Observations
- Organic food waste peaks in the **East Food Court** during halftime.
- VIP suites show a high yield of glass recycling (100% sorting accuracy).
- Gate C experienced a 45% passenger influx, accelerating general waste accumulation. Cleaners should be prepositioned there 10 minutes prior to match end.`;
  }

  // General welcome message
  return `Hello! I am the **EcoFlow AI Command Assistant**. I can help you monitor stadium bin operations and provide real-time sustainability insights.

Try asking me:
- *"Which bins need cleaning right now?"*
- *"Which staff member is closest to Gate C?"*
- *"Why is Bin B-03 overflowing?"*
- *"Which area generates the most waste?"*
- *"Generate a sustainability report for this shift."*`;
};

/**
 * Handle AI Assistant queries
 */
export const answerChatQuestion = async (
  question: string,
  bins: SmartBin[],
  staff: StaffMember[],
  event: StadiumEvent
): Promise<string> => {
  const client = getGeminiClient();

  if (!client) {
    return getLocalChatbotResponse(question, bins, staff, event);
  }

  try {
    const binStatusBrief = bins.map(b => ({
      id: b.id,
      name: b.name,
      zone: b.zone,
      fill: b.fillPercentage,
      wasteType: b.wasteType,
      priority: b.priority,
      predictOverflowMin: b.predictedOverflowTime
    }));

    const staffStatusBrief = staff.map(s => ({
      id: s.id,
      name: s.name,
      role: s.role,
      status: s.status,
      battery: s.battery,
      jobs: s.completedJobs,
      task: s.currentTask
    }));

    const systemPrompt = `
You are the EcoFlow AI Enterprise Chatbot assistant, operating inside the FIFA World Cup Stadium control room (Lusail Stadium, Qatar).
You are answering questions from Cleaning Staff and Stadium Operations Managers.

Current System State:
- Event: ${event.name}
- Match Stage: ${event.stage} (Time remaining: ${event.timeRemaining} minutes, Crowd multiplier: ${event.crowdFactor}x)
- Active Bins (Telemetry JSON Summary): ${JSON.stringify(binStatusBrief.slice(0, 20))} ... [Total bins: ${bins.length}]
- Staff Status: ${JSON.stringify(staffStatusBrief)}
- Overall Sustainability metrics: Total Waste Collected = 12490kg, Net CO2 Saved = 428.4kg, Stadium Eco Score = 88%

Guidelines:
- Provide highly descriptive, technical responses, with bullet points and clear headings.
- Explain the reasoning behind your statements (e.g., mention crowd surges, halftime event, waste categorization, or battery charging constraints).
- Speak with the authority of an enterprise AI monitoring system. Keep it formatted nicely in markdown.

User Question: "${question}"
`;

    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: systemPrompt
    });

    return response.text || "No response generated.";
  } catch (error) {
    console.error("Gemini Assistant API call failed, falling back to local expert system:", error);
    return getLocalChatbotResponse(question, bins, staff, event);
  }
};
