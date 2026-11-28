// import React, { createContext, useCallback, useContext, useState } from "react";
// import api from "../api/api";

// const MarketplaceContext = createContext(null);

// const MARKETPLACE_PREFIX = "/api/marketplace";

// async function requestJson(path, options = {}) {
//   const isFormData =
//     typeof FormData !== "undefined" && options.body instanceof FormData;
//   const method = (options.method || "GET").toLowerCase();

//   const headers = { ...(options.headers || {}) };
//   if (isFormData) {
//     delete headers["Content-Type"];
//     delete headers["content-type"];
//   } else if (options.body !== undefined && !headers["Content-Type"]) {
//     headers["Content-Type"] = "application/json";
//   }

//   try {
//     const res = await api.request({
//       url: `${MARKETPLACE_PREFIX}${path}`,
//       method,
//       data: options.body,
//       headers,
//     });

//     const data = res?.data ?? {};
//     if (data?.success === false) {
//       const err = new Error(
//         data?.error?.message || data?.message || `Request failed (${res.status})`
//       );
//       err.status = res.status;
//       err.code = data?.error?.code || "REQUEST_FAILED";
//       err.details = data?.error?.details || null;
//       err.resolution = data?.error?.resolution || null;
//       throw err;
//     }
//     return data;
//   } catch (axiosErr) {
//     if (axiosErr?.response) {
//       const status = axiosErr.response.status;
//       const data = axiosErr.response.data || {};
//       const err = new Error(
//         data?.error?.message || data?.message || `Request failed (${status})`
//       );
//       err.status = status;
//       err.code = data?.error?.code || "REQUEST_FAILED";
//       err.details = data?.error?.details || null;
//       err.resolution = data?.error?.resolution || null;
//       throw err;
//     }
//     throw axiosErr;
//   }
// }

// function normalizeSellerStats(rawStats, items) {
//   if (!rawStats && !Array.isArray(items)) return null;
//   const stats = rawStats || {};
//   const listCount = Array.isArray(items) ? items.length : 0;
//   return {
//     ...stats,
//     totalListings:
//       stats.totalListings ?? stats.counts?.all ?? listCount,
//     totalSales: stats.totalSales ?? 0,
//     grossSalesVolume: stats.grossSalesVolume ?? 0,
//     totalEarnings: stats.totalEarnings ?? stats.netEarnings ?? 0,
//     netEarnings: stats.netEarnings ?? stats.totalEarnings ?? 0,
//   };
// }

// export function MarketplaceProvider({ children }) {
//   const [listings, setListings] = useState([]);
//   const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0 });
//   const [currentListing, setCurrentListing] = useState(null);
//   const [sellerListings, setSellerListings] = useState([]);
//   const [sellerStats, setSellerStats] = useState(null);
//   const [purchases, setPurchases] = useState([]);
//   const [adminListings, setAdminListings] = useState([]);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState(null);

//   const run = useCallback(async (fn) => {
//     setLoading(true);
//     setError(null);
//     try {
//       return await fn();
//     } catch (err) {
//       setError(err.message);
//       throw err;
//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   // --- Catalog & Details ---
//   const fetchListings = useCallback(
//     (params = {}) =>
//       run(async () => {
//         const query = new URLSearchParams();
//         Object.entries(params).forEach(([k, v]) => {
//           if (v !== undefined && v !== null && v !== "") query.set(k, String(v));
//         });
//         const qs = query.toString();
//         const data = await requestJson(`/listings${qs ? `?${qs}` : ""}`);
//         const items = data.listings || data.items || data.data || [];
//         setListings(items);
//         if (data.pagination) setPagination(data.pagination);
//         return data;
//       }),
//     [run]
//   );

//   const fetchListingByIdOrSlug = useCallback(
//     (idOrSlug) =>
//       run(async () => {
//         const data = await requestJson(`/listings/${encodeURIComponent(idOrSlug)}`);
//         const baseData =
//           data?.data && typeof data.data === "object" ? data.data : data;
//         const listingObj =
//           baseData?.listing && typeof baseData.listing === "object"
//             ? baseData.listing
//             : baseData;

//         const normalized = {
//           ...(typeof baseData === "object" ? baseData : {}),
//           listing: listingObj,
//           access:
//             baseData?.access ??
//             data?.access ??
//             listingObj?.access ??
//             null,
//           reviews:
//             baseData?.reviews ??
//             data?.reviews ??
//             listingObj?.reviews ??
//             [],
//         };

//         setCurrentListing(normalized);
//         return data;
//       }),
//     [run]
//   );

