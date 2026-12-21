import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/database.js';
import { requireAuth } from '../utils/auth.js';
import { loadUserCart } from './cart.js';

const router = Router();
router.use(requireAuth);

const checkoutSchema = z.object({
  shippingName: z.string().trim().min(2, 'Recipient name is required').max(100),
  shippingEmail: z.string().trim().email('Valid email address is required').max(120),
  shippingAddress: z.string().trim().min(5, 'Street address is required').max(180),
  shippingCity: z.string().trim().min(2, 'City is required').max(80),
  shippingPostal: z.string().trim().min(2, 'Postal code is required').max(30),
  shippingCountry: z.string().trim().min(2, 'Country is required').max(80),
});

function generateOrderNumber() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `KNX-${year}-${suffix}`;
}

router.get('/', async (req, res, next) => {
  try {
    const db = await getDb();
    const orders = await db.query(
      `SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC`,
      [req.user.id]
    );

    const results = [];
    for (const order of orders) {
      const items = await db.query(
        'SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC',
        [order.id]
      );
      results.push({
        id: Number(order.id),
        orderNumber: order.order_number,
        status: order.status,
        subtotalCents: Number(order.subtotal_cents),
        shippingCents: Number(order.shipping_cents),
        taxCents: Number(order.tax_cents),
        totalCents: Number(order.total_cents),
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
          productId: Number(item.product_id),
          productName: item.product_name,
          productSku: item.product_sku,
          productImage: item.product_image,
          unitPriceCents: Number(item.unit_price_cents),
          quantity: Number(item.quantity),
        })),
      });
    }

    return res.json({ orders: results });
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please complete all shipping fields.',
      });
    }

    const db = await getDb();
    const cart = await loadUserCart(db, req.user.id);
    if (cart.items.length === 0) {
      return res.status(400).json({ error: 'Your cart is empty.' });
    }

    for (const item of cart.items) {
      if (item.quantity > item.stockCount) {
        return res.status(400).json({
          error: `Only ${item.stockCount} units of ${item.name} remain in stock.`,
        });
      }
    }

    const orderNumber = generateOrderNumber();
    const s = parsed.data;

    const createdOrder = await db.queryOne(
      `INSERT INTO orders (
         order_number, user_id, status,
         subtotal_cents, shipping_cents, tax_cents, total_cents,
         shipping_name, shipping_email, shipping_address,
         shipping_city, shipping_postal, shipping_country
       )
       VALUES (?, ?, 'Confirmed', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       RETURNING *`,
      [
        orderNumber,
        req.user.id,
        cart.summary.subtotalCents,
        cart.summary.shippingCents,
        cart.summary.taxCents,
        cart.summary.totalCents,
        s.shippingName,
        s.shippingEmail,
        s.shippingAddress,
        s.shippingCity,
        s.shippingPostal,
        s.shippingCountry,
      ]
    );

    const orderId = Number(createdOrder.id);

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
        orderNumber: createdOrder.order_number,
        status: createdOrder.status,
        subtotalCents: Number(createdOrder.subtotal_cents),
        shippingCents: Number(createdOrder.shipping_cents),
        taxCents: Number(createdOrder.tax_cents),
        totalCents: Number(createdOrder.total_cents),
        shipping: {
          name: createdOrder.shipping_name,
          email: createdOrder.shipping_email,
          address: createdOrder.shipping_address,
          city: createdOrder.shipping_city,
          postal: createdOrder.shipping_postal,
          country: createdOrder.shipping_country,
        },
        createdAt: createdOrder.created_at,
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
