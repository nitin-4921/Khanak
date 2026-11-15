import React, { useState, useEffect } from 'react';
import {
  Layers,
  Plus,
  Edit2,
  Archive,
  RefreshCw,
  X,
  Check,
  Tag,
  DollarSign,
  TrendingDown,
} from 'lucide-react';
import { adminApi, CategoryMetric } from '../../api/adminClient';

export const AdminCategoriesView: React.FC = () => {
  const [categories, setCategories] = useState<CategoryMetric[]>([]);
  const [loading, setLoading] = useState(true);

  // Add / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryMetric | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#10B981');
  const [icon, setIcon] = useState('Tag');

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getCategories();
      setCategories(res);
    } catch (err) {
      console.error('Failed to load categories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleOpenAdd = () => {
    setEditingCat(null);
    setName('');
    setColor('#10B981');
    setIcon('Tag');
    setModalOpen(true);
  };

  const handleOpenEdit = (cat: CategoryMetric) => {
    setEditingCat(cat);
    setName(cat.name);
    setColor(cat.color);
    setIcon(cat.icon);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    try {
      if (editingCat) {
        const updated = await adminApi.updateCategory(editingCat.id, { name, color, icon });
        setCategories((prev) => prev.map((c) => (c.id === editingCat.id ? updated : c)));
      } else {
        const created = await adminApi.createCategory({ name, color, icon, status: 'active' });
        setCategories((prev) => [...prev, created]);
      }
      setModalOpen(false);
    } catch (err) {
      alert('Failed to save category configuration');
    }
  };

  const handleToggleArchive = async (cat: CategoryMetric) => {
    const newStatus = cat.status === 'active' ? 'archived' : 'active';
    try {
      const updated = await adminApi.updateCategory(cat.id, { status: newStatus });
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? updated : c)));
    } catch (err) {
      alert('Failed to update category status');
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  if (loading && categories.length === 0) {
    return (
      <div className="py-20 text-center text-slate-500">
        <RefreshCw className="w-8 h-8 animate-spin mx-auto text-emerald-500 mb-3" />
        <p className="text-sm">Loading transaction classification taxonomy...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <Layers className="w-5 h-5 text-emerald-400" />
            Standard Platform Transaction Categories
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure transaction taxonomy, envelope allocations, and color accents.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </div>

      {/* Categories Grid Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="px-4 py-3.5">Category Name</th>
                <th className="px-4 py-3.5">Color & Icon</th>
                <th className="px-4 py-3.5 text-center">Transactions</th>
                <th className="px-4 py-3.5 text-right">Gross Outflow</th>
                <th className="px-4 py-3.5 text-right">Avg Spending</th>
                <th className="px-4 py-3.5 text-center">% of Total Outflow</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-slate-800/40 transition-colors">
                  {/* Name */}
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="font-semibold text-white">{cat.name}</span>
                    </div>
                  </td>

                  {/* Visual Style */}
                  <td className="px-4 py-3.5">
                    <span className="font-mono text-[11px] text-slate-400">{cat.color}</span>
                  </td>

                  {/* Transactions Count */}
                  <td className="px-4 py-3.5 text-center font-medium text-slate-300">
                    {cat.transactionCount.toLocaleString()}
                  </td>

                  {/* Gross Outflow */}
                  <td className="px-4 py-3.5 text-right font-bold text-white">
                    {formatCurrency(cat.totalSpending)}
                  </td>

                  {/* Avg Spending */}
                  <td className="px-4 py-3.5 text-right font-medium text-slate-300">
                    {formatCurrency(cat.avgSpending)}
                  </td>

                  {/* Share of Outflow */}
                  <td className="px-4 py-3.5 text-center">
                    <div className="inline-flex items-center gap-1.5">
                      <div className="w-16 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          style={{ width: `${cat.percentageOfTotal}%`, backgroundColor: cat.color }}
                          className="h-full rounded-full"
                        />
                      </div>
                      <span className="text-[10px] font-bold text-slate-300">{cat.percentageOfTotal}%</span>
                    </div>
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3.5 text-center">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        cat.status === 'active'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-slate-800 text-slate-500 border border-slate-700'
                      }`}
                    >
                      {cat.status}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3.5 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => handleOpenEdit(cat)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                        title="Edit category"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleToggleArchive(cat)}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          cat.status === 'active'
                            ? 'bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400'
                            : 'bg-emerald-500/10 text-emerald-400'
                        }`}
                        title={cat.status === 'active' ? 'Archive category' : 'Restore category'}
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-5 right-5 p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-bold text-white mb-1">
              {editingCat ? 'Edit Category' : 'New Platform Category'}
            </h3>
            <p className="text-xs text-slate-400 mb-5">
              Standard category labels for user expense allocation.
            </p>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-300 block mb-1 font-medium">Category Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Healthcare & Wellness"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1 font-medium">Accent Hex Color</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-9 h-9 rounded-xl bg-transparent border-0 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full mt-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-sm transition-colors cursor-pointer"
              >
                {editingCat ? 'Save Changes' : 'Create Category'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