//   // --- Publishing (Studio & Local ZIP) ---
//   const inspectLocalArchive = useCallback(
//     (zipFile) =>
//       run(async () => {
//         const formData = new FormData();
//         formData.append("archive", zipFile);
//         return requestJson("/publish/inspect-local", {
//           method: "POST",
//           body: formData,
//         });
//       }),
//     [run]
//   );

//   const publishFromLocal = useCallback(
//     (payloadOrFormData) =>
//       run(async () => {
//         const body =
//           payloadOrFormData instanceof FormData
//             ? payloadOrFormData
//             : (() => {
//                 const fd = new FormData();
//                 Object.entries(payloadOrFormData).forEach(([k, v]) => {
//                   if (v !== undefined && v !== null) {
//                     fd.append(
//                       k,
//                       typeof v === "object" && !(v instanceof File)
//                         ? JSON.stringify(v)
//                         : v
//                     );
//                   }
//                 });
//                 return fd;
//               })();
//         return requestJson("/publish/from-local", { method: "POST", body });
//       }),
//     [run]
//   );

//   const publishFromStudio = useCallback(
//     (payload) =>
//       run(async () =>
//         requestJson("/publish/from-studio", {
//           method: "POST",
//           body: payload,
//         })
//       ),
//     [run]
//   );

//   // --- Seller Dashboard & Versions ---
//   const fetchSellerDashboard = useCallback(
//     (status = "") =>
//       run(async () => {
//         const qs = status ? `?status=${encodeURIComponent(status)}` : "";
//         const data = await requestJson(`/seller/dashboard${qs}`);
//         const items = data.listings || data.items || [];
//         setSellerListings(items);
//         setSellerStats(
//           normalizeSellerStats(data.stats || data.analytics, items)
//         );
//         return data;
//       }),
//     [run]
//   );

//   const updateListing = useCallback(
//     (listingId, payload) =>
//       run(async () =>
//         requestJson(`/seller/listings/${encodeURIComponent(listingId)}`, {
//           method: "PATCH",
//           body: payload,
//         })
//       ),
//     [run]
//   );

//   const publishNewVersion = useCallback(
//     (listingId, payloadOrFormData) =>
//       run(async () =>
//         requestJson(`/seller/listings/${encodeURIComponent(listingId)}/versions`, {
//           method: "POST",
//           body: payloadOrFormData,
//         })
//       ),
//     [run]
//   );

//   // --- Purchases, Reviews, Downloads & Open in Studio ---
//   const checkoutListing = useCallback(
//     (listingId, payload = {}) =>
//       run(async () =>
//         requestJson(`/listings/${encodeURIComponent(listingId)}/checkout`, {
//           method: "POST",
//           body: payload,
//         })
//       ),
//     [run]
//   );

//   const fetchMyPurchases = useCallback(
//     () =>
//       run(async () => {
//         const data = await requestJson("/purchases");
//         const items = data.purchases || data.items || [];
//         setPurchases(items);
//         return data;
//       }),
//     [run]
//   );

//   const submitReview = useCallback(
//     (listingId, reviewPayload) =>
//       run(async () =>
//         requestJson(`/listings/${encodeURIComponent(listingId)}/reviews`, {
//           method: "POST",
//           body: reviewPayload,
//         })
//       ),
//     [run]
//   );

//   const getDownloadUrl = useCallback(
//     (id) =>
//       run(async () => requestJson(`/downloads/${encodeURIComponent(id)}`)),
//     [run]
//   );

//   const openInStudio = useCallback(
//     (id) =>
//       run(async () =>
//         requestJson(`/studio/import/${encodeURIComponent(id)}`, {
//           method: "POST",
//         })
//       ),
//     [run]
//   );

//   // --- Admin Moderation ---
//   const fetchAdminListings = useCallback(
//     (status = "pending_approval") =>
//       run(async () => {
//         const qs = status ? `?status=${encodeURIComponent(status)}` : "";
//         const data = await requestJson(`/admin/listings${qs}`);
//         setAdminListings(data.listings || data.items || []);
//         return data;
//       }),
//     [run]
//   );

//   const moderateListing = useCallback(
//     (listingId, payload) =>
//       run(async () => {
//         const data = await requestJson(
//           `/admin/listings/${encodeURIComponent(listingId)}/moderate`,
//           {
//             method: "POST",
//             body: payload,
//           }
//         );
//         if (data?.listing) {
//           setAdminListings((prev) =>
//             prev.map((item) =>
//               String(item._id) === String(listingId) ? data.listing : item
//             )
//           );
//           setCurrentListing((prev) => {
//             if (!prev) return prev;
//             const prevListing = prev?.listing || prev;
//             if (String(prevListing._id) !== String(listingId)) return prev;
//             return prev?.listing
//               ? { ...prev, listing: data.listing }
//               : data.listing;
//           });
//         }
//         return data;
//       }),
//     [run]
//   );

