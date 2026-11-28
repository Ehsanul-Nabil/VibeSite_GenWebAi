// import React, { useEffect, useMemo, useState } from "react";
// import { useNavigate, useParams, useSearchParams } from "react-router-dom";
// import {
//   ArrowLeft,
//   CheckCircle2,
//   CreditCard,
//   Lock,
//   ShieldCheck,
//   Sparkles,
//   Tag,
//   UserCheck,
// } from "lucide-react";
// import { useMarketplace } from "../../context/MarketplaceContext";
// import { useAppContext } from "../../context/AppContext";

// function getListingPriceAmount(listing) {
//   const raw = listing?.priceAmount ?? listing?.price ?? 0;
//   const num = Number(raw);
//   return Number.isFinite(num) && num > 0 ? num : 0;
// }

// function formatMoney(amount, currency = "USD") {
//   const prefix = currency === "USD" ? "$" : `${currency} `;
//   return `${prefix}${Number(amount || 0).toFixed(2)}`;
// }

// export default function MarketplaceCheckoutPage() {
//   const { idOrSlug } = useParams();
//   const [searchParams] = useSearchParams();
//   const navigate = useNavigate();
//   const { user } = useAppContext();
//   const { currentListing, loading, error, fetchListingByIdOrSlug, checkoutListing } =
//     useMarketplace();

//   const [promoInput, setPromoInput] = useState("");
//   const [appliedDiscountRate, setAppliedDiscountRate] = useState(0);
//   const [promoMessage, setPromoMessage] = useState(null);

//   const [cardName, setCardName] = useState("");
//   const [cardNumber, setCardNumber] = useState("");
//   const [expiry, setExpiry] = useState("");
//   const [cvc, setCvc] = useState("");
//   const [country, setCountry] = useState("Bangladesh");

//   const [submitting, setSubmitting] = useState(false);
//   const [formError, setFormError] = useState(null);

//   useEffect(() => {
//     if (!idOrSlug) return;
//     fetchListingByIdOrSlug(idOrSlug).catch(() => {});
//   }, [idOrSlug, fetchListingByIdOrSlug]);

//   useEffect(() => {
//     const defaultName = user?.name || user?.username || "";
//     if (defaultName && !cardName) {
//       setCardName(defaultName);
//     }
//   }, [user, cardName]);

//   const listing = currentListing?.listing || currentListing;
//   const access = currentListing?.access || null;
//   const activeVersion =
//     (listing?.activeVersionId && typeof listing.activeVersionId === "object"
//       ? listing.activeVersionId
//       : null) ||
//     currentListing?.activeVersion ||
//     listing?.latestVersion ||
//     null;

//   const listingId = listing?._id || idOrSlug;
//   const currency = listing?.currency || "USD";
//   const basePrice = getListingPriceAmount(listing);
//   const isFree = basePrice <= 0 && listing?.pricingType !== "paid";

//   const alreadyOwned = Boolean(
//     access?.hasPurchased ||
//       access?.purchased ||
//       access?.owned ||
//       access?.isOwner ||
//       listing?.hasPurchased ||
//       listing?.isPurchased ||
//       listing?.isOwner
//   );

//   const pricing = useMemo(() => {
//     if (isFree) {
//       return {
//         subtotal: 0,
//         discount: 0,
//         buyerFee: 0,
//         total: 0,
//       };
//     }
//     const discount = Number((basePrice * appliedDiscountRate).toFixed(2));
//     const subtotal = Math.max(0, Number((basePrice - discount).toFixed(2)));
//     const buyerFee = Number((subtotal * 0.05).toFixed(2));
//     const total = Number((subtotal + buyerFee).toFixed(2));
//     return { subtotal, discount, buyerFee, total };
//   }, [basePrice, appliedDiscountRate, isFree]);

//   const handleApplyPromo = (e) => {
//     e.preventDefault();
//     const code = promoInput.trim().toUpperCase();
//     if (!code) return;
//     if (code === "VIBE10" || code === "SAVE10") {
//       setAppliedDiscountRate(0.1);
//       setPromoMessage("10% discount applied.");
//     } else if (code === "VIBE20") {
//       setAppliedDiscountRate(0.2);
//       setPromoMessage("20% discount applied.");
//     } else {
//       setAppliedDiscountRate(0);
//       setPromoMessage("Invalid code. Try VIBE10 for 10% off.");
//     }
//   };

