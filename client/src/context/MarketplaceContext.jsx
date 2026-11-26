import React, { createContext, useCallback, useContext, useState } from "react";
import api from "../api/api";

const MarketplaceContext = createContext(null);

const MARKETPLACE_PREFIX = "/api/marketplace";

async function requestJson(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const method = (options.method || "GET").toLowerCase();

  try {
    const res = await api.request({
      url: `${MARKETPLACE_PREFIX}${path}`,
      method,
      data: options.body,
      headers: {
        ...(isFormData ? { "Content-Type": "multipart/form-data" } : {}),
        ...(options.headers || {}),
      },
    });

    const data = res?.data ?? {};
    if (data?.success === false) {
      const err = new Error(
        data?.error?.message || data?.message || `Request failed (${res.status})`
      );
      err.status = res.status;
      err.code = data?.error?.code || "REQUEST_FAILED";
      err.details = data?.error?.details || null;
      err.resolution = data?.error?.resolution || null;
      throw err;
    }
    return data;
  } catch (axiosErr) {
    if (axiosErr?.response) {
      const status = axiosErr.response.status;
      const data = axiosErr.response.data || {};
      const err = new Error(
        data?.error?.message || data?.message || `Request failed (${status})`
      );
      err.status = status;
      err.code = data?.error?.code || "REQUEST_FAILED";
      err.details = data?.error?.details || null;
      err.resolution = data?.error?.resolution || null;
      throw err;
    }
    throw axiosErr;
  }
}

export function MarketplaceProvider({ children }) {
  const [listings, setListings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0 });
  const [currentListing, setCurrentListing] = useState(null);
  const [sellerListings, setSellerListings] = useState([]);
  const [sellerStats, setSellerStats] = useState(null);
  const [purchases, setPurchases] = useState([]);
  const [adminListings, setAdminListings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const run = useCallback(async (fn) => {
    setLoading(true);
    setError(null);
    try {
      return await fn();
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // --- Catalog & Details ---
  const fetchListings = useCallback(
    (params = {}) =>
      run(async () => {
        const query = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => {
          if (v !== undefined && v !== null && v !== "") query.set(k, String(v));
        });
        const qs = query.toString();
        const data = await requestJson(`/listings${qs ? `?${qs}` : ""}`);
        const items = data.listings || data.items || data.data || [];
        setListings(items);
        if (data.pagination) setPagination(data.pagination);
        return data;
      }),
    [run]
  );

  const fetchListingByIdOrSlug = useCallback(
    (idOrSlug) =>
      run(async () => {
        const data = await requestJson(`/listings/${encodeURIComponent(idOrSlug)}`);
        setCurrentListing(data.listing || data.data || data);
        return data;
      }),
    [run]
  );

  // --- Publishing (Studio & Local ZIP) ---
  const inspectLocalArchive = useCallback(
    (zipFile) =>
      run(async () => {
        const formData = new FormData();
        formData.append("archive", zipFile);
        return requestJson("/publish/inspect-local", {
          method: "POST",
          body: formData,
        });
      }),
    [run]
  );

  const publishFromLocal = useCallback(
    (payloadOrFormData) =>
      run(async () => {
        const body =
          payloadOrFormData instanceof FormData
            ? payloadOrFormData
            : (() => {
                const fd = new FormData();
                Object.entries(payloadOrFormData).forEach(([k, v]) => {
                  if (v !== undefined && v !== null) {
                    fd.append(
                      k,
                      typeof v === "object" && !(v instanceof File)
                        ? JSON.stringify(v)
                        : v
                    );
                  }
                });
                return fd;
              })();
        return requestJson("/publish/from-local", { method: "POST", body });
      }),
    [run]
  );

  const publishFromStudio = useCallback(
    (payload) =>
      run(async () =>
        requestJson("/publish/from-studio", {
          method: "POST",
          body: payload,
        })
      ),
    [run]
  );

  // --- Seller Dashboard & Versions ---
  const fetchSellerDashboard = useCallback(
    (status = "") =>
      run(async () => {
        const qs = status ? `?status=${encodeURIComponent(status)}` : "";
        const data = await requestJson(`/seller/dashboard${qs}`);
        setSellerListings(data.listings || data.items || []);
        setSellerStats(data.stats || data.analytics || null);
        return data;
      }),
    [run]
  );

  const updateListing = useCallback(
    (listingId, payload) =>
      run(async () =>
        requestJson(`/seller/listings/${encodeURIComponent(listingId)}`, {
          method: "PATCH",
          body: payload,
        })
      ),
    [run]
  );

  const publishNewVersion = useCallback(
    (listingId, payloadOrFormData) =>
      run(async () =>
        requestJson(`/seller/listings/${encodeURIComponent(listingId)}/versions`, {
          method: "POST",
          body: payloadOrFormData,
        })
      ),
    [run]
  );

  // --- Purchases, Reviews, Downloads & Open in Studio ---
  const checkoutListing = useCallback(
    (listingId, payload = {}) =>
      run(async () =>
        requestJson(`/listings/${encodeURIComponent(listingId)}/checkout`, {
          method: "POST",
          body: payload,
        })
      ),
    [run]
  );

  const fetchMyPurchases = useCallback(
    () =>
      run(async () => {
        const data = await requestJson("/purchases");
        const items = data.purchases || data.items || [];
        setPurchases(items);
        return data;
      }),
    [run]
  );

  const submitReview = useCallback(
    (listingId, reviewPayload) =>
      run(async () =>
        requestJson(`/listings/${encodeURIComponent(listingId)}/reviews`, {
          method: "POST",
          body: reviewPayload,
        })
      ),
    [run]
  );

  const getDownloadUrl = useCallback(
    (id) =>
      run(async () => requestJson(`/downloads/${encodeURIComponent(id)}`)),
    [run]
  );

  const openInStudio = useCallback(
    (id) =>
      run(async () =>
        requestJson(`/studio/import/${encodeURIComponent(id)}`, {
          method: "POST",
        })
      ),
    [run]
  );

  // --- Admin Moderation ---
  const fetchAdminListings = useCallback(
    (status = "pending_approval") =>
      run(async () => {
        const qs = status ? `?status=${encodeURIComponent(status)}` : "";
        const data = await requestJson(`/admin/listings${qs}`);
        setAdminListings(data.listings || data.items || []);
        return data;
      }),
    [run]
  );

  const moderateListing = useCallback(
    (listingId, payload) =>
      run(async () =>
        requestJson(`/admin/listings/${encodeURIComponent(listingId)}/moderate`, {
          method: "POST",
          body: payload,
        })
      ),
    [run]
  );

  const value = {
    listings,
    pagination,
    currentListing,
    sellerListings,
    sellerStats,
    purchases,
    adminListings,
    loading,
    error,
    setError,
    fetchListings,
    fetchListingByIdOrSlug,
    inspectLocalArchive,
    publishFromLocal,
    publishFromStudio,
    fetchSellerDashboard,
    updateListing,
    publishNewVersion,
    checkoutListing,
    fetchMyPurchases,
    submitReview,
    getDownloadUrl,
    openInStudio,
    fetchAdminListings,
    moderateListing,
  };

  return (
    <MarketplaceContext.Provider value={value}>
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) {
    throw new Error("useMarketplace must be used within a MarketplaceProvider");
  }
  return ctx;
}