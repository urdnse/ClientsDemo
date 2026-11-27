"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Heart,
  MessageCircle,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { PRODUCTS, formatINR } from "@/data/products";
import { useStore } from "@/context/StoreContext";

const QUIZ_STEPS = [
  {
    title: "Select Your Atmosphere",
    subtitle: "Where will your signature fragrance accompany you?",
    options: [
      { label: "Nocturnal & Intimate", family: "oriental" as const, desc: "Velvet evenings, candlelit lounges" },
      { label: "Grounded & Architectural", family: "woody" as const, desc: "Quiet confidence, tailored wool & slate" },
      { label: "Luminous & Botanical", family: "floral" as const, desc: "Dawn gardens, silk & white petals" },
      { label: "Crisp & Sunlit", family: "fresh" as const, desc: "Coastal air, Mediterranean citrus" },
    ],
  },
  {
    title: "Preferred Concentration",
    subtitle: "Choose the presence and longevity you desire.",
    options: [
      { label: "Extrait de Parfum (24+ hrs)", key: "extrait", desc: "Intense, oil-rich skin projection" },
      { label: "Private Blend (12-18 hrs)", key: "private-blend", desc: "Artisanal layered complexity" },
      { label: "Eau de Parfum (8-12 hrs)", key: "eau", desc: "Effortless daily elegance" },
    ],
  },
];

