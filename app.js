"use strict";

/* ---------- Settings ---------- */
var STORAGE_KEY = "cart";
var DELIVERY_FEE = 40;          // charged when the subtotal is below FREE_DELIVERY_FROM
var FREE_DELIVERY_FROM = 500;
var MAX_QTY = 20;

/* ---------- Data: everything on the page is rendered from this array ---------- */
var products = [
  { id: 1,  name: "Ruled Notebook",     price: 120,  category: "Stationery", image: "Notebook" },
  { id: 2,  name: "Gel Pen Pack",       price: 85,   category: "Stationery", image: "Pen pack" },
  { id: 3,  name: "Sticky Notes Set",   price: 60,   category: "Stationery", image: "Sticky notes" },
  { id: 4,  name: "LED Desk Lamp",      price: 650,  category: "Desk",       image: "Desk lamp" },
  { id: 5,  name: "Laptop Stand",       price: 899,  category: "Desk",       image: "Laptop stand" },
  { id: 6,  name: "Wireless Mouse",     price: 549,  category: "Tech",       image: "Mouse" },
  { id: 7,  name: "USB-C Hub",          price: 1299, category: "Tech",       image: "USB-C hub" },
  { id: 8,  name: "Bluetooth Speaker",  price: 1799, category: "Tech",       image: "Speaker" },
  { id: 9,  name: "Steel Water Bottle", price: 349,  category: "Lifestyle",  image: "Bottle" },
  { id: 10, name: "Canvas Backpack",    price: 1499, category: "Lifestyle",  image: "Backpack" }
];

/* ---------- State ---------- */
var cart = loadCart();        // { productId: quantity }, for example { "1": 2, "4": 1 }
var activeCategory = "All";

/* ---------- Page elements ---------- */
var filtersEl = document.getElementById("filters");
var productsEl = document.getElementById("products");
var cartCountEl = document.getElementById("cart-count");
var cartEmptyEl = document.getElementById("cart-empty");
var cartContentEl = document.getElementById("cart-content");
var cartBodyEl = document.getElementById("cart-body");
var liveEl = document.getElementById("live");
var checkoutDialog = document.getElementById("checkout");

/* ---------- Helpers ---------- */
function money(amount) {
  return amount.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
}

function findProduct(id) {
  return products.find(function (p) { return p.id === Number(id); });   // find by id, not array position
}

function el(tag, className, text) {
  var node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function announce(message) {
  liveEl.textContent = "";
  liveEl.textContent = message;
}

/* ---------- localStorage ---------- */
function loadCart() {
  try {
    var saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
    var clean = {};
    Object.keys(saved).forEach(function (id) {
      var product = findProduct(id);
      var qty = Number(saved[id]);
      if (product && Number.isInteger(qty) && qty > 0) clean[product.id] = Math.min(qty, MAX_QTY);
    });
    return clean;
  } catch (err) {
    return {};      // corrupted data never breaks the page
  }
}

function saveCart() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch (err) { /* storage unavailable: the cart still works until the page closes */ }
}

/* ---------- Cart logic ---------- */
function addToCart(id) {
  var product = findProduct(id);
  if (!product) return;
  if ((cart[product.id] || 0) >= MAX_QTY) {
    announce("You can add at most " + MAX_QTY + " of " + product.name + ".");
    return;
  }
  cart[product.id] = (cart[product.id] || 0) + 1;
  announce("Added " + product.name + " to your cart.");
  update();
}

function changeQuantity(id, delta) {
  var product = findProduct(id);
  if (!product || !cart[product.id]) return;
  var qty = cart[product.id] + delta;
  if (qty <= 0) delete cart[product.id];
  else cart[product.id] = Math.min(qty, MAX_QTY);
  update();
}

function removeItem(id) {
  var product = findProduct(id);
  if (!product) return;
  delete cart[product.id];
  announce("Removed " + product.name + " from your cart.");
  update();
}

function clearCart() {
  cart = {};
  announce("Cart cleared.");
  update();
}

function totals() {
  var ids = Object.keys(cart);
  var subtotal = ids.reduce(function (sum, id) {
    return sum + findProduct(id).price * cart[id];
  }, 0);
  var count = ids.reduce(function (sum, id) { return sum + cart[id]; }, 0);
  var delivery = subtotal > 0 && subtotal < FREE_DELIVERY_FROM ? DELIVERY_FEE : 0;
  return { count: count, subtotal: subtotal, delivery: delivery, total: subtotal + delivery };
}

function update() {
  saveCart();
  renderCart();
}

/* ---------- Render the catalogue ---------- */
function categories() {
  var names = ["All"];
  products.forEach(function (p) { if (names.indexOf(p.category) === -1) names.push(p.category); });
  return names;
}

function renderFilters() {
  filtersEl.textContent = "";
  categories().forEach(function (name) {
    var btn = el("button", "filter", name);
    btn.type = "button";
    btn.dataset.category = name;
    btn.setAttribute("aria-pressed", String(name === activeCategory));
    filtersEl.appendChild(btn);
  });
}

function renderProducts() {
  productsEl.textContent = "";
  products
    .filter(function (p) { return activeCategory === "All" || p.category === activeCategory; })
    .forEach(function (p) {
      var li = el("li", "product");
      var thumb = el("div", "thumb thumb-" + p.category.toLowerCase(), p.image);
      thumb.setAttribute("aria-hidden", "true");
      var btn = el("button", "btn add-btn", "Add to cart");
      btn.type = "button";
      btn.dataset.action = "add";
      btn.dataset.id = p.id;
      btn.setAttribute("aria-label", "Add " + p.name + " to cart");
      li.append(thumb, el("h3", "product-name", p.name), el("p", "product-cat", p.category),
                el("p", "product-price", money(p.price)), btn);
      productsEl.appendChild(li);
    });
}

