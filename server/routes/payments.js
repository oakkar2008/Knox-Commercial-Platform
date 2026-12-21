import crypto from 'node:crypto';
import { Router } from 'express';
import Stripe from 'stripe';
import { z } from 'zod';
import { getDb } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { getUserCart } from './cart.js';

const router = Router();

function getStripeClient() {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  return new Stripe(key);
}

// Standard Luhn check for card number validation
export function isValidCardNumber(rawNumber) {
  const digits = String(rawNumber).replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let doubleNext = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (doubleNext) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    doubleNext = !doubleNext;
  }
  return sum % 10 === 0;
}

export function detectCardBrand(digits) {
  if (digits.startsWith('4')) return 'Visa';
  if (/^5[1-5]/.test(digits) || /^2[2-7]/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  return 'Card';
}

router.get('/config', (_req, res) => {
  const stripeEnabled = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
  return res.json({
    stripeEnabled,
    mode: stripeEnabled ? 'stripe_checkout' : 'test_card',
  });
});

// Creates a real Stripe Checkout Session when STRIPE_SECRET_KEY is configured
router.post('/create-checkout-session', requireAuth, async (req, res, next) => {
  try {
    const stripe = getStripeClient();
    if (!stripe) {
      return res.status(400).json({
        error: 'STRIPE_SECRET_KEY is not configured. Use the built-in test card form instead.',
      });
    }

    const shippingSchema = z.object({
      shippingName: z.string().trim().min(2),
      shippingEmail: z.string().trim().email(),
      shippingAddress: z.string().trim().min(5),
      shippingCity: z.string().trim().min(2),
      shippingPostal: z.string().trim().min(2),
      shippingCountry: z.string().trim().min(2),
    });

    const parsed = shippingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please complete all shipping fields.' });
    }

    const db = await getDb();
    const cart = await getUserCart(db, req.user.id);
    if (cart.items.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty.' });
    }

    const origin = req.headers.origin || `http://localhost:${process.env.PORT || 4000}`;

    const lineItems = cart.items.map((item) => ({
      price_data: {
        currency: 'usd',
        unit_amount: item.priceCents,
        product_data: {
          name: item.name,
          description: `${item.brandName} · ${item.sku}`,
        },
      },
      quantity: item.quantity,
    }));

    if (cart.summary.shippingCents > 0) {
      lineItems.push({
        price_data: {
          currency: 'usd',
          unit_amount: cart.summary.shippingCents,
          product_data: { name: 'Standard Shipping' },
        },
        quantity: 1,
      });
    }

    if (cart.summary.taxCents > 0) {
      lineItems.push({
        price_data: {
          currency: 'usd',
          unit_amount: cart.summary.taxCents,
          product_data: { name: 'Estimated Tax (8%)' },
        },
        quantity: 1,
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: parsed.data.shippingEmail,
      line_items: lineItems,
      metadata: {
        userId: String(req.user.id),
        shippingName: parsed.data.shippingName,
        shippingEmail: parsed.data.shippingEmail,
        shippingAddress: parsed.data.shippingAddress,
        shippingCity: parsed.data.shippingCity,
        shippingPostal: parsed.data.shippingPostal,
        shippingCountry: parsed.data.shippingCountry,
      },
      success_url: `${origin}/?stripe_session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/?stripe_cancelled=1`,
    });

    return res.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    return next(err);
  }
});

// Confirms a paid Stripe Checkout Session on redirect and writes the order to DB
router.post('/confirm-session', requireAuth, async (req, res, next) => {
  try {
    const stripe = getStripeClient();
    const sessionId = String(req.body?.sessionId || '').trim();
    if (!stripe || !sessionId) {
      return res.status(400).json({ error: 'Invalid Stripe session.' });
    }

    const db = await getDb();
    const existing = await db.queryOne(
      'SELECT * FROM orders WHERE payment_ref = ? AND user_id = ?',
      [sessionId, req.user.id]
    );
    if (existing) {
      const items = await db.query('SELECT * FROM order_items WHERE order_id = ?', [existing.id]);
      return res.json({
        order: {
          id: Number(existing.id),
          orderNumber: existing.order_number,
          status: existing.status,
          subtotalCents: Number(existing.subtotal_cents),
          shippingCents: Number(existing.shipping_cents),
          taxCents: Number(existing.tax_cents),
          totalCents: Number(existing.total_cents),
          paymentMethod: existing.payment_method,
          paymentStatus: existing.payment_status,
          paymentRef: existing.payment_ref,
          shipping: {
            name: existing.shipping_name,
            email: existing.shipping_email,
            address: existing.shipping_address,
            city: existing.shipping_city,
            postal: existing.shipping_postal,
            country: existing.shipping_country,
          },
          createdAt: existing.created_at,
          items: items.map((item) => ({
            productId: item.product_id ? Number(item.product_id) : 0,
            productName: item.product_name,
            productSku: item.product_sku,
            productImage: item.product_image,
            unitPriceCents: Number(item.unit_price_cents),
            quantity: Number(item.quantity),
          })),
        },
      });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== 'paid') {
      return res.status(400).json({ error: 'Stripe payment has not been completed.' });
    }

    const cart = await getUserCart(db, req.user.id);
    if (cart.items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty.' });
    }

    const meta = session.metadata || {};
    const orderNumber = `KNX-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    const order = await db.queryOne(
      `INSERT INTO orders (
         order_number, user_id, status,
         subtotal_cents, shipping_cents, tax_cents, total_cents,
         payment_method, payment_status, payment_ref,
         shipping_name, shipping_email, shipping_address,
         shipping_city, shipping_postal, shipping_country
       )
       VALUES (?, ?, 'Confirmed', ?, ?, ?, ?, 'Stripe Checkout', 'Paid', ?, ?, ?, ?, ?, ?, ?)
       RETURNING *`,
      [
        orderNumber,
        req.user.id,
        cart.summary.subtotalCents,
        cart.summary.shippingCents,
        cart.summary.taxCents,
        cart.summary.totalCents,
        sessionId,
        meta.shippingName || req.user.fullName,
        meta.shippingEmail || req.user.email,
        meta.shippingAddress || 'Verified via Stripe',
        meta.shippingCity || '-',
        meta.shippingPostal || '-',
        meta.shippingCountry || '-',
      ]
    );

    const orderId = Number(order.id);
    for (const item of cart.items) {
      await db.execute(
        `INSERT INTO order_items (
           order_id, product_id, product_name, product_sku,
           product_image, unit_price_cents, quantity
         )
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.productId,
          item.name,
          item.sku,
          item.imageUrl,
          item.priceCents,
          item.quantity,
        ]
      );
      await db.execute(
        'UPDATE products SET stock_count = stock_count - ? WHERE id = ? AND stock_count >= ?',
        [item.quantity, item.productId, item.quantity]
      );
    }

    await db.execute('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);

    return res.status(201).json({
      order: {
        id: orderId,
        orderNumber: order.order_number,
        status: order.status,
        subtotalCents: Number(order.subtotal_cents),
        shippingCents: Number(order.shipping_cents),
        taxCents: Number(order.tax_cents),
        totalCents: Number(order.total_cents),
        paymentMethod: order.payment_method,
        paymentStatus: order.payment_status,
        paymentRef: order.payment_ref,
        shipping: {
          name: order.shipping_name,
          email: order.shipping_email,
          address: order.shipping_address,
          city: order.shipping_city,
          postal: order.shipping_postal,
          country: order.shipping_country,
        },
        createdAt: order.created_at,
        items: cart.items.map((item) => ({
          productId: item.productId,
          productName: item.name,
          productSku: item.sku,
          productImage: item.imageUrl,
          unitPriceCents: item.priceCents,
          quantity: item.quantity,
        })),
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
