import api from "../api/api";

function resolveDownloadFilename(headers, listing, listingId, activeVersion) {
  const disposition = headers?.["content-disposition"] || "";
  const match = disposition.match(/filename\*?=(?:UTF-8''|")?([^";\r\n]+)/i);
  if (match && match[1]) {
    try {
      return decodeURIComponent(match[1].replace(/["']/g, "").trim());
    } catch {
      return match[1].replace(/["']/g, "").trim();
    }
  }

  const fallbackSlug = String(listing?.slug || listingId || "project-bundle").replace(
    /[^a-zA-Z0-9_-]/g,
    "-"
  );
  const verSuffix = activeVersion?.version
    ? `-v${String(activeVersion.version).replace(/[^a-zA-Z0-9._-]/g, "-")}`
    : "";

  return `${fallbackSlug}${verSuffix}.zip`;
}

export async function downloadMarketplaceBundle({
  listingId,
  listing,
  activeVersion,
}) {
  if (!listingId) {
    throw new Error("Missing listing ID for bundle download.");
  }

  const response = await api.get(
    `/api/marketplace/downloads/${encodeURIComponent(listingId)}`,
    { responseType: "blob" }
  );

  const blob = response.data;
  const contentType = String(
    response.headers?.["content-type"] || blob?.type || ""
  ).toLowerCase();

  if (contentType.includes("application/json")) {
    const text = await blob.text();
    const data = JSON.parse(text);
    const signedUrl = data?.downloadUrl || data?.url;
    if (!signedUrl) {
      throw new Error("Bundle file is not available yet.");
    }
    window.open(signedUrl, "_blank", "noopener,noreferrer");
    return { redirected: true, fileName: null };
  }

  if (contentType.includes("text/html")) {
    throw new Error(
      "Received HTML instead of a bundle archive. Check that VITE_SERVER_URL points to the backend."
    );
  }

  const fileName = resolveDownloadFilename(
    response.headers,
    listing,
    listingId,
    activeVersion
  );

  const blobUrl = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = blobUrl;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(blobUrl);

  return { redirected: false, fileName };
}