import { SmartBin, StaffMember, StadiumEvent } from '../mockData';

export interface NemotronReasoning {
  priorityBins: string[];
  cleaningRoute: string[];
  assignedStaff: string;
  riskLevel: string; // e.g. "Low", "Medium", "High", "Critical"
  expectedOverflowTime: string;
  operationalRecommendations: string;
  reasoning: string;
  confidenceScore: number; // 0 to 100 percentage
  whyOptimal?: string; // explain why each decision was made
}

/**
 * Call NVIDIA NIM with Nemotron model to get structured operational reasoning
 */
export async function runNemotronReasoning(
  targetBin: SmartBin,
  allBins: SmartBin[],
  staff: StaffMember[],
  event: StadiumEvent
): Promise<NemotronReasoning> {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) {
    throw new Error("NVIDIA_API_KEY is not configured.");
  }

  // Find closest cleaner
  const closestStaffList = staff.map(s => {
    const dLat = targetBin.latitude - s.latitude;
    const dLng = targetBin.longitude - s.longitude;
    const dist = Math.round(Math.sqrt(dLat * dLat + dLng * dLng) * 111000); // crude meters
    return {
      name: s.name,
      role: s.role,
      status: s.status,
      battery: s.battery,
      distanceMeters: dist
    };
  }).sort((a, b) => a.distanceMeters - b.distanceMeters);

  const closest = closestStaffList[0];

  const systemPrompt = `
You are the NVIDIA Nemotron operational dispatcher engine for a FIFA World Cup Stadium control center.
Analyze the provided telemetry data and output operational dispatch reasoning.

You MUST respond strictly with a valid JSON object matching the format below.
Do NOT include any markdown code fence wrappers (like \`\`\`json) or extra text. Return only the JSON object.

JSON Schema:
{
  "priorityBins": ["List of other high-priority bins in the same zone"],
  "cleaningRoute": ["Recommended order of coordinates or bins to sweep in this zone"],
  "assignedStaff": "Name of closest assigned cleaner",
  "riskLevel": "Low | Medium | High | Critical",
  "expectedOverflowTime": "Predicted time to overflow (e.g. '12 minutes')",
  "operationalRecommendations": "Action statement (e.g. 'Dispatch ST-01 immediately.')",
  "reasoning": "Technical explanation of overflow context (halftime event, crowd flow, concessions surge)",
  "confidenceScore": 0 to 100 integer representing prediction accuracy,
  "whyOptimal": "Detailed explanation of why each decision (assigned staff, route) was made and how it optimizes operations"
}
`;

  const userPrompt = `
Target Bin telemetry:
- ID: ${targetBin.id} (${targetBin.name})
- Zone: ${targetBin.zone}
- Fill Level: ${targetBin.fillPercentage}%
- Waste Type: ${targetBin.wasteType}
- Crowd Density: ${targetBin.crowdDensity}%
- Predicted Overflow: ${targetBin.predictedOverflowTime} minutes

Stadium Context:
- Match stage: ${event.stage} (${event.timeRemaining} mins remaining)
- Crowd factor: ${event.crowdFactor}x

Nearest Available Cleaner:
- Cleaner name: ${closest?.name || 'None'}
- Cleaner role: ${closest?.role || 'None'}
- Current status: ${closest?.status || 'None'}
- Cart Battery: ${closest?.battery || 0}%
- Proximity: ${closest?.distanceMeters || 0} meters

All Bins in same zone:
${JSON.stringify(allBins.filter(b => b.zone === targetBin.zone).map(b => ({ id: b.id, fill: b.fillPercentage })))}
`;

  const response = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'nvidia/llama-3-1-nemotron-70b-instruct',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.2,
      max_tokens: 1024
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`NVIDIA API response failed with code ${response.status}: ${errorText}`);
  }

  const result = await response.json();
  const rawText = result.choices?.[0]?.message?.content?.trim() || '';

  const cleanedText = rawText.replace(/^```json/i, '').replace(/```$/, '').trim();
  return JSON.parse(cleanedText) as NemotronReasoning;
}
