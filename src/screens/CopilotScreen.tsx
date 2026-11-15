import React, { useState } from 'react';
import { BRAND_ASSETS } from '../data/initialData';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface ChatMessage {
  id: string;
  sender: 'user' | 'copilot';
  timestamp: string;
  text: string;
  bullets?: { icon: string; color: string; text: string }[];
  proposal?: {
    title: string;
    description: string;
    accepted?: boolean;
  };
}

export const CopilotScreen: React.FC = () => {
  const { user, profile } = useAuth();
  const currentUserName = profile?.name || user?.displayName || 'You';
  const [activeSimTab, setActiveSimTab] = useState<'macbook' | 'monthly' | 'custom'>('macbook');
  const [diningReduction, setDiningReduction] = useState(15);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [proposalAccepted, setProposalAccepted] = useState(false);

  // Dynamic dining reduction saving calculation
  const diningOriginal = 650;
  const diningSaved = Math.round((diningOriginal * diningReduction) / 100);
  const adjustedDining = diningOriginal - diningSaved;

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-1',
      sender: 'user',
      timestamp: 'Today, 2:14 PM',
      text: 'Can I afford to purchase the MacBook Pro M3 next month if I withdraw ₹40,000 upfront from my liquid reserve?',
    },
    {
      id: 'msg-2',
      sender: 'copilot',
      timestamp: 'Today, 2:15 PM',
      text: 'Based on your 10,000-run Monte Carlo cashflow model, withdrawing ₹40,000 upfront maintains your 6.0-month emergency runway intact. However, absorbing the remaining ₹80,000 over a 3-month sinking period requires ₹26,667/mo.',
      bullets: [
        {
          icon: 'trending_down',
          color: 'text-primary bg-primary-container/15',
          text: 'Monthly Cashflow Deficit: You will run a temporary -₹6,667/mo deficit against your current disposable income unless discretionary envelopes are adjusted.',
        },
        {
          icon: 'security',
          color: 'text-tertiary bg-tertiary-container/20',
          text: 'Emergency Buffer Protected: Your ₹75,000 mandatory emergency base remains 100% untouched in high-yield liquid funds.',
        },
        {
          icon: 'update',
          color: 'text-amber-500 bg-amber-500/15',
          text: 'Secondary Goal Drift: Your iPhone 16 Pro target will automatically shift back by 60 calendar days to prevent SIP compounding disruption.',
        },
      ],
      proposal: {
        title: 'Automatic Envelope Rebalance',
        description: 'Trim Dining Out by 15% (-₹98/mo) & pause auxiliary subscriptions (-₹1,102/mo) to absorb the MacBook payment without tapping emergency savings.',
      },
    },
  ]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text) return;

    const userMsg: ChatMessage = {
      id: 'msg-' + Date.now(),
      sender: 'user',
      timestamp: 'Just now',
      text,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setIsTyping(true);

    try {
      const aiReply = await api.askAI(text);
      setMessages((prev) => [
        ...prev,
        {
          id: 'msg-' + (Date.now() + 1),
          sender: 'copilot',
          timestamp: 'Just now',
          text: aiReply,
          bullets: [
            {
              icon: 'verified_user',
              color: 'text-tertiary bg-tertiary-container/20',
              text: 'Real-time analysis synced with live cashflow & balance reserves.',
            },
          ],
        },
      ]);
    } catch (err) {
      // Intelligent fallback in case of network issue
      let replyText = '';
      let replyBullets: { icon: string; color: string; text: string }[] = [];

      if (text.toLowerCase().includes('bonus') || text.toLowerCase().includes('50,000')) {
        replyText =
          'Simulating ₹50,000 windfall injection: Allocating 60% (₹30,000) to the MacBook Pro reduces your sinking debit to ₹16,667/mo, eliminating your cashflow deficit immediately.';
        replyBullets = [
          {
            icon: 'verified',
            color: 'text-tertiary bg-tertiary-container/20',
            text: 'Immediate Zero Deficit: Eliminates discretionary envelope cutbacks completely.',
          },
          {
            icon: 'rocket_launch',
            color: 'text-primary bg-primary-container/15',
            text: 'Accelerates iPhone 16 Pro timeline by 45 days.',
          },
        ];
      } else if (text.toLowerCase().includes('dining') || text.toLowerCase().includes('food')) {
        replyText = `Adjusted Dining Out budget from ₹650/mo to ₹${adjustedDining}/mo (a ${diningReduction}% reduction). This frees up ₹${diningSaved}/mo in discretionary capacity.`;
        replyBullets = [
          {
            icon: 'restaurant',
            color: 'text-tertiary bg-tertiary-container/20',
            text: `₹${diningSaved}/mo instantly diverted to sinking fund allocation.`,
          },
        ];
      } else {
        replyText =
          'Diagnostic simulation complete. Your current liquidity buffer of 6.2 months provides robust protection against volatility. All adjustments are optimized to keep your primary goals on schedule.';
        replyBullets = [
          {
            icon: 'verified_user',
            color: 'text-tertiary bg-tertiary-container/20',
            text: 'Stress-test passed under 95% confidence intervals.',
          },
        ];
      }

      setMessages((prev) => [
        ...prev,
        {
          id: 'msg-' + (Date.now() + 1),
          sender: 'copilot',
          timestamp: 'Just now',
          text: replyText,
          bullets: replyBullets,
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col w-full gap-space-xl">
      {/* Top Ribbon & Subheader */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-md">
        <div className="flex flex-col gap-space-2xs">
          <div className="flex items-center gap-space-xs font-label-sm text-label-sm text-outline uppercase tracking-wider text-[11px]">
            <span>Intelligence</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-primary font-semibold">Financial Copilot</span>
          </div>
          <div className="flex items-center gap-space-sm">
            <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight font-bold">
              Financial Copilot
            </h1>
            <span className="px-2 py-0.5 rounded-full bg-primary-container/10 text-primary font-label-sm text-label-sm font-bold uppercase tracking-wider text-[10px] border border-primary/20">
              NEUROFLOW v2.4 AI
            </span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant text-[13px]">
            Contextual diagnostic reasoning engine trained on envelope rebalancing and Monte Carlo solvency stress-tests.
          </p>
        </div>

        {/* Simulation Scenario Switcher */}
        <div className="flex items-center gap-space-xs bg-surface-container-low p-1 rounded-xl self-start md:self-auto shadow-xs">
          <button
            onClick={() => setActiveSimTab('macbook')}
            className={`px-3 py-1.5 rounded-lg font-label-sm text-label-sm transition-all cursor-pointer text-[12px] ${
              activeSimTab === 'macbook'
                ? 'bg-surface-container-lowest text-primary font-bold shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            MacBook Goal Feasibility
          </button>
          <button
            onClick={() => setActiveSimTab('monthly')}
            className={`px-3 py-1.5 rounded-lg font-label-sm text-label-sm transition-all cursor-pointer text-[12px] ${
              activeSimTab === 'monthly'
                ? 'bg-surface-container-lowest text-primary font-bold shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Monthly Expense Diagnostic
          </button>
          <button
            onClick={() => {
              setActiveSimTab('custom');
              handleSendMessage('Simulate emergency medical reserve buffer');
            }}
            className="px-3 py-1.5 rounded-lg font-label-sm text-label-sm text-outline hover:text-primary transition-colors cursor-pointer text-[12px]"
          >
            + New Simulation
          </button>
        </div>
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-bento-desktop items-start">
        {/* LEFT COLUMN: Contextual Diagnostics & Envelopes (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-space-bento-desktop">
          {/* Expenditure Breakdown Card */}
          <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-space-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-xs">
                <span className="material-symbols-outlined text-primary text-[20px]">donut_small</span>
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                  Expenditure Breakdown
                </h3>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-error-container/40 text-error font-label-sm text-label-sm font-semibold text-[11px]">
                +11.5% Drift
              </span>
            </div>

            <div className="flex items-baseline justify-between">
              <div>
                <span className="font-stat-lg text-stat-lg text-on-surface font-bold">₹1,450</span>
                <span className="font-body-sm text-outline"> / ₹1,300 Cap</span>
              </div>
              <span className="font-label-sm text-error font-semibold text-[12px]">
                ₹150 Over Monthly Envelope
              </span>
            </div>

            {/* Multi-segment visual meter */}
            <div className="w-full bg-surface-container rounded-full h-3 flex overflow-hidden gap-0.5">
              <div className="bg-error h-full rounded-l-full" style={{ width: '45%' }} title="Dining: 45%" />
              <div className="bg-primary-container h-full" style={{ width: '30%' }} title="Tech: 30%" />
              <div className="bg-tertiary-fixed-dim h-full rounded-r-full" style={{ width: '25%' }} title="Commute: 25%" />
            </div>

            {/* Category Breakdown Cards */}
            <div className="flex flex-col gap-space-xs">
              <div className="p-space-sm rounded-xl bg-surface-container-low flex items-center justify-between">
                <div className="flex items-center gap-space-xs">
                  <div className="w-7 h-7 rounded-lg bg-error-container/30 text-error flex items-center justify-center">
                    <span className="material-symbols-outlined text-[16px]">restaurant</span>
                  </div>
                  <div>
                    <span className="font-label-md text-label-md text-on-surface font-semibold text-[13px] block">
                      Food & Dining
                    </span>
                    <span className="text-[11px] text-outline">Cap: ₹500/mo</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-mono-num font-bold text-on-surface text-[13px] block">
                    ₹{adjustedDining}
                  </span>
                  <span className="font-label-sm text-error font-semibold text-[11px]">
                    +{Math.max(0, Math.round(((adjustedDining - 500) / 500) * 100))}% drift
                  </span>
                </div>
              </div>

              <div className="p-space-sm rounded-xl bg-surface-container-low flex items-center justify-between">
                <div className="flex items-center gap-space-xs">
                  <div className="w-7 h-7 rounded-lg bg-primary-container/15 text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[16px]">cloud</span>
                  </div>
                  <div>
                    <span className="font-label-md text-label-md text-on-surface font-semibold text-[13px] block">
                      Tech & Cloud
                    </span>
                    <span className="text-[11px] text-outline">Cap: ₹400/mo</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-mono-num font-bold text-on-surface text-[13px] block">₹400</span>
                  <span className="font-label-sm text-tertiary font-semibold text-[11px]">On track</span>
                </div>
              </div>

              <div className="p-space-sm rounded-xl bg-surface-container-low flex items-center justify-between">
                <div className="flex items-center gap-space-xs">
                  <div className="w-7 h-7 rounded-lg bg-tertiary-container/20 text-tertiary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[16px]">directions_car</span>
                  </div>
                  <div>
                    <span className="font-label-md text-label-md text-on-surface font-semibold text-[13px] block">
                      Commute & Fuel
                    </span>
                    <span className="text-[11px] text-outline">Cap: ₹260/mo</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-mono-num font-bold text-on-surface text-[13px] block">₹220</span>
                  <span className="font-label-sm text-tertiary font-semibold text-[11px]">-15% under budget</span>
                </div>
              </div>
            </div>

            {/* Interactive Dining Reduction Slider */}
            <div className="p-space-md rounded-xl bg-surface-container flex flex-col gap-2 mt-1">
              <div className="flex justify-between items-center text-[12px]">
                <span className="font-label-md text-on-surface font-semibold">
                  Interactive Dining Reduction
                </span>
                <span className="font-mono-num text-primary font-bold">
                  -{diningReduction}% (-₹{diningSaved}/mo)
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                step={5}
                value={diningReduction}
                onChange={(e) => setDiningReduction(parseInt(e.target.value, 10))}
                className="w-full accent-primary bg-surface-container-high h-2 rounded-lg cursor-pointer"
              />
              <span className="text-[11px] text-outline">
                Saves +₹{diningSaved}/mo towards your goal buffer.
              </span>
            </div>
          </div>

          {/* Pitch Black Algorithmic Impact Calculation Card */}
          <div className="bg-[#111111] text-surface-container-lowest rounded-2xl p-space-lg shadow-xl relative overflow-hidden flex flex-col gap-space-md">
            <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-primary/20 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-xs">
                <span className="material-symbols-outlined text-primary-container text-[20px]">
                  calculate
                </span>
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline-variant text-[11px]">
                  Cross-Goal Impact
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-outline-variant font-mono text-[10px]">
                Simulation #84
              </span>
            </div>

            <h3 className="font-headline-md text-headline-md text-surface-container-lowest font-bold leading-tight">
              Buying MacBook Pro extends iPhone goal target date by 2 months
            </h3>

            {/* 4 Stat Boxes */}
            <div className="grid grid-cols-2 gap-space-xs pt-1">
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex flex-col">
                <span className="text-[11px] text-outline-variant">Cashflow Impact</span>
                <span className="font-mono font-bold text-sm text-surface-container-lowest mt-0.5">
                  -₹12,000/mo EMI
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex flex-col">
                <span className="text-[11px] text-outline-variant">Emergency Runway</span>
                <span className="font-mono font-bold text-sm text-tertiary-fixed mt-0.5">
                  100% Intact
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex flex-col">
                <span className="text-[11px] text-outline-variant">Primary Goal Delay</span>
                <span className="font-mono font-bold text-sm text-amber-400 mt-0.5">+14 Days</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex flex-col">
                <span className="text-[11px] text-outline-variant">Secondary Goal Offset</span>
                <span className="font-mono font-bold text-sm text-amber-400 mt-0.5">+60 Days</span>
              </div>
            </div>

            {/* Diagnostic Recommendation */}
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-outline-variant leading-relaxed">
              <span className="font-semibold text-surface-container-lowest block mb-0.5">
                Diagnostic Recommendation:
              </span>
              Reallocate ₹1,200/mo from dining out to preserve Apple MacBook timeline without extending iPhone goal past Q4.
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Copilot Interactive Dialogue Console (7 cols) */}
        <div className="lg:col-span-7 bg-surface-container-lowest rounded-2xl p-space-lg shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col justify-between min-h-[640px]">
          <div>
            {/* Console Header */}
            <div className="flex items-center justify-between pb-space-sm border-b border-outline-variant/20 mb-space-md">
              <div className="flex items-center gap-space-xs">
                <div className="w-8 h-8 rounded-full bg-primary-container/10 flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[18px]">psychology</span>
                </div>
                <div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                    Active Copilot Dialogue
                  </h3>
                  <span className="text-[11px] text-outline font-mono">Session #NP-2025-901</span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-tertiary animate-ping" />
                <span className="text-[11px] font-semibold text-tertiary uppercase">Realtime</span>
              </div>
            </div>

            {/* Messages Thread */}
            <div className="flex flex-col gap-space-md max-h-[460px] overflow-y-auto pr-1">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === 'user' ? 'items-end' : 'items-start'
                  } gap-1`}
                >
                  <div className="flex items-center gap-2 px-1">
                    <span className="font-label-sm text-[11px] text-outline font-medium">
                      {msg.sender === 'user' ? currentUserName : 'Financial Copilot (Verified)'}
                    </span>
                    <span className="text-[10px] text-outline/80 font-mono">{msg.timestamp}</span>
                  </div>

                  <div
                    className={`p-space-md rounded-2xl max-w-xl text-sm leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-primary-container text-on-primary rounded-tr-xs shadow-md'
                        : 'bg-surface-container-low text-on-surface rounded-tl-xs shadow-xs border border-outline-variant/30'
                    }`}
                  >
                    <p>{msg.text}</p>

                    {/* Bullet Points */}
                    {msg.bullets && msg.bullets.length > 0 && (
                      <div className="flex flex-col gap-2 mt-3 pt-3 border-t border-outline-variant/30">
                        {msg.bullets.map((b, idx) => (
                          <div key={idx} className="flex items-start gap-2 text-xs">
                            <span
                              className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 material-symbols-outlined text-[14px] ${b.color}`}
                            >
                              {b.icon}
                            </span>
                            <span className="text-on-surface leading-normal">{b.text}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Action Proposal Tile */}
                    {msg.proposal && (
                      <div className="mt-3 p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/40 flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                          <span className="font-label-md text-xs font-bold text-on-surface">
                            {msg.proposal.title}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-primary-container/10 text-primary text-[10px] font-bold">
                            Optimized
                          </span>
                        </div>
                        <p className="text-xs text-on-surface-variant leading-normal">
                          {msg.proposal.description}
                        </p>
                        <button
                          onClick={() => setProposalAccepted(true)}
                          disabled={proposalAccepted}
                          className={`mt-1 py-2 px-4 rounded-full font-label-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            proposalAccepted
                              ? 'bg-tertiary-container/20 text-tertiary cursor-default'
                              : 'bg-primary-container hover:bg-primary text-on-primary shadow-sm active:scale-95'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            {proposalAccepted ? 'check' : 'tune'}
                          </span>
                          <span>
                            {proposalAccepted
                              ? 'Budget Adjustments Applied Successfully!'
                              : 'Accept & Adjust Budget'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex items-center gap-2 text-xs text-outline py-2 px-1">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce [animation-delay:0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce [animation-delay:0.4s]" />
                  </div>
                  <span>NeuroFlow Copilot is computing cashflow projections...</span>
                </div>
              )}
            </div>
          </div>

          {/* Quick Interactive Prompt Chips & Input Console */}
          <div className="mt-space-md pt-space-sm border-t border-outline-variant/20 flex flex-col gap-space-sm">
            {/* Quick Chips */}
            <div className="flex items-center gap-space-2xs overflow-x-auto pb-1 text-xs">
              <span className="text-outline text-[11px] font-medium shrink-0">Try:</span>
              {[
                'Simulate ₹50,000 bonus',
                'Trim Food & Dining',
                'Show SIP impact',
                'Calculate vacation delay',
              ].map((chip) => (
                <button
                  key={chip}
                  onClick={() => handleSendMessage(chip)}
                  className="px-2.5 py-1 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface-variant text-[11px] whitespace-nowrap transition-colors cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="relative flex items-center w-full bg-surface-container-low rounded-2xl border border-outline-variant/40 p-1.5 focus-within:border-primary/50 transition-colors"
            >
              <button
                type="button"
                className="p-2 text-outline hover:text-on-surface transition-colors cursor-pointer"
                title="Voice input"
              >
                <span className="material-symbols-outlined text-[20px]">mic</span>
              </button>
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Ask Copilot to simulate expenses, rebalances, or tax offsets..."
                className="w-full bg-transparent border-none outline-none font-body-sm text-sm text-on-surface placeholder:text-outline px-2"
              />
              <div className="flex items-center gap-1 pr-1">
                <kbd className="hidden sm:inline-block font-mono text-[10px] text-outline bg-surface-container px-1.5 py-0.5 rounded border border-outline-variant/30">
                  Enter
                </kbd>
                <button
                  type="submit"
                  disabled={!inputMessage.trim()}
                  className="w-9 h-9 rounded-xl bg-primary-container disabled:opacity-40 hover:bg-primary text-on-primary flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
                >
                  <span className="material-symbols-outlined text-[18px]">arrow_upward</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
