import React, { useState } from 'react';
import { CurrencyType, Goal } from '../types';
import { INITIAL_GOALS } from '../data/initialData';
import { Plus, Target, CheckCircle2, Laptop, Plane, Smartphone, ArrowDownRight } from 'lucide-react';

interface GoalsScreenProps {
  currency: CurrencyType;
  goals: Goal[];
  onOpenSimulator: (goal?: Goal) => void;
  onAddGoal?: (goal: Goal) => void;
  onDepositGoal?: (goalId: string, amount: number) => void;
}

export const GoalsScreen: React.FC<GoalsScreenProps> = ({
  currency,
  goals: initialGoals,
  onOpenSimulator,
  onAddGoal,
  onDepositGoal,
}) => {
  const [localGoals, setLocalGoals] = useState<Goal[]>(initialGoals || []);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTarget, setNewTarget] = useState('');
  const [depositModalGoal, setDepositModalGoal] = useState<Goal | null>(null);
  const [depositAmount, setDepositAmount] = useState('');

  const goals = initialGoals !== undefined ? initialGoals : localGoals;

  const formatAmount = (val: number) => {
    const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : '€';
    const mult = currency === 'INR' ? 1 : currency === 'USD' ? 1 / 83 : 1 / 90;
    return `${symbol}${Math.round(val * mult).toLocaleString()}`;
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newTarget) return;

    const targetVal = parseFloat(newTarget);
    const newGoal: Goal = {
      id: `goal-${Date.now()}`,
      title: newTitle,
      category: 'Custom Goal',
      currentAmount: 0,
      targetAmount: targetVal,
      currency: 'INR',
      targetDate: '12 months left',
      monthlyAllocation: `₹${Math.round(targetVal / 12).toLocaleString()}/mo`,
      percentage: 0,
      isOnTrack: true,
      icon: 'target',
    };

    if (onAddGoal) {
      onAddGoal(newGoal);
    }
    setLocalGoals((prev) => [newGoal, ...prev]);
    setShowAddModal(false);
    setNewTitle('');
    setNewTarget('');
  };

  const handleDepositSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositModalGoal || !depositAmount) return;
    const amountNum = parseFloat(depositAmount);
    if (isNaN(amountNum) || amountNum <= 0) return;

    if (onDepositGoal) {
      onDepositGoal(depositModalGoal.id, amountNum);
    }
    setLocalGoals((prev) =>
      prev.map((g) => {
        if (g.id === depositModalGoal.id) {
          const newCurrent = Math.min(g.targetAmount, g.currentAmount + amountNum);
          return {
            ...g,
            currentAmount: newCurrent,
            percentage: Math.round((newCurrent / g.targetAmount) * 100),
          };
        }
        return g;
      })
    );
    setDepositModalGoal(null);
    setDepositAmount('');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Financial Goals</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Structured sinking funds dedicated to major future purchases and life experiences.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Goal</span>
          </button>
        </div>
      </div>

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col items-center justify-center max-w-md mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
            <Target className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No Financial Goals Yet</h3>
          <p className="text-xs text-slate-500 mt-1 mb-5">
            Create structured sinking funds dedicated to major future purchases, trips, or emergency safety nets.
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
          >
            + Create First Goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {goals.map((g) => {
          const percentage = Math.round((g.currentAmount / Math.max(1, g.targetAmount)) * 100);
          return (
            <div
              key={g.id}
              className="bg-white rounded-2xl p-5 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                      {g.title.includes('MacBook') ? (
                        <Laptop className="w-5 h-5 text-emerald-600" />
                      ) : g.title.includes('Trip') || g.title.includes('Goa') ? (
                        <Plane className="w-5 h-5 text-blue-500" />
                      ) : (
                        <Smartphone className="w-5 h-5 text-purple-500" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">{g.title}</h3>
                      <span className="text-[11px] text-slate-400">{g.category}</span>
                    </div>
                  </div>

                  <span className="text-xs font-bold font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                    {percentage}%
                  </span>
                </div>

                <div className="flex items-baseline justify-between text-xs mt-3">
                  <span className="font-mono text-slate-600 font-semibold">
                    {formatAmount(g.currentAmount)}
                  </span>
                  <span className="text-slate-400">
                    Target: {formatAmount(g.targetAmount)}
                  </span>
                </div>

                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden mt-1.5">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>{g.targetDate}</span>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      setDepositModalGoal(g);
                      setDepositAmount('');
                    }}
                    className="text-slate-600 font-semibold hover:text-emerald-700 cursor-pointer flex items-center gap-1"
                  >
                    <ArrowDownRight className="w-3.5 h-3.5" />
                    <span>Deposit</span>
                  </button>
                  <button
                    onClick={() => onOpenSimulator(g)}
                    className="text-emerald-700 font-semibold hover:underline cursor-pointer"
                  >
                    Simulate →
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        </div>
      )}

      {/* Deposit Modal */}
      {depositModalGoal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Deposit to {depositModalGoal.title}
            </h3>
            <p className="text-xs text-slate-500 mb-3">
              Transfer liquid reserve funds into this sinking fund vault.
            </p>

            <form onSubmit={handleDepositSubmit} className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  Amount to Deposit ({currency})
                </label>
                <input
                  type="number"
                  required
                  min="100"
                  step="100"
                  placeholder="e.g. 5000"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-emerald-500 font-mono font-bold"
                />
              </div>

              <div className="flex gap-2">
                {[1000, 2500, 5000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setDepositAmount(String(amt))}
                    className="flex-1 py-1 text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium cursor-pointer"
                  >
                    +{amt}
                  </button>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDepositModalGoal(null)}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  Confirm Deposit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Goal Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Create New Goal</h3>
            <p className="text-xs text-slate-500 mb-4">Set target price and automatic sinking schedule.</p>

            <form onSubmit={handleAddGoal} className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">Goal Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sony A7IV Camera"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">Target Amount ({currency})</label>
                <input
                  type="number"
                  required
                  min="1000"
                  placeholder="e.g. 180000"
                  value={newTarget}
                  onChange={(e) => setNewTarget(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  Save Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
