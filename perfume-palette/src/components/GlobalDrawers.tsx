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
    subtitle: "Choose the mood that best reflects your fragrance preference.",
    options: [
      { label: "Warm & Amber", family: "oriental" as const, desc: "Rich spices, oud & vanilla" },
      { label: "Woody & Earthy", family: "woody" as const, desc: "Sandalwood, cedar & leather" },
      { label: "Floral & Delicate", family: "floral" as const, desc: "Rose, jasmine & iris" },
      { label: "Fresh & Citrus", family: "fresh" as const, desc: "Bergamot, sea salt & verbena" },
    ],
  },
  {
    title: "Preferred Format",
    subtitle: "Select the concentration style you would like to preview.",
    options: [
      { label: "Extrait de Parfum", key: "extrait", desc: "Rich oil-forward projection" },
      { label: "Private Blend", key: "private-blend", desc: "Layered signature compositions" },
      { label: "Eau de Parfum", key: "eau", desc: "Versatile everyday wear" },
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
    wishlist,
    toggleWishlist,
    addToCart,
    toastMessage,
    showToast,
    openWhatsappModal,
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
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.25 }}
              className="fixed inset-y-0 left-0 w-80 max-w-[85vw] bg-white border-r border-[#E2DCD0] p-6 flex flex-col justify-between z-10"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-[#EDE7DC]">
                  <span className="font-editorial text-xl text-[#202020] tracking-wider">
                    PERFUME PALETTE
                  </span>
                  <button
                    type="button"
                    aria-label="Close menu"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-2 text-[#77736D] hover:text-[#202020]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="flex flex-col mt-4">
                  {[
                    { label: "Home", href: "/" },
                    { label: "Shop All", href: "/shop" },
                    { label: "Men", href: "/shop?audience=men" },
                    { label: "Women", href: "/shop?audience=women" },
                    { label: "Unisex", href: "/shop?audience=unisex" },
                    { label: "Combos & Discovery", href: "/shop?category=combos" },
                    { label: "Santal Noir Absolu (Featured)", href: "/product/santal-noir-absolu" },
                    { label: "Search Catalogue", href: "/search" },
                    { label: "Shopping Bag", href: "/bag" },
                    { label: "Demo Checkout", href: "/checkout" },
                  ].map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-3 px-2 text-sm text-[#202020] hover:bg-[#FAF8F3] hover:text-[#B99A65] transition-colors border-b border-[#EDE7DC]"
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>

                <div className="mt-6 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setQuizOpen(true);
                    }}
                    className="w-full py-3 bg-[#202020] text-white text-xs uppercase font-semibold tracking-widest flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4 text-[#B99A65]" />
                    Scent Finder Quiz
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openWhatsappModal(null);
                    }}
                    className="w-full py-3 border border-[#E2DCD0] text-[#202020] text-xs uppercase font-semibold tracking-widest flex items-center justify-center gap-2 hover:border-[#B99A65]"
                  >
                    <MessageCircle className="w-4 h-4 text-[#25D366]" />
                    WhatsApp Enquiry Demo
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-[#77736D] pt-4 border-t border-[#EDE7DC]">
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
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.25 }}
              className="fixed inset-y-0 right-0 w-96 max-w-[90vw] bg-white border-l border-[#E2DCD0] p-6 flex flex-col justify-between z-10"
            >
              <div className="flex flex-col h-full">
                <div className="flex items-center justify-between pb-4 border-b border-[#EDE7DC]">
                  <div className="flex items-center gap-2">
                    <Heart className="w-5 h-5 text-[#B99A65]" />
                    <h2 className="font-editorial text-xl text-[#202020]">
                      Saved Fragrances ({wishlistedProducts.length})
                    </h2>
                  </div>
                  <button
                    type="button"
                    aria-label="Close wishlist"
                    onClick={() => setWishlistOpen(false)}
                    className="p-2 text-[#77736D] hover:text-[#202020]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto py-4 space-y-3">
                  {wishlistedProducts.length === 0 ? (
                    <div className="text-center py-12 space-y-3">
                      <p className="text-sm text-[#77736D]">
                        Your wishlist is currently empty.
                      </p>
                      <Link
                        href="/shop"
                        onClick={() => setWishlistOpen(false)}
                        className="inline-block bg-[#202020] text-white px-6 py-2.5 text-xs uppercase font-semibold tracking-wider"
                      >
                        Explore Collection
                      </Link>
                    </div>
                  ) : (
                    wishlistedProducts.map((item) => (
                      <div
                        key={item.id}
                        className="bg-[#FAF8F3] p-3 flex gap-3 items-center border border-[#E2DCD0]"
                      >
                        <Link
                          href={`/product/${item.slug}`}
                          onClick={() => setWishlistOpen(false)}
                          className="w-16 h-20 flex-shrink-0 bg-white overflow-hidden"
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
                            className="font-editorial text-sm text-[#202020] hover:text-[#B99A65] truncate block"
                          >
                            {item.name}
                          </Link>
                          <p className="text-xs text-[#B99A65] font-medium mt-0.5">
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
                              className="bg-[#202020] text-white px-3 py-1 text-[10px] uppercase font-semibold tracking-wider flex items-center gap-1 hover:bg-[#B99A65]"
                            >
                              <ShoppingBag className="w-3 h-3" />
                              Add to Cart
                            </button>
                            <button
                              type="button"
                              aria-label="Remove from wishlist"
                              onClick={() => toggleWishlist(item.id)}
                              className="p-1 text-[#77736D] hover:text-[#B91C1C]"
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
              className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative z-10 w-full max-w-2xl bg-white border border-[#E2DCD0] p-6 sm:p-8 max-h-[90vh] overflow-y-auto shadow-xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#EDE7DC]">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-[#B99A65] font-semibold block">
                    Interactive Demo Discovery
                  </span>
                  <h2 className="font-editorial text-2xl text-[#202020] mt-1">
                    Perfume Palette Scent Finder
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Close scent finder"
                  onClick={() => setQuizOpen(false)}
                  className="p-2 text-[#77736D] hover:text-[#202020]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {!quizResultReady ? (
                <div className="mt-6 space-y-6">
                  <div>
                    <span className="text-xs text-[#B99A65] uppercase tracking-widest font-semibold">
                      Step {quizStep + 1} of {QUIZ_STEPS.length}
                    </span>
                    <h3 className="font-editorial text-xl text-[#202020] mt-1">
                      {QUIZ_STEPS[quizStep].title}
                    </h3>
                    <p className="text-sm text-[#77736D] mt-1">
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
                        className="p-4 text-left bg-[#FAF8F3] border border-[#E2DCD0] hover:border-[#B99A65] transition-colors group"
                      >
                        <div className="font-editorial text-base text-[#202020] group-hover:text-[#B99A65]">
                          {opt.label}
                        </div>
                        <div className="text-xs text-[#77736D] mt-1">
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
                      <span className="text-xs text-[#B99A65] uppercase tracking-widest font-semibold">
                        Sample Matches
                      </span>
                      <h3 className="font-editorial text-xl text-[#202020] mt-1">
                        Recommended Demo Fragrances
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={resetQuiz}
                      className="text-xs uppercase tracking-wider text-[#B99A65] font-semibold hover:underline"
                    >
                      Retake
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {quizRecommendations.map((p) => (
                      <div
                        key={p.id}
                        className="bg-[#FAF8F3] border border-[#E2DCD0] flex flex-col justify-between"
                      >
                        <Link
                          href={`/product/${p.slug}`}
                          onClick={() => setQuizOpen(false)}
                          className="aspect-square bg-white overflow-hidden block"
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
                            className="font-editorial text-sm text-[#202020] hover:text-[#B99A65] block truncate"
                          >
                            {p.name}
                          </Link>
                          <div className="text-xs text-[#B99A65] font-semibold">
                            {formatINR(p.sizes[p.sizes.length - 1].price)}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              addToCart(p.id, "100ml", 1);
                              setQuizOpen(false);
                            }}
                            className="w-full py-2 bg-[#202020] text-white text-[10px] uppercase font-semibold tracking-wider hover:bg-[#B99A65]"
                          >
                            Add to Cart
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
            className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 bg-[#202020] text-white px-4 py-3 shadow-xl flex items-center gap-2.5 max-w-sm border border-[#B99A65]/40"
          >
            <Check className="w-4 h-4 text-[#B99A65] flex-shrink-0" />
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
    ? `Hello Perfume Palette, I would like to enquire about ${whatsappModalProduct.name} (${whatsappModalProduct.concentration}).`
    : "Hello Perfume Palette, I would like guidance on selecting a fragrance.";

  return (
    <AnimatePresence>
      {whatsappModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeWhatsappModal}
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="relative z-10 w-full max-w-lg bg-white border border-[#E2DCD0] p-6 sm:p-7 space-y-5 shadow-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EDE7DC]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#25D366]/15 flex items-center justify-center text-[#1B9E4B]">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-[#1B9E4B] font-semibold block">
                    Concierge Preview
                  </span>
                  <h3 className="font-editorial text-lg text-[#202020]">
                    WhatsApp Enquiry Demonstration
                  </h3>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close WhatsApp modal"
                onClick={closeWhatsappModal}
                className="p-2 text-[#77736D] hover:text-[#202020]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-[#FAF8F3] p-3.5 border border-[#E2DCD0] text-xs text-[#77736D] leading-relaxed">
              <strong className="text-[#202020] uppercase tracking-wider block mb-1">
                Owner Verification Required
              </strong>
              In the live build, this button opens a pre-filled WhatsApp chat using Perfume Palette&apos;s confirmed business contact number. No messages are sent automatically in this demo.
            </div>

            <div className="space-y-2">
              <label className="text-[11px] uppercase tracking-wider text-[#77736D] block">
                Sample Enquiry Message Preview
              </label>
              <textarea
                rows={4}
                value={note || defaultDraft}
                onChange={(e) => setNote(e.target.value)}
                className="w-full bg-[#FAF8F3] border border-[#E2DCD0] focus:border-[#B99A65] outline-none p-3 text-sm text-[#202020] resize-none"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  showToast("WhatsApp enquiry preview logged (demo only — not sent).");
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
                className="border border-[#E2DCD0] text-[#77736D] hover:text-[#202020] py-3 px-5 text-xs uppercase tracking-wider"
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
