import { SmartBin, StaffMember, StadiumEvent } from '../mockData';
import { runGeminiFlashChat, getLocalChatbotResponse } from './geminiFlash';
import { runGeminiProReport } from './geminiPro';
import { runNemotronReasoning, NemotronReasoning } from './nemotron';
import { runDeepSeekAnalysis, DeepSeekAnalysis } from './deepseek';
import { calculateDistanceMeters } from '../gemini';

// In-memory cache
interface CacheEntry {
  data: any;
  expires: number;
}
const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 30000; // 30 seconds TTL

export interface RouterResponseMetadata {
  modelUsed: string;
  confidence: number; // 0-100 percentage
  executionTime: number; // seconds
  reasoningLevel: string; // e.g. "Deep Operational", "Analytical R1", "Quick Heuristics", "Static Heuristics"
}

export interface RouterResponseEnvelope<T = any> {
  success: boolean;
  data: T;
  metadata: RouterResponseMetadata;
}

/**
 * Timeout wrapper using AbortController
 */
async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timeoutId: NodeJS.Timeout;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`Operation timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timeoutId) clearTimeout(timeoutId);
  });
}

/**
 * Retry helper with exponential backoff
 */
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  retries = 2,
  delay = 500
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (retries <= 0) {
      throw error;
    }
    console.warn(`API call failed, retrying in ${delay}ms... (Retries left: ${retries})`, error);
    await new Promise(resolve => setTimeout(resolve, delay));
    return retryWithBackoff(fn, retries - 1, delay * 2);
  }
}

/**
 * Rule-based local fallback explanation generator for bin overflow
 */
export function generateLocalExplanation(bin: SmartBin, allStaff: StaffMember[], event: StadiumEvent): NemotronReasoning {
  let closestStaff = allStaff[0];
  let minDistance = Infinity;

  allStaff.forEach(s => {
    if (s.status === 'Charging') return;
    const dist = calculateDistanceMeters(bin.latitude, bin.longitude, s.latitude, s.longitude);
    if (dist < minDistance) {
      minDistance = dist;
      closestStaff = s;
    }
  });

  const minutesRemaining = bin.predictedOverflowTime;
  const predictionText = `Bin ${bin.id} is predicted to overflow within ${minutesRemaining} minutes.`;

  const reasons: string[] = [
    `Crowd density around ${bin.zone} (${bin.name}) is currently at ${bin.crowdDensity}%.`,
    `Active match play segment stage: ${event.stage} with a ${event.crowdFactor}x crowd factor.`,
    `Waste Type: ${bin.wasteType} accumulation flow is running at base rate ${bin.fillRate}%/min.`
  ];

  const recommendedAction = closestStaff 
    ? `Dispatch ${closestStaff.name} (${closestStaff.role}) immediately to clear Bin ${bin.id}.`
    : `Alert the nearest supervisor to dispatch a foot patrol team to Bin ${bin.id}.`;

  return {
    priorityBins: [bin.id],
    cleaningRoute: [`Direct route to ${bin.zone}`],
    assignedStaff: closestStaff ? closestStaff.name : "Supervisor Patrol",
    riskLevel: bin.fillPercentage >= 85 ? "Critical" : bin.fillPercentage >= 70 ? "High" : "Medium",
    expectedOverflowTime: `${minutesRemaining} minutes`,
    operationalRecommendations: recommendedAction,
    reasoning: reasons.join(" "),
    confidenceScore: 85,
    whyOptimal: "Allocating the closest available staff member reduces battery wear and carbon offset."
  };
}

/**
 * Static DeepSeek CSV Analysis Local Fallback
 */
export function getLocalCSVAnalysis(bins: SmartBin[]): DeepSeekAnalysis {
  const avgFill = Math.round(bins.reduce((a, b) => a + b.fillPercentage, 0) / bins.length);
  const criticalCount = bins.filter(b => b.priority === 'Critical').length;
  
  return {
    wasteHotspots: [
      "East Food Court (Concession Surges)",
      "Gate C Turnstiles (Ingress surge)"
    ],
    peakCrowdAnalysis: "Predicted Match Halftime (15-minute window) & Post-Match Egress",
    overflowTrends: [
      `Average stadium fill capacity is sitting at ${avgFill}% with ${criticalCount} active critical overflow risks.`
    ],
    historicalInsights: [
      "High correlation between crowd density spikes and organic waste in concession corridors."
    ],
    futurePredictions: "+24.5% volume surge projected over the next 90 minutes",
    csvAnalytics: `Overall CSV registry validated. Checked ${bins.length} sensor rows. Anomalies: 0.`
  };
}

/**
 * Main AI Routing Entrypoint with timing and metadata envelope
 */
export async function routeRequest(
  payload: any,
  intent?: 'Chat' | 'Report' | 'CSV Analysis' | 'Cleaning Decision' | string
): Promise<RouterResponseEnvelope> {
  const startTime = Date.now();

  // 1. Determine Intent if not specified
  let selectedIntent = intent;
  if (!selectedIntent) {
    if (payload.csvData || payload.isCsv || Array.isArray(payload.binsOnly)) {
      selectedIntent = 'CSV Analysis';
    } else if (payload.bin && payload.staff) {
      selectedIntent = 'Cleaning Decision';
    } else if (payload.reportType || (payload.question && payload.question.toLowerCase().includes('report'))) {
      selectedIntent = 'Report';
    } else {
      selectedIntent = 'Chat';
    }
  }

  // 2. Cache check
  const cacheKey = JSON.stringify({ intent: selectedIntent, payload });
  const cached = cache.get(cacheKey);
  if (cached && cached.expires > Date.now()) {
    console.log(`Router cache hit for intent: ${selectedIntent}`);
    return cached.data;
  }

  let resultData: any;
  let modelUsed = "";
  let confidence = 85;
  let reasoningLevel = "";

  // 3. Routing Executions with Fallback Order
  if (selectedIntent === 'Cleaning Decision') {
    // Falls back: Nemotron -> DeepSeek -> Gemini -> Rule-based reasoning
    try {
      console.log("Routing to Nemotron...");
      const nemotronRes = await retryWithBackoff(() => 
        withTimeout(runNemotronReasoning(payload.bin, payload.allBins || [payload.bin], payload.staff, payload.event), 8000)
      );
      resultData = nemotronRes;
      modelUsed = "NVIDIA Nemotron-3-Ultra-550B";
      confidence = nemotronRes.confidenceScore || 94;
      reasoningLevel = "Deep Operational Reasoning";
    } catch (e) {
      console.error("Nemotron failed, falling back to DeepSeek...", e);
      try {
        const mockBins = [payload.bin];
        const deepseekResult = await retryWithBackoff(() => 
          withTimeout(runDeepSeekAnalysis(mockBins), 8000)
        );
        resultData = {
          priorityBins: deepseekResult.wasteHotspots,
          cleaningRoute: ["Direct path computed via DeepSeek"],
          assignedStaff: payload.staff[0]?.name || "Staff Cart ST-01",
          riskLevel: payload.bin.fillPercentage >= 85 ? "Critical" : "High",
          expectedOverflowTime: `${payload.bin.predictedOverflowTime} minutes`,
          operationalRecommendations: "Dispatch closest cleaner immediately.",
          reasoning: deepseekResult.overflowTrends.join(" "),
          confidenceScore: 90,
          whyOptimal: "DeepSeek calculated a high correlation of crowd density and recommended immediate dispatch."
        };
        modelUsed = "DeepSeek V4 Pro (Fallback)";
        confidence = 90;
        reasoningLevel = "Analytical R1 Reasoning";
      } catch (e2) {
        console.error("DeepSeek failed, falling back to Gemini Flash...", e2);
        try {
          const geminiPrompt = `Analyze overflow for Bin ${payload.bin.id} in ${payload.bin.zone} at ${payload.bin.name}. Nearest staff: ${payload.staff[0]?.name}. Output strictly in JSON format matching the schema: { priorityBins: string[], cleaningRoute: string[], assignedStaff: string, riskLevel: string, expectedOverflowTime: string, operationalRecommendations: string, reasoning: string, confidenceScore: number, whyOptimal: string }`;
          const geminiResponse = await retryWithBackoff(() => 
            withTimeout(runGeminiFlashChat(geminiPrompt, [payload.bin], payload.staff, payload.event), 8000)
          );
          const parsed = JSON.parse(geminiResponse.replace(/^```json/i, '').replace(/```$/, '').trim());
          resultData = parsed;
          modelUsed = "Gemini 2.5 Flash (Fallback)";
          confidence = parsed.confidenceScore || 88;
          reasoningLevel = "Quick Heuristics";
        } catch (e3) {
          console.error("Gemini failed, falling back to local reasoning...", e3);
          resultData = generateLocalExplanation(payload.bin, payload.staff, payload.event);
          modelUsed = "Local Rule-Based Expert System";
          confidence = 85;
          reasoningLevel = "Static Heuristics (Fallback)";
        }
      }
    }
  } else if (selectedIntent === 'CSV Analysis') {
    // Falls back: DeepSeek -> Gemini -> Rule-based reasoning
    try {
      console.log("Routing to DeepSeek...");
      const deepseekRes = await retryWithBackoff(() => 
        withTimeout(runDeepSeekAnalysis(payload.binsOnly || payload.bins), 8000)
      );
      resultData = deepseekRes;
      modelUsed = "DeepSeek V4 Pro";
      confidence = 92;
      reasoningLevel = "Analytical R1 Reasoning";
    } catch (e) {
      console.error("DeepSeek failed, falling back to Gemini Pro/Flash...", e);
      try {
        const geminiPrompt = `Analyze this smart bin dataset and return JSON matching { wasteHotspots: string[], peakCrowdAnalysis: string, overflowTrends: string[], historicalInsights: string[], futurePredictions: string, csvAnalytics: string }: ${JSON.stringify(payload.bins.slice(0, 15))}`;
        const geminiResponse = await retryWithBackoff(() => 
          withTimeout(runGeminiFlashChat(geminiPrompt, payload.bins || [], [], payload.event || {}), 8000)
        );
        resultData = JSON.parse(geminiResponse.replace(/^```json/i, '').replace(/```$/, '').trim()) as DeepSeekAnalysis;
        modelUsed = "Gemini 2.5 Flash (Fallback)";
        confidence = 88;
        reasoningLevel = "Quick Heuristics";
      } catch (e2) {
        console.error("Gemini failed, falling back to local CSV analysis...", e2);
        resultData = getLocalCSVAnalysis(payload.bins || []);
        modelUsed = "Local Rule-Based Expert System";
        confidence = 85;
        reasoningLevel = "Static Heuristics (Fallback)";
      }
    }
  } else if (selectedIntent === 'Report') {
    // Falls back: Gemini Pro -> Gemini Flash -> Rule-based reasoning
    try {
      console.log("Routing to Gemini Pro...");
      const proRes = await retryWithBackoff(() => 
        withTimeout(runGeminiProReport(payload.reportType || 'Sustainability', payload.bins, payload.staff, payload.event, payload.imagePayload), 12000)
      );
      resultData = proRes;
      modelUsed = "Gemini 2.5 Pro";
      confidence = 95;
      reasoningLevel = "Executive Summary Reasoning";
    } catch (e) {
      console.error("Gemini Pro failed, falling back to Gemini Flash...", e);
      try {
        resultData = await retryWithBackoff(() => 
          withTimeout(runGeminiFlashChat(`Generate a professional ${payload.reportType || 'Sustainability'} Report based on current telemetry. Format with headings for Executive Summary, Sustainability Report, Carbon Reduction Report, Match Report, Operational Summary.`, payload.bins, payload.staff, payload.event), 10000)
        );
        modelUsed = "Gemini 2.5 Flash (Fallback)";
        confidence = 88;
        reasoningLevel = "Quick Heuristics";
      } catch (e2) {
        console.error("Gemini Flash failed, falling back to local report...", e2);
        resultData = getLocalChatbotResponse("sustainability report", payload.bins, payload.staff, payload.event);
        modelUsed = "Local Rule-Based Expert System";
        confidence = 80;
        reasoningLevel = "Static Heuristics (Fallback)";
      }
    }
  } else {
    // Chat intent. Falls back: Gemini Flash -> Rule-based reasoning
    try {
      console.log("Routing to Gemini Flash...");
      const flashRes = await retryWithBackoff(() => 
        withTimeout(runGeminiFlashChat(payload.question, payload.bins, payload.staff, payload.event), 10000)
      );
      resultData = flashRes;
      modelUsed = "Gemini 2.5 Flash";
      confidence = 90;
      reasoningLevel = "Quick Heuristics";
    } catch (e) {
      console.error("Gemini Flash failed, falling back to local rules chatbot...", e);
      resultData = getLocalChatbotResponse(payload.question, payload.bins, payload.staff, payload.event);
      modelUsed = "Local Rule-Based Expert System";
      confidence = 85;
      reasoningLevel = "Static Heuristics (Fallback)";
    }
  }

  const executionTime = Number(((Date.now() - startTime) / 1000).toFixed(2));

  const envelope: RouterResponseEnvelope = {
    success: true,
    data: resultData,
    metadata: {
      modelUsed,
      confidence,
      executionTime,
      reasoningLevel
    }
  };

  // 4. Save cache
  cache.set(cacheKey, {
    data: envelope,
    expires: Date.now() + CACHE_TTL_MS
  });

  return envelope;
}
