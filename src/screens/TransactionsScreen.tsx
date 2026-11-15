import React, { useState } from 'react';
import { CurrencyType, Transaction, ImportSummary } from '../types';
import {
  Plus,
  Search,
  Filter,
  Download,
  ArrowUpRight,
  ArrowDownLeft,
  UploadCloud,
  FileSpreadsheet,
  FileText,
  Trash2,
  Calendar,
  Sparkles,
  Info,
} from 'lucide-react';
import { ImportStatementModal } from '../components/ImportStatementModal';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { deleteTransactionFromFirestore } from '../firebase/userService';

interface TransactionsScreenProps {
  currency: CurrencyType;
  transactions: Transaction[];
  onOpenAddModal: (type?: 'expense' | 'income' | 'add' | 'send') => void;
  onRefreshTransactions?: () => void;
}

export const TransactionsScreen: React.FC<TransactionsScreenProps> = ({
  currency,
  transactions,
  onOpenAddModal,
  onRefreshTransactions,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { user } = useAuth();

  const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : '€';
  const mult = currency === 'INR' ? 1 : currency === 'USD' ? 1 / 83 : 1 / 90;

  const formatAmount = (val: number) => {
    const converted = Math.abs(Math.round(val * mult));
    return `${val < 0 ? '-' : '+'} ${symbol}${converted.toLocaleString()}`;
  };

  // Exclude transfers from pure inflow/outflow totals
  const totalInflow = transactions
    .filter((t) => t.amount > 0 && t.type !== 'transfer')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalOutflow = transactions
    .filter((t) => t.amount < 0 && t.type !== 'transfer')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const netCashflow = totalInflow - totalOutflow;

  const categories = [
    'All',
    'Food & Dining',
    'Groceries',
    'Transportation',
    'Shopping',
    'Education',
    'Entertainment',
    'Healthcare',
    'Bills & Utilities',
    'Rent & Housing',
    'Travel',
    'Salary',
    'Freelance Income',
    'Investments',
    'Transfers',
    'Other',
  ];

  const filtered = transactions.filter((tx) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      (tx.merchant || '').toLowerCase().includes(q) ||
      (tx.category || '').toLowerCase().includes(q) ||
      (tx.referenceNumber || '').toLowerCase().includes(q) ||
      (tx.rawDescription || '').toLowerCase().includes(q);

    const matchesCat =
      selectedCategory === 'All' ||
      (tx.category || '').toLowerCase().includes(selectedCategory.toLowerCase());

    return matchesSearch && matchesCat;
  });

  const handleDelete = async (txId: string) => {
    setDeletingId(txId);
    try {
      await api.deleteTransaction(txId);
      if (user?.uid) {
        await deleteTransactionFromFirestore(user.uid, txId);
      }
      if (onRefreshTransactions) onRefreshTransactions();
    } catch (err) {
      console.error('Delete error:', err);
    } finally {
      setDeletingId(null);
    }
  };

  const handleDownloadSampleCSV = () => {
    const sampleCSV = `Date,Description,Debit,Credit,Balance,RefNumber
2025-06-01,Salary Credit Tech Corp,,45000.00,45000.00,NEFT9827419
2025-06-02,Swiggy Food Delivery,450.00,,44550.00,UPI9021841
2025-06-03,Blinkit Quick Grocery,820.00,,43730.00,UPI1298412
2025-06-05,Amazon Electronics Purchase,2499.00,,41231.00,CARD492019
2025-06-08,Uber Cab Ride,350.00,,40881.00,UPI3819021
2025-06-10,Netflix Monthly Subscription,649.00,,40232.00,AUTODEL921
2025-06-12,Electricity Bill Bescom,1850.00,,38382.00,BILL918231
2025-06-15,Freelance UI Consulting,,12500.00,50882.00,IMPS819231
2025-06-18,Apollo Pharmacy Medicine,650.00,,50232.00,CARD819231
2025-06-20,Self Transfer to Savings Vault,5000.00,,45232.00,TRF819231`;

    const blob = new Blob([sampleCSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'khanak_sample_bank_statement.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Transactions Ledger</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Monitor verified card swipes, UPI payments, salary deposits, and imported bank statements.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {/* Import Statement Button */}
          <button
            id="import-statement-button"
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <UploadCloud className="w-4 h-4 text-emerald-400" />
            <span>Import Statement (PDF / CSV)</span>
          </button>

          <button
            id="deduct-expense-button"
            onClick={() => onOpenAddModal('expense')}
            className="flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <ArrowDownLeft className="w-3.5 h-3.5 text-rose-600" />
            <span>− Expense</span>
          </button>

          <button
            id="add-income-button"
            onClick={() => onOpenAddModal('income')}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
            <span>+ Income</span>
          </button>
        </div>
      </div>

      {/* Cashflow Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block">Total Inflow (Income)</span>
            <span className="text-lg font-bold text-emerald-600 font-mono">
              +{symbol}{Math.round(totalInflow * mult).toLocaleString()}
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              From {transactions.filter((t) => t.amount > 0 && t.type !== 'transfer').length} income records
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ArrowUpRight className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block">Total Outflow (Spending)</span>
            <span className="text-lg font-bold text-rose-600 font-mono">
              -{symbol}{Math.round(totalOutflow * mult).toLocaleString()}
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              From {transactions.filter((t) => t.amount < 0 && t.type !== 'transfer').length} expense records
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <ArrowDownLeft className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 block">Net Ledger Delta</span>
            <span
              className={`text-lg font-bold font-mono ${
                netCashflow >= 0 ? 'text-slate-900' : 'text-rose-600'
              }`}
            >
              {netCashflow >= 0 ? '+' : '-'}{symbol}{Math.abs(Math.round(netCashflow * mult)).toLocaleString()}
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              {netCashflow >= 0 ? 'Surplus cashflow' : 'Net drawdown'}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center text-xs font-bold font-mono">
            NET
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search merchant, ref #, or category..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {categories.slice(0, 8).map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
          {categories.length > 8 && (
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="All">More categories...</option>
              {categories.slice(8).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Transactions List or User-Centric Empty State */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] overflow-hidden">
        {transactions.length === 0 ? (
          // Exact Requested Empty State for New User Account
          <div className="p-10 sm:p-14 text-center flex flex-col items-center justify-center max-w-lg mx-auto">
            <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <UploadCloud className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">No transactions yet.</h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 mb-6 leading-relaxed">
              Upload a bank statement in PDF or CSV format to get started, or add your first income or expense manually.
            </p>

            <div className="flex items-center gap-3 flex-wrap justify-center">
              <button
                onClick={() => setIsImportModalOpen(true)}
                className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                <UploadCloud className="w-4 h-4" />
                <span>Import Transactions (CSV/PDF)</span>
              </button>
              <button
                onClick={() => onOpenAddModal('expense')}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Transaction</span>
              </button>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 flex items-center gap-3 text-xs text-slate-400">
              <span>Need a sample file to test?</span>
              <button
                onClick={handleDownloadSampleCSV}
                className="font-semibold text-emerald-600 hover:text-emerald-700 underline cursor-pointer"
              >
                Download sample statement CSV
              </button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center gap-2">
            <Search className="w-8 h-8 text-slate-300 mb-1" />
            <p className="text-sm font-semibold text-slate-700">No matching transactions found</p>
            <p className="text-xs text-slate-400">Try adjusting your search query or category filter.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((tx) => {
              const isIncome = tx.amount > 0;
              const isTransfer = tx.type === 'transfer';
              return (
                <div
                  key={tx.id}
                  className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors group"
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-xs shrink-0 ${
                        isTransfer
                          ? 'bg-blue-50 text-blue-600'
                          : isIncome
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-slate-100 text-slate-800'
                      }`}
                    >
                      {isTransfer ? (
                        <span className="text-xs font-mono font-bold">⇄</span>
                      ) : isIncome ? (
                        <ArrowDownLeft className="w-5 h-5" />
                      ) : (
                        <ArrowUpRight className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-900 text-sm">{tx.merchant}</h4>
                        {tx.importSource && (
                          <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-500">
                            {tx.importSource}
                          </span>
                        )}
                        {isTransfer && (
                          <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded-md bg-blue-100 text-blue-700">
                            Transfer
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                        <span className="font-medium text-slate-600">{tx.category}</span>
                        <span>•</span>
                        <span>{tx.method || 'Standard Entry'}</span>
                        <span>•</span>
                        <span>{tx.date}</span>
                        {tx.referenceNumber && (
                          <>
                            <span>•</span>
                            <span className="font-mono text-[11px]">Ref: {tx.referenceNumber}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span
                        className={`font-bold font-mono text-sm block ${
                          isTransfer
                            ? 'text-blue-600'
                            : isIncome
                            ? 'text-emerald-600'
                            : 'text-slate-900'
                        }`}
                      >
                        {formatAmount(tx.amount)}
                      </span>
                      <span className="text-[11px] text-emerald-600 font-medium">
                        Verified
                      </span>
                    </div>

                    <button
                      onClick={() => handleDelete(tx.id)}
                      disabled={deletingId === tx.id}
                      className="opacity-0 group-hover:opacity-100 p-2 text-slate-300 hover:text-rose-500 transition-all rounded-lg hover:bg-rose-50 cursor-pointer"
                      title="Delete transaction"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Import Modal */}
      <ImportStatementModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        currency={currency}
        onImportComplete={(count, summary) => {
          if (onRefreshTransactions) onRefreshTransactions();
        }}
      />
    </div>
  );
};
