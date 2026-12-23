import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { getUserCart } from './cart.js';
import { detectCardBrand, isValidCardNumber } from './payments.js';

const router = Router();
router.use(requireAuth);

const orderSchema = z.object({
  shippingName: z.string().trim().min(2, 'Recipient name is required').max(100),
  shippingEmail: z.string().trim().email('Valid email is required').max(120),
  shippingAddress: z.string().trim().min(5, 'Street address is required').max(180),
  shippingCity: z.string().trim().min(2, 'City is required').max(80),
  shippingPostal: z.string().trim().min(2, 'Postal code is required').max(30),
  shippingCountry: z.string().trim().min(2, 'Country is required').max(80),
  paymentType: z
    .enum(['mastercard', 'visa', 'card', 'paypal', 'cod'])
    .default('card'),
  cardHolder: z.string().trim().max(100).optional(),
  cardNumber: z.string().trim().max(25).optional(),
  cardExpiry: z.string().trim().max(10).optional(),
  cardCvc: z.string().trim().max(6).optional(),
  paypalEmail: z.string().trim().max(120).optional(),
  contactPhone: z.string().trim().max(40).optional(),
});

function makeOrderNumber() {
  const year = new Date().getFullYear();
  const code = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `KNX-${year}-${code}`;
}

function resolvePaymentDetails(data) {
  if (data.paymentType === 'cod') {
    const phone = String(data.contactPhone || '').trim();
    if (phone.length < 6) {
      return {
        ok: false,
        status: 400,
        error: 'Enter a contact phone number for Cash on Delivery.',
      };
    }
    return {
      ok: true,
      status: 200,
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'Pay on Delivery',
      paymentRef: `cod_${crypto.randomBytes(5).toString('hex')}`,
    };
  }

  if (data.paymentType === 'paypal') {
    const email = String(data.paypalEmail || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return {
        ok: false,
        status: 400,
        error: 'Enter a valid PayPal email address.',
      };
    }
    return {
      ok: true,
      status: 200,
      paymentMethod: `PayPal (${email})`,
      paymentStatus: 'Paid',
      paymentRef: `pp_${crypto.randomBytes(6).toString('hex')}`,
    };
  }

  const cardNumber = String(data.cardNumber || '').trim();
  const cardExpiry = String(data.cardExpiry || '').trim();
  const cardCvc = String(data.cardCvc || '').trim();

  if (cardNumber.length < 13) {
    return { ok: false, status: 400, error: 'Enter a valid card number.' };
  }
  if (!/^(0[1-9]|1[0-2])\s*\/\s*\d{2}$/.test(cardExpiry)) {
    return { ok: false, status: 400, error: 'Use MM/YY format for card expiry.' };
  }
  if (!/^\d{3,4}$/.test(cardCvc)) {
    return { ok: false, status: 400, error: 'Enter a 3 or 4 digit CVC.' };
  }

  const digits = cardNumber.replace(/\D/g, '');
  if (digits === '4000000000000002') {
    return {
      ok: false,
      status: 402,
      error: 'Card declined (test decline card). Use Fill Demo Card.',
    };
  }
  if (!isValidCardNumber(digits)) {
    return {
      ok: false,
      status: 400,
      error: 'Invalid card number. Click Fill Demo Card to use a test card.',
    };
  }

  const detected = detectCardBrand(digits);
  const label =
    data.paymentType === 'mastercard'
      ? 'Mastercard'
      : data.paymentType === 'visa'
      ? 'Visa'
      : detected;

  return {
    ok: true,
    status: 200,
    paymentMethod: `${label} •••• ${digits.slice(-4)}`,
    paymentStatus: 'Paid',
    paymentRef: `pi_test_${crypto.randomBytes(8).toString('hex')}`,
  };
}

router.get('/', async (req, res, next) => {
  try {
    const db = await getDb();
    const orderRows = await db.query(
      'SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC',
      [req.user.id]
    );

    const orders = [];
    for (const order of orderRows) {
      const items = await db.query(
        'SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC',
        [order.id]
      );

      orders.push({
        id: Number(order.id),
        orderNumber: order.order_number,
        status: order.status,
        subtotalCents: Number(order.subtotal_cents),
        shippingCents: Number(order.shipping_cents),
        taxCents: Number(order.tax_cents),
        totalCents: Number(order.total_cents),
        paymentMethod: order.payment_method || 'Card',
        paymentStatus: order.payment_status || 'Paid',
        paymentRef: order.payment_ref || null,
        shipping: {
          name: order.shipping_name,
          email: order.shipping_email,
          address: order.shipping_address,
          city: order.shipping_city,
          postal: order.shipping_postal,
          country: order.shipping_country,
        },
        createdAt: order.created_at,
        items: items.map((item) => ({
          id: Number(item.id),
          productId: item.product_id ? Number(item.product_id) : 0,
          productName: item.product_name,
          productSku: item.product_sku,
          productImage: item.product_image,
          unitPriceCents: Number(item.unit_price_cents),
          quantity: Number(item.quantity),
        })),
      });
    }

    return res.json({ orders });
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const parsed = orderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please complete shipping and payment details.',
      });
    }

    const payment = resolvePaymentDetails(parsed.data);
    if (!payment.ok) {
      return res.status(payment.status).json({ error: payment.error });
    }

    const db = await getDb();
    const cart = await getUserCart(db, req.user.id);
    if (cart.items.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty.' });
    }

    for (const item of cart.items) {
      if (item.quantity > item.stockCount) {
        return res.status(400).json({
          error: `Only ${item.stockCount} left in stock for ${item.name}.`,
        });
      }
    }

    const s = parsed.data;
    const order = await db.queryOne(
      `INSERT INTO orders (
         order_number, user_id, status,
         subtotal_cents, shipping_cents, tax_cents, total_cents,
         payment_method, payment_status, payment_ref,
         shipping_name, shipping_email, shipping_address,
         shipping_city, shipping_postal, shipping_country
       )
       VALUES (?, ?, 'Confirmed', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       RETURNING *`,
      [
        makeOrderNumber(),
        req.user.id,
        cart.summary.subtotalCents,
        cart.summary.shippingCents,
        cart.summary.taxCents,
        cart.summary.totalCents,
        payment.paymentMethod,
        payment.paymentStatus,
        payment.paymentRef,
        s.shippingName,
        s.shippingEmail,
        s.shippingAddress,
        s.shippingCity,
        s.shippingPostal,
        s.shippingCountry,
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
