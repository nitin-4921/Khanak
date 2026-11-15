import React, { useState, useEffect } from 'react';
import {
  Trophy,
  Flame,
  Award,
  Plus,
  CheckCircle,
  ToggleLeft,
  ToggleRight,
  RefreshCw,
  X,
  Star,
  Users,
} from 'lucide-react';
import { adminApi, RewardRule } from '../../api/adminClient';

export const AdminRewardsView: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [rules, setRules] = useState<RewardRule[]>([]);
  const [loading, setLoading] = useState(true);

  // New Rule Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [points, setPoints] = useState('100');
  const [category, setCategory] = useState('Savings Challenge');
  const [condition, setCondition] = useState('auto_threshold');

  const fetchRewards = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getRewardsData();
      setData(res);
      setRules(res.rules || []);
    } catch (err) {
      console.error('Failed to load rewards data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRewards();
  }, []);

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !points) return;
    try {
      const created = await adminApi.createRewardRule({
        title,
        description,
        points: parseInt(points, 10),
        category,
        condition,
        active: true,
      });
      setRules((prev) => [created, ...prev]);
      setModalOpen(false);
      setTitle('');
      setDescription('');
      setPoints('100');
    } catch (err) {
      alert('Failed to create reward rule');
    }
  };

  const handleToggleRule = (id: string) => {
    setRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r))
    );
  };

  if (loading && !data) {
    return (
      <div className="py-20 text-center text-slate-500">
        <RefreshCw className="w-8 h-8 animate-spin mx-auto text-emerald-500 mb-3" />
        <p className="text-sm">Loading platform gamification economics...</p>
      </div>
    );
  }

  const {
    totalUnlocked = 8420,
    activeStreaks = 612,
    topUsers = [],
    participatingUsers = 840,
    avgPointsPerUser = 577,
  } = data || {};

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            Rewards, Streaks & Gamification Engine
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure financial milestone incentives, streak mechanics, and reward economics.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Reward Rule</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Rewards Unlocked</span>
            <Trophy className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-white">{totalUnlocked.toLocaleString()}</p>
          <span className="text-xs text-slate-400">Total badges awarded</span>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Active Streaks</span>
            <Flame className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl font-black text-rose-400">{activeStreaks.toLocaleString()}</p>
          <span className="text-xs text-slate-400">Users logging daily budget checks</span>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Participating Users</span>
            <Users className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-emerald-400">{participatingUsers}</p>
          <span className="text-xs text-slate-400">67.3% platform adoption</span>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Avg Points / User</span>
            <Star className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-2xl font-black text-sky-400">{avgPointsPerUser} pts</p>
          <span className="text-xs text-slate-400">Platform engagement index</span>
        </div>
      </div>

      {/* Two Column: Reward Rules List & Top Users Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Rules Configuration Table */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-md">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-400" />
              Active Platform Achievement Rules
            </h3>
            <span className="text-xs text-slate-400">{rules.length} rules configured</span>
          </div>

          <div className="space-y-3">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-center justify-between gap-4 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-white text-sm">{rule.title}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                      +{rule.points} pts
                    </span>
                  </div>
                  <p className="text-slate-400">{rule.description}</p>
                  <p className="text-[10px] text-slate-500 mt-1">
                    Category: <span className="text-slate-300 font-medium">{rule.category}</span> • Trigger: <span className="font-mono text-slate-400">{rule.condition}</span>
                  </p>
                </div>

                <button
                  onClick={() => handleToggleRule(rule.id)}
                  className="shrink-0 p-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
                  title={rule.active ? 'Disable rule' : 'Enable rule'}
                >
                  {rule.active ? (
                    <ToggleRight className="w-8 h-8 text-emerald-400" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-slate-600" />
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Top Users by Savings / Points */}
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-md">
          <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2 mb-4">
            <Flame className="w-4 h-4 text-amber-400" />
            Top Users by Streak & Points
          </h3>

          <div className="space-y-3">
            {topUsers.map((user: any, idx: number) => (
              <div
                key={idx}
                className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 font-bold text-[10px] flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="font-semibold text-white">{user.name}</p>
                    <p className="text-[10px] text-slate-400">{user.streak} days active streak</p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="font-black text-amber-400">{user.points} pts</span>
                  <p className="text-[10px] text-emerald-400">{user.badgesUnlocked} badges</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add Rule Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-5 right-5 p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-bold text-white mb-1">Create Reward Rule</h3>
            <p className="text-xs text-slate-400 mb-5">
              Define achievement thresholds to incentivize financial discipline.
            </p>

            <form onSubmit={handleCreateRule} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-300 block mb-1 font-medium">Achievement Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Century Saver"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1 font-medium">Description</label>
                <textarea
                  rows={2}
                  placeholder="Explain how users unlock this badge..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 block mb-1 font-medium">Points Reward</label>
                  <input
                    type="number"
                    required
                    value={points}
                    onChange={(e) => setPoints(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-slate-300 block mb-1 font-medium">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-500"
                  >
                    <option value="Savings Challenge">Savings Challenge</option>
                    <option value="Budget Master">Budget Master</option>
                    <option value="Runway Builder">Runway Builder</option>
                    <option value="Habit Streak">Habit Streak</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full mt-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-sm transition-colors cursor-pointer"
              >
                Publish Reward Rule
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
