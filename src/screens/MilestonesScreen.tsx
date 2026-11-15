import React, { useState } from 'react';
import { INITIAL_MILESTONES, INITIAL_PARTNER_REWARDS } from '../data/initialData';

export const MilestonesScreen: React.FC = () => {
  const [points, setPoints] = useState(1450);
  const [rewards, setRewards] = useState(INITIAL_PARTNER_REWARDS);
  const [activeSprintProgress, setActiveSprintProgress] = useState(5);
  const [loggedToday, setLoggedToday] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleLogLedger = () => {
    if (loggedToday) {
      triggerToast('Today\'s discretionary ledger already verified!');
      return;
    }
    setLoggedToday(true);
    const newProg = Math.min(7, activeSprintProgress + 1);
    setActiveSprintProgress(newProg);
    setPoints((p) => p + 50);
    triggerToast('Ledger recorded! +50 Wellness XP earned.');
  };

  const handleRedeemReward = (rewardId: string, cost: number, title: string) => {
    if (points < cost) {
      triggerToast('Insufficient wellness points for this reward.');
      return;
    }
    setPoints((p) => p - cost);
    setRewards((prev) =>
      prev.map((r) => (r.id === rewardId ? { ...r, redeemed: true } : r))
    );
    triggerToast(`Redeemed voucher for ${title}! Voucher sent to your email.`);
  };

  // 30 days status array:
  // 11 is minor drift (amber), 29 is current day (blue), others are green disciplined
  const calendarDays = Array.from({ length: 30 }, (_, i) => {
    const dayNum = i + 1;
    let status: 'good' | 'drift' | 'current' = 'good';
    if (dayNum === 11) status = 'drift';
    if (dayNum === 29) status = 'current';
    return { dayNum, status };
  });

  return (
    <div className="flex flex-col w-full gap-space-xl">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#111111] text-surface-container-lowest px-4 py-3 rounded-2xl shadow-2xl border border-white/10 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4">
          <span className="material-symbols-outlined text-tertiary-fixed text-[22px]">verified</span>
          <span className="font-label-md text-sm">{toastMessage}</span>
        </div>
      )}

      {/* Top Breadcrumb & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-md">
        <div className="flex flex-col gap-space-2xs">
          <div className="flex items-center gap-space-xs font-label-sm text-label-sm text-outline uppercase tracking-wider text-[11px]">
            <span>Behavioral Engine</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-primary font-semibold">Milestones</span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight font-bold">
            Discipline Progression & Milestones
          </h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant text-[13px]">
            Systematic wealth milestone roadmaps, gamified adherence sprints, and behavioral stability matrices.
          </p>
        </div>

        <div className="flex items-center gap-space-xs bg-surface-container-low px-space-md py-space-xs rounded-full self-start md:self-auto shadow-xs">
          <span className="material-symbols-outlined text-primary text-[18px]">workspace_premium</span>
          <span className="font-label-md text-label-md text-on-surface font-semibold text-[12px]">
            Discipline Level 3
          </span>
        </div>
      </div>

      {/* PERFORMANCE SUMMARY BANNER (3 BENTO MODULES) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-space-lg">
        {/* Card 1: Saver Specialist */}
        <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-space-xs">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline text-[11px]">
                Rank Tier III
              </span>
              <span className="px-2 py-0.5 rounded-full bg-primary-container/10 text-primary font-label-sm font-bold text-[10px]">
                Lvl 3
              </span>
            </div>
            <h3 className="font-headline-md text-headline-md text-on-surface font-bold">
              Saver Specialist
            </h3>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-1 text-[12px]">
              Progression to Lvl 4: 3,420 / 4,000 XP
            </p>
          </div>
          <div className="mt-space-md">
            <div className="w-full bg-surface-container rounded-full h-2 overflow-hidden">
              <div className="bg-primary-container h-full rounded-full" style={{ width: '85.5%' }} />
            </div>
            <div className="flex justify-between text-[11px] text-outline mt-1 font-mono">
              <span>85.5% Complete</span>
              <span>580 XP remaining</span>
            </div>
          </div>
        </div>

        {/* Card 2: 1,450 Wellness Pts */}
        <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-space-xs">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline text-[11px]">
                Active Balance
              </span>
              <span className="px-2 py-0.5 rounded-full bg-tertiary-container/20 text-tertiary font-label-sm font-bold text-[10px]">
                Top 5%
              </span>
            </div>
            <div className="flex items-baseline gap-space-xs">
              <span className="font-stat-lg text-stat-lg text-tertiary font-bold">
                {points.toLocaleString()}
              </span>
              <span className="font-label-md text-on-surface-variant font-semibold text-sm">
                Wellness Pts
              </span>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-1 text-[12px]">
              Top 5% in Peer Cohort. Redeemable across partner vouchers & premium modules.
            </p>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-tertiary font-semibold pt-space-xs">
            <span className="material-symbols-outlined text-[16px]">stars</span>
            <span>+150 pts awarded this cycle</span>
          </div>
        </div>

        {/* Card 3: 14-Day Clean Run */}
        <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-space-xs">
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline text-[11px]">
                Discipline Streak
              </span>
              <span className="material-symbols-outlined text-primary text-[20px]">local_fire_department</span>
            </div>
            <h3 className="font-headline-md text-headline-md text-on-surface font-bold">
              14-Day Clean Run
            </h3>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-1 text-[12px]">
              14 continuous cycles · 0 overruns. Longest personal streak since onboarded.
            </p>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-primary font-semibold pt-space-xs">
            <span className="material-symbols-outlined text-[16px]">verified</span>
            <span>Zero budget envelope violations</span>
          </div>
        </div>
      </div>

      {/* MAIN 2-COLUMN SPLIT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-bento-desktop items-start">
        {/* LEFT COLUMN: Discipline Progression Roadmap (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-space-md">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">route</span>
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                Discipline Progression Roadmap
              </h2>
            </div>
            <span className="font-label-sm text-label-sm text-outline font-medium text-[12px]">
              Phase 3 of 6
            </span>
          </div>

          <div className="flex flex-col gap-space-md">
            {INITIAL_MILESTONES.map((ms) => {
              if (ms.status === 'active') {
                const sprintPct = Math.round((activeSprintProgress / 7) * 100);
                return (
                  /* Pitch Black High-Contrast Active Module */
                  <div
                    key={ms.id}
                    className="bg-[#111111] text-surface-container-lowest rounded-2xl p-space-lg shadow-xl relative overflow-hidden flex flex-col gap-space-md"
                  >
                    <div className="absolute -right-8 -bottom-8 w-44 h-44 bg-primary/20 rounded-full blur-2xl pointer-events-none" />
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-space-xs">
                        <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-surface-container-lowest font-label-sm font-bold uppercase text-[10px] tracking-wider">
                          Active Sprint 03
                        </span>
                        <span className="text-[11px] text-outline-variant font-mono">Ends in 46h</span>
                      </div>
                      <span className="material-symbols-outlined text-outline-variant text-[20px]">
                        bolt
                      </span>
                    </div>

                    <div>
                      <h3 className="font-headline-md text-headline-md text-surface-container-lowest font-bold">
                        {ms.title}
                      </h3>
                      <p className="font-body-sm text-body-sm text-outline-variant mt-1 text-[13px] leading-relaxed">
                        {ms.description}
                      </p>
                    </div>

                    {/* Progress Bar & Actions */}
                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-outline-variant font-medium">Sprint Adherence Pace</span>
                        <span className="font-mono font-bold text-surface-container-lowest">
                          Day {activeSprintProgress} / 7 ({sprintPct}%)
                        </span>
                      </div>
                      <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-primary-container h-full rounded-full transition-all duration-500 shadow-[0_0_8px_rgba(0,82,255,0.6)]"
                          style={{ width: `${sprintPct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-tertiary-fixed font-medium">
                          Reward: Unlock Tier 4 Access + Automated Tax Harvesting Module
                        </span>
                        <button
                          onClick={handleLogLedger}
                          className="px-3 py-1 rounded-full bg-surface-container-lowest text-on-surface hover:bg-surface-container font-label-md text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-xs"
                        >
                          {loggedToday ? 'Verified ✓' : 'Log Ledger'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              if (ms.status === 'cleared') {
                return (
                  <div
                    key={ms.id}
                    className="bg-surface-container-lowest rounded-2xl p-space-md shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex items-start gap-space-md border border-outline-variant/20"
                  >
                    <div className="w-10 h-10 rounded-xl bg-tertiary-container/20 text-tertiary flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[20px]">check</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded-full bg-tertiary-container/15 text-tertiary font-label-sm font-bold text-[10px] uppercase">
                          {ms.badge}
                        </span>
                        <span className="text-[11px] text-outline font-mono">{ms.date}</span>
                      </div>
                      <h4 className="font-headline-sm text-headline-sm text-on-surface font-bold mt-1">
                        {ms.title}
                      </h4>
                      <p className="font-body-sm text-body-sm text-on-surface-variant text-[12px] mt-0.5">
                        {ms.description}
                      </p>
                      {ms.principal && (
                        <span className="inline-block mt-1 font-mono-num font-bold text-xs text-on-surface">
                          Principal: {ms.principal}
                        </span>
                      )}
                    </div>
                  </div>
                );
              }

              // Locked
              return (
                <div
                  key={ms.id}
                  className="bg-surface-container-low/60 rounded-2xl p-space-md flex items-start gap-space-md border border-outline-variant/10 opacity-70"
                >
                  <div className="w-10 h-10 rounded-xl bg-surface-container text-outline flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]">lock</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded-full bg-surface-container text-outline font-label-sm font-bold text-[10px] uppercase">
                        Milestone {ms.number} • Locked
                      </span>
                    </div>
                    <h4 className="font-headline-sm text-headline-sm text-on-surface font-semibold mt-1">
                      {ms.title}
                    </h4>
                    <p className="font-body-sm text-body-sm text-outline text-[12px] mt-0.5">
                      {ms.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: Accreditations, Partner Rewards, Stability Matrix (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-space-bento-desktop">
          {/* Verified Accreditations (2x2 Grid) */}
          <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-space-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">verified</span>
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                  Verified Accreditations
                </h3>
              </div>
              <span className="font-label-sm text-outline text-[12px]">4 of 12 Unlocked</span>
            </div>

            <div className="grid grid-cols-2 gap-space-xs">
              {[
                { title: 'Automated Autopilot', tier: 'Tier I', icon: 'sync_saved_locally' },
                { title: '14-Day Velocity', tier: 'Tier II', icon: 'speed' },
                { title: '100% Adherence', tier: 'Tier III', icon: 'thumb_up' },
                { title: '50 Scenarios Run', tier: 'Tier I', icon: 'analytics' },
              ].map((badge) => (
                <div
                  key={badge.title}
                  className="p-3 rounded-xl bg-surface-container-low flex flex-col items-center text-center gap-1 hover:bg-surface-container transition-colors"
                >
                  <div className="w-8 h-8 rounded-full bg-primary-container/10 text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px]">{badge.icon}</span>
                  </div>
                  <span className="font-label-md text-xs font-bold text-on-surface leading-tight mt-1">
                    {badge.title}
                  </span>
                  <span className="text-[10px] text-outline font-mono">{badge.tier}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Partner Rewards */}
          <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-space-md">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                  Partner Rewards
                </h3>
                <span className="font-body-sm text-body-sm text-outline text-[12px]">
                  Exchange accumulated points
                </span>
              </div>
              <span className="font-mono-num font-bold text-sm text-tertiary">
                {points.toLocaleString()} pts
              </span>
            </div>

            <div className="flex flex-col gap-space-xs">
              {rewards.map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-xl bg-surface-container-low flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-surface-container text-on-surface flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[18px]">{r.icon}</span>
                    </div>
                    <div className="min-w-0">
                      <span className="font-label-md text-xs font-bold text-on-surface block truncate">
                        {r.title}
                      </span>
                      <span className="text-[11px] text-outline block truncate">{r.subtitle}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleRedeemReward(r.id, r.pointsCost, r.title)}
                    disabled={r.redeemed}
                    className={`px-3 py-1.5 rounded-full font-label-md text-xs font-bold shrink-0 transition-all cursor-pointer ${
                      r.redeemed
                        ? 'bg-surface-container text-outline cursor-default'
                        : 'bg-primary-container hover:bg-primary text-on-primary shadow-xs active:scale-95'
                    }`}
                  >
                    {r.redeemed ? 'Redeemed' : `${r.pointsCost} pts`}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 30-Day Stability Matrix */}
          <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col gap-space-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                  30-Day Stability Matrix
                </h3>
                <span className="font-body-sm text-body-sm text-outline text-[12px]">
                  Daily Envelope Discipline
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-tertiary-container/15 text-tertiary font-label-sm font-bold text-[10px]">
                96.7% Clean
              </span>
            </div>

            {/* Calendar Grid (6 cols x 5 rows = 30 days) */}
            <div className="grid grid-cols-6 gap-1.5 pt-2">
              {calendarDays.map((d) => {
                let color = 'bg-tertiary-container/30 text-tertiary border-tertiary/20';
                if (d.status === 'drift') {
                  color = 'bg-amber-500/20 text-amber-700 border-amber-400/30';
                }
                if (d.status === 'current') {
                  color = 'bg-primary-container text-on-primary font-bold shadow-xs';
                }
                return (
                  <div
                    key={d.dayNum}
                    className={`h-8 rounded-lg flex items-center justify-center font-mono text-xs border ${color} transition-transform hover:scale-105 cursor-pointer`}
                    title={`Day ${d.dayNum}: ${
                      d.status === 'good'
                        ? 'Disciplined (Under Cap)'
                        : d.status === 'drift'
                        ? 'Minor Drift Recorded'
                        : 'Current Active Day'
                    }`}
                  >
                    {d.dayNum}
                  </div>
                );
              })}
            </div>

            {/* Legend */}
            <div className="flex items-center justify-between text-[11px] text-outline pt-2 border-t border-outline-variant/20">
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-tertiary" />
                <span>Disciplined</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-primary-container" />
                <span>Current (Day 29)</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span>Minor Drift (11)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