//   const handleAutofillDemoCard = () => {
//     setCardName(user?.name || user?.username || "Ehsanul Nabil");
//     setCardNumber("4242 4242 4242 4242");
//     setExpiry("12/28");
//     setCvc("424");
//     setFormError(null);
//   };

//   const handleCompleteOrder = async (e) => {
//     e.preventDefault();
//     setFormError(null);

//     if (!user) {
//       setFormError("Please sign in first to complete this claim or purchase.");
//       return;
//     }

//     if (!isFree) {
//       const digitsOnly = cardNumber.replace(/\D/g, "");
//       if (!cardName.trim()) {
//         setFormError("Please enter the name on the card.");
//         return;
//       }
//       if (digitsOnly.length < 12) {
//         setFormError("Please enter a valid card number (or click Autofill).");
//         return;
//       }
//       if (!/^\d{2}\/\d{2}$/.test(expiry.trim())) {
//         setFormError("Please enter an expiry date in MM/YY format.");
//         return;
//       }
//       if (!/^\d{3,4}$/.test(cvc.trim())) {
//         setFormError("Please enter a 3 or 4 digit CVC.");
//         return;
//       }
//     }

//     const actorId = user._id || user.id || user.userId || "me";
//     setSubmitting(true);
//     try {
//       const res = await checkoutListing(listingId, {
//         idempotencyKey: `checkout-${listingId}-${actorId}`,
//         paymentMethod: isFree ? "free_claim" : "card",
//         amount: pricing.total,
//         currency,
//         discountCode: appliedDiscountRate > 0 ? promoInput.trim().toUpperCase() : undefined,
//         paymentMeta: isFree
//           ? undefined
//           : {
//               cardholderName: cardName.trim(),
//               lastFour: cardNumber.replace(/\D/g, "").slice(-4),
//               expiry: expiry.trim(),
//               country,
//             },
//       });

//       if (res?.checkoutUrl) {
//         window.location.href = res.checkoutUrl;
//         return;
//       }

//       const licenceKey =
//         res?.purchase?.licenceKey ||
//         res?.purchase?.licenseKey ||
//         res?.licenceKey ||
//         res?.licenseKey ||
//         "";

//       const returnTarget =
//         searchParams.get("returnTo") || `/marketplace/listings/${idOrSlug}`;
//       navigate(returnTarget, {
//         replace: true,
//         state: {
//           checkoutSuccess: true,
//           licenceKey,
//           isFree,
//         },
//       });
//     } catch (err) {
//       setFormError(err?.message || "Unable to complete checkout.");
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   const backHref = `/marketplace/listings/${idOrSlug}`;

//   return (
//     <div className="min-h-screen bg-[#06060a] text-white px-4 sm:px-6 py-8">
//       <div className="max-w-6xl mx-auto space-y-6">
//         {/* Top Bar & Step Indicator */}
//         <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
//           <button
//             type="button"
//             onClick={() => navigate(backHref)}
//             className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white cursor-pointer"
//           >
//             <ArrowLeft className="w-4 h-4" /> Back to Project
//           </button>

//           <div className="flex items-center gap-2 text-xs">
//             <span className="px-3 py-1 rounded-full bg-white/[0.06] text-white/70 border border-white/10">
//               1. Project
//             </span>
//             <span className="text-white/30">→</span>
//             <span className="px-3 py-1 rounded-full bg-indigo-600 text-white font-semibold">
//               2. {isFree ? "Claim" : "Payment"}
//             </span>
//             <span className="text-white/30">→</span>
//             <span className="px-3 py-1 rounded-full bg-white/[0.04] text-white/50 border border-white/10">
//               3. Studio & Bundle
//             </span>
//           </div>
//         </div>

//         {loading && !listing && (
//           <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
//             <div className="lg:col-span-2 h-80 rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse" />
//             <div className="h-80 rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse" />
//           </div>
//         )}

//         {error && !listing && (
//           <div className="p-5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
//             {error}
//           </div>
//         )}

//         {listing && (
//           <div className="space-y-2">
//             <p className="text-xs font-medium text-indigo-300">
//               Marketplace / Checkout
//             </p>
//             <h1 className="text-3xl font-bold tracking-tight">
//               {isFree
//                 ? "Claim your project and get started."
//                 : "Your next build is one step away."}
//             </h1>
//             <p className="text-sm text-white/60">
//               Review your project licence, confirm your account, and unlock Open
//               in Studio and Download Bundle.
//             </p>
//           </div>
//         )}

