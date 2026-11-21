import React from "react";
import { CheckCircle2Icon, XIcon } from "lucide-react";

const ListingDetailsModal = ({ listing, onClose, onAcquire }) => {
  if (!listing) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-700 bg-[#0d1220] p-6 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
              {listing.category}
            </span>
            <h3 className="text-xl font-bold text-white mt-1">
              {listing.title}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Created by {listing.sellerName}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 cursor-pointer"
          >
            <XIcon size={18} />
          </button>
        </div>

        <p className="mt-4 text-xs text-slate-300 leading-relaxed">
          {listing.description}
        </p>

        <div className="mt-4 space-y-2 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <CheckCircle2Icon size={14} className="text-emerald-400" />
            <span>Complete React + Tailwind CSS source code included</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2Icon size={14} className="text-emerald-400" />
            <span>Instant clone into your VibeSite Studio Dashboard</span>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-700 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
          >
            Close
          </button>
          <button
            onClick={() => {
              const target = listing;
              onClose();
              onAcquire(target);
            }}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-xs font-semibold text-white cursor-pointer"
          >
            {listing.isFree
              ? "Clone Free to Studio"
              : `Buy for $${listing.price}`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ListingDetailsModal;