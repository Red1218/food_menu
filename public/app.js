const $ = (id) => document.getElementById(id);
const rupees = (n) => '₹' + n;

let menu = [];          // items from the database
const cart = new Map(); // menu id -> quantity

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

/* ---------- Menu ---------- */
async function loadMenu() {
  try {
    const res = await fetch('/api/menu');
    menu = await res.json();
    renderMenu();
  } catch {
    $('menu').innerHTML = '<p class="error">Could not load the menu. Is server.py running?</p>';
  }
}

function renderMenu() {
  const main = $('menu'), nav = $('nav');
  main.innerHTML = '';
  nav.innerHTML = '';
  const categories = [...new Set(menu.map((m) => m.category))];

  categories.forEach((cat, i) => {
    const link = el('a', cat); link.href = '#cat-' + i; nav.append(link);

    const section = el('section'); section.id = 'cat-' + i;
    section.append(el('h2', cat));
    const grid = el('div', undefined, 'items');

    menu.filter((m) => m.category === cat).forEach((m) => {
      const card = el('div', undefined, 'item');
      const head = el('div', undefined, 'item-head');
      head.append(el('h3', m.name), el('span', rupees(m.price), 'price'));
      const add = el('button', 'Add to cart', 'add');
      add.onclick = () => { changeQty(m.id, 1); add.textContent = 'Added ✓'; setTimeout(() => (add.textContent = 'Add to cart'), 800); };
      card.append(head, el('p', m.description || ''), add);
      grid.append(card);
    });

    section.append(grid);
    main.append(section);
  });
}

/* ---------- Cart ---------- */
function changeQty(id, delta) {
  const q = (cart.get(id) || 0) + delta;
  q > 0 ? cart.set(id, q) : cart.delete(id);
  renderCart();
}

function cartTotal() {
  let total = 0;
  cart.forEach((q, id) => { total += q * menu.find((m) => m.id === id).price; });
  return total;
}

function renderCart() {
  const box = $('cart-items');
  box.innerHTML = '';
  let count = 0;

  if (!cart.size) box.append(el('p', 'Your cart is empty.', 'muted'));
  cart.forEach((q, id) => {
    const m = menu.find((x) => x.id === id);
    count += q;
    const row = el('div', undefined, 'cart-row');
    const info = el('div');
    info.append(el('b', m.name), el('div', `${rupees(m.price)} × ${q} = ${rupees(m.price * q)}`, 'muted'));
    const qty = el('div', undefined, 'qty');
    const minus = el('button', '−'); minus.onclick = () => changeQty(id, -1); minus.ariaLabel = 'Remove one ' + m.name;
    const plus = el('button', '+'); plus.onclick = () => changeQty(id, 1); plus.ariaLabel = 'Add one ' + m.name;
    qty.append(minus, el('span', q), plus);
    row.append(info, qty);
    box.append(row);
  });

  const total = cartTotal();
  $('cart-count').textContent = count;
  $('cart-total').textContent = rupees(total);
  $('pay-btn').textContent = 'Pay ' + rupees(total);
  $('checkout-btn').disabled = !cart.size;
}

/* ---------- Panels ---------- */
function open(id) { $(id).classList.add('open'); $('overlay').classList.add('open'); }
function close(id) {
  $(id).classList.remove('open');
  if (!document.querySelector('.drawer.open, .modal.open')) $('overlay').classList.remove('open');
}
document.addEventListener('click', (e) => { if (e.target.dataset.close) close(e.target.dataset.close); });
$('overlay').onclick = () => ['cart', 'checkout', 'success'].forEach(close);
$('cart-btn').onclick = () => open('cart');
$('checkout-btn').onclick = () => { close('cart'); $('checkout-error').textContent = ''; open('checkout'); };

/* ---------- Checkout & payment ---------- */
function showPayFields() {
  const method = new FormData($('checkout-form')).get('payment_method');
  document.querySelectorAll('.pay-fields').forEach((d) => (d.style.display = d.id === 'pay-' + method ? 'block' : 'none'));
}
document.querySelectorAll('input[name=payment_method]').forEach((r) => (r.onchange = showPayFields));
showPayFields();

// Format checks only: this is a demo, card details never leave the browser.
function checkPaymentFields(method) {
  if (method === 'UPI' && !/^[\w.-]+@[\w]+$/.test($('upi').value.trim())) return 'Enter a valid UPI ID (e.g. name@bank).';
  if (method === 'Card') {
    if (!/^\d{16}$/.test($('card-no').value.replace(/\s/g, ''))) return 'Card number must be 16 digits.';
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test($('card-exp').value)) return 'Expiry must be MM/YY.';
    if (!/^\d{3}$/.test($('card-cvv').value)) return 'CVV must be 3 digits.';
  }
  return '';
}

$('checkout-form').onsubmit = async (e) => {
  e.preventDefault();
  const form = new FormData(e.target);
  const method = form.get('payment_method');
  const err = checkPaymentFields(method);
  if (err) { $('checkout-error').textContent = err; return; }

  const btn = $('pay-btn');
  btn.disabled = true;
  btn.textContent = method === 'Cash' ? 'Placing order…' : 'Processing payment…';
  $('checkout-error').textContent = '';

  try {
    await new Promise((r) => setTimeout(r, 1000)); // pretend to talk to a payment gateway
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.get('name'),
        phone: form.get('phone'),
        address: form.get('address'),
        payment_method: method,
        items: [...cart].map(([id, qty]) => ({ id, qty })),
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    $('success-text').textContent = method === 'Cash'
      ? `Order #${data.order_id} confirmed. Please pay ${rupees(data.total)} on delivery.`
      : `Payment of ${rupees(data.total)} successful. Your order number is #${data.order_id}.`;
    cart.clear();
    renderCart();
    e.target.reset();
    showPayFields();
    close('checkout');
    open('success');
  } catch (ex) {
    $('checkout-error').textContent = ex.message || 'Something went wrong. Try again.';
  } finally {
    btn.disabled = false;
    renderCart();
  }
};

loadMenu().then(renderCart);