//         {listing && (
//           <form
//             onSubmit={handleCompleteOrder}
//             className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
//           >
//             {/* Left Column (7 cols): Project Card, Account, Payment Details */}
//             <div className="lg:col-span-7 space-y-6">
//               {/* Selected Project Card */}
//               <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
//                 <div className="flex items-center justify-between text-xs text-white/55">
//                   <span className="font-semibold uppercase tracking-wider text-white/75">
//                     Selected Project
//                   </span>
//                   <span>1 project</span>
//                 </div>

//                 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
//                   <div className="flex items-start gap-4">
//                     {listing.thumbnailUrl ? (
//                       <img
//                         src={listing.thumbnailUrl}
//                         alt={listing.title}
//                         className="w-20 h-16 rounded-xl object-cover border border-white/10 shrink-0"
//                       />
//                     ) : (
//                       <div className="w-20 h-16 rounded-xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center shrink-0">
//                         <Sparkles className="w-6 h-6 text-indigo-300" />
//                       </div>
//                     )}

//                     <div className="space-y-1.5">
//                       <h2 className="text-lg font-bold">{listing.title}</h2>
//                       <p className="text-xs text-white/60 line-clamp-2">
//                         {listing.shortSummary || listing.description}
//                       </p>
//                       <div className="flex flex-wrap items-center gap-1.5 pt-1">
//                         <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-white/80 capitalize">
//                           {listing.licenceType || "Standard"} licence
//                         </span>
//                         {activeVersion?.version && (
//                           <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-white/80">
//                             v{activeVersion.version}
//                           </span>
//                         )}
//                         <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-200">
//                           {listing.detectedFramework || "Template"}
//                         </span>
//                       </div>
//                     </div>
//                   </div>

//                   <div className="text-left sm:text-right shrink-0">
//                     <div className="text-lg font-bold">
//                       {isFree ? "Free" : formatMoney(basePrice, currency)}
//                     </div>
//                     {listing.sellerName && (
//                       <div className="text-[11px] text-white/45">
//                         By {listing.sellerName}
//                       </div>
//                     )}
//                   </div>
//                 </div>
//               </div>

//               {/* Account Card */}
//               <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center justify-between gap-4">
//                 <div className="flex items-center gap-3">
//                   <div className="w-9 h-9 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-300">
//                     <UserCheck className="w-4 h-4" />
//                   </div>
//                   <div>
//                     <div className="text-xs text-white/50">Account</div>
//                     <div className="text-sm font-semibold">
//                       {user
//                         ? `Signed in as ${
//                             user.email || user.name || user.username
//                           }`
//                         : "Not signed in"}
//                     </div>
//                     <div className="text-xs text-white/50">
//                       Your licence, Studio access, and bundle download will be
//                       linked to this account.
//                     </div>
//                   </div>
//                 </div>
//               </div>

//               {/* Payment Details or Free Claim Box */}
//               {alreadyOwned ? (
//                 <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
//                   <div className="flex items-center gap-2 text-emerald-300 font-semibold">
//                     <CheckCircle2 className="w-5 h-5" />
//                     <span>
//                       {isFree
//                         ? "You already claimed this project."
//                         : "You already bought this project."}
//                     </span>
//                   </div>
//                   <p className="text-xs text-emerald-100/80">
//                     Return to the project page to open it in Studio or download
//                     the bundle.
//                   </p>
//                   <button
//                     type="button"
//                     onClick={() => navigate(backHref)}
//                     className="px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-semibold cursor-pointer"
//                   >
//                     Go to Project Page
//                   </button>
//                 </div>
//               ) : isFree ? (
//                 <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
//                   <div className="flex items-center justify-between">
//                     <h2 className="text-lg font-bold">Free Project Claim</h2>
//                     <span className="text-xs text-emerald-300 font-medium">
//                       $0.00 due today
//                     </span>
//                   </div>
//                   <p className="text-sm text-white/65">
//                     Claiming this project is free and immediately unlocks{" "}
//                     <strong className="text-white">Open in Studio</strong> and{" "}
//                     <strong className="text-white">Download Bundle</strong>.
//                   </p>
//                   {formError && (
//                     <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
//                       {formError}
//                     </div>
//                   )}
//                   <button
//                     type="submit"
//                     disabled={submitting}
//                     className="w-full py-3 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-semibold cursor-pointer transition"
//                   >
//                     {submitting ? "Claiming Project..." : "Confirm Free Claim →"}
//                   </button>
//                 </div>
//               ) : (
//                 <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-5">
//                   <div className="flex flex-wrap items-center justify-between gap-2">
//                     <div className="flex items-center gap-2">
//                       <CreditCard className="w-5 h-5 text-indigo-400" />
//                       <h2 className="text-lg font-bold">Payment details</h2>
//                     </div>
//                     <span className="inline-flex items-center gap-1.5 text-xs text-white/55">
//                       <Lock className="w-3.5 h-3.5 text-emerald-400" />
//                       Secure encrypted checkout
//                     </span>
//                   </div>

