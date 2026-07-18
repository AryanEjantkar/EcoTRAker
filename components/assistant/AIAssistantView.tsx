'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useSimulator } from '@/lib/store';
import { 
  Bot, 
  Send, 
  Sparkles, 
  Cpu, 
  Compass, 
  HelpCircle,
  Loader2,
  Trash2,
  Users,
  LineChart,
  ShieldCheck
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';

interface ChatMessage {
  sender: 'user' | 'assistant';
  text: string;
  timestamp: Date;
  metadata?: {
    modelUsed: string;
    confidence: number;
    executionTime: number;
    reasoningLevel: string;
  };
}

export const AIAssistantView: React.FC = () => {
  const { bins, staff, event, setAiStatus } = useSimulator();
  const [query, setQuery] = useState('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      sender: 'assistant',
      text: `Hello! I am the **EcoFlow AI Command Assistant**, connected to Lusail Stadium's telemetry grid.
      
I have real-time access to the status of **${bins.length} smart bins**, **${staff.length} cleaning staff**, and active match details.

How can I support stadium operations or sustainability auditing today?`,
      timestamp: new Date()
    }
  ]);
  const [loading, setLoading] = useState(false);
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, loading]);

  const suggestedQuestions = [
    { label: "Which bins need cleaning?", query: "Which bins need cleaning right now?" },
    { label: "Why is Bin B-03 overflowing?", query: "Why is Bin B-03 overflowing?" },
    { label: "Who is closest cleaner?", query: "Which staff member is closest to Gate C?" },
    { label: "Generate sustainability report", query: "Generate sustainability report for this match." },
    { label: "How can we reduce waste?", query: "How can we reduce waste in this stadium?" }
  ];

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMessage: ChatMessage = {
      sender: 'user',
      text: textToSend,
      timestamp: new Date()
    };

    setChatHistory(prev => [...prev, userMessage]);
    setQuery('');
    setLoading(true);

    const isReport = textToSend.toLowerCase().includes('report');
    if (isReport) {
      setAiStatus(prev => ({ ...prev, geminiPro: 'Generating report with Gemini Pro...' }));
    } else {
      setAiStatus(prev => ({ ...prev, geminiFlash: 'Thinking with Gemini Flash...' }));
    }

    try {
      const response = await fetch('/api/ai/router', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: textToSend,
          bins,
          staff,
          event,
          intent: isReport ? 'Report' : 'Chat'
        }),
      });

      if (!response.ok) {
        throw new Error('API response failed');
      }

      const result = await response.json();
      
      const assistantMessage: ChatMessage = {
        sender: 'assistant',
        text: result.data,
        timestamp: new Date(),
        metadata: result.metadata
      };

      setChatHistory(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Chatbot API failed:", error);
      setChatHistory(prev => [...prev, {
        sender: 'assistant',
        text: "Error: I encountered a connection issue fetching the reasoning payload. Please try again.",
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
      setAiStatus(prev => ({ ...prev, geminiFlash: 'Ready', geminiPro: 'Ready' }));
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="border-b border-white/[0.04] pb-3">
        <h2 className="text-2xl font-bold text-white font-mono flex items-center gap-2">
          ECO-FLOW AI CO-PILOT
          <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-mono tracking-widest uppercase animate-pulse">
            Gemini Active
          </span>
        </h2>
        <p className="text-slate-400 text-sm mt-0.5">FIFA World Cup tournament AI dispatcher and carbon audit intelligence officer.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[500px]">
        {/* Left Side: Diagnostics Sidebar */}
        <div className="hidden lg:flex flex-col space-y-4">
          <h3 className="text-xs font-mono tracking-wider text-slate-400 uppercase">CO-PILOT INPUT FEEDS</h3>
          
          <Card className="glass-panel">
            <CardHeader className="p-4 border-b border-white/[0.04] py-3">
              <CardTitle className="text-xs font-mono text-slate-200 flex items-center gap-1.5">
                <Cpu className="h-4 w-4 text-cyan-400" />
                ACTIVE SENSOR SCHEMATIC
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3 font-mono text-[10px] text-slate-400">
              <div className="flex items-center justify-between border-b border-white/[0.04] pb-1.5">
                <span>SENSOR STATIONS:</span>
                <span className="text-white font-bold">{bins.length}</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/[0.04] pb-1.5">
                <span>STATION ENVELOPE:</span>
                <span className="text-white font-bold">LUSAIL 3D</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/[0.04] pb-1.5">
                <span>MATCH METADATA:</span>
                <span className="text-white font-bold truncate max-w-[120px]">{event.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>TELEMETRY TIMEOUT:</span>
                <span className="text-emerald-400 font-bold">5000ms</span>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-panel flex-1">
            <CardHeader className="p-4 border-b border-white/[0.04] py-3">
              <CardTitle className="text-xs font-mono text-slate-200 flex items-center gap-1.5">
                <HelpCircle className="h-4 w-4 text-cyan-400" />
                AI CAPABILITIES
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-2 text-[10px] text-slate-400 leading-relaxed font-mono">
              <p>✓ **Routing Optimization**: Maps shortest sequences between overflow hazards.</p>
              <p>✓ **Predictive Analysis**: Estimates exactly when a bin overflows based on halftime crowd surges.</p>
              <p>✓ **Carbon Accounting**: Generates daily carbon credit sheets.</p>
            </CardContent>
          </Card>
        </div>

        {/* Right Side: Chat Console */}
        <div className="lg:col-span-3 flex flex-col h-full bg-slate-950/40 border border-white/[0.08] rounded-xl overflow-hidden glass-panel shadow-[inset_0_0_12px_rgba(255,255,255,0.01)]">
          {/* Chat header */}
          <div className="px-4 py-3 bg-slate-900 border-b border-white/[0.06] flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="h-7 w-7 rounded bg-gradient-to-tr from-cyan-400 to-emerald-400 flex items-center justify-center font-bold text-slate-900 text-sm shadow-[0_0_10px_rgba(6,182,212,0.2)]">
                AI
              </div>
              <div>
                <h4 className="text-xs font-bold text-white font-mono leading-none">ECO-CO-PILOT COMMAND</h4>
                <p className="text-[9px] text-slate-500 font-mono mt-1">LUSAIL_CO_PILOT_PROMPT_v2.5</p>
              </div>
            </div>
            <div className="flex items-center space-x-1.5 font-mono text-[9px] text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>GEMINI SECURE TUNNEL</span>
            </div>
          </div>

          {/* Chat Message Scroll */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {chatHistory.map((msg, index) => (
              <div 
                key={index} 
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[85%] rounded-xl p-3.5 border text-xs leading-relaxed font-mono ${
                  msg.sender === 'user'
                    ? 'bg-cyan-500/10 border-cyan-400/35 text-white'
                    : 'bg-slate-900/90 border-white/[0.06] text-slate-200'
                }`}>
                  {/* Sender title */}
                  <div className="flex items-center space-x-1 mb-1.5 text-[9px] font-mono text-slate-400 border-b border-white/[0.04] pb-1 font-bold">
                    <span>{msg.sender === 'user' ? 'OPERATOR' : 'ECOFLOW_AI'}</span>
                    <span>•</span>
                    <span>{msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                  </div>
                  {/* Formatted body text */}
                  <div className="space-y-1.5 whitespace-pre-line leading-relaxed text-[11px]">
                    {msg.text}
                  </div>
                  {msg.metadata && (
                    <div className="mt-2.5 pt-1.5 border-t border-white/[0.04] flex flex-wrap gap-x-2.5 gap-y-0.5 text-[8px] font-mono text-slate-500 uppercase">
                      <div>🤖 Model: <span className="text-cyan-400 font-bold">{msg.metadata.modelUsed}</span></div>
                      <div>🎯 Conf: <span className="text-violet-400 font-bold">{msg.metadata.confidence}%</span></div>
                      <div>⚡ Time: <span className="text-emerald-400 font-bold">{msg.metadata.executionTime}s</span></div>
                      <div>🧠 Level: <span className="text-amber-500 font-bold">{msg.metadata.reasoningLevel}</span></div>
                    </div>
                  )}
                </div>
              </div>
            ))}
            
            {loading && (
              <div className="flex justify-start">
                <div className="bg-slate-900/90 border border-white/[0.06] rounded-xl p-3.5 flex items-center space-x-2 text-xs text-slate-400 font-mono">
                  <Loader2 className="h-4.5 w-4.5 animate-spin text-cyan-400" />
                  <span>Synthesizing tournament telemetry metrics...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Suggestion Chips */}
          <div className="p-3 border-t border-white/[0.06] bg-slate-900/20 flex gap-2 overflow-x-auto whitespace-nowrap scrollbar-thin">
            {suggestedQuestions.map((sq, i) => (
              <button
                key={i}
                onClick={() => handleSend(sq.query)}
                disabled={loading}
                className="px-2.5 py-1 rounded bg-white/[0.03] border border-white/5 text-[9px] font-mono text-slate-400 hover:text-cyan-400 hover:border-cyan-500/30 transition-all cursor-pointer disabled:opacity-50"
              >
                {sq.label}
              </button>
            ))}
          </div>

          {/* Chat Input */}
          <div className="p-3.5 border-t border-white/[0.06] bg-slate-900/80 flex gap-2 items-center">
            <input
              type="text"
              placeholder="Ask the AI co-pilot about stadium fills, routes, or sustainability reports..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') handleSend(query);
              }}
              disabled={loading}
              className="flex-1 bg-slate-950/80 border border-white/[0.08] hover:border-white/15 focus:border-cyan-500/50 rounded-lg h-10 px-3.5 text-xs text-slate-200 font-mono focus:outline-none placeholder:text-slate-500"
            />
            <Button 
              variant="glow" 
              size="icon" 
              disabled={loading || !query.trim()}
              onClick={() => handleSend(query)}
              className="h-10 w-10 shrink-0"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
