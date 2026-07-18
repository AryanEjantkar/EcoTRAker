import { GoogleGenAI } from '@google/genai';
import { SmartBin, StaffMember, StadiumEvent } from '../mockData';

// Initialize the Gemini client if the key exists
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  try {
    return new GoogleGenAI({ apiKey });
  } catch (error) {
    console.error("Failed to initialize GoogleGenAI client in geminiFlash:", error);
    return null;
  }
};

/**
 * Local chatbot rules when API keys are not set or during model failures
 */
export const getLocalChatbotResponse = (
  question: string, 
  bins: SmartBin[], 
  staff: StaffMember[], 
  event: StadiumEvent
): string => {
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
      targetBin = bins.find(b => b.priority === 'Critical') || bins[0];
    }

    // Proximity calculation
    let closestStaff = staff[0];
    let minDistance = Infinity;
    staff.forEach(s => {
      if (s.status === 'Charging') return;
      // Approx distance math
      const dLat = targetBin.latitude - s.latitude;
      const dLng = targetBin.longitude - s.longitude;
      const dist = Math.round(Math.sqrt(dLat * dLat + dLng * dLng) * 111000); // crude meters
      if (dist < minDistance) {
        minDistance = dist;
        closestStaff = s;
      }
    });

    return `### Local Reasoning for ${targetBin.id} (${targetBin.name})\n\n` +
      `**Prediction:** Predicted to overflow in ${targetBin.predictedOverflowTime} minutes.\n\n` +
      `**Analysis:**\n` +
      `• Crowd density in ${targetBin.zone} is currently at ${targetBin.crowdDensity}%.\n` +
      `• Active match play stage: ${event.stage} with a ${event.crowdFactor}x multiplier.\n` +
      `• Waste Type: ${targetBin.wasteType} accumulation pattern.\n` +
      `• Nearest staff: ${closestStaff ? `${closestStaff.name} (${minDistance}m away)` : 'None available'}.\n\n` +
      `**Action Plan:** ${closestStaff ? `Dispatch ${closestStaff.name} immediately.` : 'Alert supervisor for a foot patrol dispatch.'}`;
  }

  if (query.includes('most waste') || query.includes('highest waste') || query.includes('area')) {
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
   - Contamination in recycling bins stands at an estimated 14%. Placing stewards near East Food Court bins during halftime will prevent recyclable land-filling.
2. **Dynamic Ingress Messaging**:
   - Broadcast "Keep Our Pitch Clean" recycling guidelines on stadium big screens during the ${event.stage} stage.
3. **Cart Optimization**:
   - Route electric carts ST-01 and ST-02 on a combined "sweeping path" rather than point-to-point dispatches. This saves approximately **12.4 kg of CO2 emissions** per shift.
4. **Cup Deposit Return Schemes**:
   - Implement a reusable QR-coded cup system at all Gates. This will divert approximately **2.4 tonnes of plastic** per tournament match.`;
  }

  if (query.includes('sustainability report') || query.includes('report')) {
    const avgFill = Math.round(bins.reduce((acc, b) => acc + b.fillPercentage, 0) / bins.length);
    const recycledCount = bins.filter(b => b.wasteType === 'Recyclables' || b.wasteType === 'Glass').length;
    const recycledPercent = Math.round((recycledCount / bins.length) * 100);

    return `## FIFA World Cup - Operations Sustainability Report (Rule-based Fallback)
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

  // General welcome / FAQ message
  return `Hello! I am the **EcoFlow AI Command Assistant**. I can help you monitor stadium bin operations and provide real-time sustainability insights.

Try asking me:
- *"Which bins need cleaning right now?"*
- *"Which staff member is closest to Gate C?"*
- *"Why is Bin B-03 overflowing?"*
- *"Which area generates the most waste?"*
- *"Generate a sustainability report for this shift."*`;
};

/**
 * Power the chatbot with Gemini Flash 2.5
 */
export async function runGeminiFlashChat(
  question: string,
  bins: SmartBin[],
  staff: StaffMember[],
  event: StadiumEvent
): Promise<string> {
  const client = getGeminiClient();

  if (!client) {
    throw new Error("Gemini API key is not configured.");
  }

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
- Explain the reasoning behind your statements (e.g., mention crowd surges, halftime events, waste categorization, or battery charging constraints).
- Support quick questions, translations, operational summaries, and FAQs.
- Speak with the authority of an enterprise AI monitoring system. Keep it formatted nicely in markdown.

User Question: "${question}"
`;

  const response = await client.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: systemPrompt
  });

  return response.text || "No response generated.";
}
