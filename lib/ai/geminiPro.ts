import { GoogleGenAI } from '@google/genai';
import { SmartBin, StaffMember, StadiumEvent } from '../mockData';

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  try {
    return new GoogleGenAI({ apiKey });
  } catch (error) {
    console.error("Failed to initialize GoogleGenAI client in geminiPro:", error);
    return null;
  }
};

/**
 * Generate a professional operations report using Gemini 2.5 Pro
 */
export async function runGeminiProReport(
  reportType: 'Sustainability' | 'Executive' | 'Match' | string,
  bins: SmartBin[],
  staff: StaffMember[],
  event: StadiumEvent,
  imagePayload?: { inlineData: { data: string; mimeType: string } }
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
    jobs: s.completedJobs
  }));

  const prompt = `
You are the Executive Sustainability Officer and Operations Auditor for FIFA.
Generate a comprehensive, formal, export-ready ${reportType} Report for stadium operations at Lusail Stadium.

Current Live Telemetry State:
- Active Event: ${event.name}
- Match Stage: ${event.stage} (Time remaining: ${event.timeRemaining} minutes, Crowd multiplier: ${event.crowdFactor}x)
- Active Bins Telemetry: ${JSON.stringify(binStatusBrief)}
- Staff Telemetry: ${JSON.stringify(staffStatusBrief)}
- Overall Sustainability metrics: Total Waste Collected = 12490kg, Net CO2 Saved = 428.4kg, Stadium Eco Score = 88%

Your report MUST contain exactly the following section headings, and be formatted with executive-level styling using clear Markdown tables and bullet points:

# FIFA World Cup - ${reportType.toUpperCase()} OPERATIONS REPORT
*Lusail Stadium Operations Command - Generated in Real-time*

## Executive Summary
(Summarize the general state of the stadium, overall efficiency, and eco compliance rank)

## Sustainability Report
(Detailed sustainability metrics, recycling ratios, organic diversion rates, and sorting accuracy rates)

## Carbon Reduction Report
(Comprehensive carbon savings analysis, electric cart optimization metrics, equivalent offsets, and target thresholds)

## Match Report
(Detailed analysis of stadium crowd surges, Halftime food/drink traffic, and gate egress capacity trends)

## Operational Summary
(Highlight fleet utility ratings, supervisor allocations, response times, and final strategic setup checklist)
`;

  const contents: any[] = [prompt];
  if (imagePayload) {
    contents.push(imagePayload);
  }

  const response = await client.models.generateContent({
    model: 'gemini-2.5-pro',
    contents: contents
  });

  return response.text || "No report generated.";
}
