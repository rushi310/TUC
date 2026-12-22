import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'e-commerce-application',
  title: 'E-commerce Application',
  level: 'advanced',
  minutes: 1800,
  summary: 'Build a production-style e-commerce application: catalogue with search and filters, cart, exact money arithmetic with GST and coupons, stock-safe checkout, idempotent order creation, payment gateway integration through webhooks, order lifecycle, admin screens, tests and deployment.',

  definition: [
    'An e-commerce application lets customers browse products, keep a cart, check out and track orders, while admins manage catalogue, stock and fulfilment; the hard parts are not the screens but correctness under concurrency, money handling and payment integration.',
  ],
  why: [
    'E-commerce is the most common advanced portfolio project and the domain behind many product-company interviews; it forces you to solve overselling, double charging, price tampering and partial failure, which are real production problems.',
  ],
  internals: [
    'Requirements: product listing with full-text search, category and price filters, sort and pagination; product detail; cart for guests and signed-in users (merge on login); checkout with address, coupon and GST; payment; order history; admin catalogue, stock and order status management.',
    'Architecture: Angular front end, a REST API (Spring Boot or Express), a relational database for orders, payments and stock (transactions matter), a search index or database full-text search for the catalogue, object storage plus CDN for images, and a payment gateway such as Razorpay or Stripe.',
    'Database schema: products (sku unique, price_paise, gst_rate, stock with CHECK stock >= 0), carts and cart_items, orders (status, totals snapshot), order_items (price and tax copied at purchase time), payments (gateway ids, status), idempotency_keys (key unique, request hash, response), coupons.',
    'Checkout flow: re-price the cart on the server from database prices (never trust client totals), reserve stock with a conditional UPDATE inside a transaction, create the order as PENDING_PAYMENT with an idempotency key, create a gateway order, and mark the order PAID only from a verified webhook.',
    'Order lifecycle: PENDING_PAYMENT, PAID, PACKED, SHIPPED, DELIVERED, with CANCELLED and REFUNDED branches; transitions are validated in one service method, and unpaid orders older than a timeout release their reserved stock through a scheduled job.',
    'Testing and deployment: unit tests for pricing, integration tests for checkout races (two buyers, one item), webhook signature tests, end-to-end tests for browse-to-order; deploy API and database separately, serve the Angular build from a CDN, and keep gateway secrets in the environment.',
  ],
  syntax: [
    {
      title: 'Checkout sequence',
      level: 'advanced',
      language: 'text',
      code: `Browser            API                         Database                     Payment gateway
  | POST /orders     |                              |                              |
  | Idempotency-Key  | re-price cart from DB        |                              |
  |----------------->| BEGIN                        |                              |
  |                  | UPDATE stock WHERE stock>=q  |                              |
  |                  | INSERT order PENDING_PAYMENT |                              |
  |                  | COMMIT                       |                              |
  |                  | create gateway order ------------------------------------>|
  |<-- 201 order + gateway order id                 |                              |
  | pay in gateway checkout widget ------------------------------------------------>|
  |                  |<--------------------------- webhook payment.captured (signed)|
  |                  | verify signature, mark PAID (idempotent)                     |`,
    },
  ],
  examples: [
    {
      title: 'Cart pricing with GST and a coupon in integer paise',
      level: 'beginner',
      language: 'javascript',
      filename: 'cart.js',
      code: `// Node 24, no dependencies: cart pricing in integer paise with GST and a coupon
const catalogue = {
  'SKU-TSHIRT': { name: 'T-shirt', pricePaise: 49900, gstRate: 5 },
  'SKU-SHOES': { name: 'Running shoes', pricePaise: 349900, gstRate: 18 },
  'SKU-BOOK': { name: 'JS handbook', pricePaise: 59900, gstRate: 0 },
};
const coupons = { SAVE10: { percent: 10, minSubtotalPaise: 100000, maxDiscountPaise: 30000 } };

function priceCart(lines, couponCode) {
  const items = lines.map(({ sku, qty }) => {
    const p = catalogue[sku];
    if (!p) throw new Error(\`unknown sku \${sku}\`);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) throw new Error(\`bad qty for \${sku}\`);
    return { ...p, sku, qty, linePaise: p.pricePaise * qty };
  });
  const subtotal = items.reduce((s, i) => s + i.linePaise, 0);
  let discount = 0;
  const c = couponCode ? coupons[couponCode] : undefined;
  if (couponCode && !c) throw new Error('invalid coupon');
  if (c && subtotal >= c.minSubtotalPaise) discount = Math.min(Math.round((subtotal * c.percent) / 100), c.maxDiscountPaise);
  // Spread the discount across lines in proportion, then compute GST per line on the discounted value.
  let gst = 0;
  let allocated = 0;
  items.forEach((i, idx) => {
    const share = idx === items.length - 1 ? discount - allocated : Math.round((discount * i.linePaise) / subtotal);
    allocated += share;
    gst += Math.round(((i.linePaise - share) * i.gstRate) / 100);
  });
  return { subtotal, discount, gst, total: subtotal - discount + gst };
}

const rs = (p) => (p / 100).toFixed(2);
const show = (label, r) => console.log(\`\${label}: subtotal \${rs(r.subtotal)} discount \${rs(r.discount)} gst \${rs(r.gst)} total \${rs(r.total)}\`);
show('small cart', priceCart([{ sku: 'SKU-TSHIRT', qty: 1 }], 'SAVE10'));
show('big cart', priceCart([{ sku: 'SKU-TSHIRT', qty: 2 }, { sku: 'SKU-SHOES', qty: 1 }, { sku: 'SKU-BOOK', qty: 1 }], 'SAVE10'));
for (const bad of [[{ sku: 'SKU-X', qty: 1 }], [{ sku: 'SKU-BOOK', qty: 0 }]]) {
  try { priceCart(bad); } catch (e) { console.log('rejected:', e.message); }
}`,
      output: `small cart: subtotal 499.00 discount 0.00 gst 24.95 total 523.95
big cart: subtotal 5096.00 discount 300.00 gst 639.70 total 5435.70
rejected: unknown sku SKU-X
rejected: bad qty for SKU-BOOK`,
      runnable: true,
      steps: [
        'Save as cart.js and run node cart.js (Node 18 or later; written for Node 24).',
        'All amounts are integer paise, the coupon has a minimum order value and a cap, and the discount is spread across lines in proportion so GST is charged on the discounted value of each line.',
        'The last line absorbs the rounding remainder, so the line discounts always add up exactly to the coupon discount; the GST rates here are examples, real rates depend on the product category.',
      ],
    },
    {
      title: 'Stock-safe order placement in one transaction',
      level: 'intermediate',
      language: 'sql',
      filename: 'place-order.sql',
      code: `-- SQLite 3.35+ (RETURNING) or adapt for MySQL 8 / PostgreSQL. Stock can never go negative.
CREATE TABLE products (sku TEXT PRIMARY KEY, name TEXT NOT NULL, price_paise INTEGER NOT NULL, stock INTEGER NOT NULL CHECK (stock >= 0));
CREATE TABLE orders (id INTEGER PRIMARY KEY, status TEXT NOT NULL, total_paise INTEGER NOT NULL);
CREATE TABLE order_items (order_id INTEGER NOT NULL REFERENCES orders(id), sku TEXT NOT NULL, qty INTEGER NOT NULL, unit_price_paise INTEGER NOT NULL);
INSERT INTO products VALUES ('SKU-SHOES', 'Running shoes', 349900, 1), ('SKU-BOOK', 'JS handbook', 59900, 10);

-- Buyer A: the conditional UPDATE succeeds only while stock is sufficient
BEGIN;
UPDATE products SET stock = stock - 1 WHERE sku = 'SKU-SHOES' AND stock >= 1;
SELECT 'buyer A rows updated' AS step, changes() AS n;
INSERT INTO orders VALUES (1, 'PENDING_PAYMENT', 349900);
INSERT INTO order_items SELECT 1, sku, 1, price_paise FROM products WHERE sku = 'SKU-SHOES';
COMMIT;

-- Buyer B tries the same last pair: zero rows updated, so the application rolls back and answers 409
BEGIN;
UPDATE products SET stock = stock - 1 WHERE sku = 'SKU-SHOES' AND stock >= 1;
SELECT 'buyer B rows updated' AS step, changes() AS n;
ROLLBACK;

SELECT p.sku, p.stock, (SELECT COUNT(*) FROM order_items i WHERE i.sku = p.sku) AS orders_with_item FROM products p ORDER BY p.sku;`,
      output: `step                  n
--------------------  -
buyer A rows updated  1

step                  n
--------------------  -
buyer B rows updated  0

sku        stock  orders_with_item
---------  -----  ----------------
SKU-BOOK   10     0
SKU-SHOES  0      1`,
      steps: [
        'Run with sqlite3; in application code, check the affected-row count after the UPDATE and roll back when it is 0.',
        'The WHERE stock >= 1 condition and the update happen atomically in one statement, so two buyers cannot both take the last item, unlike a separate SELECT followed by an UPDATE.',
        'order_items copies the unit price at purchase time, so a later price change never rewrites past invoices.',
      ],
    },
    {
      title: 'Idempotent checkout endpoint',
      level: 'advanced',
      language: 'javascript',
      filename: 'checkout.js',
      code: `// Node 24 + Express 5: idempotent checkout so a double-click or retry never creates two orders
const express = require('express');
const crypto = require('node:crypto');

const stock = { 'SKU-SHOES': 1 };
const orders = [];
const idempotency = new Map(); // key -> { fingerprint, status, body }; use a DB table with a unique key and a TTL in production

const app = express();
app.use(express.json());
app.post('/api/v1/orders', (req, res) => {
  const key = req.get('idempotency-key');
  if (!key) return res.status(400).json({ error: 'Idempotency-Key header required' });
  const fingerprint = crypto.createHash('sha256').update(JSON.stringify(req.body)).digest('hex');
  const seen = idempotency.get(key);
  if (seen) {
    if (seen.fingerprint !== fingerprint) return res.status(422).json({ error: 'key reused with a different body' });
    return res.status(seen.status).set('idempotent-replay', 'true').json(seen.body);
  }
  const { sku, qty } = req.body;
  let status, body;
  if ((stock[sku] ?? 0) < qty) {
    status = 409; body = { error: 'OUT_OF_STOCK' };
  } else {
    stock[sku] -= qty; // in SQL: UPDATE products SET stock = stock - ? WHERE sku = ? AND stock >= ?
    const order = { id: \`ORD-\${orders.length + 1}\`, sku, qty };
    orders.push(order);
    status = 201; body = order;
  }
  idempotency.set(key, { fingerprint, status, body });
  res.status(status).json(body);
});

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/api/v1/orders\`;
  const post = async (label, key, body) => {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'idempotency-key': key }, body: JSON.stringify(body) });
    console.log(\`\${label.padEnd(22)} \${r.status} replay=\${r.headers.get('idempotent-replay') ?? 'false'} \${await r.text()}\`);
  };
  await post('first click', 'k-1', { sku: 'SKU-SHOES', qty: 1 });
  await post('double click', 'k-1', { sku: 'SKU-SHOES', qty: 1 });
  await post('same key, new body', 'k-1', { sku: 'SKU-SHOES', qty: 2 });
  await post('second customer', 'k-2', { sku: 'SKU-SHOES', qty: 1 });
  console.log('orders created:', orders.length, 'stock left:', stock['SKU-SHOES']);
  server.close();
});`,
      output: `first click            201 replay=false {"id":"ORD-1","sku":"SKU-SHOES","qty":1}
double click           201 replay=true {"id":"ORD-1","sku":"SKU-SHOES","qty":1}
same key, new body     422 replay=false {"error":"key reused with a different body"}
second customer        409 replay=false {"error":"OUT_OF_STOCK"}
orders created: 1 stock left: 0`,
      runnable: true,
      steps: [
        'Run from a folder where express 5 is installed: npm install express, then node checkout.js (Node 24).',
        'The client generates one Idempotency-Key per checkout attempt; a double click or network retry with the same key gets the stored response instead of a second order.',
        'Reusing a key with a different body is rejected with 422, and the out-of-stock case returns 409, so the last pair of shoes is sold exactly once.',
      ],
    },
  ],
  lineByLine: [
    { code: 'UPDATE products SET stock = stock - ? WHERE sku = ? AND stock >= ?', note: 'atomically reserves stock only when enough is left' },
    { code: 'Idempotency-Key: 3f1c...e9', note: 'one key per checkout attempt, stored with the response so retries replay it' },
    { code: 'crypto.timingSafeEqual(expectedSignature, receivedSignature)', note: 'verifies a payment webhook signature without timing leaks' },
  ],
  realWorld: [
    'In the TUC syllabus this is an advanced project after a full learning path; it extends the product management and authentication projects with transactions, payments and concurrency, and it is the project interviewers most often dig into.',
  ],
  mistakes: [
    { mistake: 'Trusting the total sent by the browser when creating the order', fix: 'Recompute every price, discount and tax on the server from database values.' },
    { mistake: 'Marking an order PAID when the browser redirects back from the payment page', fix: 'Mark it PAID only after a signature-verified webhook or a server-side payment status check.' },
    { mistake: 'Reading stock with SELECT and then updating it in a separate statement, which oversells under load', fix: 'Use one conditional UPDATE (or SELECT ... FOR UPDATE) inside the order transaction.' },
  ],
  bestPractices: [
    'Re-price on the server and snapshot prices into order items.',
    'Reserve stock with a conditional update inside a transaction.',
    'Make order creation idempotent and trust only verified webhooks for payment status.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the main modules of an e-commerce application?', answer: 'Catalogue and search, cart, checkout and pricing, payments, orders and fulfilment, user accounts, and an admin area for products, stock, coupons and order status.' },
    { level: 'beginner', question: 'Why copy the unit price into order_items instead of joining to products?', answer: 'Prices change over time; an order is a legal record of what the customer paid, so it must keep the price, tax and discount that applied at the moment of purchase.' },
    { level: 'intermediate', question: 'How do you prevent two customers from buying the last unit of a product?', answer: 'Decrement stock with a single conditional UPDATE that requires enough stock, inside the order transaction, and treat zero affected rows as out of stock.' },
    { level: 'intermediate', question: 'What is an idempotency key and why does checkout need one?', answer: 'A client-generated unique key sent with the order request; the server stores the result under that key so retries and double clicks return the same order instead of creating duplicates.' },
    { level: 'advanced', question: 'Why must payment confirmation come from a webhook rather than the browser redirect?', answer: 'The redirect can be forged, blocked or never arrive; a signed webhook sent server to server by the gateway is verifiable and is delivered even when the customer closes the tab.' },
    { level: 'scenario', question: 'Customers report being charged but their orders show PENDING_PAYMENT. How do you investigate?', answer: 'Check webhook delivery logs in the gateway dashboard, signature verification failures and handler errors in the API logs, then reconcile with the gateway\'s payment status API and fix the handler idempotently.' },
    { level: 'production', question: 'How would you prepare the e-commerce API for a festival sale traffic spike?', answer: 'Cache catalogue reads at a CDN, load-test checkout, add database indexes and connection pool limits, rate-limit abusive clients, queue non-critical work such as emails, and monitor error rates and latency.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Pricing engine', task: 'Implement server-side pricing with GST per line, percentage and flat coupons, minimum order values and caps, all in integer paise.', expected: 'Unit tests that cover rounding, capped coupons and an invalid coupon code.' },
    { level: 'intermediate', title: 'Race-safe checkout', task: 'Build POST /api/v1/orders with server re-pricing, conditional stock decrement and an Idempotency-Key header.', expected: 'An integration test where two parallel buyers compete for one unit and exactly one order is created.' },
    { level: 'advanced', title: 'Webhook integration', task: 'Integrate a payment gateway in test mode, verify webhook signatures and make the PAID transition idempotent.', expected: 'Replaying the same webhook twice leaves exactly one payment record and one PAID transition.' },
  ],
  quiz: [
    { question: 'Two requests run UPDATE products SET stock = stock - 1 WHERE sku = \'A\' AND stock >= 1 when stock is 1. What happens?', options: ['Both succeed and stock becomes -1', 'One updates one row, the other updates zero rows', 'Both fail', 'The database throws a deadlock every time'], answer: 1, explanation: 'The conditional update is atomic per row, so only one request finds stock >= 1; the other sees zero affected rows and reports out of stock.' },
    { question: 'What should the server do when the same Idempotency-Key arrives with an identical body?', options: ['Create a second order', 'Return the stored response from the first request', 'Return 500', 'Delete the first order'], answer: 1, explanation: 'Replaying the stored response makes retries safe; a different body with the same key should be rejected instead.' },
    { question: 'Which signal should move an order to PAID?', options: ['The success page loading in the browser', 'A query parameter status=paid', 'A signature-verified webhook or server-side status check with the gateway', 'The customer emailing a screenshot'], answer: 2, explanation: 'Only server-to-server confirmation from the gateway is trustworthy; anything from the browser can be forged.' },
  ],
  diagrams: ['fullstack-architecture', 'rest-request-lifecycle', 'jwt-auth'],
};
