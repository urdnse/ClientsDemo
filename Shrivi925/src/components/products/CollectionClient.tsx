"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  Filter,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Tag,
  X,
  ShieldCheck,
  Truck,
  RotateCw,
} from "lucide-react";
import { ProductCard } from "@/components/products/ProductCard";
import {
  CatalogErrorBanner,
  ProductGridSkeleton,
} from "@/components/products/ProductGridStates";
import { useStore } from "@/context/StoreContext";

type SortOption =
  | "recommended"
  | "bestsellers"
  | "price-low-high"
  | "price-high-low"
  | "newest"
  | "rating";

interface CollectionClientProps {
  categorySlug?: string;
  weddingOccasion?: string;
  customTitle?: string;
  customDescription?: string;
}

// Quick filter chips for specific collections (Inspired by GIVA)
const QUICK_CHIPS_RINGS = [
  { label: "All Rings", filterKey: "type", value: "all" },
  { label: "Solitaire", filterKey: "type", value: "solitaire" },
  { label: "Adjustable", filterKey: "type", value: "adjustable" },
  { label: "Rose Gold", filterKey: "colour", value: "Rose Gold" },
  { label: "18K Gold Plated", filterKey: "colour", value: "Gold Plated" },
  { label: "Men's Rings", filterKey: "gender", value: "men" },
  { label: "Couple Rings", filterKey: "type", value: "couple" },
  { label: "Eternity Bands", filterKey: "type", value: "band" },
  { label: "Floral Designs", filterKey: "type", value: "floral" },
  { label: "Under ₹1,499", filterKey: "price", value: "under-1499" },
  { label: "Under ₹1,999", filterKey: "price", value: "under-1999" },
];

const QUICK_CHIPS_HALDI = [
  { label: "All Haldi Jewellery", filterKey: "type", value: "all" },
  { label: "18K Gold Plated", filterKey: "colour", value: "Gold Plated" },
  { label: "Floral & Lotus", filterKey: "type", value: "floral" },
  { label: "Solitaire Sparkle", filterKey: "type", value: "solitaire" },
  { label: "Under ₹1,499", filterKey: "price", value: "under-1499" },
  { label: "Under ₹1,999", filterKey: "price", value: "under-1999" },
];

const QUICK_CHIPS_SANGEET = [
  { label: "All Sangeet Jewellery", filterKey: "type", value: "all" },
  { label: "Rose Gold Glamour", filterKey: "colour", value: "Rose Gold" },
  { label: "Cocktail Rings", filterKey: "type", value: "solitaire" },
  { label: "Under ₹1,999", filterKey: "price", value: "under-1999" },
  { label: "Bestsellers", filterKey: "special", value: "bestsellers" },
];

const QUICK_CHIPS_MEHNDI = [
  { label: "All Mehndi Jewellery", filterKey: "type", value: "all" },
  { label: "Floral Studs", filterKey: "type", value: "floral" },
  { label: "Adjustable Bands", filterKey: "type", value: "adjustable" },
  { label: "Under ₹1,499", filterKey: "price", value: "under-1499" },
  { label: "Pure 925 Silver", filterKey: "colour", value: "Silver" },
];

const QUICK_CHIPS_BRIDE = [
  { label: "All Bridal Gifts", filterKey: "type", value: "all" },
  { label: "Solitaire Rings", filterKey: "type", value: "solitaire" },
  { label: "Rose Gold Heirlooms", filterKey: "colour", value: "Rose Gold" },
  { label: "Under ₹2,499", filterKey: "price", value: "2000-2999" },
];

const QUICK_CHIPS_GROOM = [
  { label: "All Groom Gifts", filterKey: "type", value: "all" },
  { label: "Silver Bands", filterKey: "type", value: "band" },
  { label: "Signet Rings", filterKey: "type", value: "signet" },
  { label: "Under ₹2,999", filterKey: "price", value: "2000-2999" },
];

const QUICK_CHIPS_COUPLE = [
  { label: "All Couple Gifts", filterKey: "type", value: "all" },
  { label: "Matching Bands (Pair)", filterKey: "type", value: "couple" },
  { label: "Adjustable Size", filterKey: "type", value: "adjustable" },
  { label: "Under ₹2,999", filterKey: "price", value: "2000-2999" },
];

