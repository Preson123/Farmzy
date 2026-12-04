/* ==========================================================================
   Farmzy — Buyer Dashboard (Overview, Recent, Wishlist, Cart, Orders, Profile)
   ========================================================================== */

(function (global) {
  'use strict';

  const RS = global.Farmzy;
  const Products = global.FarmzyProducts;
  const Cart = global.FarmzyCart;
  const Orders = global.FarmzyOrders;
  const Auth = global.FarmzyAuth;

  function renderBuyerDashboard(container, user, activeTab = 'overview') {
    const recent = Products.getRecentlyViewedProducts();
    const wishlistIds = Products.getWishlist();
    const allProducts = Products.getAllProducts();
    const wishlistProducts = wishlistIds.map((id) => allProducts.find((p) => p.id === id)).filter(Boolean);
    const cartState = Cart.getTotals();
    const myOrders = Orders.getOrdersForBuyer(user.id);
    const totalSpent = myOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);

    container.innerHTML = `
      <div class="dash-header-card">
        <div>
          <span class="section-eyebrow" style="margin-bottom:6px;">Buyer Console</span>
          <h1 style="font-size:1.75rem;">Welcome back, ${RS.escapeHTML(user.name)}</h1>
          <p style="font-size:0.9rem;color:var(--rs-text-muted);">
            ${RS.escapeHTML(user.businessName || 'Direct Buyer')} · ${RS.escapeHTML(user.location || 'Bengaluru')}
          </p>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <a href="shop.html" class="btn btn--primary btn--sm">
            <i data-lucide="shopping-bag" style="width:15px;height:15px;"></i>
            Browse Fresh Produce
          </a>
        </div>
      </div>

      <!-- KPI Overview -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-card__label">Demo Orders Placed <i data-lucide="package-check" style="width:16px;height:16px;color:var(--rs-green);"></i></div>
          <div class="kpi-card__value">${myOrders.length}</div>
          <div class="kpi-card__sub">Trackable in Order History</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card__label">Wishlist Saved <i data-lucide="heart" style="width:16px;height:16px;color:#C0392B;"></i></div>
          <div class="kpi-card__value">${wishlistProducts.length}</div>
          <div class="kpi-card__sub">Ready to move to basket</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card__label">Basket Items <i data-lucide="shopping-basket" style="width:16px;height:16px;color:var(--rs-gold-dark);"></i></div>
          <div class="kpi-card__value">${cartState.items.reduce((s, i) => s + i.qty, 0)}</div>
          <div class="kpi-card__sub">${RS.formatINR(cartState.total)} estimated total</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card__label">Total Demo Spend <i data-lucide="indian-rupee" style="width:16px;height:16px;color:var(--rs-green);"></i></div>
          <div class="kpi-card__value">${RS.formatINR(totalSpent)}</div>
          <div class="kpi-card__sub">100% farm-direct value</div>
        </div>
      </div>

      <!-- Cart & Checkout Panel -->
      <div class="dash-panel" id="buyer-section-cart" ${activeTab === 'overview' || activeTab === 'cart' ? '' : 'style="display:none;"'}>
        <div class="dash-panel__head">
          <div>
            <h2 style="font-size:1.3rem;">Farm Basket &amp; Demo Checkout</h2>
            <p style="font-size:0.85rem;color:var(--rs-text-muted);">Adjust quantities or place a simulated order into LocalStorage.</p>
          </div>
          ${cartState.items.length ? `<button type="button" id="buyer-clear-cart" class="btn btn--ghost btn--sm">Clear Basket</button>` : ''}
        </div>

        ${
          cartState.items.length === 0
            ? `<div class="empty-state">
                <div class="empty-state__icon"><i data-lucide="shopping-basket" style="width:24px;height:24px;"></i></div>
                <h4>Your basket is empty</h4>
                <p style="margin-bottom:14px;">Add fresh vegetables, fruits, or grains from the shop or your wishlist below.</p>
                <a href="shop.html" class="btn btn--primary btn--sm">Shop Groceries</a>
              </div>`
            : `<div style="display:grid;gap:12px;margin-bottom:18px;">
                ${cartState.items
                  .map(
                    (item) => `
                  <div class="cart-item" style="align-items:center;">
                    <img class="cart-item__img" src="${RS.escapeHTML(item.product.image)}" alt="" onerror="this.onerror=null;this.src='${RS.FALLBACK_IMAGE}';">
                    <div class="cart-item__info">
                      <div class="cart-item__title">${RS.escapeHTML(item.product.name)}</div>
                      <div class="cart-item__meta">${RS.escapeHTML(item.product.farmerName)} · ${RS.formatINR(item.product.price)} / ${RS.escapeHTML(item.product.unit)}</div>
                    </div>
                    <div class="qty-control">
                      <button type="button" data-bcart-dec="${RS.escapeHTML(item.productId)}">-</button>
                      <span style="font-weight:600;min-width:24px;text-align:center;">${item.qty}</span>
                      <button type="button" data-bcart-inc="${RS.escapeHTML(item.productId)}">+</button>
                    </div>
                    <strong style="min-width:86px;text-align:right;">${RS.formatINR(item.lineTotal)}</strong>
                    <button type="button" class="btn btn--danger btn--sm" data-bcart-rem="${RS.escapeHTML(item.productId)}">Remove</button>
                  </div>
                `
                  )
                  .join('')}
              </div>
              <div style="background:var(--rs-cream);border:1px solid var(--rs-border);border-radius:var(--radius-md);padding:16px;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;">
                <div>
                  <div style="font-size:0.86rem;color:var(--rs-text-muted);">
                    Subtotal: ${RS.formatINR(cartState.subtotal)} · Delivery (Demo): ${cartState.deliveryFee === 0 ? 'Free' : RS.formatINR(cartState.deliveryFee)}
                  </div>
                  <div style="font-size:1.25rem;font-weight:700;color:var(--rs-green-dark);">Total: ${RS.formatINR(cartState.total)}</div>
                </div>
                <button type="button" id="buyer-place-order-btn" class="btn btn--primary">
                  <i data-lucide="check-circle-2" style="width:17px;height:17px;"></i>
                  Place Demo Order
                </button>
              </div>`
        }
      </div>

      <!-- Order History & Status Tracking -->
      <div class="dash-panel" id="buyer-section-orders" ${activeTab === 'overview' || activeTab === 'orders' ? '' : 'style="display:none;"'}>
        <div class="dash-panel__head">
          <div>
            <h2 style="font-size:1.3rem;">Order History &amp; Live Tracking</h2>
            <p style="font-size:0.85rem;color:var(--rs-text-muted);">Monitor farm packing and dispatch progress (demo simulation).</p>
          </div>
        </div>

        ${
          myOrders.length === 0
            ? `<div class="empty-state">
                <div class="empty-state__icon"><i data-lucide="package" style="width:24px;height:24px;"></i></div>
                <h4>No orders placed yet</h4>
                <p>Your generated Order IDs and live tracking milestones will appear here.</p>
              </div>`
            : `<div style="display:grid;gap:16px;">
                ${myOrders
                  .map((order) => {
                    const stepIdx = Math.max(0, Orders.ORDER_STATUSES.indexOf(order.status));
                    const nextStatus = Orders.ORDER_STATUSES[stepIdx + 1];
                    return `
                      <div class="order-card">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
                          <div>
                            <strong style="font-size:1.05rem;color:var(--rs-green-dark);">${RS.escapeHTML(order.id)}</strong>
                            <span style="font-size:0.82rem;color:var(--rs-text-muted);margin-left:8px;">
                              Placed ${new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                          </div>
                          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                            <span class="status-pill status-pill--available">${RS.escapeHTML(order.status)}</span>
                            <strong>${RS.formatINR(order.total)}</strong>
                            ${
                              nextStatus
                                ? `<button type="button" class="btn btn--outline btn--sm" data-advance-order="${RS.escapeHTML(order.id)}" data-next-status="${RS.escapeHTML(nextStatus)}">
                                    Simulate "${RS.escapeHTML(nextStatus)}"
                                  </button>`
                                : ''
                            }
                          </div>
                        </div>

                        <div style="font-size:0.87rem;color:var(--rs-text-muted);">
                          ${order.items.map((i) => `${RS.escapeHTML(i.name)} × ${i.qty} ${RS.escapeHTML(i.unit)} (Farmer: ${RS.escapeHTML(i.farmerName)})`).join(' · ')}
                        </div>

                        <div class="order-steps">
                          ${Orders.ORDER_STATUSES.map(
                            (st, idx) => `
                            <div class="order-step ${idx <= stepIdx ? 'is-done' : ''}">
                              <i data-lucide="${idx <= stepIdx ? 'check-circle-2' : 'circle'}" style="width:14px;height:14px;flex-shrink:0;"></i>
                              <span>${RS.escapeHTML(st)}</span>
                            </div>
                          `
                          ).join('')}
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>`
        }
      </div>

      <!-- Wishlist -->
      <div class="dash-panel" id="buyer-section-wishlist" ${activeTab === 'overview' || activeTab === 'wishlist' ? '' : 'style="display:none;"'}>
        <div class="dash-panel__head">
          <div>
            <h2 style="font-size:1.3rem;">Saved Wishlist</h2>
            <p style="font-size:0.85rem;color:var(--rs-text-muted);">Produce you bookmarked for quick reordering.</p>
          </div>
        </div>
        ${
          wishlistProducts.length === 0
            ? `<div class="empty-state">
                <h4>No saved items yet</h4>
                <p>Tap the heart icon on any produce card to bookmark it here.</p>
              </div>`
            : `<div class="products-grid" id="buyer-wishlist-grid">
                ${wishlistProducts.map(Products.buildProductCardHTML).join('')}
              </div>`
        }
      </div>

      <!-- Recently Viewed -->
      <div class="dash-panel" id="buyer-section-recent" ${activeTab === 'overview' ? '' : 'style="display:none;"'}>
        <div class="dash-panel__head">
          <div>
            <h2 style="font-size:1.3rem;">Recently Viewed Harvests</h2>
            <p style="font-size:0.85rem;color:var(--rs-text-muted);">Automatically tracked as you inspect produce details.</p>
          </div>
        </div>
        ${
          recent.length === 0
            ? `<div class="empty-state"><p>Inspect any product in the marketplace to see it here.</p></div>`
            : `<div class="products-grid" id="buyer-recent-grid">
                ${recent.slice(0, 4).map(Products.buildProductCardHTML).join('')}
              </div>`
        }
      </div>

      <!-- Profile Management -->
      <div class="dash-panel" id="buyer-section-profile" ${activeTab === 'profile' ? '' : 'style="display:none;"'}>
        <div class="dash-panel__head">
          <div>
            <h2 style="font-size:1.3rem;">Buyer Profile &amp; Delivery Details</h2>
            <p style="font-size:0.85rem;color:var(--rs-text-muted);">Saved locally for faster demo order placement.</p>
          </div>
        </div>
        <form id="buyer-profile-form" class="form-grid">
          <div class="form-group">
            <label class="form-label" for="bp-name">Full Name</label>
            <input class="form-control" id="bp-name" type="text" value="${RS.escapeHTML(user.name)}" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="bp-business">Household / Business Name</label>
            <input class="form-control" id="bp-business" type="text" value="${RS.escapeHTML(user.businessName || '')}">
          </div>
          <div class="form-group">
            <label class="form-label" for="bp-phone">Phone Number</label>
            <input class="form-control" id="bp-phone" type="text" value="${RS.escapeHTML(user.phone || '')}">
          </div>
          <div class="form-group">
            <label class="form-label" for="bp-location">Delivery City / Address</label>
            <input class="form-control" id="bp-location" type="text" value="${RS.escapeHTML(user.location || '')}" required>
          </div>
          <div class="form-group form-group--full" style="flex-direction:row;justify-content:flex-end;">
            <button type="submit" class="btn btn--primary">Save Profile Details</button>
          </div>
        </form>
      </div>
    `;

    bindBuyerEvents(container, user, activeTab);
    RS.renderIcons();
  }

  function bindBuyerEvents(container, user, activeTab) {
    const wishGrid = container.querySelector('#buyer-wishlist-grid');
    if (wishGrid) Products.bindProductGridEvents(wishGrid);

    const recentGrid = container.querySelector('#buyer-recent-grid');
    if (recentGrid) Products.bindProductGridEvents(recentGrid);

    container.querySelectorAll('[data-bcart-dec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Cart.updateQty(btn.dataset.bcartDec, -1);
        renderBuyerDashboard(container, user, activeTab);
      });
    });

    container.querySelectorAll('[data-bcart-inc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Cart.updateQty(btn.dataset.bcartInc, 1);
        renderBuyerDashboard(container, user, activeTab);
      });
    });

    container.querySelectorAll('[data-bcart-rem]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Cart.removeItem(btn.dataset.bcartRem);
        renderBuyerDashboard(container, user, activeTab);
      });
    });

    const clearBtn = container.querySelector('#buyer-clear-cart');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        Cart.clearCart();
        renderBuyerDashboard(container, user, activeTab);
      });
    }

    const placeOrderBtn = container.querySelector('#buyer-place-order-btn');
    if (placeOrderBtn) {
      placeOrderBtn.addEventListener('click', () => {
        const res = Orders.placeOrderFromCart(user.location);
        if (res.ok) {
          RS.showToast(`Demo Order ${res.order.id} placed successfully!`);
          renderBuyerDashboard(container, user, activeTab);
        } else {
          RS.showToast(res.error, 'error');
        }
      });
    }

    container.querySelectorAll('[data-advance-order]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Orders.updateOrderStatus(btn.dataset.advanceOrder, btn.dataset.nextStatus);
        RS.showToast(`Order ${btn.dataset.advanceOrder} is now "${btn.dataset.nextStatus}".`);
        renderBuyerDashboard(container, user, activeTab);
      });
    });

    const profileForm = container.querySelector('#buyer-profile-form');
    if (profileForm) {
      profileForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const res = Auth.updateProfile({
          name: container.querySelector('#bp-name').value.trim(),
          businessName: container.querySelector('#bp-business').value.trim(),
          phone: container.querySelector('#bp-phone').value.trim(),
          location: container.querySelector('#bp-location').value.trim()
        });
        if (res.ok) {
          RS.showToast('Profile saved to LocalStorage.');
          renderBuyerDashboard(container, res.user, activeTab);
        }
      });
    }
  }

  global.FarmzyBuyerUI = {
    renderBuyerDashboard
  };
})(window);
