"use client";

import React, { useState } from "react";
import { MOCK_CATEGORIES, CategoryItem } from "@/data/mockAdminData";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>(MOCK_CATEGORIES);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName) return;

    const newCat: CategoryItem = {
      id: "cat-" + (categories.length + 1),
      name: newCatName,
      slug: newCatName.toLowerCase().replace(/\s+/g, "-"),
      description: newCatDesc || "Handcrafted 925 silver collection.",
      piecesCount: 0,
      revenue: 0,
      growth: "+0%",
      status: "Active",
      image: "https://lh3.googleusercontent.com/aida-public/AB6AXuBKvb-P6CgUv-TDvhBmOmcYr-UnLFy7w7nhnbtphbTHxAoxxWCYyR4cgRfvRxfOixkLhmg3yZUGgoQVFQ3RuIsInnfIymZkQBvLe6Vx4m-gVS23PXUFFA6wtAxoZEMcNRK4KriObETkgeK6aC7Q85Kt5W7T3ejx3xLfTXBP85vo8MdWZWwPWuEhwdNUKcVMlRur0O743bN15NnnfjND_5XmyIaLzNRA4xUL61gBf8Q",
    };

    setCategories([...categories, newCat]);
    setNewCatName("");
    setNewCatDesc("");
    setShowAddModal(false);
    alert(`Category "${newCatName}" created successfully!`);
  };

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Editorial Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-space-xs max-w-2xl">
          <div className="flex items-center gap-space-xs">
            <span className="font-tabular-data text-[11px] text-primary tracking-widest uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Collections Hierarchy • SHRIVI 925
            </span>
            <span className="inline-block w-1 h-1 rounded-full bg-primary"></span>
            <span className="font-label-md text-label-md text-outline">Store Taxonomy</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight">
            Categories
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Curate your jewellery taxonomy, showcase collections on the homepage, and monitor revenue per category.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="relative group flex items-center gap-space-xs px-space-lg py-2.5 rounded-lg bg-secondary-container hover:bg-secondary text-on-secondary transition-all shadow-lg overflow-hidden border border-primary/20 shrink-0"
          type="button"
        >
          <span className="material-symbols-outlined text-[20px] text-primary">add</span>
          <span className="font-label-lg text-label-lg text-white font-semibold">New Category</span>
        </button>
      </div>

      {/* Category Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 overflow-hidden flex flex-col justify-between hover:border-primary/40 transition-all group"
          >
            <div className="p-6 flex flex-col gap-3">
              <div className="flex items-start justify-between">
                <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center text-primary text-xl border border-primary/20">
                  💎
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider ${
                    cat.status === "Featured"
                      ? "bg-primary/20 text-primary border border-primary/30"
                      : cat.status === "Seasonal"
                      ? "bg-secondary-container text-secondary border border-secondary/30"
                      : "bg-surface-container-high text-outline"
                  }`}
                >
                  {cat.status}
                </span>
              </div>

              <div>
                <h3 className="font-title-lg text-title-lg text-on-surface font-semibold group-hover:text-primary transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs text-outline line-clamp-2 mt-1">{cat.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-surface-container-high/40">
                <div className="p-2 rounded bg-surface-container flex flex-col">
                  <span className="text-[10px] text-outline uppercase">Pieces</span>
                  <span className="text-sm font-bold font-tabular-data text-on-surface">
                    {cat.piecesCount}
                  </span>
                </div>
                <div className="p-2 rounded bg-surface-container flex flex-col">
                  <span className="text-[10px] text-outline uppercase">Revenue</span>
                  <span className="text-sm font-bold font-tabular-data text-primary">
                    ₹{(cat.revenue / 1000).toFixed(1)}k
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-surface-container/40 border-t border-surface-container-high/40 flex items-center justify-between text-xs text-outline">
              <span className="font-tabular-data text-emerald-400 font-semibold">{cat.growth} growth</span>
              <div className="flex items-center gap-2">
                <a
                  href={`https://shrivi.bringx.bond?category=${cat.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors flex items-center gap-0.5"
                >
                  <span>View</span>
                  <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add Category Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCategory}
            className="w-full max-w-md rounded-xl bg-surface-container-lowest border border-surface-container-high p-6 shadow-2xl flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between pb-2 border-b border-surface-container-high">
              <h3 className="font-title-lg text-title-lg text-on-surface">Add New Collection</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-outline hover:text-on-surface"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Collection Name</label>
              <input
                type="text"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="e.g. Solitaire Pendants"
                className="bg-surface-container-low text-on-surface text-sm p-2.5 rounded border border-surface-container-high outline-none focus:border-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Description</label>
              <textarea
                rows={3}
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Brief editorial note about this collection..."
                className="bg-surface-container-low text-on-surface text-sm p-2.5 rounded border border-surface-container-high outline-none focus:border-primary"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-secondary-container hover:bg-secondary text-xs text-primary-fixed font-semibold"
              >
                Create Category
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
