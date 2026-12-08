"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { adminApi, type AdminCategory } from "@/lib/api-client";
import { useAdminAuth } from "@/lib/admin-auth-context";
import { isSafeAdminImageUrl } from "@/lib/admin-formatters";
import CloudinaryImageUpload from "@/components/uploads/CloudinaryImageUpload";

const DEFAULT_CATEGORY_IMAGE = "/images/demo/cat-rings.jpg";

function toSlugDraft(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function CategoriesPage() {
  const { can } = useAdminAuth();
  const canWrite = can("categories:write");

  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | "Active" | "Inactive">("All");

  // Modal state for Create / Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<AdminCategory | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [slugInput, setSlugInput] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [descriptionInput, setDescriptionInput] = useState("");
  const [imageInput, setImageInput] = useState(DEFAULT_CATEGORY_IMAGE);
  const [isActiveInput, setIsActiveInput] = useState(true);
  const [modalError, setModalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Busy / delete confirmation state
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCategory | null>(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await adminApi.categories.list();
    if (!res.success || !res.data) {
      setError(res.error || "Unable to load categories.");
      setLoading(false);
      return;
    }
    setCategories(res.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((cat) => {
      const matchesSearch =
        !q ||
        cat.name.toLowerCase().includes(q) ||
        cat.slug.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Active" ? cat.isActive : !cat.isActive);
      return matchesSearch && matchesStatus;
    });
  }, [categories, search, statusFilter]);

  const stats = useMemo(() => {
    const active = categories.filter((c) => c.isActive).length;
    const inactive = categories.length - active;
    const totalLinkedActive = categories.reduce(
      (sum, c) => sum + (c.productCount || 0),
      0
    );
    return {
      total: categories.length,
      active,
      inactive,
      totalLinkedActive,
    };
  }, [categories]);

  const openCreateModal = () => {
    setEditingCategory(null);
    setNameInput("");
    setSlugInput("");
    setSlugManuallyEdited(false);
    setDescriptionInput("");
    setImageInput(DEFAULT_CATEGORY_IMAGE);
    setIsActiveInput(true);
    setModalError(null);
    setModalOpen(true);
  };

  const openEditModal = (cat: AdminCategory) => {
    setEditingCategory(cat);
    setNameInput(cat.name);
    setSlugInput(cat.slug);
    setSlugManuallyEdited(true);
    setDescriptionInput(cat.description);
    setImageInput(cat.image || DEFAULT_CATEGORY_IMAGE);
    setIsActiveInput(cat.isActive);
    setModalError(null);
    setModalOpen(true);
  };

  const handleNameChange = (value: string) => {
    setNameInput(value);
    if (!editingCategory && !slugManuallyEdited) {
      setSlugInput(toSlugDraft(value));
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = nameInput.trim();
    const normalizedSlug = toSlugDraft(slugInput || nameInput);
    const trimmedImage = imageInput.trim() || DEFAULT_CATEGORY_IMAGE;

    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setModalError("Category name must be between 2 and 80 characters.");
      return;
    }
    if (normalizedSlug.length < 2 || normalizedSlug.length > 80) {
      setModalError("Slug must contain at least 2 lowercase letters or digits.");
      return;
    }
    if (!isSafeAdminImageUrl(trimmedImage)) {
      setModalError(
        "Image URL must be a verified Cloudinary HTTPS URL (https://res.cloudinary.com/...) or root-relative /path."
      );
      return;
    }

    setSubmitting(true);
    setModalError(null);
    setError(null);
    setNotice(null);

    if (editingCategory) {
      const res = await adminApi.categories.update(editingCategory.id, {
        name: trimmedName,
        slug: normalizedSlug,
        description: descriptionInput.trim(),
        image: trimmedImage,
        isActive: isActiveInput,
      });
      setSubmitting(false);

      if (!res.success || !res.data) {
        setModalError(res.error || "Unable to update category.");
        return;
      }

      setModalOpen(false);
      setNotice(`Category "${res.data.name}" updated.`);
      await loadCategories();
      return;
    }

    const res = await adminApi.categories.create({
      name: trimmedName,
      slug: normalizedSlug,
      description: descriptionInput.trim(),
      image: trimmedImage,
      isActive: isActiveInput,
    });
    setSubmitting(false);

    if (!res.success || !res.data) {
      setModalError(res.error || "Unable to create category.");
      return;
    }

    setModalOpen(false);
    setNotice(`Category "${res.data.name}" created.`);
    await loadCategories();
  };

  const handleToggleActive = async (cat: AdminCategory) => {
    setBusyId(cat.id);
    setError(null);
    setNotice(null);
    const res = await adminApi.categories.update(cat.id, {
      isActive: !cat.isActive,
    });
    setBusyId(null);

    if (!res.success || !res.data) {
      setError(res.error || `Unable to update "${cat.name}".`);
      return;
    }

    setCategories((prev) =>
      prev.map((item) => (item.id === cat.id ? res.data! : item))
    );
    setNotice(
      `Category "${cat.name}" is now ${res.data.isActive ? "active" : "inactive"}.`
    );
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setBusyId(target.id);
    setError(null);
    setNotice(null);

    const res = await adminApi.categories.delete(target.id);
    setBusyId(null);
    setDeleteTarget(null);

    if (!res.success) {
      setError(res.error || `Unable to delete category "${target.name}".`);
      return;
    }

    setCategories((prev) => prev.filter((item) => item.id !== target.id));
    setNotice(`Category "${target.name}" deleted permanently.`);
  };

  return (
    <div className="relative w-full px-4 sm:px-6 lg:px-space-xl py-space-lg flex flex-col gap-space-lg overflow-hidden">
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] rounded-full bg-secondary-container/20 blur-[130px] pointer-events-none"></div>

      {/* Header Section */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="font-tabular-data text-[11px] text-primary tracking-wider uppercase px-2 py-0.5 rounded bg-surface-container-high border border-primary/20">
              Store Catalog
            </span>
            <span className="text-outline text-xs">•</span>
            <span className="text-xs text-on-surface-variant">Category Taxonomy</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight font-bold">
            Categories
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Manage storefront categories, visibility, slugs, and live active product counts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-space-sm shrink-0">
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold border border-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[16px] text-primary">inventory_2</span>
            <span>Browse Products</span>
          </Link>
          {canWrite && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-secondary-container hover:bg-secondary text-primary-fixed text-xs font-bold transition-all shadow-md border border-primary/20"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>Add Category</span>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="rounded-xl p-3.5 bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-semibold hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl p-3.5 bg-error-container/30 border border-error/50 text-error text-xs flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadCategories()}
              className="px-3 py-1 rounded bg-surface-container text-on-surface font-semibold"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => setError(null)}
              className="font-semibold"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter">
        <div className="p-space-md rounded-xl bg-surface-container-low/90 border border-surface-container-high/60">
          <span className="text-xs text-on-surface-variant uppercase font-semibold">Total Categories</span>
          <div className="mt-1 font-headline-lg text-headline-lg text-on-surface font-bold">
            {loading ? "—" : stats.total}
          </div>
        </div>
        <div className="p-space-md rounded-xl bg-surface-container-low/90 border border-surface-container-high/60">
          <span className="text-xs text-emerald-400 uppercase font-semibold">Active</span>
          <div className="mt-1 font-headline-lg text-headline-lg text-emerald-400 font-bold">
            {loading ? "—" : stats.active}
          </div>
        </div>
        <div className="p-space-md rounded-xl bg-surface-container-low/90 border border-surface-container-high/60">
          <span className="text-xs text-outline uppercase font-semibold">Inactive</span>
          <div className="mt-1 font-headline-lg text-headline-lg text-on-surface-variant font-bold">
            {loading ? "—" : stats.inactive}
          </div>
        </div>
        <div className="p-space-md rounded-xl bg-surface-container-low/90 border border-surface-container-high/60">
          <span className="text-xs text-primary uppercase font-semibold">Active Products</span>
          <div className="mt-1 font-headline-lg text-headline-lg text-primary font-bold">
            {loading ? "—" : stats.totalLinkedActive}
          </div>
        </div>
      </div>

      {/* Search & Status Filters */}
      <div className="p-space-md rounded-xl bg-surface-container-low/80 border border-surface-container-high/60 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search categories by name, slug, or description..."
            className="w-full bg-surface-container text-on-surface placeholder:text-outline font-body-sm text-body-sm pl-9 pr-4 py-2 rounded-lg border border-surface-container-high outline-none focus:border-primary"
          />
        </div>

        <div className="inline-flex rounded-lg bg-surface-container p-0.5 border border-surface-container-high self-start md:self-auto">
          {(["All", "Active", "Inactive"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1 text-xs rounded-md font-semibold transition-all ${
                statusFilter === status
                  ? "bg-primary text-on-primary shadow-sm"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-8 rounded-xl bg-surface-container-low/80 border border-surface-container-high/60 text-xs text-outline">
          Loading categories from backend...
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="p-10 rounded-xl bg-surface-container-low/80 border border-surface-container-high/60 text-xs text-outline text-center flex flex-col items-center gap-3">
          <span>
            {categories.length === 0
              ? "No categories exist in the database yet."
              : "No categories match the current search or filter."}
          </span>
          {canWrite && categories.length === 0 && (
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-lg bg-secondary-container text-primary-fixed font-semibold"
            >
              Create First Category
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-gutter">
          {filteredCategories.map((cat) => (
            <div
              key={cat.id}
              className={`rounded-xl bg-surface-container-low/90 border overflow-hidden flex flex-col transition-all group shadow-md ${
                cat.isActive
                  ? "border-surface-container-high/60 hover:border-primary/40"
                  : "border-surface-container-high/40 opacity-80"
              }`}
            >
              <div className="relative w-full h-44 overflow-hidden bg-surface-container-high">
                <img
                  src={cat.image || DEFAULT_CATEGORY_IMAGE}
                  alt={cat.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/25 to-transparent"></div>

                <span
                  className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider ${
                    cat.isActive
                      ? "bg-emerald-950/90 text-emerald-300 border border-emerald-400/20"
                      : "bg-surface-container-high/90 text-outline border border-outline/20"
                  }`}
                >
                  {cat.isActive ? "Active" : "Inactive"}
                </span>

                <div className="absolute bottom-2.5 left-3 right-3 flex flex-col">
                  <h3 className="font-title-lg text-title-lg text-on-surface font-bold truncate">
                    {cat.name}
                  </h3>
                  <span className="text-xs text-primary font-semibold font-tabular-data">
                    {cat.productCount} Active Products
                  </span>
                </div>
              </div>

              <div className="p-3 bg-surface-container/40 border-t border-surface-container-high/40 flex flex-col gap-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-tabular-data text-outline truncate">/{cat.slug}</span>
                  <Link
                    href={`/products?category=${encodeURIComponent(cat.slug)}`}
                    className="px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high text-primary font-semibold text-[11px] shrink-0"
                  >
                    View Items
                  </Link>
                </div>

                {cat.description && (
                  <p className="text-[11px] text-on-surface-variant line-clamp-2">
                    {cat.description}
                  </p>
                )}

                {canWrite && (
                  <div className="pt-2 border-t border-surface-container-high/40 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={busyId === cat.id}
                      onClick={() => openEditModal(cat)}
                      className="px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high text-on-surface hover:text-primary text-[11px] font-semibold inline-flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[14px]">edit</span>
                      <span>Edit</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === cat.id}
                        onClick={() => void handleToggleActive(cat)}
                        className="px-2.5 py-1 rounded bg-surface-container hover:bg-surface-container-high disabled:opacity-50 text-[11px] font-semibold text-on-surface-variant hover:text-on-surface"
                      >
                        {cat.isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === cat.id}
                        onClick={() => setDeleteTarget(cat)}
                        className="p-1 rounded bg-surface-container hover:bg-error-container/40 disabled:opacity-40 text-outline hover:text-rose-400"
                        title="Delete Category"
                      >
                        <span className="material-symbols-outlined text-[15px]">delete</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Category Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCategory}
            className="w-full max-w-md rounded-xl bg-surface-container-lowest border border-surface-container-high p-6 shadow-2xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-surface-container-high">
              <h3 className="font-title-lg text-title-lg text-on-surface font-bold">
                {editingCategory ? "Edit Category" : "Add Category"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-outline hover:text-on-surface"
              >
                ✕
              </button>
            </div>

            {modalError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-error-container/30 border border-error/50 text-error text-xs"
              >
                {modalError}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Category Name *</label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Toe Rings"
                className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-semibold"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Slug *</label>
              <input
                type="text"
                value={slugInput}
                onChange={(e) => {
                  setSlugManuallyEdited(true);
                  setSlugInput(e.target.value.toLowerCase());
                }}
                placeholder="e.g. toe-rings"
                className="w-full bg-surface-container text-on-surface text-sm p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary font-tabular-data"
                required
              />
              {editingCategory && slugInput !== editingCategory.slug && (
                <span className="text-[11px] text-amber-400">
                  Renaming the slug will update linked products transactionally.
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-semibold text-outline">Description</label>
              <textarea
                rows={2}
                value={descriptionInput}
                onChange={(e) => setDescriptionInput(e.target.value)}
                placeholder="Short category description shown in storefront collections"
                className="w-full bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs uppercase font-semibold text-outline">Category Image *</label>
              <CloudinaryImageUpload
                folder="shrivi/categories"
                label="Upload category banner (JPEG, PNG, WebP • Max 5 MB)"
                onUploaded={(url) => {
                  setModalError(null);
                  setImageInput(url);
                }}
              />
              <div className="flex items-center gap-3">
                <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-surface-container shrink-0 border border-primary/20">
                  <img
                    src={
                      isSafeAdminImageUrl(imageInput)
                        ? imageInput.trim()
                        : DEFAULT_CATEGORY_IMAGE
                    }
                    alt="Category preview"
                    className="w-full h-full object-cover"
                  />
                </div>
                <input
                  type="text"
                  value={imageInput}
                  onChange={(e) => setImageInput(e.target.value)}
                  placeholder="https://res.cloudinary.com/... or /images/demo/cat-rings.jpg"
                  className="flex-1 bg-surface-container text-on-surface text-xs p-2.5 rounded-lg border border-surface-container-high outline-none focus:border-primary"
                  required
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={isActiveInput}
                onChange={(e) => setIsActiveInput(e.target.checked)}
                className="accent-primary"
              />
              <span className="text-on-surface">Active (visible in public storefront)</span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-container-high">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-secondary-container hover:bg-secondary disabled:opacity-50 text-primary-fixed text-xs font-bold"
              >
                {submitting
                  ? "Saving..."
                  : editingCategory
                  ? "Save Changes"
                  : "Create Category"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-xl bg-surface-container-lowest border border-surface-container-high p-6 shadow-2xl flex flex-col gap-4">
            <h3 className="font-title-lg text-title-lg text-on-surface font-bold">
              Delete Category
            </h3>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Delete <strong className="text-on-surface">{deleteTarget.name}</strong> (/{deleteTarget.slug})? Categories referenced by products cannot be hard-deleted and must be deactivated instead.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-container-high">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-xs text-on-surface font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.id}
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 rounded-lg bg-error-container hover:bg-error text-error hover:text-on-error disabled:opacity-50 text-xs font-bold"
              >
                {busyId === deleteTarget.id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
