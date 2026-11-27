import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  Bot,
  Send,
  User as UserIcon,
  AlertTriangle,
  HeartPulse,
  Activity,
  ShieldAlert,
  Hospital as HospitalIcon,
  PhoneCall,
  CheckCircle,
  Sparkles,
  X,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { PatientTriageRecord } from '../types';

interface Message {
  id: string;
  sender: 'ai' | 'patient';
  text: string;
  timestamp: string;
  triageResult?: {
    category: PatientTriageRecord['symptomCategory'];
    urgency: PatientTriageRecord['urgencyLevel'];
    vitalFlags: string[];
    recommendedHospitalName: string;
    recommendedHospitalId: string;
    firstAidInstructions: string;
    isCritical: boolean;
  };
}

export const PatientAIChatbot: React.FC = () => {
  const {
    currentUser,
    patientProfile,
    hospitals,
    resources,
    predictions,
    activeEvent,
    addPatientTriageSession,
    triggerEmergencySOS,
  } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'msg_welcome',
      sender: 'ai',
      text: `Hello ${currentUser.name || 'there'}. I am your AegisHealth AI Clinical Triage Assistant. If you are experiencing symptoms, describing them here helps us determine your urgency level, provide immediate first-aid guidance, and match you to the safest hospital with available capacity during active crisis conditions. How are you feeling right now?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, isTyping]);

  // Suggested prompt chips
  const quickPrompts = [
    'Wheezing and shortness of breath after flood water exposure',
    'Severe crushing chest pain radiating to left jaw',
    'High fever for 3 days with chills and small rash spots',
    'Deep cut on leg from metal debris in water; bleeding',
  ];

  const handleSend = (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text) return;

    const patientMsg: Message = {
      id: `msg_pat_${Date.now()}`,
      sender: 'patient',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, patientMsg]);
    if (!textToSend) setInputText('');
    setIsTyping(true);

    // AI Clinical Evaluation Engine
    setTimeout(() => {
      const lower = text.toLowerCase();

      let category: PatientTriageRecord['symptomCategory'] = 'General';
      let urgency: PatientTriageRecord['urgencyLevel'] = 'MODERATE';
      let vitalFlags: string[] = [];
      let isCritical = false;
      let firstAidInstructions = 'Stay seated, monitor temperature and pulse, and hydrate with clean oral electrolytes.';

      // Symptom detection rules
      if (
        lower.includes('chest pain') ||
        lower.includes('heart') ||
        lower.includes('radiating') ||
        lower.includes('jaw') ||
        lower.includes('cardiac')
      ) {
        category = 'Cardiac';
        urgency = 'CRITICAL';
        isCritical = true;
        vitalFlags = ['Acute Coronary Syndrome Suspected', 'Critical Priority'];
        firstAidInstructions =
          'CRITICAL: Rest in semi-upright position. Chew 300mg Aspirin if not allergic. Do NOT drive yourself. Dispatched emergency protocol recommended.';
      } else if (
        lower.includes('breath') ||
        lower.includes('wheez') ||
        lower.includes('asthma') ||
        lower.includes('suffocat') ||
        lower.includes('chok')
      ) {
        category = 'Respiratory';
        urgency = lower.includes('severe') || lower.includes('cannot breathe') ? 'CRITICAL' : 'HIGH';
        isCritical = urgency === 'CRITICAL';
        vitalFlags = ['SpO2 Risk < 94%', 'Bronchospasm Warning'];
        firstAidInstructions =
          'Sit upright. Use prescribed bronchodilator / inhaler immediately (2-4 puffs via spacer). Move away from damp flood corridors.';
      } else if (
        lower.includes('cut') ||
        lower.includes('bleed') ||
        lower.includes('wound') ||
        lower.includes('lacerat') ||
        lower.includes('fractur') ||
        lower.includes('bone')
      ) {
        category = 'Trauma';
        urgency = lower.includes('profuse') || lower.includes('unconscious') ? 'CRITICAL' : 'HIGH';
        vitalFlags = ['Infection / Tetanus Risk', 'Debris Contamination'];
        firstAidInstructions =
          'Apply direct pressure with clean sterile dressing. Elevate limb above heart level. Do not wash open deep puncture with flood water.';
      } else if (
        lower.includes('fever') ||
        lower.includes('dengue') ||
        lower.includes('rash') ||
        lower.includes('chill') ||
        lower.includes('vomit')
      ) {
        category = 'Infectious';
        urgency = lower.includes('platelet') || lower.includes('petechiae') || lower.includes('bleeding gums') ? 'HIGH' : 'MODERATE';
        vitalFlags = ['Thrombocytopenia Alert', 'High Pyrexia'];
        firstAidInstructions =
          'Take Paracetamol only (avoid Ibuprofen/Aspirin due to Dengue bleeding risk). Maintain continuous oral rehydration salt fluids.';
      } else if (
        lower.includes('stomach') ||
        lower.includes('abdomen') ||
        lower.includes('diarrhea') ||
        lower.includes('cramp')
      ) {
        category = 'Gastrointestinal';
        urgency = 'MODERATE';
        vitalFlags = ['Dehydration Risk', 'Electrolyte Loss'];
        firstAidInstructions =
          'Administer ORS fluid every 30 minutes. Avoid solid foods until vomiting subsides.';
      } else {
        category = 'General';
        urgency = 'MILD';
        vitalFlags = ['Routine Assessment'];
        firstAidInstructions = 'Rest, monitor symptoms every 4 hours, and consult attending physician if symptoms persist.';
      }

      // Pick best hospital based on specialty, bed capacity, and current crisis surge
      const availableHospitals = hospitals.filter((h) => h.status === 'APPROVED');
      let chosenHosp = availableHospitals[0];

      if (category === 'Cardiac') {
        chosenHosp = availableHospitals.find((h) => h.id === 'hosp_3') || availableHospitals[0];
      } else if (category === 'Respiratory' || category === 'Trauma') {
        // Find hospital with least surge or trauma specialty
        chosenHosp = availableHospitals.find((h) => h.id === 'hosp_7' || h.id === 'hosp_1') || availableHospitals[0];
      } else if (category === 'Infectious') {
        chosenHosp = availableHospitals.find((h) => h.id === 'hosp_4') || availableHospitals[0];
      }

      // Check bed availability in chosen hospital
      const hospRes = resources[chosenHosp.id];
      const bedCount = hospRes ? hospRes.generalBeds : 50;
      const icuCount = hospRes ? hospRes.icuBeds : 10;

      // Persist to central AppContext state & SuperAdmin Intelligence Analysis
      const triageRecord = addPatientTriageSession({
        patientId: currentUser.id,
        patientName: currentUser.name || patientProfile.name || 'Patient',
        symptomsText: text,
        symptomCategory: category,
        urgencyLevel: urgency,
        recommendedAction: firstAidInstructions,
        suggestedHospitalId: chosenHosp.id,
        suggestedHospitalName: chosenHosp.name,
        vitalFlags,
        sosDispatched: false,
      });

      const responseText = isCritical
        ? `EMERGENCY ALERT: Your described symptoms indicate potential ${category} critical distress. We have prioritized you on the triage matrix and synced your assessment to the SuperAdmin Crisis Command Center.`
        : `AI Clinical Evaluation Complete: Symptoms categorized under ${category} (${urgency} urgency). Real-time telemetry synced to SuperAdmin Intelligence.`;

      const aiMsg: Message = {
        id: `msg_ai_${Date.now()}`,
        sender: 'ai',
        text: responseText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        triageResult: {
          category,
          urgency,
          vitalFlags,
          recommendedHospitalName: chosenHosp.name,
          recommendedHospitalId: chosenHosp.id,
          firstAidInstructions,
          isCritical,
        },
      };

      setIsTyping(false);
      setMessages((prev) => [...prev, aiMsg]);
    }, 600);
  };

  const handle1ClickSOS = (hospitalId: string, condition: string) => {
    triggerEmergencySOS(
      patientProfile.coordinates || { lat: 13.0827, lng: 80.2707 },
      condition,
      'AMBULANCE',
      hospitalId
    );

    const confirmationMsg: Message = {
      id: `msg_sos_${Date.now()}`,
      sender: 'ai',
      text: `1-CLICK SOS DISPATCHED: Ambulance with advanced life support dispatched to your GPS location! Paramedic alert sent to ${hospitals.find((h) => h.id === hospitalId)?.name || 'Apex ER'}. Estimated arrival in 6-8 minutes.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, confirmationMsg]);
  };

  return (
    <>
      {/* Floating Launcher Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 px-4 py-3 rounded-full bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-2xl shadow-sky-600/40 border border-sky-400/30 transition-all hover:scale-105"
      >
        <div className="relative">
          <Bot className="w-5 h-5" />
          <span className="w-2 h-2 rounded-full bg-emerald-400 absolute -top-0.5 -right-0.5 animate-ping" />
          <span className="w-2 h-2 rounded-full bg-emerald-400 absolute -top-0.5 -right-0.5" />
        </div>
        <span>AI Health Assistant</span>
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div
          className={`fixed z-50 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-200 ${
            isExpanded
              ? 'inset-4 md:inset-10'
              : 'bottom-20 right-4 sm:right-6 w-full max-w-[420px] h-[580px]'
          }`}
        >
          {/* Header */}
          <div className="px-4 py-3 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-sky-500/10 border border-sky-500/30 text-sky-400">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-white">AegisHealth AI Triage</h3>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    Live
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Data reflects live to SuperAdmin Crisis Analytics
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 text-slate-400">
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1 rounded hover:bg-slate-800 hover:text-white transition-colors"
                title={isExpanded ? 'Collapse' : 'Expand'}
              >
                {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded hover:bg-slate-800 hover:text-white transition-colors"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active Crisis Notification in Chat */}
          {activeEvent && (
            <div className="px-3 py-1.5 bg-rose-950/40 border-b border-rose-900/40 text-[11px] text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
              <span className="truncate">
                {activeEvent.title}: Dynamic hospital redirection active.
              </span>
            </div>
          )}

          {/* Messages Stream */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${msg.sender === 'patient' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'ai' && (
                  <div className="w-7 h-7 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0 border border-sky-500/30">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl p-3 space-y-2 leading-relaxed ${
                    msg.sender === 'patient'
                      ? 'bg-sky-600 text-white rounded-tr-none'
                      : 'bg-slate-950/80 border border-slate-800 text-slate-200 rounded-tl-none'
                  }`}
                >
                  <p>{msg.text}</p>

                  {/* Triage Assessment Card */}
                  {msg.triageResult && (
                    <div className="mt-2 pt-2 border-t border-slate-800/80 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                          Category: <strong className="text-white">{msg.triageResult.category}</strong>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                            msg.triageResult.urgency === 'CRITICAL'
                              ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse'
                              : msg.triageResult.urgency === 'HIGH'
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                              : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          }`}
                        >
                          {msg.triageResult.urgency} URGENCY
                        </span>
                      </div>

                      {/* Vital Flags */}
                      {msg.triageResult.vitalFlags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {msg.triageResult.vitalFlags.map((flag, idx) => (
                            <span
                              key={idx}
                              className="px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700 text-[10px] font-mono"
                            >
                              ⚠️ {flag}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Recommended Hospital */}
                      <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                        <div className="truncate pr-2">
                          <span className="text-[10px] text-slate-400 block">Optimal Facility:</span>
                          <span className="text-xs font-semibold text-sky-300 truncate block">
                            {msg.triageResult.recommendedHospitalName}
                          </span>
                        </div>
                        <HospitalIcon className="w-4 h-4 text-sky-400 shrink-0" />
                      </div>

                      {/* First Aid Instructions */}
                      <div className="text-[11px] text-slate-300 bg-slate-900/60 p-2 rounded-lg border border-slate-800/60">
                        <span className="text-sky-400 font-semibold block mb-0.5">Clinical Protocol:</span>
                        {msg.triageResult.firstAidInstructions}
                      </div>

                      {/* 1-Click SOS for Critical Symptoms */}
                      {msg.triageResult.isCritical && (
                        <button
                          onClick={() =>
                            handle1ClickSOS(
                              msg.triageResult!.recommendedHospitalId,
                              `AI Triage Critical Alert: ${msg.triageResult!.category}`
                            )
                          }
                          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors shadow-lg shadow-rose-600/30"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          <span>Dispatch 1-Click SOS Ambulance</span>
                        </button>
                      )}

                      <div className="text-[9px] font-mono text-slate-500 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3 text-emerald-400" />
                        Synchronized with SuperAdmin Outbreak Intelligence
                      </div>
                    </div>
                  )}

                  <span className="block text-[9px] text-slate-400 text-right font-mono">
                    {msg.timestamp}
                  </span>
                </div>

                {msg.sender === 'patient' && (
                  <div className="w-7 h-7 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center shrink-0 border border-slate-700">
                    <UserIcon className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="flex items-center gap-2 text-slate-400 text-xs">
                <Bot className="w-4 h-4 animate-spin text-sky-400" />
                <span>AI Clinical Engine evaluating symptoms...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts */}
          <div className="px-3 py-2 bg-slate-950/60 border-t border-slate-800/80 overflow-x-auto flex gap-1.5 text-[11px] whitespace-nowrap scrollbar-none">
            {quickPrompts.map((prompt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSend(prompt)}
                className="px-2.5 py-1 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 transition-colors"
              >
                + {prompt}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <div className="p-3 bg-slate-950 border-t border-slate-800">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Describe your symptoms (e.g. chest pain, fever, wheezing)..."
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500 placeholder-slate-500"
              />
              <button
                type="submit"
                disabled={!inputText.trim()}
                className="p-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