//                   <div className="space-y-1.5">
//                     <label className="block text-xs font-medium text-white/75">
//                       Name on card
//                     </label>
//                     <input
//                       type="text"
//                       value={cardName}
//                       onChange={(e) => setCardName(e.target.value)}
//                       placeholder="Ehsanul Nabil"
//                       className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm focus:outline-none focus:border-indigo-500"
//                     />
//                   </div>

//                   <div className="space-y-1.5">
//                     <div className="flex items-center justify-between">
//                       <label className="block text-xs font-medium text-white/75">
//                         Card number
//                       </label>
//                       <button
//                         type="button"
//                         onClick={handleAutofillDemoCard}
//                         className="text-xs font-semibold text-indigo-300 hover:text-indigo-200 cursor-pointer"
//                       >
//                         Autofill test card
//                       </button>
//                     </div>
//                     <input
//                       type="text"
//                       value={cardNumber}
//                       onChange={(e) => setCardNumber(e.target.value)}
//                       placeholder="1234 5678 9012 3456"
//                       className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm font-mono focus:outline-none focus:border-indigo-500"
//                     />
//                   </div>

//                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//                     <div className="space-y-1.5">
//                       <label className="block text-xs font-medium text-white/75">
//                         Expiry date
//                       </label>
//                       <input
//                         type="text"
//                         value={expiry}
//                         onChange={(e) => setExpiry(e.target.value)}
//                         placeholder="MM / YY"
//                         className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm font-mono focus:outline-none focus:border-indigo-500"
//                       />
//                     </div>
//                     <div className="space-y-1.5">
//                       <label className="block text-xs font-medium text-white/75">
//                         CVC
//                       </label>
//                       <input
//                         type="text"
//                         value={cvc}
//                         onChange={(e) => setCvc(e.target.value)}
//                         placeholder="123"
//                         className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm font-mono focus:outline-none focus:border-indigo-500"
//                       />
//                     </div>
//                   </div>

//                   <div className="space-y-1.5">
//                     <label className="block text-xs font-medium text-white/75">
//                       Country / Region
//                     </label>
//                     <select
//                       value={country}
//                       onChange={(e) => setCountry(e.target.value)}
//                       className="w-full px-4 py-2.5 rounded-xl bg-[#0d0d14] border border-white/15 text-sm focus:outline-none focus:border-indigo-500"
//                     >
//                       <option value="Bangladesh">Bangladesh</option>
//                       <option value="United States">United States</option>
//                       <option value="United Kingdom">United Kingdom</option>
//                       <option value="United Arab Emirates">
//                         United Arab Emirates
//                       </option>
//                       <option value="India">India</option>
//                       <option value="Other">Other</option>
//                     </select>
//                   </div>

//                   {formError && (
//                     <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
//                       {formError}
//                     </div>
//                   )}

//                   <button
//                     type="submit"
//                     disabled={submitting}
//                     className="w-full py-3.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-semibold cursor-pointer transition"
//                   >
//                     {submitting
//                       ? "Processing Payment..."
//                       : `Pay ${formatMoney(pricing.total, currency)} →`}
//                   </button>

//                   <p className="text-[11px] text-center text-white/45">
//                     By completing checkout, you agree to the marketplace terms and
//                     project licence.
//                   </p>
//                 </div>
//               )}
//             </div>

//             {/* Right Column (5 cols): Order Summary Sidebar */}
//             <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-8">
//               <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-5">
//                 <div className="flex items-center justify-between border-b border-white/10 pb-3">
//                   <h2 className="text-lg font-bold">Order summary</h2>
//                   <span className="text-xs text-white/50">{currency}</span>
//                 </div>

