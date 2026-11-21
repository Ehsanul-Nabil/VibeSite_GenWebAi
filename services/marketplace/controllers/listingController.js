const Listing = require("../models/Listing");

// GET /api/marketplace/listings
exports.getListings = async (req, res) => {
  try {
    const { category, search, freeOnly } = req.query;
    const filter = {};

    if (category && category !== "ALL") {
      filter.category = category;
    }
    if (freeOnly === "true") {
      filter.isFree = true;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [
        { title: regex },
        { tagline: regex },
        { description: regex },
        { techTags: regex },
      ];
    }

    const listings = await Listing.find(filter)
      .select("-files")
      .sort({ createdAt: -1 })
      .lean();

    res.json(listings);
  } catch (err) {
    console.error("getListings error:", err);
    res.status(500).json({ error: "Failed to load marketplace listings" });
  }
};

// GET /api/marketplace/listings/:id
exports.getListingById = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id).lean();
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }
    res.json(listing);
  } catch (err) {
    console.error("getListingById error:", err);
    res.status(500).json({ error: "Failed to fetch listing details" });
  }
};

// POST /api/marketplace/listings
exports.createListing = async (req, res) => {
  try {
    const {
      sourceProjectId,
      title,
      tagline,
      description,
      category,
      techTags,
      isFree,
      price,
      originalPrice,
      files,
      highlights,
      features,
    } = req.body;

    if (!title || !tagline || !files || Object.keys(files).length === 0) {
      return res.status(400).json({
        error: "Title, tagline, and non-empty project files are required.",
      });
    }

    const fileEntries = Object.entries(files);
    const linesOfCode = fileEntries.reduce(
      (sum, [, content]) => sum + String(content || "").split("\n").length,
      0
    );

    const parsedPrice = isFree ? 0 : Math.max(1, Number(price || 0));
    const parsedOriginal = Number(
      originalPrice || (isFree ? 49 : parsedPrice * 2)
    );

    const generatedFeatures =
      Array.isArray(features) && features.length > 0
        ? features
        : fileEntries.slice(0, 6).map(([filePath, content]) => {
            const cleanName = filePath
              .replace(/^\/(components\/)?/, "")
              .replace(/\.(jsx?|tsx?|css)$/, "");
            const lineCount = String(content || "").split("\n").length;
            return {
              title: `${cleanName} Module`,
              bullets: [
                `Source file: ${filePath}`,
                `${lineCount} lines of clean modular code`,
                "Responsive Tailwind CSS layout ready",
                "Zero external backend lock-in",
              ],
            };
          });

    const defaultHighlights =
      Array.isArray(highlights) && highlights.length > 0
        ? highlights
        : [
            {
              title: "Instant VibeSite Studio Clone",
              description:
                "Clones directly into your workspace with full source code unlocked for immediate AI or manual customization.",
            },
            {
              title: "Production-Ready React Architecture",
              description:
                "Clean component separation styled with utility-first Tailwind CSS and responsive breakpoints.",
            },
            {
              title: "Full Commercial & Personal License",
              description:
                "Modify, rebrand, and deploy to any hosting provider with zero recurring royalties.",
            },
          ];

    const listing = await Listing.create({
      sellerId: req.user.id,
      sellerName: req.user.name,
      sourceProjectId: sourceProjectId || "custom",
      title,
      tagline,
      description: description || tagline,
      category: category || "SAAS & AI TOOLS",
      techTags:
        Array.isArray(techTags) && techTags.length > 0
          ? techTags
          : ["Vibe Studio", "React", "Tailwind CSS"],
      isFree: Boolean(isFree),
      price: parsedPrice,
      originalPrice: parsedOriginal,
      files,
      linesOfCode,
      highlights: defaultHighlights,
      features: generatedFeatures,
    });

    const responseObj = listing.toObject();
    delete responseObj.files;
    res.status(201).json(responseObj);
  } catch (err) {
    console.error("createListing error:", err);
    res.status(500).json({ error: "Failed to publish listing" });
  }
};

// DELETE /api/marketplace/listings/:id
exports.deleteListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ error: "Listing not found" });
    }
    if (listing.sellerId !== req.user.id) {
      return res
        .status(403)
        .json({ error: "You can only delete your own listings" });
    }

    await listing.deleteOne();
    res.json({ message: "Listing removed" });
  } catch (err) {
    console.error("deleteListing error:", err);
    res.status(500).json({ error: "Failed to delete listing" });
  }
};