export function GlobalDrawers() {
  const {
    mobileMenuOpen,
    setMobileMenuOpen,
    wishlistOpen,
    setWishlistOpen,
    quizOpen,
    setQuizOpen,
    openWhatsappModal,
    wishlist,
    toggleWishlist,
    addToCart,
    toastMessage,
    showToast,
  } = useStore();

  const [quizStep, setQuizStep] = useState(0);
  const [quizFamily, setQuizFamily] = useState<string | null>(null);
  const [quizResultReady, setQuizResultReady] = useState(false);

  const [waNote, setWaNote] = useState("");

  const wishlistedProducts = PRODUCTS.filter((p) => wishlist.includes(p.id));
  const quizRecommendations = PRODUCTS.filter((p) =>
    quizFamily ? p.family === quizFamily : true
  ).slice(0, 3);

  const resetQuiz = () => {
    setQuizStep(0);
    setQuizFamily(null);
    setQuizResultReady(false);
  };

  return (
    <>
      {/* 1. Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.25 }}
              className="fixed inset-y-0 left-0 w-80 max-w-[85vw] bg-surface-container-low border-r border-outline-variant/25 p-6 flex flex-col justify-between z-10"
            >
              <div>
                <div className="flex items-center justify-between pb-6 border-b border-outline-variant/20">
                  <span className="font-editorial text-xl text-primary tracking-widest">
                    PERFUME PALETTE
                  </span>
                  <button
                    type="button"
                    aria-label="Close menu"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-2 text-on-surface-variant hover:text-primary"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="flex flex-col gap-1 mt-6">
                  {[
                    { label: "Home", href: "/" },
                    { label: "Shop All", href: "/shop" },
                    { label: "Men's Fragrances", href: "/shop?audience=men" },
                    { label: "Women's Fragrances", href: "/shop?audience=women" },
                    { label: "Unisex Collection", href: "/shop?audience=unisex" },
                    { label: "Santal Noir Absolu (Featured)", href: "/product/santal-noir-absolu" },
                    { label: "Archive Search", href: "/search" },
                    { label: "Shopping Bag", href: "/bag" },
                    { label: "Demo Checkout", href: "/checkout" },
                  ].map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-3 px-3 text-sm text-on-surface hover:bg-surface-container hover:text-primary transition-colors border-b border-outline-variant/10"
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>

                <div className="mt-6 flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setQuizOpen(true);
                    }}
                    className="w-full py-3 bg-primary text-on-primary text-xs uppercase font-bold tracking-widest flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    Scent Finder Quiz
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openWhatsappModal(null);
                    }}
                    className="w-full py-3 border border-[#25D366]/50 text-[#25D366] text-xs uppercase font-bold tracking-widest flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp Concierge
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-on-surface-variant/70 pt-4 border-t border-outline-variant/20">
                Design Demonstration by BringX. Sample content only.
              </p>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* 2. Wishlist Drawer */}
      <AnimatePresence>
        {wishlistOpen && (
          <div className="fixed inset-0 z-50">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setWishlistOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.25 }}
              className="fixed inset-y-0 right-0 w-96 max-w-[90vw] bg-surface-container-low border-l border-outline-variant/25 p-6 flex flex-col justify-between z-10"
            >
              <div className="flex flex-col h-full">
                <div className="flex items-center justify-between pb-4 border-b border-outline-variant/20">
                  <div className="flex items-center gap-2">
                    <Heart className="w-5 h-5 text-primary" />
                    <h2 className="font-editorial text-xl text-on-surface">
                      Saved Elixirs ({wishlistedProducts.length})
                    </h2>
                  </div>
                  <button
                    type="button"
                    aria-label="Close wishlist"
                    onClick={() => setWishlistOpen(false)}
                    className="p-2 text-on-surface-variant hover:text-primary"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto py-4 space-y-4">
                  {wishlistedProducts.length === 0 ? (
                    <div className="text-center py-12 space-y-3">
                      <p className="text-sm text-on-surface-variant">
                        Your wishlist is currently empty.
                      </p>
                      <Link
                        href="/shop"
                        onClick={() => setWishlistOpen(false)}
                        className="inline-block bg-primary text-on-primary px-6 py-2.5 text-xs uppercase font-bold tracking-wider"
                      >
                        Explore Collection
                      </Link>
                    </div>
                  ) : (
                    wishlistedProducts.map((item) => (
                      <div
                        key={item.id}
                        className="bg-surface-container p-3 flex gap-3 items-center border border-outline-variant/15"
                      >
                        <Link
                          href={`/product/${item.slug}`}
                          onClick={() => setWishlistOpen(false)}
                          className="w-16 h-20 flex-shrink-0 bg-surface-container-high overflow-hidden"
                        >
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        </Link>
                        <div className="flex-1 min-w-0">
                          <Link
                            href={`/product/${item.slug}`}
                            onClick={() => setWishlistOpen(false)}
                            className="font-editorial text-sm text-on-surface hover:text-primary truncate block"
                          >
                            {item.name}
                          </Link>
                          <p className="text-xs text-primary mt-0.5">
                            {formatINR(item.sizes[item.sizes.length - 1].price)}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <button
                              type="button"
                              onClick={() =>
                                addToCart(
                                  item.id,
                                  item.sizes[item.sizes.length - 1].label,
                                  1
                                )
                              }
                              className="bg-primary text-on-primary px-3 py-1 text-[10px] uppercase font-bold tracking-wider flex items-center gap-1"
                            >
                              <ShoppingBag className="w-3 h-3" />
                              Add to Bag
                            </button>
                            <button
                              type="button"
                              aria-label="Remove from wishlist"
                              onClick={() => toggleWishlist(item.id)}
                              className="p-1 text-on-surface-variant hover:text-error"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* 3. Scent Finder Quiz Modal */}
      <AnimatePresence>
        {quizOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setQuizOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 w-full max-w-2xl bg-surface-container-low border border-primary/30 p-6 sm:p-8 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-4 border-b border-outline-variant/20">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-primary block">
                    Interactive Demo Experience
                  </span>
                  <h2 className="font-editorial text-2xl text-on-surface mt-1">
                    Atelier Scent Finder
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Close scent finder"
                  onClick={() => setQuizOpen(false)}
                  className="p-2 text-on-surface-variant hover:text-primary"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {!quizResultReady ? (
                <div className="mt-6 space-y-6">
                  <div>
                    <span className="text-xs text-primary uppercase tracking-widest">
                      Step {quizStep + 1} of {QUIZ_STEPS.length}
                    </span>
                    <h3 className="font-editorial text-xl text-on-surface mt-1">
                      {QUIZ_STEPS[quizStep].title}
                    </h3>
                    <p className="text-sm text-on-surface-variant mt-1">
                      {QUIZ_STEPS[quizStep].subtitle}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {QUIZ_STEPS[quizStep].options.map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => {
                          if ("family" in opt) {
                            setQuizFamily(opt.family);
                            setQuizStep(1);
                          } else {
                            setQuizResultReady(true);
                          }
                        }}
                        className="p-4 text-left bg-surface-container border border-outline-variant/25 hover:border-primary transition-colors group"
                      >
                        <div className="font-editorial text-base text-on-surface group-hover:text-primary">
                          {opt.label}
                        </div>
                        <div className="text-xs text-on-surface-variant mt-1">
                          {opt.desc}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mt-6 space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs text-primary uppercase tracking-widest">
                        Your Curated Matches
                      </span>
                      <h3 className="font-editorial text-xl text-on-surface mt-1">
                        Recommended Sample Compositions
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={resetQuiz}
                      className="text-xs uppercase tracking-wider text-primary hover:underline"
                    >
                      Retake
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {quizRecommendations.map((p) => (
                      <div
                        key={p.id}
                        className="bg-surface-container border border-outline-variant/20 flex flex-col justify-between"
                      >
                        <Link
                          href={`/product/${p.slug}`}
                          onClick={() => setQuizOpen(false)}
                          className="aspect-square bg-surface-container-high overflow-hidden block"
                        >
                          <img
                            src={p.image}
                            alt={p.name}
                            className="w-full h-full object-cover"
                          />
                        </Link>
                        <div className="p-3 space-y-2">
                          <Link
                            href={`/product/${p.slug}`}
                            onClick={() => setQuizOpen(false)}
                            className="font-editorial text-sm text-on-surface hover:text-primary block truncate"
                          >
                            {p.name}
                          </Link>
                          <div className="text-xs text-primary">
                            {formatINR(p.sizes[p.sizes.length - 1].price)}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              addToCart(p.id, "100ml", 1);
                              setQuizOpen(false);
                            }}
                            className="w-full py-2 bg-primary text-on-primary text-[10px] uppercase font-bold tracking-wider"
                          >
                            Add to Bag
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 4. WhatsApp Concierge Demo Modal */}
      <WhatsAppDemoModal note={waNote} setNote={setWaNote} showToast={showToast} />

      {/* 5. Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 bg-surface-container-highest border border-primary/50 text-on-surface px-4 py-3 shadow-2xl flex items-center gap-2.5 max-w-sm"
          >
            <Check className="w-4 h-4 text-primary flex-shrink-0" />
            <span className="text-xs sm:text-sm">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function WhatsAppDemoModal({
  note,
  setNote,
  showToast,
}: {
  note: string;
  setNote: (v: string) => void;
  showToast: (m: string) => void;
}) {
  const { whatsappModalOpen, whatsappModalProduct, closeWhatsappModal } = useStore();

  const defaultDraft = whatsappModalProduct
    ? `Hello Perfume Palette Concierge, I would like to enquire about ${whatsappModalProduct.name} (${whatsappModalProduct.concentration}).`
    : "Hello Perfume Palette Concierge, I would like guidance on selecting a signature fragrance.";

  return (
    <AnimatePresence>
      {whatsappModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeWhatsappModal}
            className="fixed inset-0 bg-black/80 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="relative z-10 w-full max-w-lg bg-surface-container-low border border-[#25D366]/35 p-6 sm:p-7 space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/20">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#25D366]/15 flex items-center justify-center text-[#25D366]">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-[#25D366] block">
                    Concierge Preview
                  </span>
                  <h3 className="font-editorial text-lg text-on-surface">
                    WhatsApp Enquiry Demonstration
                  </h3>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close WhatsApp modal"
                onClick={closeWhatsappModal}
                className="p-2 text-on-surface-variant hover:text-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-surface-container p-3.5 border border-primary/25 text-xs text-on-surface-variant leading-relaxed">
              <strong className="text-primary uppercase tracking-wider block mb-1">
                Owner Verification Required
              </strong>
              In the live build, this button opens a pre-filled WhatsApp chat using Perfume Palette&apos;s confirmed business contact number. No messages are sent automatically in this demo.
            </div>

            <div className="space-y-2">
              <label className="text-[11px] uppercase tracking-wider text-on-surface-variant block">
                Sample Enquiry Message Preview
              </label>
              <textarea
                rows={4}
                value={note || defaultDraft}
                onChange={(e) => setNote(e.target.value)}
                className="w-full bg-surface-container border border-outline-variant/30 focus:border-[#25D366] outline-none p-3 text-sm text-on-surface resize-none"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  showToast("WhatsApp enquiry preview copied/logged (demo only — not sent).");
                  closeWhatsappModal();
                }}
                className="flex-1 bg-[#25D366] text-black font-bold py-3 px-4 text-xs uppercase tracking-wider hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                Preview Enquiry Action
              </button>
              <button
                type="button"
                onClick={closeWhatsappModal}
                className="border border-outline-variant/40 text-on-surface-variant hover:text-on-surface py-3 px-5 text-xs uppercase tracking-wider"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