//   const value = {
//     listings,
//     pagination,
//     currentListing,
//     sellerListings,
//     sellerStats,
//     purchases,
//     adminListings,
//     loading,
//     error,
//     setError,
//     fetchListings,
//     fetchListingByIdOrSlug,
//     inspectLocalArchive,
//     publishFromLocal,
//     publishFromStudio,
//     fetchSellerDashboard,
//     updateListing,
//     publishNewVersion,
//     checkoutListing,
//     fetchMyPurchases,
//     submitReview,
//     getDownloadUrl,
//     openInStudio,
//     fetchAdminListings,
//     moderateListing,
//   };

//   return (
//     <MarketplaceContext.Provider value={value}>
//       {children}
//     </MarketplaceContext.Provider>
//   );
// }

// export function useMarketplace() {
//   const ctx = useContext(MarketplaceContext);
//   if (!ctx) {
//     throw new Error("useMarketplace must be used within a MarketplaceProvider");
//   }
//   return ctx;
// }


import React, { createContext, useCallback, useContext, useState } from "react";
import api from "../api/api";

const MarketplaceContext = createContext(null);

const MARKETPLACE_PREFIX = "/api/marketplace";

function extractArray(data, keys = []) {
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }
  if (data?.data && typeof data.data === "object") {
    if (Array.isArray(data.data)) return data.data;
    for (const key of keys) {
      if (Array.isArray(data.data[key])) return data.data[key];
    }
  }
  return [];
}

async function requestJson(path, options = {}) {
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;
  const method = (options.method || "GET").toLowerCase();

  const headers = { ...(options.headers || {}) };
  if (isFormData) {
    delete headers["Content-Type"];
    delete headers["content-type"];
  } else if (options.body !== undefined && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  try {
    const res = await api.request({
      url: `${MARKETPLACE_PREFIX}${path}`,
      method,
      data: options.body,
      headers,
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

function normalizeSellerStats(rawStats, items) {
  if (!rawStats && !Array.isArray(items)) return null;
  const stats = rawStats || {};
  const listCount = Array.isArray(items) ? items.length : 0;
  return {
    ...stats,
    totalListings:
      stats.totalListings ?? stats.counts?.all ?? listCount,
    totalSales: stats.totalSales ?? 0,
    grossSalesVolume: stats.grossSalesVolume ?? 0,
    totalEarnings: stats.totalEarnings ?? stats.netEarnings ?? 0,
    netEarnings: stats.netEarnings ?? stats.totalEarnings ?? 0,
  };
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
        const items = extractArray(data, ["listings", "items"]);
        setListings(items);

        const nextPagination = data?.pagination ?? data?.data?.pagination;
        if (nextPagination && typeof nextPagination === "object") {
          setPagination(nextPagination);
        }
        return data;
      }),
    [run]
  );

  const fetchListingByIdOrSlug = useCallback(
    (idOrSlug) =>
      run(async () => {
        const data = await requestJson(`/listings/${encodeURIComponent(idOrSlug)}`);
        const baseData =
          data?.data && typeof data.data === "object" ? data.data : data;
        const listingObj =
          baseData?.listing && typeof baseData.listing === "object"
            ? baseData.listing
            : baseData;

        const normalized = {
          ...(typeof baseData === "object" ? baseData : {}),
          listing: listingObj,
          access:
            baseData?.access ??
            data?.access ??
            listingObj?.access ??
            null,
          reviews:
            baseData?.reviews ??
            data?.reviews ??
            listingObj?.reviews ??
            [],
        };

        setCurrentListing(normalized);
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
        const items = extractArray(data, ["listings", "items"]);
        setSellerListings(items);
        setSellerStats(
          normalizeSellerStats(
            data.stats || data.analytics || data.data?.stats,
            items
          )
        );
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
        const items = extractArray(data, ["purchases", "items"]);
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
        setAdminListings(extractArray(data, ["listings", "items"]));
        return data;
      }),
    [run]
  );

  const moderateListing = useCallback(
    (listingId, payload) =>
      run(async () => {
        const data = await requestJson(
          `/admin/listings/${encodeURIComponent(listingId)}/moderate`,
          {
            method: "POST",
            body: payload,
          }
        );
        if (data?.listing) {
          setAdminListings((prev) =>
            (Array.isArray(prev) ? prev : []).map((item) =>
              String(item._id) === String(listingId) ? data.listing : item
            )
          );
          setCurrentListing((prev) => {
            if (!prev) return prev;
            const prevListing = prev?.listing || prev;
            if (String(prevListing._id) !== String(listingId)) return prev;
            return prev?.listing
              ? { ...prev, listing: data.listing }
              : data.listing;
          });
        }
        return data;
      }),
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