//                 <div className="flex items-start justify-between gap-3 text-sm">
//                   <div>
//                     <div className="font-semibold">{listing.title}</div>
//                     <div className="text-xs text-white/50 capitalize">
//                       {listing.licenceType || "Standard"} licence
//                       {activeVersion?.version ? ` • v${activeVersion.version}` : ""}
//                     </div>
//                   </div>
//                   <div className="font-semibold shrink-0">
//                     {isFree ? "Free" : formatMoney(basePrice, currency)}
//                   </div>
//                 </div>

//                 {!isFree && (
//                   <div className="space-y-2 pt-2 border-t border-white/10">
//                     <div className="flex gap-2">
//                       <div className="relative flex-1">
//                         <Tag className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
//                         <input
//                           type="text"
//                           value={promoInput}
//                           onChange={(e) => setPromoInput(e.target.value)}
//                           placeholder="Add discount code (e.g. VIBE10)"
//                           className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs focus:outline-none focus:border-indigo-500"
//                         />
//                       </div>
//                       <button
//                         type="button"
//                         onClick={handleApplyPromo}
//                         className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer"
//                       >
//                         Apply
//                       </button>
//                     </div>
//                     {promoMessage && (
//                       <p className="text-xs text-indigo-300">{promoMessage}</p>
//                     )}
//                   </div>
//                 )}

//                 <div className="space-y-2.5 pt-3 border-t border-white/10 text-sm">
//                   <div className="flex justify-between text-white/65">
//                     <span>Subtotal</span>
//                     <span>{formatMoney(pricing.subtotal, currency)}</span>
//                   </div>
//                   {pricing.discount > 0 && (
//                     <div className="flex justify-between text-emerald-300">
//                       <span>Discount</span>
//                       <span>-{formatMoney(pricing.discount, currency)}</span>
//                     </div>
//                   )}
//                   <div className="flex justify-between text-white/65">
//                     <span>Platform / buyer fee (5%)</span>
//                     <span>{formatMoney(pricing.buyerFee, currency)}</span>
//                   </div>
//                   <div className="flex justify-between items-baseline pt-3 border-t border-white/10">
//                     <span className="font-bold text-base">Total</span>
//                     <span className="font-bold text-xl">
//                       {formatMoney(pricing.total, currency)}
//                     </span>
//                   </div>
//                 </div>

//                 <div className="pt-4 border-t border-white/10 space-y-2.5 text-xs text-white/70">
//                   <div className="font-semibold text-white/90 flex items-center gap-1.5">
//                     <ShieldCheck className="w-4 h-4 text-emerald-400" />
//                     Included with your access
//                   </div>
//                   <ul className="space-y-1.5">
//                     <li className="flex items-center gap-2">
//                       <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
//                       <span>Instant Open in Studio import</span>
//                     </li>
//                     <li className="flex items-center gap-2">
//                       <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
//                       <span>Full project ZIP bundle download</span>
//                     </li>
//                     <li className="flex items-center gap-2">
//                       <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
//                       <span>Licence linked to your account</span>
//                     </li>
//                   </ul>
//                 </div>
//               </div>
//             </div>
//           </form>
//         )}
//       </div>
//     </div>
//   );
// }


import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Sparkles,
  Tag,
  UserCheck,
} from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext";
import { useAppContext } from "../../context/AppContext";
import MarketplaceLayout from "../../components/MarketplaceLayout";

