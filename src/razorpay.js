'use strict';
// Minimal Razorpay client (Orders, Refunds, signature checks) using fetch.
// Keys come from the environment only: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET,
// and optionally RAZORPAY_WEBHOOK_SECRET.

const crypto = require('crypto');

function safeEqualHex(a, b) {
  const x = Buffer.from(String(a || ''), 'utf8');
  const y = Buffer.from(String(b || ''), 'utf8');
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function createRazorpay({ keyId, keySecret, webhookSecret, baseUrl = 'https://api.razorpay.com/v1', fetchImpl = fetch } = {}) {
  if (!keyId || !keySecret) return null;
  const auth = 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');

  async function call(method, path, body) {
    const res = await fetchImpl(baseUrl + path, {
      method,
      headers: { Authorization: auth, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error?.description || `Razorpay error (${res.status})`;
      const err = new Error(msg);
      err.status = 502;
      throw err;
    }
    return data;
  }

  return {
    keyId,
    testMode: keyId.startsWith('rzp_test_'),
    // amount in rupees; Razorpay wants paise.
    createOrder: ({ amount, receipt, notes }) =>
      call('POST', '/orders', { amount: Math.round(amount * 100), currency: 'INR', receipt, notes }),
    fetchPayment: (paymentId) => call('GET', `/payments/${encodeURIComponent(paymentId)}`),
    refund: (paymentId, amount, notes) =>
      call('POST', `/payments/${encodeURIComponent(paymentId)}/refund`, { amount: Math.round(amount * 100), notes }),
    // Checkout success handler signature: HMAC_SHA256(order_id|payment_id, key_secret)
    verifyPaymentSignature({ orderId, paymentId, signature }) {
      const expected = crypto.createHmac('sha256', keySecret).update(`${orderId}|${paymentId}`).digest('hex');
      return safeEqualHex(expected, signature);
    },
    // Webhook signature: HMAC_SHA256(raw body, webhook_secret)
    verifyWebhook(rawBody, signature) {
      if (!webhookSecret) return false;
      const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
      return safeEqualHex(expected, signature);
    },
  };
}

module.exports = { createRazorpay };
