// calm-pay — Cloudflare Worker for Coach Raph's $495 deposit pay step.
// Creates ONE Stripe PaymentIntent for a fixed $495.00 USD and returns its
// client secret to the booking page. The Stripe secret key lives only in
// the Worker's STRIPE_SECRET_KEY secret variable — never in this code.
// CORS is open only to the booking page's origin.

const ALLOWED_ORIGIN = "https://offer.calm-enterprises-inc.com";

function json(obj, status, cors) {
  return new Response(JSON.stringify(obj), {
    status: status,
    headers: Object.assign({}, cors, { "Content-Type": "application/json" }),
  });
}

export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin",
    };
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== "POST") {
      return json({ ok: false, error: "POST only" }, 405, cors);
    }
    try {
      const body = new URLSearchParams({
        "amount": "49500",
        "currency": "usd",
        "automatic_payment_methods[enabled]": "true",
        "description": "Coach Raph - Private Client Suitability Call - $495 refundable deposit",
      });
      const res = await fetch("https://api.stripe.com/v1/payment_intents", {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + env.STRIPE_SECRET_KEY,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: body,
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = (data && data.error && data.error.message) || "Stripe error";
        return json({ ok: false, error: msg }, 502, cors);
      }
      return json({ ok: true, clientSecret: data.client_secret }, 200, cors);
    } catch (e) {
      return json({ ok: false, error: String((e && e.message) || e) }, 500, cors);
    }
  },
};