function getListingPriceAmount(listing) {
  const raw = listing?.priceAmount ?? listing?.price ?? 0;
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

function formatMoney(amount, currency = "USD") {
  const prefix = currency === "USD" ? "$" : `${currency} `;
  return `${prefix}${Number(amount || 0).toFixed(2)}`;
}

export default function MarketplaceCheckoutPage() {
  const { idOrSlug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAppContext();
  const { currentListing, loading, error, fetchListingByIdOrSlug, checkoutListing } =
    useMarketplace();

  const [promoInput, setPromoInput] = useState("");
  const [appliedDiscountRate, setAppliedDiscountRate] = useState(0);
  const [promoMessage, setPromoMessage] = useState(null);

  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [country, setCountry] = useState("Bangladesh");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  useEffect(() => {
    if (!idOrSlug) return;
    fetchListingByIdOrSlug(idOrSlug).catch(() => {});
  }, [idOrSlug, fetchListingByIdOrSlug]);

  useEffect(() => {
    const defaultName = user?.name || user?.username || "";
    if (defaultName && !cardName) {
      setCardName(defaultName);
    }
  }, [user, cardName]);

  const listing = currentListing?.listing || currentListing;
  const access = currentListing?.access || null;
  const activeVersion =
    (listing?.activeVersionId && typeof listing.activeVersionId === "object"
      ? listing.activeVersionId
      : null) ||
    currentListing?.activeVersion ||
    listing?.latestVersion ||
    null;

  const listingId = listing?._id || idOrSlug;
  const currency = listing?.currency || "USD";
  const basePrice = getListingPriceAmount(listing);
  const isFree = basePrice <= 0 && listing?.pricingType !== "paid";

  const alreadyOwned = Boolean(
    access?.hasPurchased ||
      access?.purchased ||
      access?.owned ||
      access?.isOwner ||
      listing?.hasPurchased ||
      listing?.isPurchased ||
      listing?.isOwner
  );

  const pricing = useMemo(() => {
    if (isFree) {
      return {
        subtotal: 0,
        discount: 0,
        buyerFee: 0,
        total: 0,
      };
    }
    const discount = Number((basePrice * appliedDiscountRate).toFixed(2));
    const subtotal = Math.max(0, Number((basePrice - discount).toFixed(2)));
    const buyerFee = Number((subtotal * 0.05).toFixed(2));
    const total = Number((subtotal + buyerFee).toFixed(2));
    return { subtotal, discount, buyerFee, total };
  }, [basePrice, appliedDiscountRate, isFree]);

  const handleApplyPromo = (e) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (code === "VIBE10" || code === "SAVE10") {
      setAppliedDiscountRate(0.1);
      setPromoMessage("10% discount applied.");
    } else if (code === "VIBE20") {
      setAppliedDiscountRate(0.2);
      setPromoMessage("20% discount applied.");
    } else {
      setAppliedDiscountRate(0);
      setPromoMessage("Invalid code. Try VIBE10 for 10% off.");
    }
  };

  const handleAutofillDemoCard = () => {
    setCardName(user?.name || user?.username || "Ehsanul Nabil");
    setCardNumber("4242 4242 4242 4242");
    setExpiry("12/28");
    setCvc("424");
    setFormError(null);
  };

  const handleCompleteOrder = async (e) => {
    e.preventDefault();
    setFormError(null);

    if (!user) {
      setFormError("Please sign in first to complete this claim or purchase.");
      return;
    }

    if (!isFree) {
      const digitsOnly = cardNumber.replace(/\D/g, "");
      if (!cardName.trim()) {
        setFormError("Please enter the name on the card.");
        return;
      }
      if (digitsOnly.length < 12) {
        setFormError("Please enter a valid card number (or click Autofill).");
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(expiry.trim())) {
        setFormError("Please enter an expiry date in MM/YY format.");
        return;
      }
      if (!/^\d{3,4}$/.test(cvc.trim())) {
        setFormError("Please enter a 3 or 4 digit CVC.");
        return;
      }
    }

    const actorId = user._id || user.id || user.userId || "me";
    setSubmitting(true);
    try {
      const res = await checkoutListing(listingId, {
        idempotencyKey: `checkout-${listingId}-${actorId}`,
        paymentMethod: isFree ? "free_claim" : "card",
        amount: pricing.total,
        currency,
        discountCode: appliedDiscountRate > 0 ? promoInput.trim().toUpperCase() : undefined,
        paymentMeta: isFree
          ? undefined
          : {
              cardholderName: cardName.trim(),
              lastFour: cardNumber.replace(/\D/g, "").slice(-4),
              expiry: expiry.trim(),
              country,
            },
      });

      if (res?.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }

      const licenceKey =
        res?.purchase?.licenceKey ||
        res?.purchase?.licenseKey ||
        res?.licenceKey ||
        res?.licenseKey ||
        "";

      const returnTarget =
        searchParams.get("returnTo") || `/marketplace/listings/${idOrSlug}`;
      navigate(returnTarget, {
        replace: true,
        state: {
          checkoutSuccess: true,
          licenceKey,
          isFree,
        },
      });
    } catch (err) {
      setFormError(err?.message || "Unable to complete checkout.");
    } finally {
      setSubmitting(false);
    }
  };

  const backHref = `/marketplace/listings/${idOrSlug}`;

  return (
    <MarketplaceLayout
      page="checkout"
      listingSlug={listing?.slug || idOrSlug || ""}
      listingTitle={listing?.title || ""}
    >
      <div className="min-h-screen bg-[#06060a] text-white px-4 sm:px-6 py-8">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Top Bar & Step Indicator */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
            <button
              type="button"
              onClick={() => navigate(backHref)}
              className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Project
            </button>

            <div className="flex items-center gap-2 text-xs">
              <span className="px-3 py-1 rounded-full bg-white/[0.06] text-white/70 border border-white/10">
1. Project
              </span>
              <span className="text-white/30">→</span>
              <span className="px-3 py-1 rounded-full bg-indigo-600 text-white font-semibold">
2. {isFree ? "Claim" : "Payment"}
              </span>
              <span className="text-white/30">→</span>
              <span className="px-3 py-1 rounded-full bg-white/[0.04] text-white/50 border border-white/10">
3. Studio & Bundle
              </span>
            </div>
          </div>

          {loading && !listing && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 h-80 rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse" />
              <div className="h-80 rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse" />
            </div>
          )}

          {error && !listing && (
            <div className="p-5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
              {error}
            </div>
          )}

          {listing && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-indigo-300">
                Marketplace / Checkout
              </p>
              <h1 className="text-3xl font-bold tracking-tight">
                {isFree
                  ? "Claim your project and get started."
                  : "Your next build is one step away."}
              </h1>
              <p className="text-sm text-white/60">
                Review your project licence, confirm your account, and unlock Open
                in Studio and Download Bundle.
              </p>
            </div>
          )}

          {listing && (
            <form
              onSubmit={handleCompleteOrder}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            >
              {/* Left Column (7 cols): Project Card, Account, Payment Details */}
              <div className="lg:col-span-7 space-y-6">
                {/* Selected Project Card */}
                <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
                  <div className="flex items-center justify-between text-xs text-white/55">
                    <span className="font-semibold uppercase tracking-wider text-white/75">
                      Selected Project
                    </span>
                    <span>1 project</span>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      {listing.thumbnailUrl ? (
                        <img
                          src={listing.thumbnailUrl}
                          alt={listing.title}
                          className="w-20 h-16 rounded-xl object-cover border border-white/10 shrink-0"
                        />
                      ) : (
                        <div className="w-20 h-16 rounded-xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center shrink-0">
                          <Sparkles className="w-6 h-6 text-indigo-300" />
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <h2 className="text-lg font-bold">{listing.title}</h2>
                        <p className="text-xs text-white/60 line-clamp-2">
                          {listing.shortSummary || listing.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-white/80 capitalize">
                            {listing.licenceType || "Standard"} licence
                          </span>
                          {activeVersion?.version && (
                            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-white/80">
                              v{activeVersion.version}
                            </span>
                          )}
                          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-200">
                            {listing.detectedFramework || "Template"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-left sm:text-right shrink-0">
                      <div className="text-lg font-bold">
                        {isFree ? "Free" : formatMoney(basePrice, currency)}
                      </div>
                      {listing.sellerName && (
                        <div className="text-[11px] text-white/45">
                          By {listing.sellerName}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Account Card */}
                <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-300">
                      <UserCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs text-white/50">Account</div>
                      <div className="text-sm font-semibold">
                        {user
                          ? `Signed in as ${
                              user.email || user.name || user.username
                            }`
                          : "Not signed in"}
                      </div>
                      <div className="text-xs text-white/50">
                        Your licence, Studio access, and bundle download will be
                        linked to this account.
                      </div>
                    </div>
                  </div>
                </div>

                {/* Payment Details or Free Claim Box */}
                {alreadyOwned ? (
                  <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
                    <div className="flex items-center gap-2 text-emerald-300 font-semibold">
                      <CheckCircle2 className="w-5 h-5" />
                      <span>
                        {isFree
                          ? "You already claimed this project."
                          : "You already bought this project."}
                      </span>
                    </div>
                    <p className="text-xs text-emerald-100/80">
                      Return to the project page to open it in Studio or download
                      the bundle.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate(backHref)}
                      className="px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-semibold cursor-pointer"
                    >
                      Go to Project Page
                    </button>
                  </div>
                ) : isFree ? (
                  <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold">Free Project Claim</h2>
                      <span className="text-xs text-emerald-300 font-medium">
                        $0.00 due today
                      </span>
                    </div>
                    <p className="text-sm text-white/65">
                      Claiming this project is free and immediately unlocks{" "}
                      <strong className="text-white">Open in Studio</strong> and{" "}
                      <strong className="text-white">Download Bundle</strong>.
                    </p>
                    {formError && (
                      <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                        {formError}
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-semibold cursor-pointer transition"
                    >
                      {submitting ? "Claiming Project..." : "Confirm Free Claim →"}
                    </button>
                  </div>
                ) : (
                  <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-indigo-400" />
                        <h2 className="text-lg font-bold">Payment details</h2>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs text-white/55">
                        <Lock className="w-3.5 h-3.5 text-emerald-400" />
                        Secure encrypted checkout
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-white/75">
                        Name on card
                      </label>
                      <input
                        type="text"
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                        placeholder="Ehsanul Nabil"
                        className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-medium text-white/75">
                          Card number
                        </label>
                        <button
                          type="button"
                          onClick={handleAutofillDemoCard}
                          className="text-xs font-semibold text-indigo-300 hover:text-indigo-200 cursor-pointer"
                        >
                          Autofill test card
                        </button>
                      </div>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="1234 5678 9012 3456"
                        className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm font-mono focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-white/75">
                          Expiry date
                        </label>
                        <input
                          type="text"
                          value={expiry}
                          onChange={(e) => setExpiry(e.target.value)}
                          placeholder="MM / YY"
                          className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm font-mono focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-white/75">
                          CVC
                        </label>
                        <input
                          type="text"
                          value={cvc}
                          onChange={(e) => setCvc(e.target.value)}
                          placeholder="123"
                          className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm font-mono focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-white/75">
                        Country / Region
                      </label>
                      <select
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-[#0d0d14] border border-white/15 text-sm focus:outline-none focus:border-indigo-500"
                      >
                        <option value="Bangladesh">Bangladesh</option>
                        <option value="United States">United States</option>
                        <option value="United Kingdom">United Kingdom</option>
                        <option value="United Arab Emirates">
                          United Arab Emirates
                        </option>
                        <option value="India">India</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    {formError && (
                      <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                        {formError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-semibold cursor-pointer transition"
                    >
                      {submitting
                        ? "Processing Payment..."
                        : `Pay ${formatMoney(pricing.total, currency)} →`}
                    </button>

                    <p className="text-[11px] text-center text-white/45">
                      By completing checkout, you agree to the marketplace terms and
                      project licence.
                    </p>
                  </div>
                )}
              </div>

              {/* Right Column (5 cols): Order Summary Sidebar */}
              <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-8">
                <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-5">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <h2 className="text-lg font-bold">Order summary</h2>
                    <span className="text-xs text-white/50">{currency}</span>
                  </div>

                  <div className="flex items-start justify-between gap-3 text-sm">
                    <div>
                      <div className="font-semibold">{listing.title}</div>
                      <div className="text-xs text-white/50 capitalize">
                        {listing.licenceType || "Standard"} licence
                        {activeVersion?.version ? ` • v${activeVersion.version}` : ""}
                      </div>
                    </div>
                    <div className="font-semibold shrink-0">
                      {isFree ? "Free" : formatMoney(basePrice, currency)}
                    </div>
                  </div>

                  {!isFree && (
                    <div className="space-y-2 pt-2 border-t border-white/10">
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Tag className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={promoInput}
                            onChange={(e) => setPromoInput(e.target.value)}
                            placeholder="Add discount code (e.g. VIBE10)"
                            className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs focus:outline-none focus:border-indigo-500"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleApplyPromo}
                          className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer"
                        >
                          Apply
                        </button>
                      </div>
                      {promoMessage && (
                        <p className="text-xs text-indigo-300">{promoMessage}</p>
                      )}
                    </div>
                  )}

                  <div className="space-y-2.5 pt-3 border-t border-white/10 text-sm">
                    <div className="flex justify-between text-white/65">
                      <span>Subtotal</span>
                      <span>{formatMoney(pricing.subtotal, currency)}</span>
                    </div>
                    {pricing.discount > 0 && (
                      <div className="flex justify-between text-emerald-300">
                        <span>Discount</span>
                        <span>-{formatMoney(pricing.discount, currency)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-white/65">
                      <span>Platform / buyer fee (5%)</span>
                      <span>{formatMoney(pricing.buyerFee, currency)}</span>
                    </div>
                    <div className="flex justify-between items-baseline pt-3 border-t border-white/10">
                      <span className="font-bold text-base">Total</span>
                      <span className="font-bold text-xl">
                        {formatMoney(pricing.total, currency)}
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-white/10 space-y-2.5 text-xs text-white/70">
                    <div className="font-semibold text-white/90 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      Included with your access
                    </div>
                    <ul className="space-y-1.5">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>Instant Open in Studio import</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>Full project ZIP bundle download</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>Licence linked to your account</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </MarketplaceLayout>
  );
}