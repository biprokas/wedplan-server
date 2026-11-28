const stripe = require("../config/stripe");
const { getDB } = require("../config/db");

// Create Stripe Checkout session
const createCheckoutSession = async (req, res) => {
  try {
    const db = getDB();

    const user = await db.collection("user").findOne({
      $or: [
        { _id: req.user.id },
        ...(require("mongodb").ObjectId.isValid(req.user.id)
          ? [{ _id: new (require("mongodb").ObjectId)(req.user.id) }]
          : []),
        { id: req.user.id },
      ],
    });

    if (!user || user.role !== "vendor") {
      return res.status(404).json({
        message: "Vendor account not found",
      });
    }

    
const session = await stripe.checkout.sessions.create({
  mode: "subscription",

  line_items: [
    {
      price_data: {
        currency: "usd",
        product_data: {
          name: "WedPlan Premium",
          description: "Unlimited active wedding services",
        },
        unit_amount: 1999,
        recurring: {
          interval: "month",
        },
      },
      quantity: 1,
    },
  ],

  metadata: {
    vendorId: req.user.id,
  },

  subscription_data: {
    metadata: {
      vendorId: req.user.id,
    },
  },

  success_url: `${process.env.CLIENT_URL}/dashboard/vendor/payment-success?session_id={CHECKOUT_SESSION_ID}`,
  cancel_url: `${process.env.CLIENT_URL}/dashboard/vendor/payment-cancel`,
});


    res.status(200).json({
      url: session.url,
    });
  } catch (error) {
    console.error("Create checkout session error:", error);

    res.status(500).json({
      message: "Unable to create checkout session",
    });
  }
};

const handleStripeWebhook = async (req, res) => {
  const signature = req.headers["stripe-signature"];

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (error) {
    console.error(
      "Stripe webhook signature verification failed:",
      error.message,
    );

    return res.status(400).send("Invalid webhook signature");
  }

  try {
    const db = getDB();

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;

      const vendorId = session.metadata?.vendorId;
      const subscriptionId = session.subscription;

      if (!vendorId || !subscriptionId) {
        return res.status(400).json({
          message: "Missing vendor or subscription information",
        });
      }

      const subscription = await stripe.subscriptions.retrieve(subscriptionId);

      const expiresAt = new Date(subscription.current_period_end * 1000);

      const userFilter = {
        $or: [
          { _id: vendorId },
          ...(ObjectId.isValid(vendorId)
            ? [{ _id: new ObjectId(vendorId) }]
            : []),
          { id: vendorId },
        ],
      };

      await db.collection("user").updateOne(
        { ...userFilter, role: "vendor" },
        {
          $set: {
            subscriptionPlan: "premium",
            subscriptionExpiresAt: expiresAt,
            stripeSubscriptionId: subscriptionId,
            updatedAt: new Date(),
          },
        },
      );
    }

    if (event.type === "customer.subscription.deleted") {
      const subscription = event.data.object;
      const vendorId = subscription.metadata?.vendorId;

      if (vendorId) {
        await db.collection("user").updateOne(
          {
            $or: [
              { _id: vendorId },
              ...(ObjectId.isValid(vendorId)
                ? [{ _id: new ObjectId(vendorId) }]
                : []),
              { id: vendorId },
            ],
          },
          {
            $set: {
              subscriptionPlan: "free",
              subscriptionExpiresAt: null,
              updatedAt: new Date(),
            },
          },
        );
      }
    }

    res.json({ received: true });
  } catch (error) {
    console.error("Webhook processing error:", error);

    res.status(500).json({
      message: "Webhook processing failed",
    });
  }
};

module.exports = {
  createCheckoutSession,
  handleStripeWebhook,
};
