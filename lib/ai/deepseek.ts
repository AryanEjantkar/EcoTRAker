import { SmartBin } from '../mockData';

export interface DeepSeekAnalysis {
  wasteHotspots: string[];
  peakCrowdAnalysis: string;
  overflowTrends: string[];
  historicalInsights: string[];
  futurePredictions: string;
  csvAnalytics: string;
}

/**
 * Run DeepSeek V4 Pro via NVIDIA NIM to perform CSV dataset analytics
 */
export async function runDeepSeekAnalysis(
  bins: SmartBin[]
): Promise<DeepSeekAnalysis> {
  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) {
    throw new Error("NVIDIA_API_KEY is not configured.");
  }

  const datasetSample = bins.map(b => ({
    id: b.id,
    zone: b.zone,
    name: b.name,
    fill: b.fillPercentage,
    temp: b.temperature,
    type: b.wasteType,
    density: b.crowdDensity,
    rate: b.fillRate
  }));

  const systemPrompt = `
You are the DeepSeek V4 Pro data analytics engine.
Analyze the uploaded stadium sensor dataset and extract structural trends and hotspots.

You MUST respond strictly with a valid JSON object matching the format below.
Do NOT include any markdown code fence wrappers (like \`\`\`json) or extra text. Return only the JSON object.

JSON Schema:
{
  "wasteHotspots": ["Identified physical zones with highest fill rate & crowd correlation"],
  "peakCrowdAnalysis": "Summary of peak crowd metrics, Halftime surges, or ingress/egress loads",
  "overflowTrends": ["1-2 sentences summarizing overflow acceleration patterns"],
  "historicalInsights": ["Insights compared to previous tournament matches or typical baseline operations"],
  "futurePredictions": "Calculated waste weight increase percentage and overflow threats for the next 90 minutes",
  "csvAnalytics": "A concise summary of the overall CSV quality, row count, and sensor anomalies detected"
}
`;

  const userPrompt = `
Uploaded Sensor Dataset (JSON):
${JSON.stringify(datasetSample.slice(0, 50))}
`;

  const response = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'deepseek-ai/deepseek-v4-pro',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.1,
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
  return JSON.parse(cleanedText) as DeepSeekAnalysis;
}
