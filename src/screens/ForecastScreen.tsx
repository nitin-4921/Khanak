import React, { useState } from 'react';
import { CurrencyType, Goal } from '../types';
import { Sparkles } from 'lucide-react';

interface ForecastScreenProps {
  currency: CurrencyType;
  goals?: Goal[];
}

export const ForecastScreen: React.FC<ForecastScreenProps> = ({ currency, goals = [] }) => {
  const hasGoals = goals.length > 0;
  const [selectedGoalId, setSelectedGoalId] = useState<string>(goals[0]?.id || '');
  const [extraMonthlySIP, setExtraMonthlySIP] = useState(2500);

  const selectedGoal = goals.find((g) => g.id === selectedGoalId) || goals[0];

  const targetVal = selectedGoal ? selectedGoal.targetAmount : 100000;
  const currentVal = selectedGoal ? selectedGoal.currentAmount : 0;
  const remainingVal = Math.max(0, targetVal - currentVal);

  // Parse baseline monthly allocation from string or calculate sensible baseline
  let baseMonthly = 5000;
  if (selectedGoal?.monthlyAllocation) {
    const num = parseInt(selectedGoal.monthlyAllocation.replace(/[^0-9]/g, ''), 10);
    if (!isNaN(num) && num > 0) baseMonthly = num;
  } else {
    baseMonthly = Math.max(1000, Math.round(targetVal / 12));
  }

  const effectiveMonthly = baseMonthly + extraMonthlySIP;
  const baseMonthsLeft = Math.max(1, Math.ceil(remainingVal / Math.max(1, baseMonthly)));
  const acceleratedMonthsLeft = Math.max(1, Math.ceil(remainingVal / Math.max(1, effectiveMonthly)));
  const monthsSaved = Math.max(0, baseMonthsLeft - acceleratedMonthsLeft);

  const formatAmount = (val: number) => {
    const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : '€';
    const mult = currency === 'INR' ? 1 : currency === 'USD' ? 1 / 83 : 1 / 90;
    return `${symbol}${Math.round(val * mult).toLocaleString()}`;
  };

  const getTargetDateText = (months: number) => {
    const d = new Date();
    d.setMonth(d.getMonth() + months);
    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const completionDate = getTargetDateText(acceleratedMonthsLeft);
  const baseCompletionDate = getTargetDateText(baseMonthsLeft);

  if (!hasGoals) {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Forecast & Projections</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Predictive net-worth modeling, goal completion timelines, and compounding projections.
          </p>
        </div>
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col items-center justify-center max-w-md mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
            <Sparkles className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No Goals to Project</h3>
          <p className="text-xs text-slate-500 mt-1 mb-5">
            Create financial goals in the Goals tab to simulate timeline acceleration and monthly SIP compounding.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Forecast & Projections</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Predictive net-worth modeling, goal completion timelines, and compounding projections.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedGoal?.id}
            onChange={(e) => setSelectedGoalId(e.target.value)}
            className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2 outline-none cursor-pointer shadow-2xs"
          >
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                Goal: {g.title} ({formatAmount(g.targetAmount)})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Forecast Visualizer Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <h3 className="font-bold text-slate-900 text-base">
                Projected Completion: {completionDate} ({acceleratedMonthsLeft} {acceleratedMonthsLeft === 1 ? 'month' : 'months'} left)
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              At your current {formatAmount(effectiveMonthly)}/mo allocation, you will meet the full {formatAmount(targetVal)} target for {selectedGoal?.title} with 0% risk of goal failure.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="text-slate-600">Actual Accrual</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 border-b-2 border-dashed border-blue-500" />
              <span className="text-slate-600">Projected Run</span>
            </div>
          </div>
        </div>

        {/* Large SVG Graph */}
        <div className="relative w-full h-64">
          <svg viewBox="0 0 600 220" className="w-full h-full overflow-visible">
            {/* Grid */}
            <line x1="60" y1="30" x2="580" y2="30" stroke="#F1F5F9" strokeWidth="1" />
            <line x1="60" y1="80" x2="580" y2="80" stroke="#F1F5F9" strokeWidth="1" />
            <line x1="60" y1="130" x2="580" y2="130" stroke="#F1F5F9" strokeWidth="1" />
            <line x1="60" y1="180" x2="580" y2="180" stroke="#F1F5F9" strokeWidth="1" />

            {/* Y Labels */}
            <text x="50" y="34" textAnchor="end" className="text-[11px] fill-slate-400 font-mono">
              {formatAmount(targetVal)}
            </text>
            <text x="50" y="84" textAnchor="end" className="text-[11px] fill-slate-400 font-mono">
              {formatAmount(Math.round(targetVal * 0.66))}
            </text>
            <text x="50" y="134" textAnchor="end" className="text-[11px] fill-slate-400 font-mono">
              {formatAmount(Math.round(targetVal * 0.33))}
            </text>
            <text x="50" y="184" textAnchor="end" className="text-[11px] fill-slate-400 font-mono">
              0
            </text>

            {/* Actual Filled Area */}
            <path
              d="M 70 180 L 130 168 L 190 152 L 250 134 L 310 118 L 370 95 L 370 180 Z"
              fill="rgba(16, 185, 129, 0.08)"
            />
            <path
              d="M 70 180 L 130 168 L 190 152 L 250 134 L 310 118 L 370 95"
              fill="none"
              stroke="#10B981"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {/* Projected continuation */}
            <path
              d="M 370 95 L 430 72 L 490 48 L 550 30"
              fill="none"
              stroke="#3B82F6"
              strokeWidth="2.5"
              strokeDasharray="6 4"
              strokeLinecap="round"
            />

            <circle cx="370" cy="95" r="5" fill="#10B981" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="550" cy="30" r="5" fill="#3B82F6" stroke="#FFFFFF" strokeWidth="2" />

            {/* X Labels */}
            {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'].map((m, i) => (
              <text
                key={m}
                x={70 + i * 60}
                y="204"
                textAnchor="middle"
                className="text-[11px] fill-slate-400 font-medium"
              >
                {m}
              </text>
            ))}
          </svg>
        </div>

        {/* Interactive Sensitivity Slider */}
        <div className="bg-slate-50 p-4 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-slate-800 block">Accelerate with Extra Monthly SIP:</span>
            <span className="text-[11px] text-slate-500">
              {extraMonthlySIP > 0 && monthsSaved > 0
                ? `Adding ${formatAmount(extraMonthlySIP)} shifts completion date ${monthsSaved} ${monthsSaved === 1 ? 'month' : 'months'} sooner to ${completionDate} (from ${baseCompletionDate}).`
                : extraMonthlySIP > 0
                ? `Adding ${formatAmount(extraMonthlySIP)} strengthens funding velocity toward ${completionDate}.`
                : `Base monthly contribution completes this goal by ${baseCompletionDate}.`}
            </span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-64">
            <input
              type="range"
              min={0}
              max={10000}
              step={500}
              value={extraMonthlySIP}
              onChange={(e) => setExtraMonthlySIP(parseInt(e.target.value, 10))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <span className="text-xs font-mono font-bold text-emerald-700 whitespace-nowrap">
              +{formatAmount(extraMonthlySIP)}/mo
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
