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
import { BRAND_INFO, PRODUCTS, formatINR } from "@/data/products";
import { useStore } from "@/context/StoreContext";
import { buildGeneralEnquiryUrl } from "@/lib/whatsapp";

const QUIZ_STEPS = [
  {
    title: "Select Your Scent Profile",
    subtitle: "Pick the olfactory direction you want to sample in a decant.",
    options: [
      { label: "Warm & Resinous", family: "oriental" as const, desc: "Oud, saffron & amber" },
      { label: "Woody & Smoky", family: "woody" as const, desc: "Sandalwood, cedar & leather" },
      { label: "Floral & Velvet", family: "floral" as const, desc: "Rose, iris & jasmine" },
      { label: "Fresh & Aquatic", family: "fresh" as const, desc: "Bergamot, sea salt & neroli" },
    ],
  },
  {
    title: "Preferred Decant Format",
    subtitle: "How many sprays would you like for your trial or travel?",
    options: [
      { label: "3ml / 5ml Trial", key: "trial", desc: "40–70 sprays for first impressions" },
      { label: "10ml Travel Spray", key: "travel", desc: "~140 sprays for weeks of wear" },
      { label: "20ml Pocket Flacon", key: "pocket", desc: "~280 sprays for daily rotation" },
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
              className="fixed inset-y-0 left-0 w-80 max-w-[85vw] bg-[#1C1B1C] border-r border-[#33302B] p-6 flex flex-col justify-between z-10"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-[#33302B]">
                  <span className="font-editorial text-xl text-[#E6C184] tracking-widest">
                    DECANT SHOP
                  </span>
                  <button
                    type="button"
                    aria-label="Close menu"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-2 text-[#B8B0A2] hover:text-[#F5F1E9]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="flex flex-col mt-4">
                  {[
                    { label: "Home", href: "/" },
                    { label: "Shop All Decants", href: "/shop" },
                    { label: "Men's Decants", href: "/shop?audience=men" },
                    { label: "Women's Decants", href: "/shop?audience=women" },
                    { label: "Unisex Decants", href: "/shop?audience=unisex" },
                    { label: "Discovery Flights", href: "/shop?category=discovery-sets" },
                    { label: "Santal Noir Absolu (Decant)", href: "/product/santal-noir-decant" },
                    { label: "Search Decants", href: "/search" },
                    { label: "Shopping Bag", href: "/bag" },
                    { label: "Demo Checkout", href: "/checkout" },
                  ].map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-3 px-2 text-sm text-[#F5F1E9] hover:bg-[#242325] hover:text-[#E6C184] transition-colors border-b border-[#33302B]"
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
                    className="w-full py-3 bg-[#C9A66B] text-[#131314] text-xs uppercase font-bold tracking-widest flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    Decant Finder
                  </button>
                  <a
                    href={buildGeneralEnquiryUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full py-3 border border-[#33302B] text-[#F5F1E9] text-xs uppercase font-bold tracking-widest flex items-center justify-center gap-2 hover:border-[#25D366]"
                  >
                    <MessageCircle className="w-4 h-4 text-[#25D366]" />
                    Enquire on WhatsApp
                  </a>
                </div>
              </div>

              <p className="text-[11px] text-[#B8B0A2] pt-4 border-t border-[#33302B]">
                {BRAND_INFO.location} • {BRAND_INFO.shipping} • Demo Only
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
              className="fixed inset-y-0 right-0 w-96 max-w-[90vw] bg-[#1C1B1C] border-l border-[#33302B] p-6 flex flex-col justify-between z-10"
            >
              <div className="flex flex-col h-full">
                <div className="flex items-center justify-between pb-4 border-b border-[#33302B]">
                  <div className="flex items-center gap-2">
                    <Heart className="w-5 h-5 text-[#E6C184]" />
                    <h2 className="font-editorial text-xl text-[#F5F1E9]">
                      Saved Decants ({wishlistedProducts.length})
                    </h2>
                  </div>
                  <button
                    type="button"
                    aria-label="Close wishlist"
                    onClick={() => setWishlistOpen(false)}
                    className="p-2 text-[#B8B0A2] hover:text-[#F5F1E9]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto py-4 space-y-3">
                  {wishlistedProducts.length === 0 ? (
                    <div className="text-center py-12 space-y-4">
                      <Heart className="w-9 h-9 text-[#C9A66B]/70 mx-auto" />
                      <p className="text-sm text-[#B8B0A2]">
                        Your wishlist is waiting for your favorites.
                      </p>
                      <Link
                        href="/shop"
                        onClick={() => setWishlistOpen(false)}
                        className="inline-block bg-[#C9A66B] text-[#131314] px-6 py-2.5 text-xs uppercase font-bold tracking-wider hover:bg-[#E6C184] transition-colors"
                      >
                        Explore Fragrances
                      </Link>
                    </div>
                  ) : (
                    wishlistedProducts.map((item) => (
                      <div
                        key={item.id}
                        className="bg-[#131314] p-3 flex gap-3 items-center border border-[#33302B]"
                      >
                        <Link
                          href={`/product/${item.slug}`}
                          onClick={() => setWishlistOpen(false)}
                          className="w-16 h-20 flex-shrink-0 bg-[#242325] overflow-hidden"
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
                            className="font-editorial text-sm text-[#F5F1E9] hover:text-[#E6C184] truncate block"
                          >
                            {item.name}
                          </Link>
                          <p className="text-xs text-[#E6C184] mt-0.5">
                            From {formatINR(item.sizes[0].price)} (3ml)
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <button
                              type="button"
                              onClick={() => addToCart(item.id, "5ml", 1)}
                              className="bg-[#C9A66B] text-[#131314] px-3 py-1 text-[10px] uppercase font-bold tracking-wider flex items-center gap-1 hover:bg-[#E6C184]"
                            >
                              <ShoppingBag className="w-3 h-3" />
                              Add 5ml
                            </button>
                            <button
                              type="button"
                              aria-label="Remove from wishlist"
                              onClick={() => toggleWishlist(item.id)}
                              className="p-1 text-[#B8B0A2] hover:text-[#FFB4AB]"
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

      {/* 3. Decant Finder Quiz Modal */}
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
              className="relative z-10 w-full max-w-2xl bg-[#1C1B1C] border border-[#C9A66B]/40 p-6 sm:p-8 max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#33302B]">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-[#C9A66B] font-semibold block">
                    Interactive Demo Discovery
                  </span>
                  <h2 className="font-editorial text-2xl text-[#F5F1E9] mt-1">
                    Decant Shop Scent Finder
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Close scent finder"
                  onClick={() => setQuizOpen(false)}
                  className="p-2 text-[#B8B0A2] hover:text-[#F5F1E9]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {!quizResultReady ? (
                <div className="mt-6 space-y-6">
                  <div>
                    <span className="text-xs text-[#E6C184] uppercase tracking-widest font-semibold">
                      Step {quizStep + 1} of {QUIZ_STEPS.length}
                    </span>
                    <h3 className="font-editorial text-xl text-[#F5F1E9] mt-1">
                      {QUIZ_STEPS[quizStep].title}
                    </h3>
                    <p className="text-sm text-[#B8B0A2] mt-1">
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
                        className="p-4 text-left bg-[#131314] border border-[#33302B] hover:border-[#C9A66B] transition-colors group"
                      >
                        <div className="font-editorial text-base text-[#F5F1E9] group-hover:text-[#E6C184]">
                          {opt.label}
                        </div>
                        <div className="text-xs text-[#B8B0A2] mt-1">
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
                      <span className="text-xs text-[#E6C184] uppercase tracking-widest font-semibold">
                        Sample Matches
                      </span>
                      <h3 className="font-editorial text-xl text-[#F5F1E9] mt-1">
                        Suggested Demo Decants
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={resetQuiz}
                      className="text-xs uppercase tracking-wider text-[#E6C184] font-semibold hover:underline"
                    >
                      Retake
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {quizRecommendations.map((p) => (
                      <div
                        key={p.id}
                        className="bg-[#131314] border border-[#33302B] flex flex-col justify-between"
                      >
                        <Link
                          href={`/product/${p.slug}`}
                          onClick={() => setQuizOpen(false)}
                          className="aspect-square bg-[#242325] overflow-hidden block"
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
                            className="font-editorial text-sm text-[#F5F1E9] hover:text-[#E6C184] block truncate"
                          >
                            {p.name}
                          </Link>
                          <div className="text-xs text-[#E6C184] font-semibold">
                            {formatINR(p.sizes[1].price)} (5ml)
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              addToCart(p.id, "5ml", 1);
                              setQuizOpen(false);
                            }}
                            className="w-full py-2 bg-[#C9A66B] text-[#131314] text-[10px] uppercase font-bold tracking-wider hover:bg-[#E6C184]"
                          >
                            Add 5ml to Bag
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
            className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 bg-[#242325] text-[#F5F1E9] px-4 py-3 shadow-2xl flex items-center gap-2.5 max-w-sm border border-[#C9A66B]/60"
          >
            <Check className="w-4 h-4 text-[#E6C184] flex-shrink-0" />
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
    ? `Hello Decant Shop (@decantshop.in), I would like to enquire about ${whatsappModalProduct.name} in 3ml/5ml/10ml/20ml sizes.`
    : "Hello Decant Shop (@decantshop.in), I would like guidance on selecting perfume decants for pan-India delivery.";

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
            className="relative z-10 w-full max-w-lg bg-[#1C1B1C] border border-[#25D366]/40 p-6 sm:p-7 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#33302B]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#25D366]/15 flex items-center justify-center text-[#25D366]">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-[#25D366] font-semibold block">
                    Retail Enquiry Preview
                  </span>
                  <h3 className="font-editorial text-lg text-[#F5F1E9]">
                    Decant Shop Enquiry Demo
                  </h3>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close WhatsApp modal"
                onClick={closeWhatsappModal}
                className="p-2 text-[#B8B0A2] hover:text-[#F5F1E9]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-[#131314] p-3.5 border border-[#33302B] text-xs text-[#B8B0A2] leading-relaxed">
              <strong className="text-[#E6C184] uppercase tracking-wider block mb-1">
                Owner Contact Confirmation Pending
              </strong>
              This demo previews an enquiry draft for Decant Shop (Hyderabad, India). Confirm the official business WhatsApp number with the owner before connecting a live link. No messages are sent automatically.
            </div>

            <div className="space-y-2">
              <label className="text-[11px] uppercase tracking-wider text-[#B8B0A2] block">
                Sample Enquiry Draft
              </label>
              <textarea
                rows={4}
                value={note || defaultDraft}
                onChange={(e) => setNote(e.target.value)}
                className="w-full bg-[#131314] border border-[#33302B] focus:border-[#25D366] outline-none p-3 text-sm text-[#F5F1E9] resize-none"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  showToast("Demo enquiry draft previewed (not sent).");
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
                className="border border-[#33302B] text-[#B8B0A2] hover:text-[#F5F1E9] py-3 px-5 text-xs uppercase tracking-wider"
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
