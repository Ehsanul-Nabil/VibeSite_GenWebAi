import React from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRightIcon,
  HeartIcon,
  LayersIcon,
  Trash2Icon,
  ArrowUpRightIcon,
  GiftIcon,
} from "lucide-react";

const CARD_GRADIENTS = [
  "from-indigo-600/35 via-purple-600/20 to-slate-950",
  "from-cyan-600/35 via-blue-600/20 to-slate-950",
  "from-violet-600/35 via-fuchsia-600/20 to-slate-950",
  "from-emerald-600/35 via-teal-600/20 to-slate-950",
];

const ListingCard = ({
  item,
  index,
  isOwner,
  isSaved,
  onToggleSave,
  onDelete,
}) => {
  const navigate = useNavigate();
  const savings =
    item.isFree && item.originalPrice > 0
      ? item.originalPrice
      : item.originalPrice > item.price
      ? item.originalPrice - item.price
      : 0;

  return (
    <div
      onClick={() => navigate(`/marketplace/${item._id}`)}
      className="group flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#0d1220] hover:border-indigo-500/50 transition-all duration-200 overflow-hidden shadow-lg cursor-pointer"
    >
      <div>
        {/* Thumbnail Banner */}
        <div
          className={`relative h-36 p-4 bg-gradient-to-br ${
            CARD_GRADIENTS[index % CARD_GRADIENTS.length]
          } border-b border-slate-800/80 flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between">
            <span className="px-2 py-0.5 rounded-md bg-slate-950/85 border border-slate-700/70 text-[10px] font-semibold text-indigo-300">
              Available on VibeSite
            </span>

            <div className="flex items-center gap-1.5">
              {isOwner && (
                <button
                  onClick={(e) => onDelete?.(e, item._id)}
                  className="p-1.5 rounded-full bg-slate-950/80 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                  title="Remove Listing"
                >
                  <Trash2Icon size={13} />
                </button>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSave?.(item._id);
                }}
                className={`p-1.5 rounded-full bg-slate-950/80 border border-slate-800 transition-colors cursor-pointer ${
                  isSaved
                    ? "text-rose-400 border-rose-500/40"
                    : "text-slate-300 hover:text-white"
                }`}
                title={isSaved ? "Saved" : "Save to Wishlist"}
              >
                <HeartIcon
                  size={13}
                  className={isSaved ? "fill-rose-400" : ""}
                />
              </button>
            </div>
          </div>

          <div>
            <p className="text-sm font-bold text-white line-clamp-1">
              {item.title}
            </p>
            <p className="text-[11px] text-slate-300/80 line-clamp-1">
              by {item.sellerName}
            </p>
          </div>
        </div>

        {/* Promo Strip */}
        {item.isFree && savings > 0 ? (
          <div className="px-4 py-1.5 bg-emerald-500/15 border-b border-emerald-500/25 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
            <GiftIcon size={12} className="text-emerald-400 shrink-0" />
            <span>Free for now · save ${savings}</span>
          </div>
        ) : (
          <div className="px-4 py-1.5 bg-indigo-500/10 border-b border-indigo-500/20 text-[11px] font-medium text-indigo-300">
            Full source code &amp; Studio clone included
          </div>
        )}

        {/* Body */}
        <div className="p-4">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {item.category}
          </div>
          <h3 className="mt-1 text-base font-bold text-white group-hover:text-cyan-300 transition-colors line-clamp-1">
            {item.title}
          </h3>
          <p className="mt-1 text-xs text-slate-400 line-clamp-2 leading-relaxed">
            {item.tagline}
          </p>

          {/* Tech Tags */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(item.techTags || []).slice(0, 3).map((tag, i) => (
              <span
                key={tag}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                  i === 0
                    ? "bg-indigo-600/25 border border-indigo-500/40 text-indigo-300"
                    : "bg-slate-900 border border-slate-800 text-slate-300"
                }`}
              >
                <LayersIcon size={10} />
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Price + View Project CTA + Quality Report Footer */}
      <div className="px-4 pb-3 pt-2 border-t border-slate-800/70">
        <div className="flex items-center justify-between">
          <div>
            {item.isFree ? (
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-extrabold text-emerald-400">
                  Free
                </span>
                {item.originalPrice > 0 && (
                  <span className="text-xs text-slate-500 line-through">
                    ${item.originalPrice}
                  </span>
                )}
              </div>
            ) : (
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-extrabold text-white">
                  ${item.price}
                </span>
                {item.originalPrice > item.price && (
                  <span className="text-xs text-slate-500 line-through">
                    ${item.originalPrice}
                  </span>
                )}
              </div>
            )}
            <span className="block text-[10px] text-slate-500">
              {item.isFree ? "Free clone · VibeSite account" : "One-time license"}
            </span>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/marketplace/${item._id}`);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-[0_0_15px_rgba(79,70,229,0.4)] cursor-pointer transition-all"
          >
            <span>View project</span>
            <ArrowRightIcon size={13} />
          </button>
        </div>

        <div className="mt-3 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-400 group-hover:text-slate-300">
          <span>Review details &amp; quality findings</span>
          <ArrowUpRightIcon size={12} />
        </div>
      </div>
    </div>
  );
};

export default ListingCard;