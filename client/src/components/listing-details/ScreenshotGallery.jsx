import React, { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";

function formatCounter(index, total) {
  if (!total) return "00 / 00";
  const pad = Math.max(2, String(total).length);
  return `${String(index + 1).padStart(pad, "0")} / ${String(total).padStart(
    pad,
    "0"
  )}`;
}

export default function ScreenshotGallery({
  images = [],
  title = "Project Preview",
  subtitle = "",
}) {
  const [brokenMap, setBrokenMap] = useState({});
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const validImages = useMemo(() => {
    return (Array.isArray(images) ? images : []).filter(
      (img, idx) => img?.url && !brokenMap[`${img.url}-${idx}`]
    );
  }, [images, brokenMap]);

  useEffect(() => {
    setBrokenMap({});
    setActiveIndex(0);
  }, [images]);

  useEffect(() => {
    if (activeIndex >= validImages.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, validImages.length]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowLeft" && validImages.length > 1) {
        setActiveIndex((i) => (i - 1 + validImages.length) % validImages.length);
      }
      if (e.key === "ArrowRight" && validImages.length > 1) {
        setActiveIndex((i) => (i + 1) % validImages.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, validImages.length]);

  if (validImages.length === 0) return null;

  const current = validImages[activeIndex] || validImages[0];
  const currentCaption = current?.caption || subtitle || `${title} preview`;

  const handlePrev = () => {
    setActiveIndex((i) => (i - 1 + validImages.length) % validImages.length);
  };

  const handleNext = () => {
    setActiveIndex((i) => (i + 1) % validImages.length);
  };

  const handleMarkBroken = (rawImg) => {
    const originalIdx = (images || []).findIndex(
      (item) => item?.url === rawImg?.url && item?.caption === rawImg?.caption
    );
    const key = `${rawImg?.url}-${originalIdx >= 0 ? originalIdx : 0}`;
    setBrokenMap((prev) => ({ ...prev, [key]: true }));
  };

  return (
    <div className="space-y-3 pt-4 border-t border-white/10">
      {/* Main Preview Stage */}
      <div className="relative rounded-2xl overflow-hidden bg-[#09090d] border border-white/10 group">
        <div className="aspect-[16/9] w-full overflow-hidden flex items-center justify-center bg-black/60">
          <img
            src={current.url}
            alt={currentCaption}
            onClick={() => setLightboxOpen(true)}
            onError={() => handleMarkBroken(current)}
            className="w-full h-full object-contain cursor-zoom-in transition-transform duration-300"
          />
        </div>

        {/* Left / Right Arrows */}
        {validImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous screenshot"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#0b0b12]/85 hover:bg-indigo-600 text-white border border-white/15 flex items-center justify-center shadow-lg transition cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next screenshot"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#0b0b12]/85 hover:bg-indigo-600 text-white border border-white/15 flex items-center justify-center shadow-lg transition cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Expand Fullscreen Button */}
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label="Expand screenshot"
          className="absolute top-3 right-3 p-2 rounded-lg bg-[#0b0b12]/80 hover:bg-white/15 text-white/80 hover:text-white border border-white/10 opacity-90 group-hover:opacity-100 transition cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>

        {/* Bottom Caption & Counter Bar */}
        <div className="px-4 py-2.5 bg-white/[0.04] border-t border-white/10 flex items-center justify-between gap-4 text-xs">
          <span className="text-white/75 truncate">{currentCaption}</span>
          <span className="font-mono font-semibold text-white/90 shrink-0 tabular-nums">
            {formatCounter(activeIndex, validImages.length)}
          </span>
        </div>
      </div>

      {/* Thumbnail Strip */}
      {validImages.length > 1 && (
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
          {validImages.map((img, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={`${img.url}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`View screenshot ${idx + 1}`}
                className={`relative shrink-0 w-28 sm:w-32 aspect-[16/10] rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                  isActive
                    ? "border-indigo-500 ring-2 ring-indigo-500/30 opacity-100"
                    : "border-white/10 opacity-60 hover:opacity-95 hover:border-white/25"
                }`}
              >
                <img
                  src={img.url}
                  alt={img.caption || `Thumbnail ${idx + 1}`}
                  onError={() => handleMarkBroken(img)}
                  className="w-full h-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl rounded-2xl bg-[#0b0b12] border border-white/15 overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-4 text-xs">
              <span className="text-white/85 font-medium truncate">
                {currentCaption}
              </span>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-white/65 tabular-nums">
                  {formatCounter(activeIndex, validImages.length)}
                </span>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  aria-label="Close preview"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative bg-black flex items-center justify-center max-h-[75vh]">
              <img
                src={current.url}
                alt={currentCaption}
                className="max-h-[75vh] w-auto object-contain"
              />
              {validImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/75 hover:bg-indigo-600 text-white border border-white/15 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/75 hover:bg-indigo-600 text-white border border-white/15 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}