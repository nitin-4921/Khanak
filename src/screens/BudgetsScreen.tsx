import React, { useState } from 'react';
import { CurrencyType, BudgetCategory } from '../types';
import { INITIAL_BUDGETS } from '../data/initialData';
import { AlertCircle, CheckCircle, Plus } from 'lucide-react';

interface BudgetsScreenProps {
  currency: CurrencyType;
  budgets?: BudgetCategory[];
  onUpdateLimit?: (id: string, newLimit: number) => void;
  onAddBudget?: (budget: BudgetCategory) => void;
}

export const BudgetsScreen: React.FC<BudgetsScreenProps> = ({
  currency,
  budgets: propBudgets,
  onUpdateLimit,
  onAddBudget,
}) => {
  const [localBudgets, setLocalBudgets] = useState<BudgetCategory[]>(
    propBudgets ? propBudgets : []
  );
  const [activeAlert, setActiveAlert] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newBudgetName, setNewBudgetName] = useState('');
  const [newBudgetLimit, setNewBudgetLimit] = useState('');

  // Keep local state in sync when prop changes
  const budgets = propBudgets !== undefined ? propBudgets : localBudgets;

  const formatAmount = (val: number) => {
    const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : '€';
    const mult = currency === 'INR' ? 1 : currency === 'USD' ? 1 / 83 : 1 / 90;
    return `${symbol}${Math.round(val * mult).toLocaleString()}`;
  };

  const totalEnvelopeCap = budgets.reduce((acc, b) => acc + b.limit, 0);
  const highestCapacityBudget = [...budgets].sort((a, b) => b.percentage - a.percentage)[0];

  const handleAdjustLimit = (id: string, newLimit: number) => {
    if (onUpdateLimit) {
      onUpdateLimit(id, newLimit);
    }
    setLocalBudgets((prev) =>
      prev.map((b) => {
        if (b.id === id) {
          const percentage = Math.round((b.spent / Math.max(1, newLimit)) * 100);
          return { ...b, limit: newLimit, percentage };
        }
        return b;
      })
    );
    setActiveAlert('Budget threshold updated.');
    setTimeout(() => setActiveAlert(null), 2500);
  };

  const handleCreateEnvelope = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBudgetName.trim() || !newBudgetLimit) return;
    const limitNum = parseFloat(newBudgetLimit);
    if (isNaN(limitNum) || limitNum <= 0) return;

    const colors = ['#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', '#EC4899', '#06B6D4'];
    const randomColor = colors[budgets.length % colors.length];

    const newCategory: BudgetCategory = {
      id: `budget-${Date.now()}`,
      name: newBudgetName.trim(),
      spent: 0,
      limit: limitNum,
      percentage: 0,
      color: randomColor,
      icon: 'Wallet',
    };

    if (onAddBudget) {
      onAddBudget(newCategory);
    }
    setLocalBudgets((prev) => [...prev, newCategory]);
    setShowAddModal(false);
    setNewBudgetName('');
    setNewBudgetLimit('');
    setActiveAlert(`Created envelope for ${newCategory.name}.`);
    setTimeout(() => setActiveAlert(null), 2500);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Toast Notification */}
      {activeAlert && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs animate-in fade-in slide-in-from-bottom-3">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{activeAlert}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Budget Envelopes</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Strict allocation envelopes to avoid overspending and guarantee monthly savings.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-200">
            Total Envelope Cap: {formatAmount(totalEnvelopeCap)}
          </span>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Envelope</span>
          </button>
        </div>
      </div>

      {/* Dynamic Alert for Highest Capacity Envelope */}
      {highestCapacityBudget && highestCapacityBudget.percentage >= 80 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-amber-900">
              {highestCapacityBudget.name} envelope is at {highestCapacityBudget.percentage}% capacity
            </h4>
            <p className="text-xs text-amber-700 mt-0.5">
              Only {formatAmount(Math.max(0, highestCapacityBudget.limit - highestCapacityBudget.spent))} remaining in your {highestCapacityBudget.name.toLowerCase()} allowance for this period.
            </p>
          </div>
        </div>
      )}

      {/* Envelope Cards Grid */}
      {budgets.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col items-center justify-center max-w-md mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
            <Plus className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No Budget Envelopes Created</h3>
          <p className="text-xs text-slate-500 mt-1 mb-5">
            Create envelope caps to control monthly spending in categories like Food, Shopping, or Travel.
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
          >
            + Create First Budget Envelope
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {budgets.map((b) => (
          <div
            key={b.id}
            className="bg-white rounded-2xl p-5 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 text-base">{b.name}</span>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    b.percentage >= 90
                      ? 'bg-rose-50 text-rose-600'
                      : b.percentage >= 70
                      ? 'bg-amber-50 text-amber-600'
                      : 'bg-emerald-50 text-emerald-600'
                  }`}
                >
                  {b.percentage}%
                </span>
              </div>

              <div className="flex items-baseline justify-between mt-3 text-xs">
                <span className="text-slate-500">Spent: {formatAmount(b.spent)}</span>
                <span className="font-semibold text-slate-800">Limit: {formatAmount(b.limit)}</span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden mt-2">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(b.percentage, 100)}%`,
                    backgroundColor: b.color,
                  }}
                />
              </div>
            </div>

            {/* Slider to adjust limit */}
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-1.5">
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Adjust monthly limit</span>
                <span className="font-mono font-semibold text-slate-700">{formatAmount(b.limit)}</span>
              </div>
              <input
                type="range"
                min={Math.min(b.limit, Math.max(100, Math.floor(b.spent * 0.5)))}
                max={Math.max(b.spent * 2, b.limit * 2, 20000)}
                step={250}
                value={b.limit}
                onChange={(e) => handleAdjustLimit(b.id, parseInt(e.target.value, 10))}
                className="w-full accent-emerald-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
              />
            </div>
          </div>
        ))}
      </div>
    )}

      {/* Add Envelope Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Create Budget Envelope</h3>
            <p className="text-xs text-slate-500 mb-4">Set a designated spending cap to prevent lifestyle inflation.</p>

            <form onSubmit={handleCreateEnvelope} className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">Category Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Subscriptions & SaaS"
                  value={newBudgetName}
                  onChange={(e) => setNewBudgetName(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">Monthly Spending Cap ({currency})</label>
                <input
                  type="number"
                  required
                  min="500"
                  step="100"
                  placeholder="e.g. 5000"
                  value={newBudgetLimit}
                  onChange={(e) => setNewBudgetLimit(e.target.value)}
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
                  Create Envelope
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