/* ---------- Render the cart ---------- */
function qtyButton(label, action, id, ariaLabel, disabled) {
  var btn = el("button", "qty-btn", label);
  btn.type = "button";
  btn.dataset.action = action;
  btn.dataset.id = id;
  btn.setAttribute("aria-label", ariaLabel);
  btn.disabled = !!disabled;
  return btn;
}

function buildCartRow(product) {
  var qty = cart[product.id];
  var tr = el("tr");

  var tdItem = el("td", "c-item");
  tdItem.append(el("span", "item-name", product.name), el("span", "item-unit", money(product.price) + " each"));

  var tdQty = el("td", "c-qty");
  var group = el("div", "qty");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Quantity of " + product.name);
  group.append(
    qtyButton("\u2212", "decrease", product.id, "Decrease quantity of " + product.name),
    el("span", "qty-num", String(qty)),
    qtyButton("+", "increase", product.id, "Increase quantity of " + product.name, qty >= MAX_QTY)
  );
  tdQty.appendChild(group);

  var tdTotal = el("td", "c-total num line-total", money(product.price * qty));

  var tdRemove = el("td", "c-remove");
  var remove = el("button", "remove-btn", "Remove");
  remove.type = "button";
  remove.dataset.action = "remove";
  remove.dataset.id = product.id;
  remove.setAttribute("aria-label", "Remove " + product.name + " from cart");
  tdRemove.appendChild(remove);

  tr.append(tdItem, tdQty, tdTotal, tdRemove);
  return tr;
}

function renderCart() {
  var t = totals();
  cartCountEl.textContent = t.count;

  if (t.count === 0) {
    cartEmptyEl.hidden = false;
    cartContentEl.hidden = true;
    cartBodyEl.textContent = "";
    return;
  }

  cartEmptyEl.hidden = true;
  cartContentEl.hidden = false;
  cartBodyEl.textContent = "";
  products.filter(function (p) { return cart[p.id]; }).forEach(function (p) {
    cartBodyEl.appendChild(buildCartRow(p));
  });

  document.getElementById("subtotal").textContent = money(t.subtotal);
  document.getElementById("delivery").textContent = t.delivery === 0 ? "Free" : money(t.delivery);
  document.getElementById("total").textContent = money(t.total);

  document.getElementById("delivery-hint").textContent = t.delivery === 0
    ? "You get free delivery on this order."
    : "Add " + money(FREE_DELIVERY_FROM - t.subtotal) + " more for free delivery.";
}

/* ---------- Checkout preview (demo only, no payment) ---------- */
function openCheckout() {
  var t = totals();
  if (t.count === 0) return;

  var list = document.getElementById("order-list");
  list.textContent = "";
  products.filter(function (p) { return cart[p.id]; }).forEach(function (p) {
    var li = el("li");
    li.append(el("span", "", p.name + " \u00D7 " + cart[p.id]), el("strong", "", money(p.price * cart[p.id])));
    list.appendChild(li);
  });
  document.getElementById("order-subtotal").textContent = money(t.subtotal);
  document.getElementById("order-delivery").textContent = t.delivery === 0 ? "Free" : money(t.delivery);
  document.getElementById("order-total").textContent = money(t.total);

  document.getElementById("checkout-review").hidden = false;
  document.getElementById("checkout-done").hidden = true;

  if (typeof checkoutDialog.showModal === "function") checkoutDialog.showModal();
  else checkoutDialog.setAttribute("open", "");
}

function closeCheckout() {
  if (typeof checkoutDialog.close === "function") checkoutDialog.close();
  else checkoutDialog.removeAttribute("open");
}

/* ---------- Events (delegation: one listener per area) ---------- */
productsEl.addEventListener("click", function (e) {
  var btn = e.target.closest("button[data-action='add']");
  if (btn) addToCart(btn.dataset.id);
});

filtersEl.addEventListener("click", function (e) {
  var btn = e.target.closest("button[data-category]");
  if (!btn) return;
  activeCategory = btn.dataset.category;
  renderFilters();
  renderProducts();
  var next = filtersEl.querySelector("[data-category='" + activeCategory + "']");
  if (next) next.focus();
});

cartBodyEl.addEventListener("click", function (e) {
  var btn = e.target.closest("button[data-action]");
  if (!btn) return;
  var id = btn.dataset.id;
  var action = btn.dataset.action;
  if (action === "increase") changeQuantity(id, 1);
  if (action === "decrease") changeQuantity(id, -1);
  if (action === "remove") removeItem(id);
});

document.getElementById("clear-cart").addEventListener("click", clearCart);
document.getElementById("checkout-btn").addEventListener("click", openCheckout);
document.getElementById("back-btn").addEventListener("click", closeCheckout);
document.getElementById("done-btn").addEventListener("click", closeCheckout);

document.getElementById("confirm-btn").addEventListener("click", function () {
  cart = {};                       // the demo order empties the cart; nothing is sent anywhere
  update();
  document.getElementById("checkout-review").hidden = true;
  document.getElementById("checkout-done").hidden = false;
});

// clicking the dark area outside the box closes the dialog
checkoutDialog.addEventListener("click", function (e) {
  if (e.target === checkoutDialog) closeCheckout();
});

/* ---------- Start ---------- */
renderFilters();
renderProducts();
renderCart();
