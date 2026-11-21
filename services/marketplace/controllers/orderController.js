import Stripe from "stripe";
import Listing from "../models/Listing.js";
import Order from "../models/Order.js";

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

export const checkoutListing = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { listingId } = req.body;

    const listing = await Listing.findById(listingId);
    if (!listing) return res.status(404).json({ error: "Listing not found" });

    const alreadyOwned =
      listing.buyers.includes(buyerId) || listing.sellerId === buyerId;

    if (listing.isFree || alreadyOwned) {
      const order = await Order.create({
        listingId: listing._id,
        buyerId,
        sellerId: listing.sellerId,
        amountPaid: 0,
        status: "paid",
      });

      if (!alreadyOwned) listing.buyers.push(buyerId);
      listing.downloadsCount += 1;
      await listing.save();

      return res.status(200).json({
        status: "paid",
        orderId: order._id,
        title: listing.title,
        description: listing.description,
        files: Object.fromEntries(listing.filesSnapshot),
      });
    }

    if (stripe) {
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        mode: "payment",
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: listing.title,
                description: listing.tagline,
              },
              unit_amount: Math.round(listing.price * 100),
            },
            quantity: 1,
          },
        ],
        success_url: `${process.env.CLIENT_URL}/marketplace?success=true&listingId=${listing._id}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${process.env.CLIENT_URL}/marketplace?canceled=true`,
      });

      const order = await Order.create({
        listingId: listing._id,
        buyerId,
        sellerId: listing.sellerId,
        amountPaid: listing.price,
        status: "pending",
        stripeSessionId: session.id,
      });

      return res.status(200).json({
        status: "requires_payment",
        checkoutUrl: session.url,
        orderId: order._id,
      });
    }

    const order = await Order.create({
      listingId: listing._id,
      buyerId,
      sellerId: listing.sellerId,
      amountPaid: listing.price,
      status: "paid",
    });

    listing.buyers.push(buyerId);
    listing.downloadsCount += 1;
    await listing.save();

    return res.status(200).json({
      status: "paid",
      orderId: order._id,
      title: listing.title,
      description: listing.description,
      files: Object.fromEntries(listing.filesSnapshot),
    });
  } catch (error) {
    console.error("[Marketplace] checkoutListing error:", error);
    return res.status(500).json({ error: "Checkout failed" });
  }
};

export const verifyStripePurchase = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { sessionId, listingId } = req.body;

    if (!stripe) return res.status(400).json({ error: "Stripe is not configured" });

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== "paid") {
      return res.status(402).json({ error: "Payment not completed" });
    }

    await Order.findOneAndUpdate({ stripeSessionId: sessionId }, { status: "paid" });

    const listing = await Listing.findById(listingId);
    if (!listing) return res.status(404).json({ error: "Listing not found" });

    if (!listing.buyers.includes(buyerId)) {
      listing.buyers.push(buyerId);
      listing.downloadsCount += 1;
      await listing.save();
    }

    return res.status(200).json({
      status: "paid",
      title: listing.title,
      description: listing.description,
      files: Object.fromEntries(listing.filesSnapshot),
    });
  } catch (error) {
    console.error("[Marketplace] verifyStripePurchase error:", error);
    return res.status(500).json({ error: "Failed to verify purchase" });
  }
};

export const getMyPurchases = async (req, res) => {
  try {
    const orders = await Order.find({ buyerId: req.user.id, status: "paid" })
      .populate("listingId", "-filesSnapshot")
      .sort({ createdAt: -1 });

    return res.status(200).json(orders);
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch purchases" });
  }
};