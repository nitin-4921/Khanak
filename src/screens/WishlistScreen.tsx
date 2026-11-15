import React, { useState, useEffect } from 'react';
import { CurrencyType, WishlistItem } from '../types';
import { INITIAL_WISHLIST } from '../data/initialData';
import { api } from '../api/client';
import { Plus, Smartphone, Headphones, Backpack, CheckCircle, AlertTriangle, ArrowRight } from 'lucide-react';

interface WishlistScreenProps {
  currency: CurrencyType;
  wishlist?: WishlistItem[];
  onSimulateItem: (item: WishlistItem) => void;
  onAddWishlistItem?: (item: WishlistItem) => void;
}

export const WishlistScreen: React.FC<WishlistScreenProps> = ({
  currency,
  wishlist,
  onSimulateItem,
  onAddWishlistItem,
}) => {
  const [localItems, setLocalItems] = useState<WishlistItem[]>(wishlist || []);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPrice, setNewPrice] = useState('');

  const items = wishlist !== undefined ? wishlist : localItems;

  useEffect(() => {
    if (wishlist && wishlist.length > 0) return;
    async function loadWishlist() {
      try {
        const backendItems = await api.getWishlist();
        if (backendItems && backendItems.length > 0) {
          setLocalItems(backendItems);
        }
      } catch (err) {
        console.info('Wishlist local fallback:', err);
      }
    }
    loadWishlist();
  }, [wishlist]);

  const formatAmount = (val: number) => {
    const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : '€';
    const mult = currency === 'INR' ? 1 : currency === 'USD' ? 1 / 83 : 1 / 90;
    return `${symbol}${Math.round(val * mult).toLocaleString()}`;
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newPrice) return;

    const rawInputPrice = parseFloat(newPrice);
    if (isNaN(rawInputPrice) || rawInputPrice < 0) return;

    // Convert input price to base INR storage if entered in non-INR currency
    const basePrice = currency === 'INR' ? rawInputPrice : currency === 'USD' ? Math.round(rawInputPrice * 83) : Math.round(rawInputPrice * 90);
    const isAffordable = basePrice <= 25000;
    const newItem: WishlistItem = {
      id: `w-${Date.now()}`,
      title: newTitle,
      price: basePrice,
      isAffordable,
      category: 'Electronics',
    };

    if (onAddWishlistItem) {
      onAddWishlistItem(newItem);
    }
    setLocalItems((prev) => [newItem, ...prev]);
    setShowAddModal(false);
    setNewTitle('');
    setNewPrice('');

    try {
      await api.addWishlistItem({
        title: newTitle,
        price: basePrice,
        category: 'Electronics',
      });
    } catch (err) {
      console.warn('Could not sync wishlist with backend:', err);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Purchase Wishlist</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Algorithmic affordability rating before impulse buys harm your liquid emergency reserve.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add to Wishlist</span>
        </button>
      </div>

      {/* Grid of Wishlist Items */}
      {items.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col items-center justify-center max-w-md mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
            <Backpack className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800">Your Wishlist is Empty</h3>
          <p className="text-xs text-slate-500 mt-1 mb-5">
            Add items you want to buy to run them through Khanak&apos;s solvency simulator before spending.
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
          >
            + Add First Wishlist Item
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl p-5 border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
                      {item.title.toLowerCase().includes('phone') ? (
                        <Smartphone className="w-5 h-5" />
                      ) : item.title.toLowerCase().includes('airpods') ? (
                        <Headphones className="w-5 h-5" />
                      ) : (
                        <Backpack className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">{item.title}</h3>
                      <span className="text-xs font-mono font-semibold text-slate-600">
                        {formatAmount(item.price)}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      item.isAffordable
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'bg-rose-50 text-rose-600'
                    }`}
                  >
                    {item.isAffordable ? 'Affordable' : 'Not Affordable'}
                  </span>
                </div>

                <p className="text-xs text-slate-500 mt-3">
                  {item.isAffordable
                    ? 'Surplus cash flow allows purchasing this item with zero impact on monthly goals.'
                    : 'Exceeds monthly liquid surplus limit. Sinking fund plan strongly recommended.'}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">Impulse Delay: Active</span>
                <button
                  onClick={() => onSimulateItem(item)}
                  className="flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                >
                  <span>Simulate Impact</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Add to Wishlist</h3>
            <p className="text-xs text-slate-500 mb-4">Add a desired item to run through Khanak&apos;s solvency simulator.</p>

            <form onSubmit={handleAddItem} className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">Item Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sony WH-1000XM5"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">Estimated Price (₹ INR)</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 29990"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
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
                  Add Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
