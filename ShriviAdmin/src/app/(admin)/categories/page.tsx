"use client";

import React, { useState } from "react";
import Image from "next/image";
import { MOCK_CATEGORIES, CategoryItem } from "@/data/mockAdminData";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>(MOCK_CATEGORIES);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [catName, setCatName] = useState("");
  const [catImage, setCatImage] = useState("/images/demo/cat-rings.jpg");

  const handleOpenAdd = () => {
    setEditingCategory(null);
    setCatName("");
    setCatImage("/images/demo/cat-rings.jpg");
    setShowAddModal(true);
  };

  const handleOpenEdit = (cat: CategoryItem) => {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatImage(cat.image);
    setShowAddModal(true);
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName) return;

    if (editingCategory) {
      setCategories(
        categories.map((c) =>
          c.id === editingCategory.id ? { ...c, name: catName, image: catImage } : c
        )
      );
      alert(`Category "${catName}" updated!`);
    } else {
      const newCat: CategoryItem = {
        id: "cat-" + (categories.length + 1),
        name: catName,
        slug: catName.toLowerCase().replace(/\s+/g, "-"),
        productsCount: 0,
        piecesCount: 0,
        revenue: 0,
        growth: "+0%",
        status: "Active",
        image: catImage,
      };
      setCategories([...categories, newCat]);
      alert(`Category "${catName}" added!`);
    }

    setShowAddModal(false);
  };

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] rounded-full bg-secondary-container/20 blur-[130px] pointer-events-none"></div>

      {/* Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="font-tabular-data text-[11px] text-primary tracking-wider uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Store Catalog
            </span>
            <span className="text-outline text-xs">•</span>
            <span className="text-xs text-on-surface-variant">Collections Hierarchy</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight font-bold">
            Categories
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Organize products by category and showcase collections across the storefront.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-secondary-container hover:bg-secondary text-primary-fixed text-xs font-bold transition-all shadow-md border border-primary/20 shrink-0"
          type="button"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          <span>Add Category</span>
        </button>
      </div>

      {/* Clean Category Card Grid with Real Images */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-gutter">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="rounded-xl bg-surface-container-low/90 border border-surface-container-high/60 overflow-hidden flex flex-col hover:border-primary/40 transition-all group shadow-md"
          >
            {/* Real Category Image Container */}
            <div className="relative w-full h-44 overflow-hidden bg-surface-container-high">
              <Image
                src={cat.image}
                alt={cat.name}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-300"
                sizes="(max-width: 768px) 100vw, 300px"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent"></div>
              
              {/* Status Badge */}
              <span
                className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider ${
                  cat.status === "Featured"
                    ? "bg-primary text-on-primary shadow-sm"
                    : "bg-surface-container-high/90 text-on-surface"
                }`}
              >
                {cat.status}
              </span>

              {/* Title & Product Count Overlay */}
              <div className="absolute bottom-2.5 left-3 right-3 flex flex-col">
                <h3 className="font-title-lg text-title-lg text-on-surface font-bold truncate">
                  {cat.name}
                </h3>
                <span className="text-xs text-primary font-semibold font-tabular-data">
                  {cat.productsCount || cat.piecesCount || 0} Products
                </span>
              </div>
            </div>

            {/* Actions Bar */}
            <div className="p-3 bg-surface-container/40 border-t border-surface-container-high/40 flex items-center justify-between text-xs">
              <span className="font-tabular-data text-emerald-400 font-semibold">{cat.growth} sales</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenEdit(cat)}
                  className="px-2 py-1 rounded bg-surface-container hover:bg-surface-container-high text-on-surface hover:text-primary transition-colors flex items-center gap-1 text-[11px] font-semibold"
                >
                  <span className="material-symbols-outlined text-[14px]">edit</span>
                  <span>Edit</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Category Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCategory}
            className="w-full max-w-md rounded-xl bg-surface-container-lowest border border-surface-container-high p-6 shadow-2xl flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between pb-2 border-b border-surface-container-high">
              <h3 className="font-title-lg text-title-lg text-on-surface font-bold">
                {editingCategory ? "Edit Category" : "Add Category"}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-outline hover:text-on-surface"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Category Name *</label>
              <input
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="e.g. Mangalsutras, Toe Rings"
                className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-semibold"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Category Image</label>
              <div className="flex items-center gap-3">
                <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-surface-container shrink-0 border border-primary/20">
                  <Image src={catImage} alt="Preview" fill className="object-cover" sizes="64px" />
                </div>
                <select
                  value={catImage}
                  onChange={(e) => setCatImage(e.target.value)}
                  className="flex-1 bg-surface-container text-on-surface text-xs p-2 rounded-lg border border-surface-container-high outline-none cursor-pointer"
                >
                  <option value="/images/demo/cat-rings.jpg">Rings Photo</option>
                  <option value="/images/demo/cat-earrings.jpg">Earrings Photo</option>
                  <option value="/images/demo/cat-chains.jpg">Chains & Necklaces Photo</option>
                  <option value="/images/demo/cat-pendants.jpg">Pendants Photo</option>
                  <option value="/images/demo/cat-bracelets.jpg">Bracelets Photo</option>
                  <option value="/images/demo/cat-sets.jpg">Jewellery Sets Photo</option>
                  <option value="/images/demo/cat-anklets.jpg">Anklets Photo</option>
                  <option value="/images/demo/cat-men.jpg">Men in Silver Photo</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-container-high">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-secondary-container hover:bg-secondary text-primary-fixed text-xs font-bold"
              >
                {editingCategory ? "Save Changes" : "Create Category"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
