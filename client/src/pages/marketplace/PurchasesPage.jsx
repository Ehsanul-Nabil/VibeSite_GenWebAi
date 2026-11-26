import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Download, ExternalLink, KeyRound } from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext";

export default function PurchasesPage() {
  const navigate = useNavigate();
  const { purchases, loading, error, fetchMyPurchases, getDownloadUrl, openInStudio } =
    useMarketplace();
  const [statusMsg, setStatusMsg] = useState(null);

  useEffect(() => {
    fetchMyPurchases().catch(() => {});
  }, [fetchMyPurchases]);

  const handleDownload = async (id) => {
    try {
      const res = await getDownloadUrl(id);
      const url = res?.downloadUrl || res?.url;
      if (url) window.open(url, "_blank", "noopener,noreferrer");
      else setStatusMsg("Download ready.");
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleOpenStudio = async (id) => {
    try {
      const res = await openInStudio(id);
      const projectId = res?.project?._id || res?.projectId || res?.id;
      if (projectId) navigate(`/builder/${projectId}`);
      else setStatusMsg("Opened in VibeSite Studio.");
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#040404] text-white px-6 py-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <button
          onClick={() => navigate("/marketplace")}
          className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Marketplace
        </button>

        <h1 className="text-3xl font-bold">My Purchases & Licences</h1>

        {statusMsg && (
          <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-200 text-sm">
            {statusMsg}
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="h-40 rounded-2xl bg-white/[0.03] border border-white/10 animate-pulse" />
        ) : purchases.length === 0 ? (
          <div className="p-10 rounded-2xl bg-white/[0.02] border border-white/10 text-center text-white/60">
            You haven't claimed or purchased any marketplace projects yet.
          </div>
        ) : (
          <div className="space-y-4">
            {purchases.map((p) => {
              const targetId = p.listingId || p.listing?._id || p._id;
              const title = p.listing?.title || p.listingTitle || "Marketplace Project";
              return (
                <div
                  key={p._id}
                  className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <h2 className="text-lg font-bold">{title}</h2>
                    {p.licenseKey && (
                      <div className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-indigo-300">
                        <KeyRound className="w-3.5 h-3.5" /> {p.licenseKey}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => handleOpenStudio(targetId)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-black hover:bg-white/90 text-xs font-semibold cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Open in Studio
                    </button>
                    <button
                      onClick={() => handleDownload(targetId)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> Download
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}