const QUICK_CHIPS_DEFAULT = [
  { label: "All Jewellery", filterKey: "type", value: "all" },
  { label: "Bestsellers", filterKey: "special", value: "bestsellers" },
  { label: "New Arrivals", filterKey: "special", value: "newest" },
  { label: "Under ₹1,499", filterKey: "price", value: "under-1499" },
  { label: "Under ₹1,999", filterKey: "price", value: "under-1999" },
  { label: "925 Silver", filterKey: "colour", value: "Silver" },
  { label: "Rose Gold", filterKey: "colour", value: "Rose Gold" },
  { label: "Everyday Wear", filterKey: "occasion", value: "Everyday" },
  { label: "Office Wear", filterKey: "occasion", value: "Office" },
  { label: "Party Wear", filterKey: "occasion", value: "Party" },
];

export function CollectionClient({
  categorySlug,
  weddingOccasion,
  customTitle,
  customDescription,
}: CollectionClientProps) {
  const searchParams = useSearchParams();
  const {
    products,
    categories,
    catalogLoading,
    catalogError,
    refreshCatalog,
  } = useStore();

  const urlCategory = categorySlug || searchParams?.get("category") || "all";
  const initialCollection = searchParams?.get("collection") || "all";
  const initialOccasion = searchParams?.get("occasion") || "all";
  const initialColour = searchParams?.get("colour") || "all";
  const initialPrice = searchParams?.get("price") || "all";
  const initialSort = (searchParams?.get("sort") as SortOption) || "recommended";

  const [selectedCategory, setSelectedCategory] = useState<string>(urlCategory);
  const [selectedCollection, setSelectedCollection] = useState<string>(initialCollection);
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedOccasion, setSelectedOccasion] = useState<string>(initialOccasion);
  const [selectedColour, setSelectedColour] = useState<string>(initialColour);
  const [selectedPrice, setSelectedPrice] = useState<string>(initialPrice);
  const [selectedGender, setSelectedGender] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>(initialSort);

  useEffect(() => {
    setSelectedCategory(urlCategory);
    setSelectedCollection(initialCollection);
    setSelectedOccasion(initialOccasion);
    setSelectedColour(initialColour);
    setSelectedPrice(initialPrice);
    setSortBy(initialSort);
  }, [
    urlCategory,
    initialCollection,
    initialOccasion,
    initialColour,
    initialPrice,
    initialSort,
  ]);

  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Collapsible sidebar accordion states
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    category: true,
    price: true,
    metal: true,
    occasion: true,
    gender: true,
  });

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const currentCategoryObj = categories.find((c) => c.slug === selectedCategory);

  const COLLECTION_LABELS: Record<string, string> = {
    "everyday-elegance": "Everyday Elegance",
    "timeless-classics": "Timeless Classics",
    "statement-silver": "Statement Silver",
    "modern-essentials": "Modern Essentials",
  };

  // Dynamic Header Title & Breadcrumb Details
  let categoryTitle = customTitle || "All 925 Silver Jewellery";
  let breadcrumbCategory = "Jewellery";
  let breadcrumbHref = "/collections";
  let breadcrumbSubCategory: string | null = null;
  let categorySubtitle =
    customDescription ||
    "Authentic 925 Sterling Silver · BIS Hallmark Certified · Free Insured Shipping";

  if (selectedCollection !== "all" && !categorySlug && !weddingOccasion) {
    categoryTitle =
      COLLECTION_LABELS[selectedCollection] ||
      selectedCollection.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    breadcrumbSubCategory = categoryTitle;
  }

  if (weddingOccasion) {
    breadcrumbCategory = "Wedding Edit";
    breadcrumbHref = "/#wedding-season";
    if (weddingOccasion === "haldi") {
      categoryTitle = "Haldi Wedding Jewellery";
      breadcrumbSubCategory = "Haldi";
      categorySubtitle = "Luminous gold-plated & solitaire accents to celebrate auspicious beginnings.";
    } else if (weddingOccasion === "sangeet") {
      categoryTitle = "Sangeet Wedding Jewellery";
      breadcrumbSubCategory = "Sangeet";
      categorySubtitle = "High-sparkle cocktail rings, statement hoops, and evening celebration sets.";
    } else if (weddingOccasion === "mehndi") {
      categoryTitle = "Mehndi Wedding Jewellery";
      breadcrumbSubCategory = "Mehndi";
      categorySubtitle = "Delicate floral studs, lotus motifs, and payal anklets complementing henna hands.";
    } else if (weddingOccasion === "gifts-for-bride") {
      categoryTitle = "Wedding Gifts for Bride";
      breadcrumbSubCategory = "Gifts for Bride";
      categorySubtitle = "Pure 925 sterling silver bridal necklaces, sparkling solitaires, and keepsake sets.";
    } else if (weddingOccasion === "gifts-for-groom") {
      categoryTitle = "Wedding Gifts for Groom";
      breadcrumbSubCategory = "Gifts for Groom";
      categorySubtitle = "Solid silver signet rings, bold Cuban link chains, and modern architectural bands.";
    } else if (weddingOccasion === "couple-gifts") {
      categoryTitle = "Wedding Couple Gifts";
      breadcrumbSubCategory = "Couple Gifts";
      categorySubtitle = "Matching his-and-hers couple bands and coordinated wedding celebration keepsakes.";
    }
  } else if (categorySlug === "gifts-for-her") {
    categoryTitle = "Wedding Gifts for Her";
    breadcrumbSubCategory = "Gifts for Her";
    categorySubtitle = "Handcrafted solitaires, pendants, and drops presented in luxury gift packaging.";
  } else if (categorySlug === "gifts-for-him") {
    categoryTitle = "Wedding Gifts for Him";
    breadcrumbSubCategory = "Gifts for Him";
    categorySubtitle = "Masculine 925 silver chains, signet crest rings, and textured cuffs for the groom.";
  } else if (selectedCategory !== "all") {
    categoryTitle =
      currentCategoryObj?.name ||
      selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1);
    breadcrumbSubCategory = categoryTitle;
  }

  // Active filter count calculation
  const activeFiltersCount = [
    selectedCategory !== "all" && !categorySlug && !weddingOccasion ? 1 : 0,
    selectedCollection !== "all" ? 1 : 0,
    selectedType !== "all" ? 1 : 0,
    selectedOccasion !== "all" ? 1 : 0,
    selectedColour !== "all" ? 1 : 0,
    selectedPrice !== "all" ? 1 : 0,
    selectedGender !== "all" ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  const resetAllFilters = () => {
    if (!categorySlug && !weddingOccasion) setSelectedCategory("all");
    setSelectedCollection("all");
    setSelectedType("all");
    setSelectedOccasion("all");
    setSelectedColour("all");
    setSelectedPrice("all");
    setSelectedGender("all");
    setSortBy("recommended");
  };

  // Quick chip handler
  const handleChipClick = (chip: { filterKey: string; value: string }) => {
    if (chip.filterKey === "type") {
      setSelectedType(selectedType === chip.value ? "all" : chip.value);
    } else if (chip.filterKey === "colour") {
      setSelectedColour(selectedColour === chip.value ? "all" : chip.value);
    } else if (chip.filterKey === "price") {
      setSelectedPrice(selectedPrice === chip.value ? "all" : chip.value);
    } else if (chip.filterKey === "gender") {
      setSelectedGender(selectedGender === chip.value ? "all" : chip.value);
    } else if (chip.filterKey === "occasion") {
      setSelectedOccasion(selectedOccasion === chip.value ? "all" : chip.value);
    } else if (chip.filterKey === "special") {
      if (chip.value === "bestsellers") setSortBy("bestsellers");
      if (chip.value === "newest") setSortBy("newest");
    }
  };

  // Filter and sort live products
  const filteredProducts = useMemo(() => {
    let list = [...products];

    // Wedding Occasion filtering
    if (weddingOccasion) {
      if (weddingOccasion === "haldi") {
        list = list.filter(
          (p) =>
            p.colourTags?.includes("Gold Plated") ||
            p.occasions?.includes("Festive") ||
            p.occasions?.includes("Wedding") ||
            p.name.toLowerCase().includes("gold") ||
            p.name.toLowerCase().includes("lotus")
        );
      } else if (weddingOccasion === "sangeet") {
        list = list.filter(
          (p) =>
            p.occasions?.includes("Party") ||
            p.occasions?.includes("Festive") ||
            p.colourTags?.includes("Statement") ||
            p.name.toLowerCase().includes("hoops") ||
            p.name.toLowerCase().includes("halo") ||
            p.name.toLowerCase().includes("vanki")
        );
      } else if (weddingOccasion === "mehndi") {
        list = list.filter(
          (p) =>
            p.name.toLowerCase().includes("floral") ||
            p.name.toLowerCase().includes("lotus") ||
            p.category === "anklets" ||
            p.category === "bracelets"
        );
      } else if (weddingOccasion === "gifts-for-bride") {
        list = list.filter(
          (p) =>
            p.occasions?.includes("Gifts for Her") ||
            p.occasions?.includes("Wedding") ||
            p.category === "necklaces" ||
            p.name.toLowerCase().includes("solitaire")
        );
      } else if (weddingOccasion === "gifts-for-groom") {
        list = list.filter(
          (p) =>
            p.category === "men" ||
            p.occasions?.includes("Gifts for Him") ||
            p.name.toLowerCase().includes("men")
        );
      } else if (weddingOccasion === "couple-gifts") {
        list = list.filter(
          (p) =>
            p.name.toLowerCase().includes("couple") ||
            (p.name.toLowerCase().includes("ring") && p.occasions?.includes("Wedding")) ||
            p.occasions?.includes("Wedding")
        );
      }
    } else if (categorySlug === "gifts-for-her") {
      list = list.filter(
        (p) =>
          p.occasions?.includes("Gifts for Her") ||
          p.occasions?.includes("Wedding") ||
          p.category !== "men"
      );
    } else if (categorySlug === "gifts-for-him") {
      list = list.filter(
        (p) =>
          p.category === "men" ||
          p.occasions?.includes("Gifts for Him") ||
          p.name.toLowerCase().includes("men")
      );
    } else if (selectedCategory !== "all") {
      list = list.filter((p) => p.category === selectedCategory);
    }

    // Filter by Curated Collection (?collection=...)
    if (selectedCollection !== "all") {
      list = list.filter((p) => p.collection === selectedCollection);
    }

    // Filter by Specific Type / Motif (e.g. Solitaire, Adjustable, Bands, Floral, Couple)
    if (selectedType !== "all") {
      if (selectedType === "solitaire") {
        list = list.filter(
          (p) =>
            p.name.toLowerCase().includes("solitaire") ||
            p.description.toLowerCase().includes("solitaire")
        );
      } else if (selectedType === "adjustable") {
        list = list.filter(
          (p) =>
            p.name.toLowerCase().includes("adjustable") ||
            p.description.toLowerCase().includes("adjustable") ||
            p.sizeOptions?.some((s) => s.toLowerCase().includes("adjustable"))
        );
      } else if (selectedType === "band") {
        list = list.filter(
          (p) =>
            p.name.toLowerCase().includes("band") ||
            p.description.toLowerCase().includes("band")
        );
      } else if (selectedType === "floral") {
        list = list.filter(
          (p) =>
            p.name.toLowerCase().includes("floral") ||
            p.name.toLowerCase().includes("lotus") ||
            p.description.toLowerCase().includes("lotus")
        );
      } else if (selectedType === "couple") {
        list = list.filter(
          (p) =>
            p.name.toLowerCase().includes("couple") ||
            p.badge?.toLowerCase().includes("couple")
        );
      } else if (selectedType === "signet") {
        list = list.filter((p) => p.name.toLowerCase().includes("signet"));
      }
    }

    // Filter by Finish & Tone
    if (selectedColour !== "all") {
      const normalizedColour =
        selectedColour.toLowerCase() === "minimal" ? "Silver" : selectedColour;
      list = list.filter(
        (p) =>
          p.colourTags?.includes(normalizedColour) ||
          p.finishOptions.some((f) =>
            f.toLowerCase().includes(normalizedColour.toLowerCase())
          )
      );
    }

    // Filter by Occasion
    if (selectedOccasion !== "all") {
      list = list.filter((p) => p.occasions?.includes(selectedOccasion));
    }

    // Filter by Gender
    if (selectedGender !== "all") {
      if (selectedGender === "men") {
        list = list.filter(
          (p) =>
            p.category === "men" ||
            p.occasions?.includes("Gifts for Him") ||
            p.name.toLowerCase().includes("men")
        );
      } else if (selectedGender === "women") {
        list = list.filter(
          (p) =>
            p.category !== "men" ||
            p.occasions?.includes("Gifts for Her")
        );
      }
    }

    // Filter by Price Range
    if (selectedPrice === "under-1499") {
      list = list.filter((p) => p.illustrativeAmount <= 1499);
    } else if (selectedPrice === "under-1999") {
      list = list.filter((p) => p.illustrativeAmount <= 1999);
    } else if (selectedPrice === "2000-2999") {
      list = list.filter(
        (p) => p.illustrativeAmount >= 2000 && p.illustrativeAmount <= 2999
      );
    } else if (selectedPrice === "3000-above" || selectedPrice === "premium") {
      list = list.filter((p) => p.illustrativeAmount >= 3000);
    }

    // Sorting
    if (sortBy === "bestsellers") {
      list.sort((a, b) => Number(Boolean(b.isBestseller)) - Number(Boolean(a.isBestseller)));
    } else if (sortBy === "price-low-high") {
      list.sort((a, b) => a.illustrativeAmount - b.illustrativeAmount);
    } else if (sortBy === "price-high-low") {
      list.sort((a, b) => b.illustrativeAmount - a.illustrativeAmount);
    } else if (sortBy === "newest") {
      list.sort((a, b) => Number(Boolean(b.isNewArrival)) - Number(Boolean(a.isNewArrival)));
    } else if (sortBy === "rating") {
      list.sort((a, b) => (b.rating || 4.8) - (a.rating || 4.8));
    }

    return list;
  }, [
    products,
    weddingOccasion,
    categorySlug,
    selectedCategory,
    selectedCollection,
    selectedType,
    selectedColour,
    selectedOccasion,
    selectedGender,
    selectedPrice,
    sortBy,
  ]);

  let quickChips = QUICK_CHIPS_DEFAULT;
  if (weddingOccasion === "haldi") quickChips = QUICK_CHIPS_HALDI;
  else if (weddingOccasion === "sangeet") quickChips = QUICK_CHIPS_SANGEET;
  else if (weddingOccasion === "mehndi") quickChips = QUICK_CHIPS_MEHNDI;
  else if (weddingOccasion === "gifts-for-bride") quickChips = QUICK_CHIPS_BRIDE;
  else if (weddingOccasion === "gifts-for-groom") quickChips = QUICK_CHIPS_GROOM;
  else if (weddingOccasion === "couple-gifts") quickChips = QUICK_CHIPS_COUPLE;
  else if (selectedCategory === "rings") quickChips = QUICK_CHIPS_RINGS;

  return (
    <div className="bg-[#FAF8F5] min-h-screen text-[#292522]">
      {/* 1. Promotional Announcement Strip */}
      <div className="bg-[#430F22] text-[#F8F5EF] py-2 px-4 text-center text-xs tracking-wider flex items-center justify-center gap-2">
        <Sparkles className="w-3.5 h-3.5 text-[#C6A66B]" />
        <span>
          Flat <strong className="text-[#C6A66B]">₹200 OFF</strong> on your first 925 Silver purchase · Use Code:{" "}
          <strong className="underline underline-offset-2">SHRIVI200</strong>
        </span>
      </div>

      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
        {/* 2. Breadcrumbs (Inspired by GIVA) */}
        <nav
          aria-label="Breadcrumb"
          className="text-xs text-neutral-500 mb-3 flex items-center gap-1.5 flex-wrap"
        >
          <Link href="/" className="hover:text-[#430F22] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3 h-3 text-neutral-400" />
          <Link href={breadcrumbHref} className="hover:text-[#430F22] transition-colors">
            {breadcrumbCategory}
          </Link>
          {breadcrumbSubCategory && (
            <>
              <ChevronRight className="w-3 h-3 text-neutral-400" />
              <span className="text-[#292522] font-medium capitalize">
                {breadcrumbSubCategory}
              </span>
            </>
          )}
        </nav>

        {/* 3. Collection Header Title & Total Designs Count */}
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-3 border-b border-neutral-200/80">
          <div className="flex flex-col gap-1">
            <div className="flex items-baseline gap-2.5">
              <h1 className="font-headline text-2xl sm:text-3xl lg:text-4xl font-bold text-[#430F22] tracking-tight">
                {categoryTitle}
              </h1>
              <span className="text-xs sm:text-sm text-neutral-500 font-medium">
                ({filteredProducts.length} {filteredProducts.length === 1 ? "design" : "designs"})
              </span>
            </div>
            <p className="text-xs text-neutral-600">
              {categorySubtitle}
            </p>
          </div>
        </div>

        {/* 4. Horizontal Quick Filter Chips (Pill Buttons - Exact GIVA feature) */}
        <div className="py-3 overflow-x-auto no-scrollbar -mx-3 px-3 sm:mx-0 sm:px-0">
          <div className="flex items-center gap-2 min-w-max">
            {quickChips.map((chip, idx) => {
              const isActive =
                (chip.filterKey === "type" && selectedType === chip.value) ||
                (chip.filterKey === "colour" && selectedColour === chip.value) ||
                (chip.filterKey === "price" && selectedPrice === chip.value) ||
                (chip.filterKey === "gender" && selectedGender === chip.value) ||
                (chip.filterKey === "occasion" && selectedOccasion === chip.value) ||
                (chip.filterKey === "special" && sortBy === chip.value);

              return (
                <button
                  key={`${chip.label}-${idx}`}
                  type="button"
                  onClick={() => handleChipClick(chip)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium tracking-wide transition-all duration-200 whitespace-nowrap border ${isActive
                    ? "bg-[#430F22] text-[#F8F5EF] border-[#430F22] shadow-sm"
                    : "bg-white text-neutral-700 border-neutral-300 hover:border-[#430F22] hover:text-[#430F22]"
                    }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Sticky Toolbar: Active Filters & Sort Controls */}
        <div className="sticky top-16 z-20 bg-[#FAF8F5]/95 backdrop-blur-md py-2.5 my-2 border-y border-neutral-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-neutral-300 rounded text-xs font-medium text-[#292522] shadow-sm"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#430F22]" />
              <span>Filters</span>
              {activeFiltersCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-[#430F22] text-white text-[10px] flex items-center justify-center font-bold">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            <div className="hidden lg:flex items-center gap-2">
              <span className="text-xs text-neutral-500 font-medium">
                Showing <strong className="text-[#292522]">{filteredProducts.length}</strong> items
              </span>
              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1 text-xs text-[#430F22] hover:underline font-medium ml-2"
                >
                  <RotateCcw className="w-3 h-3" />
                  Clear all ({activeFiltersCount})
                </button>
              )}
            </div>
          </div>

          {/* Sort By Dropdown */}
          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs text-neutral-600 hidden sm:inline font-medium">
              Sort By:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="bg-white border border-neutral-300 rounded text-xs py-1.5 px-2.5 text-[#292522] font-medium focus:outline-none focus:border-[#430F22] cursor-pointer shadow-sm"
            >
              <option value="recommended">Recommended</option>
              <option value="bestsellers">Bestsellers</option>
              <option value="price-low-high">Price: Low to High</option>
              <option value="price-high-low">Price: High to Low</option>
              <option value="newest">Newest First</option>
              <option value="rating">Customer Rating</option>
            </select>
          </div>
        </div>

        {/* 6. Main 2-Column Layout (Desktop Left Filters + Right Product Grid) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start mt-4">
          {/* Desktop Left Filter Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 bg-white p-5 rounded-lg border border-neutral-200/90 shadow-sm sticky top-32">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#430F22] uppercase tracking-wider">
                <Filter className="w-4 h-4" />
                <span>Filters</span>
                {activeFiltersCount > 0 && (
                  <span className="text-xs bg-[#430F22]/10 text-[#430F22] px-2 py-0.5 rounded-full font-bold">
                    {activeFiltersCount}
                  </span>
                )}
              </div>
              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs text-[#430F22] hover:underline font-medium"
                >
                  Reset
                </button>
              )}
            </div>

            <div className="divide-y divide-neutral-100 text-xs">
              {/* Category Filter */}
              <div className="py-3">
                <button
                  type="button"
                  onClick={() => toggleSection("category")}
                  className="w-full flex items-center justify-between text-neutral-800 font-semibold py-1 hover:text-[#430F22]"
                >
                  <span>Category</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${openSections.category ? "rotate-180" : ""
                      }`}
                  />
                </button>
                {openSections.category && (
                  <div className="mt-2 space-y-1.5 pl-1">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory("all")}
                      className={`block w-full text-left py-1 px-2 rounded transition-colors ${selectedCategory === "all"
                        ? "bg-[#430F22] text-white font-medium"
                        : "text-neutral-700 hover:bg-neutral-100"
                        }`}
                    >
                      All Categories
                    </button>
                    {categories.map((cat) => (
                      <button
                        key={cat.slug}
                        type="button"
                        onClick={() => setSelectedCategory(cat.slug)}
                        className={`block w-full text-left py-1 px-2 rounded transition-colors ${selectedCategory === cat.slug
                          ? "bg-[#430F22] text-white font-medium"
                          : "text-neutral-700 hover:bg-neutral-100"
                          }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Price Filter */}
              <div className="py-3">
                <button
                  type="button"
                  onClick={() => toggleSection("price")}
                  className="w-full flex items-center justify-between text-neutral-800 font-semibold py-1 hover:text-[#430F22]"
                >
                  <span>Price Range</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${openSections.price ? "rotate-180" : ""
                      }`}
                  />
                </button>
                {openSections.price && (
                  <div className="mt-2 space-y-1 pl-1">
                    {[
                      { id: "all", label: "All Prices" },
                      { id: "under-1499", label: "Under ₹1,499" },
                      { id: "under-1999", label: "₹1,499 - ₹1,999" },
                      { id: "2000-2999", label: "₹2,000 - ₹2,999" },
                      { id: "3000-above", label: "₹3,000 & Above" },
                    ].map((item) => (
                      <label
                        key={item.id}
                        className="flex items-center gap-2 py-1 px-1 rounded cursor-pointer hover:bg-neutral-50 text-neutral-700"
                      >
                        <input
                          type="radio"
                          name="price-filter"
                          checked={selectedPrice === item.id}
                          onChange={() => setSelectedPrice(item.id)}
                          className="accent-[#430F22]"
                        />
                        <span>{item.label}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Metal & Finish */}
              <div className="py-3">
                <button
                  type="button"
                  onClick={() => toggleSection("metal")}
                  className="w-full flex items-center justify-between text-neutral-800 font-semibold py-1 hover:text-[#430F22]"
                >
                  <span>Metal &amp; Tone</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${openSections.metal ? "rotate-180" : ""
                      }`}
                  />
                </button>
                {openSections.metal && (
                  <div className="mt-2 space-y-1 pl-1">
                    {[
                      { id: "all", label: "All Metals" },
                      { id: "Silver", label: "925 Sterling Silver" },
                      { id: "Rose Gold", label: "18K Rose Gold Plated" },
                      { id: "Gold Plated", label: "18K Gold Plated" },
                      { id: "Oxidised", label: "Oxidised Silver" },
                    ].map((m) => (
                      <label
                        key={m.id}
                        className="flex items-center gap-2 py-1 px-1 rounded cursor-pointer hover:bg-neutral-50 text-neutral-700"
                      >
                        <input
                          type="radio"
                          name="colour-filter"
                          checked={selectedColour === m.id}
                          onChange={() => setSelectedColour(m.id)}
                          className="accent-[#430F22]"
                        />
                        <span>{m.label}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Occasion */}
              <div className="py-3">
                <button
                  type="button"
                  onClick={() => toggleSection("occasion")}
                  className="w-full flex items-center justify-between text-neutral-800 font-semibold py-1 hover:text-[#430F22]"
                >
                  <span>Occasion</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${openSections.occasion ? "rotate-180" : ""
                      }`}
                  />
                </button>
                {openSections.occasion && (
                  <div className="mt-2 space-y-1 pl-1">
                    {[
                      "all",
                      "Everyday",
                      "Office",
                      "Party",
                      "Wedding",
                      "Gifting",
                    ].map((occ) => (
                      <label
                        key={occ}
                        className="flex items-center gap-2 py-1 px-1 rounded cursor-pointer hover:bg-neutral-50 text-neutral-700"
                      >
                        <input
                          type="radio"
                          name="occasion-filter"
                          checked={selectedOccasion === occ}
                          onChange={() => setSelectedOccasion(occ)}
                          className="accent-[#430F22]"
                        />
                        <span>{occ === "all" ? "All Occasions" : occ}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Gender / Recipient */}
              <div className="py-3">
                <button
                  type="button"
                  onClick={() => toggleSection("gender")}
                  className="w-full flex items-center justify-between text-neutral-800 font-semibold py-1 hover:text-[#430F22]"
                >
                  <span>Gender</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${openSections.gender ? "rotate-180" : ""
                      }`}
                  />
                </button>
                {openSections.gender && (
                  <div className="mt-2 space-y-1 pl-1">
                    {[
                      { id: "all", label: "All Genders" },
                      { id: "women", label: "Women" },
                      { id: "men", label: "Men" },
                    ].map((g) => (
                      <label
                        key={g.id}
                        className="flex items-center gap-2 py-1 px-1 rounded cursor-pointer hover:bg-neutral-50 text-neutral-700"
                      >
                        <input
                          type="radio"
                          name="gender-filter"
                          checked={selectedGender === g.id}
                          onChange={() => setSelectedGender(g.id)}
                          className="accent-[#430F22]"
                        />
                        <span>{g.label}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </aside>

          {/* Right Column: Product Cards Grid */}
          <main className="lg:col-span-9">
            {catalogLoading && products.length === 0 ? (
              <ProductGridSkeleton
                count={8}
                gridClassName="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-4"
              />
            ) : catalogError && products.length === 0 ? (
              <CatalogErrorBanner
                message={catalogError}
                onRetry={() => void refreshCatalog()}
              />
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white rounded-lg border border-neutral-200 p-12 text-center my-6">
                <Tag className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
                <h3 className="text-lg font-headline font-bold text-[#430F22]">
                  No matching jewellery designs found
                </h3>
                <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
                  Try clearing some filter criteria or selecting a different category to view more 925 silver creations.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-4 px-4 py-2 bg-[#430F22] text-white rounded text-xs font-semibold uppercase tracking-wider hover:bg-[#430F22]/90"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-4">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}

            {/* 7. Bottom Brand Trust Bar (Inspired by GIVA) */}
            <div className="mt-12 bg-white rounded-lg border border-neutral-200 p-6 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
              <div className="flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-[#430F22]/10 flex items-center justify-center text-[#430F22] mb-2">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#430F22]">
                  925 Sterling Silver
                </h4>
                <p className="text-[11px] text-neutral-500 mt-0.5">
                  Authenticity &amp; BIS hallmark certificate with every piece.
                </p>
              </div>

              <div className="flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-[#430F22]/10 flex items-center justify-center text-[#430F22] mb-2">
                  <RotateCw className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#430F22]">
                  30-Day Easy Returns
                </h4>
                <p className="text-[11px] text-neutral-500 mt-0.5">
                  Hassle-free reverse pickup and instant replacements.
                </p>
              </div>

              <div className="flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-[#430F22]/10 flex items-center justify-center text-[#430F22] mb-2">
                  <Truck className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#430F22]">
                  Free Express Delivery
                </h4>
                <p className="text-[11px] text-neutral-500 mt-0.5">
                  Dispatched within 24 hours in tamper-evident velvet boxes.
                </p>
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* 8. Mobile Filter Slide-Over Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileFilterOpen(false)}
          />

          <div className="relative ml-auto w-full max-w-xs bg-white h-full shadow-2xl flex flex-col z-10">
            {/* Drawer Header */}
            <div className="p-4 border-b border-neutral-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#430F22]" />
                <h3 className="font-semibold text-sm uppercase tracking-wider text-[#430F22]">
                  Filter Jewellery
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="p-1 text-neutral-400 hover:text-neutral-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
              {/* Category */}
              <div>
                <h4 className="font-bold text-neutral-800 uppercase mb-2">
                  Category
                </h4>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("all")}
                    className={`block w-full text-left py-1.5 px-2 rounded ${selectedCategory === "all"
                      ? "bg-[#430F22] text-white font-medium"
                      : "text-neutral-700"
                      }`}
                  >
                    All Categories
                  </button>
                  {categories.map((c) => (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => setSelectedCategory(c.slug)}
                      className={`block w-full text-left py-1.5 px-2 rounded ${selectedCategory === c.slug
                        ? "bg-[#430F22] text-white font-medium"
                        : "text-neutral-700"
                        }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price */}
              <div className="border-t border-neutral-200 pt-3">
                <h4 className="font-bold text-neutral-800 uppercase mb-2">
                  Price
                </h4>
                <div className="space-y-1">
                  {[
                    { id: "all", label: "All Prices" },
                    { id: "under-1499", label: "Under ₹1,499" },
                    { id: "under-1999", label: "₹1,499 - ₹1,999" },
                    { id: "2000-2999", label: "₹2,000 - ₹2,999" },
                    { id: "3000-above", label: "₹3,000 & Above" },
                  ].map((p) => (
                    <label
                      key={p.id}
                      className="flex items-center gap-2 py-1 px-1 cursor-pointer text-neutral-700"
                    >
                      <input
                        type="radio"
                        name="mob-price"
                        checked={selectedPrice === p.id}
                        onChange={() => setSelectedPrice(p.id)}
                        className="accent-[#430F22]"
                      />
                      <span>{p.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Metal */}
              <div className="border-t border-neutral-200 pt-3">
                <h4 className="font-bold text-neutral-800 uppercase mb-2">
                  Metal Tone
                </h4>
                <div className="space-y-1">
                  {[
                    { id: "all", label: "All Metals" },
                    { id: "Silver", label: "925 Sterling Silver" },
                    { id: "Rose Gold", label: "18K Rose Gold Plated" },
                    { id: "Gold Plated", label: "18K Gold Plated" },
                  ].map((m) => (
                    <label
                      key={m.id}
                      className="flex items-center gap-2 py-1 px-1 cursor-pointer text-neutral-700"
                    >
                      <input
                        type="radio"
                        name="mob-metal"
                        checked={selectedColour === m.id}
                        onChange={() => setSelectedColour(m.id)}
                        className="accent-[#430F22]"
                      />
                      <span>{m.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-neutral-200 bg-neutral-50 flex items-center gap-3">
              <button
                type="button"
                onClick={resetAllFilters}
                className="flex-1 py-2 border border-neutral-300 rounded text-xs font-semibold uppercase text-neutral-700"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="flex-1 py-2 bg-[#430F22] text-white rounded text-xs font-semibold uppercase tracking-wider"
              >
                Apply ({filteredProducts.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
