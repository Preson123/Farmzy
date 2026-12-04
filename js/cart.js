/* ==========================================================================
   Farmzy — Shopping Cart, Slide-Over Drawer & Authenticated Demo Checkout
   ========================================================================== */

(function (global) {
  'use strict';

  const RS = global.Farmzy;

  function getCart() {
    return RS.readStorage(RS.STORAGE_KEYS.CART, []);
  }

  function saveCart(cart) {
    RS.writeStorage(RS.STORAGE_KEYS.CART, cart);
    RS.updateNavUserAndBadges();
    document.dispatchEvent(new CustomEvent('rs:cart-updated', { detail: cart }));
  }

  function getDetailedCart() {
    const cart = getCart();
    const products = global.FarmzyProducts ? global.FarmzyProducts.getAllProducts() : [];
    return cart
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) return null;
        return {
          ...item,
          product,
          lineTotal: Number(product.price) * Number(item.qty)
        };
      })
      .filter(Boolean);
  }

  function addItem(productId, qty = 1) {
    const product = global.FarmzyProducts.getProductById(productId);
    if (!product || !product.available || Number(product.quantity) <= 0) {
      RS.showToast('This produce listing is currently out of stock.', 'error');
      return;
    }

    const cart = getCart();
    const existing = cart.find((i) => i.productId === productId);
    const addQty = Math.max(1, Number(qty) || 1);

    if (existing) {
      existing.qty = Math.min(Number(product.quantity), existing.qty + addQty);
    } else {
      cart.push({
        productId,
        qty: Math.min(Number(product.quantity), addQty)
      });
    }

    saveCart(cart);
    renderCartDrawer();
    RS.showToast(`Added ${product.name} to basket.`);
  }

  function updateQty(productId, deltaOrExact, isExact = false) {
    const product = global.FarmzyProducts.getProductById(productId);
    const cart = getCart();
    const idx = cart.findIndex((i) => i.productId === productId);
    if (idx === -1) return;

    if (!product || !product.available || Number(product.quantity) <= 0) {
      cart.splice(idx, 1);
      saveCart(cart);
      renderCartDrawer();
      RS.showToast('Removed unavailable item from basket.', 'error');
      return;
    }

    const nextQty = isExact ? Number(deltaOrExact) : cart[idx].qty + Number(deltaOrExact);
    if (nextQty <= 0) {
      cart.splice(idx, 1);
    } else {
      const maxStock = Number(product.quantity);
      if (nextQty > maxStock) {
        RS.showToast(`Only ${maxStock} ${product.unit} available in stock.`, 'error');
      }
      cart[idx].qty = Math.min(maxStock, nextQty);
    }

    saveCart(cart);
    renderCartDrawer();
  }

  function removeItem(productId) {
    const cart = getCart().filter((i) => i.productId !== productId);
    saveCart(cart);
    renderCartDrawer();
    RS.showToast('Item removed from basket.');
  }

  function clearCart() {
    saveCart([]);
    renderCartDrawer();
  }

  function getTotals() {
    const items = getDetailedCart();
    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const deliveryFee = subtotal > 0 && subtotal < 1500 ? 40 : 0;
    return {
      items,
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee
    };
  }

  function ensureDrawerDOM() {
    if (document.getElementById('rs-cart-drawer-backdrop')) return;

    const backdrop = document.createElement('div');
    backdrop.id = 'rs-cart-drawer-backdrop';
    backdrop.className = 'drawer-backdrop';
    backdrop.innerHTML = `
      <aside class="cart-drawer" aria-label="Shopping Cart">
        <div class="cart-drawer__header">
          <div>
            <h3 style="font-size:1.3rem;">Farmzy Basket</h3>
            <p style="font-size:0.8rem;color:var(--rs-text-muted);">Fresh from farms · Simulated demo basket</p>
          </div>
          <button type="button" class="modal-close" style="position:static;" id="rs-cart-close" aria-label="Close cart">
            <i data-lucide="x" style="width:18px;height:18px;"></i>
          </button>
        </div>
        <div class="cart-drawer__body" id="rs-cart-drawer-body"></div>
        <div class="cart-drawer__footer" id="rs-cart-drawer-footer"></div>
      </aside>
    `;
    document.body.appendChild(backdrop);

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target.closest('#rs-cart-close')) {
        closeDrawer();
      }
    });
  }

  function openDrawer() {
    ensureDrawerDOM();
    renderCartDrawer();
    document.getElementById('rs-cart-drawer-backdrop').classList.add('is-open');
  }

  function closeDrawer() {
    const el = document.getElementById('rs-cart-drawer-backdrop');
    if (el) el.classList.remove('is-open');
  }

  function ensureCheckoutModalDOM() {
    if (document.getElementById('fz-checkout-modal')) return;

    const modal = document.createElement('div');
    modal.id = 'fz-checkout-modal';
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-card checkout-modal-card" role="dialog" aria-modal="true" aria-labelledby="fz-checkout-title">
        <button type="button" class="modal-close" id="fz-checkout-close" aria-label="Close checkout">
          <i data-lucide="x" style="width:18px;height:18px;"></i>
        </button>
        <div id="fz-checkout-body" style="padding:28px;"></div>
      </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('#fz-checkout-close')) {
        closeCheckoutModal();
      }
    });
  }

  function closeCheckoutModal() {
    const modal = document.getElementById('fz-checkout-modal');
    if (modal) modal.classList.remove('is-open');
  }

  function renderAuthGateInCheckout(body) {
    body.innerHTML = `
      <div style="max-width:460px;margin:0 auto;">
        <span class="section-eyebrow" style="margin-bottom:8px;">Customer Login Required</span>
        <h2 id="fz-checkout-title" style="font-size:1.65rem;margin-bottom:6px;">Sign in to complete checkout</h2>
        <p style="font-size:0.9rem;color:var(--rs-text-muted);margin-bottom:16px;">
          Please sign in with your Customer account so your demo order is linked to your Order History.
        </p>

        <div id="co-login-error" class="form-error"></div>

        <form id="co-login-form" style="display:grid;gap:12px;">
          <div class="form-group">
            <label class="form-label" for="co-login-email">Customer Email</label>
            <input class="form-control" id="co-login-email" type="email" placeholder="ananya@farmzy.in" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="co-login-pass">Password</label>
            <input class="form-control" id="co-login-pass" type="password" placeholder="Enter password" required>
          </div>
          <button type="submit" class="btn btn--primary" style="width:100%;">
            Sign In &amp; Continue to Checkout
          </button>
        </form>

        <div style="margin-top:16px;padding:12px 14px;border-radius:var(--radius-md);background:var(--rs-cream);border:1px solid var(--rs-border);font-size:0.82rem;color:var(--rs-text-muted);">
          <strong>Supported Customer Demo Credentials:</strong><br>
          Email: <code>ananya@farmzy.in</code> · Password: <code>demo123</code><br>
          <a href="login.html?role=buyer&next=shop.html" style="color:var(--rs-green);font-weight:700;text-decoration:underline;display:inline-block;margin-top:6px;">Or create a new Customer account →</a>
        </div>
      </div>
    `;
    RS.renderIcons();

    const loginForm = document.getElementById('co-login-form');
    const errBox = document.getElementById('co-login-error');
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('co-login-email').value;
      const pass = document.getElementById('co-login-pass').value;
      const res = global.FarmzyAuth.login(email, pass, 'buyer');
      if (!res.ok) {
        errBox.textContent = res.error;
        errBox.classList.add('is-visible');
        return;
      }
      RS.showToast(`Signed in as ${res.user.name}.`);
      openCheckoutModal();
    });
  }

  function openCheckoutModal() {
    const { items, subtotal, deliveryFee, total } = getTotals();
    if (!items.length) {
      RS.showToast('Add fresh produce to your basket before checkout.', 'error');
      return;
    }

    closeDrawer();
    ensureCheckoutModalDOM();

    const modal = document.getElementById('fz-checkout-modal');
    const body = document.getElementById('fz-checkout-body');
    const user = global.FarmzyAuth ? global.FarmzyAuth.getCurrentUser() : null;

    modal.classList.add('is-open');

    if (!user || user.role !== 'buyer') {
      renderAuthGateInCheckout(body);
      return;
    }

    const savedLoc = RS.getDeliveryLocation();

    body.innerHTML = `
      <div style="margin-bottom:20px;padding-right:32px;">
        <span class="section-eyebrow" style="margin-bottom:8px;">Simulated Demo Checkout</span>
        <h2 id="fz-checkout-title" style="font-size:1.7rem;">Complete Your Demo Order</h2>
        <p style="font-size:0.88rem;color:var(--rs-text-muted);margin-top:4px;">
          Orders are stored locally in your browser's LocalStorage for demonstration. No real payment or physical delivery occurs.
        </p>
      </div>

      <div class="checkout-layout">
        <form id="fz-checkout-form" class="checkout-form" novalidate>
          <div id="co-error-box" class="form-error" style="margin-bottom:0;"></div>
          <div class="form-group">
            <label class="form-label" for="co-name">Customer Name *</label>
            <input class="form-control" id="co-name" type="text" value="${RS.escapeHTML(user.name)}" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="co-phone">Mobile Number *</label>
            <input class="form-control" id="co-phone" type="text" value="${RS.escapeHTML(user.phone || '')}" placeholder="+91 99001 33445" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="co-address">Delivery Address *</label>
            <textarea class="form-control" id="co-address" rows="2" required>${RS.escapeHTML(savedLoc || user.location || '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label" for="co-payment">Demo Payment Option</label>
            <select class="form-control" id="co-payment">
              <option value="Demo UPI Simulation">UPI Simulation (Demo Only)</option>
              <option value="Demo Pay on Delivery">Pay on Delivery (Demo Only)</option>
            </select>
          </div>
          <button type="submit" class="btn btn--primary" style="width:100%;margin-top:6px;">
            <i data-lucide="check-circle-2" style="width:17px;height:17px;"></i>
            Place Demo Order (${RS.formatINR(total)})
          </button>
        </form>

        <div class="checkout-summary">
          <h3 style="font-size:1.15rem;margin-bottom:12px;">Order Summary</h3>
          <div class="checkout-summary__items">
            ${items
              .map(
                (i) => `
              <div class="checkout-summary__row">
                <span>${RS.escapeHTML(i.product.name)} × ${i.qty} ${RS.escapeHTML(i.product.unit)}</span>
                <strong>${RS.formatINR(i.lineTotal)}</strong>
              </div>
            `
              )
              .join('')}
          </div>
          <div class="checkout-summary__totals">
            <div class="checkout-summary__row">
              <span>Produce Subtotal</span>
              <span>${RS.formatINR(subtotal)}</span>
            </div>
            <div class="checkout-summary__row">
              <span>Demo Delivery Fee ${subtotal >= 1500 ? '(Free ≥ ₹1,500)' : ''}</span>
              <span>${deliveryFee === 0 ? 'Free' : RS.formatINR(deliveryFee)}</span>
            </div>
            <div class="checkout-summary__row checkout-summary__total">
              <span>Total</span>
              <span>${RS.formatINR(total)}</span>
            </div>
          </div>
        </div>
      </div>
    `;

    RS.renderIcons();

    const form = document.getElementById('fz-checkout-form');
    const errBox = document.getElementById('co-error-box');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!global.FarmzyOrders) return;

      const showCoErr = (msg) => {
        if (errBox) {
          errBox.textContent = msg;
          errBox.classList.add('is-visible');
        }
        RS.showToast(msg, 'error');
      };

      const customerName = document.getElementById('co-name').value.trim();
      const customerPhone = document.getElementById('co-phone').value.trim();
      const address = document.getElementById('co-address').value.trim();
      const paymentMode = document.getElementById('co-payment').value;

      if (customerName.length < 2) {
        showCoErr('Please enter your full name (at least 2 characters).');
        return;
      }
      if (customerPhone.replace(/\D/g, '').length < 10) {
        showCoErr('Please enter a valid 10-digit mobile number.');
        return;
      }
      if (address.length < 5) {
        showCoErr('Please enter a complete delivery address.');
        return;
      }

      const result = global.FarmzyOrders.placeOrderFromCart({
        address,
        customerName,
        customerPhone,
        paymentMode
      });

      if (!result.ok) {
        showCoErr(result.error);
        return;
      }

      const order = result.order;
      body.innerHTML = `
        <div class="order-confirmation">
          <div class="order-confirmation__icon">
            <i data-lucide="check-circle-2" style="width:34px;height:34px;"></i>
          </div>
          <span class="section-eyebrow" style="margin-bottom:8px;">Demo Order Receipt</span>
          <h2 style="font-size:1.75rem;margin-bottom:6px;">Order Placed, ${RS.escapeHTML(order.buyerName)}!</h2>
          <p style="color:var(--rs-text-muted);max-width:500px;margin:0 auto 18px;font-size:0.88rem;">
            Simulated demo order recorded in LocalStorage. No real payment or physical shipment occurs.
          </p>
          <div class="order-confirmation__box" style="max-width:520px;">
            <div><span>Receipt / Order ID</span><strong>${RS.escapeHTML(order.id)}</strong></div>
            <div><span>Placed On</span><span>${new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span></div>
            <div><span>Delivery Address</span><span>${RS.escapeHTML(order.buyerLocation)}</span></div>
            <div><span>Payment Simulation</span><span>${RS.escapeHTML(order.paymentMode)}</span></div>
            <div><span>Status</span><span class="status-pill status-pill--available">${RS.escapeHTML(order.status)}</span></div>
            <div style="border-top:1px solid var(--rs-border);padding-top:8px;margin-top:4px;display:block;">
              <strong style="display:block;margin-bottom:6px;font-size:0.84rem;">Itemized Summary</strong>
              ${order.items
                .map(
                  (i) => `<div style="display:flex;justify-content:space-between;font-size:0.83rem;color:var(--rs-text-muted);padding:2px 0;">
                    <span>${RS.escapeHTML(i.name)} × ${i.qty} ${RS.escapeHTML(i.unit)}</span>
                    <span>${RS.formatINR(i.price * i.qty)}</span>
                  </div>`
                )
                .join('')}
            </div>
            <div style="border-top:1px solid var(--rs-border);padding-top:8px;"><span>Subtotal</span><span>${RS.formatINR(order.subtotal)}</span></div>
            <div><span>Demo Delivery Fee</span><span>${order.deliveryFee === 0 ? 'Free' : RS.formatINR(order.deliveryFee)}</span></div>
            <div style="font-size:1.05rem;"><strong>Total Paid (Demo)</strong><strong>${RS.formatINR(order.total)}</strong></div>
          </div>
          <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:22px;">
            <button type="button" id="co-view-orders-btn" class="btn btn--primary">Track Order</button>
            <button type="button" id="co-continue-btn" class="btn btn--outline">Continue Shopping</button>
          </div>
        </div>
      `;
      RS.renderIcons();
      RS.showToast(`Demo Order ${order.id} placed!`);

      const viewOrdersBtn = document.getElementById('co-view-orders-btn');
      if (viewOrdersBtn) {
        viewOrdersBtn.addEventListener('click', () => {
          closeCheckoutModal();
          if (window.location.pathname.toLowerCase().endsWith('shop.html')) {
            document.dispatchEvent(new CustomEvent('fz:shop-view', { detail: 'orders' }));
          } else {
            window.location.href = 'shop.html#orders';
          }
        });
      }

      const contBtn = document.getElementById('co-continue-btn');
      if (contBtn) contBtn.addEventListener('click', closeCheckoutModal);
    });
  }

  function renderCartDrawer() {
    const body = document.getElementById('rs-cart-drawer-body');
    const footer = document.getElementById('rs-cart-drawer-footer');
    if (!body || !footer) return;

    const { items, subtotal, deliveryFee, total } = getTotals();

    if (items.length === 0) {
      body.innerHTML = `
        <div class="empty-state" style="margin-top:20px;">
          <div class="empty-state__icon"><i data-lucide="shopping-basket" style="width:24px;height:24px;"></i></div>
          <h4 style="margin-bottom:6px;">Your Farmzy basket is empty</h4>
          <p style="font-size:0.88rem;margin-bottom:16px;">Browse fresh vegetables, fruits, grains, dairy, and spices directly from partner farms.</p>
          <a href="shop.html" class="btn btn--primary btn--sm" id="rs-empty-shop-link">Start Shopping</a>
        </div>
      `;
      footer.innerHTML = '';
      const emptyLink = document.getElementById('rs-empty-shop-link');
      if (emptyLink && window.location.pathname.toLowerCase().endsWith('shop.html')) {
        emptyLink.addEventListener('click', (e) => {
          e.preventDefault();
          closeDrawer();
        });
      }
      RS.renderIcons();
      return;
    }

    body.innerHTML = items
      .map(
        (item) => `
      <div class="cart-item">
        <img class="cart-item__img" src="${RS.escapeHTML(item.product.image)}" alt="${RS.escapeHTML(item.product.name)}" onerror="this.onerror=null;this.src='${RS.FALLBACK_IMAGE}';">
        <div class="cart-item__info">
          <div class="cart-item__title">${RS.escapeHTML(item.product.name)}</div>
          <div class="cart-item__meta">${RS.escapeHTML(item.product.farmerName)} · ${RS.formatINR(item.product.price)} / ${RS.escapeHTML(item.product.unit)}</div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-top:8px;">
            <div class="qty-control">
              <button type="button" data-cart-dec="${RS.escapeHTML(item.productId)}" aria-label="Decrease quantity">-</button>
              <span style="font-weight:600;font-size:0.86rem;min-width:22px;text-align:center;">${item.qty}</span>
              <button type="button" data-cart-inc="${RS.escapeHTML(item.productId)}" aria-label="Increase quantity">+</button>
            </div>
            <strong style="color:var(--rs-green-dark);">${RS.formatINR(item.lineTotal)}</strong>
          </div>
        </div>
        <button type="button" data-cart-remove="${RS.escapeHTML(item.productId)}" style="color:var(--rs-text-muted);align-self:flex-start;" title="Remove item">
          <i data-lucide="trash-2" style="width:16px;height:16px;"></i>
        </button>
      </div>
    `
      )
      .join('');

    footer.innerHTML = `
      <div style="display:grid;gap:6px;font-size:0.9rem;margin-bottom:14px;">
        <div style="display:flex;justify-content:space-between;">
          <span style="color:var(--rs-text-muted);">Produce Subtotal</span>
          <span>${RS.formatINR(subtotal)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;">
          <span style="color:var(--rs-text-muted);">Delivery Charge (Demo Value)</span>
          <span>${deliveryFee === 0 ? 'Free (≥ ₹1,500)' : RS.formatINR(deliveryFee)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:1.1rem;font-weight:700;padding-top:8px;border-top:1px solid var(--rs-border);color:var(--rs-green-dark);">
          <span>Final Total</span>
          <span>${RS.formatINR(total)}</span>
        </div>
      </div>
      <button type="button" id="rs-proceed-checkout" class="btn btn--primary" style="width:100%;">
        <i data-lucide="arrow-right-circle" style="width:17px;height:17px;"></i>
        Proceed to Checkout (${RS.formatINR(total)})
      </button>
    `;

    body.querySelectorAll('[data-cart-dec]').forEach((btn) => {
      btn.addEventListener('click', () => updateQty(btn.dataset.cartDec, -1));
    });
    body.querySelectorAll('[data-cart-inc]').forEach((btn) => {
      btn.addEventListener('click', () => updateQty(btn.dataset.cartInc, 1));
    });
    body.querySelectorAll('[data-cart-remove]').forEach((btn) => {
      btn.addEventListener('click', () => removeItem(btn.dataset.cartRemove));
    });

    const checkoutBtn = document.getElementById('rs-proceed-checkout');
    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', openCheckoutModal);
    }

    RS.renderIcons();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-open-cart]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openDrawer();
      });
    });
  });

  global.FarmzyCart = {
    getCart,
    getDetailedCart,
    addItem,
    updateQty,
    removeItem,
    clearCart,
    getTotals,
    openDrawer,
    closeDrawer,
    openCheckoutModal,
    closeCheckoutModal,
    renderCartDrawer
  };
})(window);
