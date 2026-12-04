/* ==========================================================================
   Farmzy — Dedicated Farmer Portal (Overview, Inventory, 4x Analytics, Orders, Insights)
   ========================================================================== */

(function (global) {
  'use strict';

  const RS = global.Farmzy;
  const Products = global.FarmzyProducts;
  const Passport = global.FarmzyPassport;
  const Orders = global.FarmzyOrders;
  const Auth = global.FarmzyAuth;

  const chartInstances = {};
  let editingProductId = null;
  let selectedTraceProductId = null;
  let lastRenderContext = null;

  const PRESET_IMAGES = [
    { label: 'Fresh Tomatoes (Vegetables)', url: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80' },
    { label: 'Red Onions (Vegetables)', url: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=800&q=80' },
    { label: 'Alphonso Mangoes (Fruits)', url: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=800&q=80' },
    { label: 'Basmati Rice (Rice & Grains)', url: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80' },
    { label: 'Unpolished Pulses (Pulses & Lentils)', url: 'https://images.unsplash.com/photo-1515543904379-3d757afe72e4?auto=format&fit=crop&w=800&q=80' },
    { label: 'Fresh A2 Milk (Dairy & Eggs)', url: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=800&q=80' },
    { label: 'Whole Spices (Spices & Masalas)', url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80' },
    { label: 'Wheat / Millets (Flour & Millets)', url: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80' },
    { label: 'Cold-Pressed Oil (Oils)', url: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=800&q=80' },
    { label: 'Almonds (Dry Fruits)', url: 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?auto=format&fit=crop&w=800&q=80' },
    { label: 'Raw Forest Honey (Organic Produce)', url: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=800&q=80' },
    { label: 'Sweet Corn (Seasonal Harvest)', url: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=800&q=80' }
  ];

  function getFarmerProducts(user) {
    return Products.getAllProducts().filter((p) => p.farmerId === user.id);
  }

  function computeFarmerInsights(user, myProducts, incomingOrders) {
    const lowStock = myProducts.filter((p) => p.available && Number(p.quantity) > 0 && Number(p.quantity) <= 25);
    const outOfStock = myProducts.filter((p) => !p.available || Number(p.quantity) <= 0);
    const pendingOrders = incomingOrders.filter((o) => Orders.normalizeStatus(o.status) !== 'Delivered');

    const productSalesMap = {};
    incomingOrders.forEach((order) => {
      order.items
        .filter((i) => i.farmerId === user.id)
        .forEach((item) => {
          if (!productSalesMap[item.name]) {
            productSalesMap[item.name] = { name: item.name, qty: 0, revenue: 0 };
          }
          productSalesMap[item.name].qty += Number(item.qty) || 0;
          productSalesMap[item.name].revenue += (Number(item.price) || 0) * (Number(item.qty) || 0);
        });
    });

    const topSelling = Object.values(productSalesMap).sort((a, b) => b.revenue - a.revenue);
    return { lowStock, outOfStock, pendingOrders, topSelling };
  }

  function renderFarmerDashboard(container, user, activeTab = 'overview', onNavigateTab) {
    if (!container || !user) return;
    lastRenderContext = { container, activeTab, onNavigateTab };
    const myProducts = getFarmerProducts(user);
    const activeListings = myProducts.filter((p) => p.available && Number(p.quantity) > 0);
    const outOfStockListings = myProducts.filter((p) => !p.available || Number(p.quantity) <= 0);
    const incomingOrders = Orders.getOrdersForFarmer(user.id);
    const completedOrders = incomingOrders.filter((o) => Orders.normalizeStatus(o.status) === 'Delivered');
    const insights = computeFarmerInsights(user, myProducts, incomingOrders);

    const farmerRevenue = incomingOrders.reduce((sum, order) => {
      const myItemsSum = order.items
        .filter((i) => i.farmerId === user.id)
        .reduce((s, i) => s + Number(i.price) * Number(i.qty), 0);
      return sum + myItemsSum;
    }, 0);

    const showOverview = activeTab === 'overview';
    const showProducts = activeTab === 'products' || activeTab === 'overview';
    const showAddForm = activeTab === 'add-product' || Boolean(editingProductId);
    const showTraceability = activeTab === 'traceability' || activeTab === 'overview';
    const showOrders = activeTab === 'orders' || activeTab === 'overview';
    const showSales = activeTab === 'sales' || activeTab === 'overview';
    const showFarmProfile = activeTab === 'farm';

    const activeTraceProduct = myProducts.find((p) => p.id === selectedTraceProductId) || myProducts[0] || null;
    const activeTraceData = activeTraceProduct && Passport ? Passport.getPassportForProduct(activeTraceProduct.id) : null;
    const tracePresets = Passport ? Passport.PRACTICE_PRESETS : [];

    container.innerHTML = `
      <div class="dash-header-card">
        <div style="display:flex;align-items:center;gap:14px;">
          ${user.avatar ? `<img src="${RS.escapeHTML(user.avatar)}" alt="" style="width:54px;height:54px;border-radius:50%;object-fit:cover;border:2px solid var(--rs-soft-green);" onerror="this.style.display='none';">` : ''}
          <div>
            <span class="section-eyebrow" style="margin-bottom:4px;">Farmer Operations Portal</span>
            <h1 style="font-size:1.65rem;">Namaste, ${RS.escapeHTML(user.name)}</h1>
            <p style="font-size:0.88rem;color:var(--rs-text-muted);">
              ${RS.escapeHTML(user.farmName || 'Partner Farm')} · ${RS.escapeHTML(user.location || 'India')}
            </p>
          </div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" class="btn btn--primary btn--sm" id="farmer-quick-add-btn">
            <i data-lucide="plus" style="width:15px;height:15px;"></i>
            Add Product
          </button>
        </div>
      </div>

      <!-- KPI Overview -->
      <div class="kpi-grid" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr));" ${showOverview || showSales ? '' : 'style="display:none;"'}>
        <div class="kpi-card">
          <div class="kpi-card__label">Total Products <i data-lucide="package" style="width:16px;height:16px;color:var(--rs-green);"></i></div>
          <div class="kpi-card__value">${myProducts.length}</div>
          <div class="kpi-card__sub">Listed under your farm</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card__label">Active Listings <i data-lucide="check-circle-2" style="width:16px;height:16px;color:var(--rs-success);"></i></div>
          <div class="kpi-card__value">${activeListings.length}</div>
          <div class="kpi-card__sub">${insights.lowStock.length} running low</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card__label">Out of Stock <i data-lucide="alert-triangle" style="width:16px;height:16px;color:var(--rs-danger);"></i></div>
          <div class="kpi-card__value">${outOfStockListings.length}</div>
          <div class="kpi-card__sub">Paused or 0 stock</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card__label">Incoming Orders <i data-lucide="truck" style="width:16px;height:16px;color:var(--rs-gold-dark);"></i></div>
          <div class="kpi-card__value">${incomingOrders.length}</div>
          <div class="kpi-card__sub">${completedOrders.length} completed · ${insights.pendingOrders.length} pending</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card__label">Demo Sales <i data-lucide="indian-rupee" style="width:16px;height:16px;color:var(--rs-green);"></i></div>
          <div class="kpi-card__value">${RS.formatINR(farmerRevenue)}</div>
          <div class="kpi-card__sub">Simulated LocalStorage total</div>
        </div>
      </div>

      <!-- Business Insights & Alerts (Phase 3F) -->
      <div class="dash-panel" ${showOverview ? '' : 'style="display:none;"'}>
        <div class="dash-panel__head">
          <div>
            <h2 style="font-size:1.3rem;">Farm Business Insights</h2>
            <p style="font-size:0.85rem;color:var(--rs-text-muted);">Live inventory warnings and order highlights from your LocalStorage data.</p>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;">
          <div style="background:var(--rs-gold-soft);border:1px solid #f0d7a7;border-radius:var(--radius-md);padding:14px;">
            <strong style="font-size:0.86rem;color:var(--rs-gold-dark);display:block;margin-bottom:4px;">Running Low (≤ 25 units)</strong>
            <div style="font-size:0.84rem;color:var(--rs-text);">
              ${insights.lowStock.length ? insights.lowStock.map((p) => `${RS.escapeHTML(p.name)} (${p.quantity} ${p.unit})`).join(', ') : 'All active listings well stocked.'}
            </div>
          </div>
          <div style="background:var(--rs-danger-soft);border:1px solid #f4c6c2;border-radius:var(--radius-md);padding:14px;">
            <strong style="font-size:0.86rem;color:var(--rs-danger);display:block;margin-bottom:4px;">Needs Attention (Unavailable / 0 Stock)</strong>
            <div style="font-size:0.84rem;color:var(--rs-text);">
              ${insights.outOfStock.length ? insights.outOfStock.map((p) => RS.escapeHTML(p.name)).join(', ') : 'No out-of-stock products.'}
            </div>
          </div>
          <div style="background:var(--rs-soft-green);border:1px solid var(--rs-border);border-radius:var(--radius-md);padding:14px;">
            <strong style="font-size:0.86rem;color:var(--rs-green-dark);display:block;margin-bottom:4px;">Top Bestseller (Demo Orders)</strong>
            <div style="font-size:0.84rem;color:var(--rs-text);">
              ${insights.topSelling[0] ? `${RS.escapeHTML(insights.topSelling[0].name)} · ${RS.formatINR(insights.topSelling[0].revenue)}` : 'No order sales recorded yet.'}
            </div>
          </div>
          <div style="background:var(--rs-cream);border:1px solid var(--rs-border);border-radius:var(--radius-md);padding:14px;">
            <strong style="font-size:0.86rem;color:var(--rs-green-dark);display:block;margin-bottom:4px;">Pending Fulfillment</strong>
            <div style="font-size:0.84rem;color:var(--rs-text);">
              ${insights.pendingOrders.length ? `${insights.pendingOrders.length} order(s) awaiting delivery completion.` : 'All incoming orders delivered.'}
            </div>
          </div>
        </div>
      </div>

      <!-- Add / Edit Product Form -->
      <div class="dash-panel" id="farmer-section-add-product" ${showAddForm ? '' : 'style="display:none;"'}>
        <div class="dash-panel__head">
          <div>
            <h2 style="font-size:1.3rem;" id="farmer-form-title">${editingProductId ? 'Edit Product Listing' : 'Add New Product'}</h2>
            <p style="font-size:0.85rem;color:var(--rs-text-muted);">Published items appear immediately in the Farmzy Customer Shop.</p>
          </div>
          ${editingProductId ? '<button type="button" id="cancel-edit-btn" class="btn btn--ghost btn--sm">Cancel Edit</button>' : ''}
        </div>

        <form id="farmer-product-form" class="form-grid">
          <div class="form-group">
            <label class="form-label" for="fp-name">Product Name *</label>
            <input class="form-control" id="fp-name" type="text" placeholder="e.g. Fresh Curry Leaves" required>
          </div>

          <div class="form-group">
            <label class="form-label" for="fp-category">Category *</label>
            <select class="form-control" id="fp-category" required>
              ${RS.SHOP_CATEGORIES.map((cat) => `<option value="${RS.escapeHTML(cat)}">${RS.escapeHTML(cat)}</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="fp-price">Price (₹) *</label>
            <input class="form-control" id="fp-price" type="number" min="1" step="1" placeholder="e.g. 45" required>
          </div>

          <div class="form-group">
            <label class="form-label" for="fp-unit">Pricing Unit *</label>
            <select class="form-control" id="fp-unit" required>
              <option value="kg">per kg</option>
              <option value="500g">per 500g</option>
              <option value="100g pack">per 100g pack</option>
              <option value="250g pack">per 250g pack</option>
              <option value="4-pack">per 4-pack</option>
              <option value="6-pack">per 6-pack</option>
              <option value="dozen">per dozen</option>
              <option value="litre">per litre</option>
              <option value="quintal">per quintal</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="fp-qty">Available Quantity *</label>
            <input class="form-control" id="fp-qty" type="number" min="0" step="1" placeholder="e.g. 120" required>
          </div>

          <div class="form-group">
            <label class="form-label" for="fp-min">Minimum Order Qty</label>
            <input class="form-control" id="fp-min" type="number" min="1" value="1">
          </div>

          <div class="form-group">
            <label class="form-label" for="fp-location">Farm Location *</label>
            <input class="form-control" id="fp-location" type="text" value="${RS.escapeHTML(user.location || '')}" required>
          </div>

          <div class="form-group">
            <label class="form-label" for="fp-grade">Grade / Harvest Tag</label>
            <input class="form-control" id="fp-grade" type="text" placeholder="e.g. Grade A • Fresh Harvest">
          </div>

          <div class="form-group">
            <label class="form-label" for="fp-image-preset">Select Image Preset</label>
            <select class="form-control" id="fp-image-preset">
              ${PRESET_IMAGES.map((img) => `<option value="${img.url}">${RS.escapeHTML(img.label)}</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="fp-image">Image URL</label>
            <input class="form-control" id="fp-image" type="url" value="${PRESET_IMAGES[0].url}">
          </div>

          <div class="form-group form-group--full">
            <label class="form-label" for="fp-desc">Product Description *</label>
            <textarea class="form-control" id="fp-desc" rows="2" placeholder="Describe harvest freshness, variety, and packing..." required></textarea>
          </div>

          <div class="form-group form-group--full" style="flex-direction:row;justify-content:flex-end;gap:10px;">
            <button type="submit" class="btn btn--primary">
              <i data-lucide="save" style="width:16px;height:16px;"></i>
              ${editingProductId ? 'Save Product Changes' : 'Publish Product'}
            </button>
          </div>
        </form>
      </div>

      <!-- My Products Table -->
      <div class="dash-panel" id="farmer-section-listings" ${showProducts ? '' : 'style="display:none;"'}>
        <div class="dash-panel__head">
          <div>
            <h2 style="font-size:1.3rem;">My Products (${myProducts.length})</h2>
            <p style="font-size:0.85rem;color:var(--rs-text-muted);">Manage inventory, update prices, pause/activate, or delete listings.</p>
          </div>
        </div>

        ${
          myProducts.length === 0
            ? `<div class="empty-state">
                <div class="empty-state__icon"><i data-lucide="sprout" style="width:24px;height:24px;"></i></div>
                <h4>No products listed yet</h4>
                <p>Use Add Product to publish your first farm listing.</p>
              </div>`
            : `<div class="table-wrap">
                <table class="rs-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${myProducts
                      .map((p) => {
                        const avail = Products.getAvailabilityMeta(p);
                        return `
                          <tr>
                            <td>
                              <div style="display:flex;align-items:center;gap:10px;">
                                <img src="${RS.escapeHTML(p.image)}" alt="" style="width:44px;height:44px;border-radius:8px;object-fit:cover;" onerror="this.onerror=null;this.src='${RS.FALLBACK_IMAGE}';">
                                <div>
                                  <strong>${RS.escapeHTML(p.name)}</strong>
                                  <div style="font-size:0.78rem;color:var(--rs-text-muted);">${RS.escapeHTML(p.location)}</div>
                                </div>
                              </div>
                            </td>
                            <td>${RS.escapeHTML(p.category)}</td>
                            <td><strong>${RS.formatINR(p.price)}</strong> / ${RS.escapeHTML(p.unit)}</td>
                            <td>${p.quantity} ${RS.escapeHTML(p.unit)}</td>
                            <td><span class="status-pill ${avail.cls}">${RS.escapeHTML(avail.label)}</span></td>
                            <td>
                              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                                <button type="button" class="btn btn--ghost btn--sm" data-toggle-avail="${RS.escapeHTML(p.id)}">${p.available ? 'Deactivate' : 'Activate'}</button>
                                <button type="button" class="btn btn--outline btn--sm" data-trace-prod="${RS.escapeHTML(p.id)}">Traceability</button>
                                <button type="button" class="btn btn--outline btn--sm" data-edit-prod="${RS.escapeHTML(p.id)}">Edit</button>
                                <button type="button" class="btn btn--danger btn--sm" data-del-prod="${RS.escapeHTML(p.id)}">Delete</button>
                              </div>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
        }
      </div>

      <!-- Incoming & Completed Orders -->
      <div class="dash-panel" id="farmer-section-orders" ${showOrders ? '' : 'style="display:none;"'}>
        <div class="dash-panel__head">
          <div>
            <h2 style="font-size:1.3rem;">Orders &amp; Fulfillment (${incomingOrders.length})</h2>
            <p style="font-size:0.85rem;color:var(--rs-text-muted);">Status updates sync immediately to Customer Order History.</p>
          </div>
        </div>

        ${
          incomingOrders.length === 0
            ? `<div class="empty-state">
                <div class="empty-state__icon"><i data-lucide="inbox" style="width:24px;height:24px;"></i></div>
                <h4>No incoming orders yet</h4>
                <p>Customer orders containing your produce will appear here automatically.</p>
              </div>`
            : `<div style="display:grid;gap:14px;">
                ${incomingOrders
                  .map((order) => {
                    const myItems = order.items.filter((i) => i.farmerId === user.id);
                    const mySubtotal = myItems.reduce((s, i) => s + i.price * i.qty, 0);
                    const currentStatus = Orders.normalizeStatus(order.status);
                    return `
                      <div class="order-card">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
                          <div>
                            <strong style="font-size:1.02rem;color:var(--rs-green-dark);">${RS.escapeHTML(order.id)}</strong>
                            <span style="font-size:0.82rem;color:var(--rs-text-muted);margin-left:8px;">
                              Customer: ${RS.escapeHTML(order.buyerName)} · ${RS.escapeHTML(order.buyerLocation)}
                            </span>
                          </div>
                          <div style="display:flex;align-items:center;gap:10px;">
                            <strong>${RS.formatINR(mySubtotal)}</strong>
                            <select class="form-control" style="width:auto;padding:6px 10px;font-size:0.85rem;" data-order-status="${RS.escapeHTML(order.id)}">
                              ${Orders.FARMER_STATUS_OPTIONS.map(
                                (st) => `<option value="${st}" ${currentStatus === st ? 'selected' : ''}>${st}</option>`
                              ).join('')}
                            </select>
                          </div>
                        </div>
                        <div style="font-size:0.86rem;color:var(--rs-text-muted);">
                          ${myItems.map((i) => `${RS.escapeHTML(i.name)} × ${i.qty} ${RS.escapeHTML(i.unit)} (${RS.formatINR(i.price * i.qty)})`).join(' · ')}
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>`
        }
      </div>

      <!-- Sales Analytics (4 Chart.js Charts — Simulated Demo Data) -->
      <div class="dash-panel" id="farmer-section-sales" ${showSales ? '' : 'style="display:none;"'}>
        <div class="dash-panel__head">
          <div>
            <h2 style="font-size:1.3rem;">Sales &amp; Catalog Analytics</h2>
            <p style="font-size:0.85rem;color:var(--rs-text-muted);">Simulated statistics derived directly from your LocalStorage orders and product catalog.</p>
          </div>
          <span class="status-pill status-pill--available">Demo Revenue: ${RS.formatINR(farmerRevenue)}</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px;">
          <div style="background:var(--rs-cream);border:1px solid var(--rs-border);border-radius:var(--radius-lg);padding:16px;">
            <h3 style="font-size:1rem;margin-bottom:10px;">Sales Over Time (₹)</h3>
            <div class="chart-box" style="height:220px;"><canvas id="chart-sales-time"></canvas></div>
          </div>
          <div style="background:var(--rs-cream);border:1px solid var(--rs-border);border-radius:var(--radius-lg);padding:16px;">
            <h3 style="font-size:1rem;margin-bottom:10px;">Orders by Status</h3>
            <div class="chart-box" style="height:220px;"><canvas id="chart-orders-status"></canvas></div>
          </div>
          <div style="background:var(--rs-cream);border:1px solid var(--rs-border);border-radius:var(--radius-lg);padding:16px;">
            <h3 style="font-size:1rem;margin-bottom:10px;">Bestselling Products (Units)</h3>
            <div class="chart-box" style="height:220px;"><canvas id="chart-bestsellers"></canvas></div>
          </div>
          <div style="background:var(--rs-cream);border:1px solid var(--rs-border);border-radius:var(--radius-lg);padding:16px;">
            <h3 style="font-size:1rem;margin-bottom:10px;">Category Distribution</h3>
            <div class="chart-box" style="height:220px;"><canvas id="chart-categories"></canvas></div>
          </div>
        </div>
      </div>

      <!-- Harvest & Traceability Section (Phase 10) -->
      <div class="dash-panel" id="farmer-section-traceability" ${showTraceability ? '' : 'style="display:none;"'}>
        <div class="dash-panel__head">
          <div>
            <h2 style="font-size:1.3rem;">Harvest &amp; Traceability Records</h2>
            <p style="font-size:0.85rem;color:var(--rs-text-muted);">
              Record new harvests, update farmer-declared growing practices and handling notes, and generate product Farm Passports with QR codes. Only your own products can be modified.
            </p>
          </div>
          ${activeTraceProduct ? `<button type="button" class="btn btn--gold btn--sm" data-open-passport="${RS.escapeHTML(activeTraceProduct.id)}"><i data-lucide="qr-code" style="width:15px;height:15px;"></i> Preview Passport</button>` : ''}
        </div>

        ${
          myProducts.length === 0
            ? `<div class="empty-state">
                <div class="empty-state__icon"><i data-lucide="qr-code" style="width:24px;height:24px;"></i></div>
                <h4>Add a product first to record harvests</h4>
                <p>Once you list produce, you can log harvest dates, handling details, and Farm Passport QR codes here.</p>
              </div>`
            : `<form id="farmer-traceability-form" class="form-grid" style="margin-bottom:24px;">
                <div class="form-group">
                  <label class="form-label" for="ft-product">Select Your Product *</label>
                  <select class="form-control" id="ft-product" required>
                    ${myProducts
                      .map(
                        (p) => `<option value="${RS.escapeHTML(p.id)}" ${activeTraceProduct && activeTraceProduct.id === p.id ? 'selected' : ''}>${RS.escapeHTML(p.name)} (${RS.escapeHTML(p.id)})</option>`
                      )
                      .join('')}
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label" for="ft-mode">Record Action</label>
                  <select class="form-control" id="ft-mode">
                    <option value="harvest">Record New Harvest Batch</option>
                    <option value="update">Update Traceability Details</option>
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label" for="ft-date">Harvest Date *</label>
                  <input class="form-control" id="ft-date" type="date" value="${RS.escapeHTML(activeTraceData ? activeTraceData.harvestDate : new Date().toISOString().slice(0, 10))}" required>
                </div>

                <div class="form-group">
                  <label class="form-label" for="ft-qty">Harvest Quantity (${RS.escapeHTML(activeTraceProduct ? activeTraceProduct.unit : 'units')}) *</label>
                  <input class="form-control" id="ft-qty" type="number" min="0" step="1" value="${RS.escapeHTML(activeTraceProduct ? activeTraceProduct.quantity : 0)}" required>
                  <label style="display:flex;align-items:center;gap:6px;font-size:0.8rem;color:var(--rs-text-muted);margin-top:4px;cursor:pointer;">
                    <input type="checkbox" id="ft-sync-qty" checked>
                    <span>Sync Customer Shop available stock with this quantity</span>
                  </label>
                </div>

                <div class="form-group">
                  <label class="form-label" for="ft-lot">Batch / Lot Code</label>
                  <input class="form-control" id="ft-lot" type="text" value="${RS.escapeHTML(activeTraceData ? activeTraceData.lotCode : '')}" placeholder="e.g. LOT-KM-261204">
                </div>

                <div class="form-group">
                  <label class="form-label" for="ft-farm-photo">Farm Visual Photo URL</label>
                  <input class="form-control" id="ft-farm-photo" type="url" value="${RS.escapeHTML(activeTraceData ? activeTraceData.farmPhoto : '')}" placeholder="https://...">
                </div>

                <div class="form-group form-group--full">
                  <label class="form-label">Farmer-Declared Growing Practices (Self-Reported)</label>
                  <div class="trace-practice-grid">
                    ${tracePresets
                      .map((preset) => {
                        const checked = activeTraceData && activeTraceData.practicesDeclared.includes(preset) ? 'checked' : '';
                        return `
                          <label class="trace-practice-option">
                            <input type="checkbox" name="ft-practice" value="${RS.escapeHTML(preset)}" ${checked}>
                            <span>${RS.escapeHTML(preset)}</span>
                          </label>
                        `;
                      })
                      .join('')}
                  </div>
                  <input class="form-control" id="ft-custom-practices" type="text" style="margin-top:8px;" placeholder="Additional comma-separated declared practices (e.g. Rainwater harvested, Shade-net plot)" value="${RS.escapeHTML(
                    activeTraceData
                      ? activeTraceData.practicesDeclared.filter((pr) => !tracePresets.includes(pr)).join(', ')
                      : ''
                  )}">
                </div>

                <div class="form-group form-group--full">
                  <label class="form-label" for="ft-storage">Handling &amp; Storage Information *</label>
                  <textarea class="form-control" id="ft-storage" rows="2" placeholder="Describe curing, chilling, crate packing, and farm storage conditions..." required>${RS.escapeHTML(activeTraceData ? activeTraceData.storageHandling : '')}</textarea>
                </div>

                <div class="form-group form-group--full" style="flex-direction:row;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                  <span style="font-size:0.78rem;color:var(--rs-text-muted);">
                    Note: Practices saved here appear on the Farm Passport as farmer-declared information (not independent certification).
                  </span>
                  <button type="submit" class="btn btn--primary">
                    <i data-lucide="save" style="width:16px;height:16px;"></i>
                    Save Harvest &amp; Traceability Record
                  </button>
                </div>
              </form>

              <div class="table-wrap">
                <table class="rs-table">
                  <thead>
                    <tr>
                      <th>Product &amp; Lot</th>
                      <th>Harvest Date</th>
                      <th>Listing Date</th>
                      <th>Declared Practices</th>
                      <th>Handling Summary</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${myProducts
                      .map((p) => {
                        const rec = Passport ? Passport.getPassportForProduct(p.id) : null;
                        if (!rec) return '';
                        return `
                          <tr>
                            <td>
                              <strong>${RS.escapeHTML(p.name)}</strong>
                              <div style="font-size:0.76rem;color:var(--rs-text-muted);">${RS.escapeHTML(p.id)} · ${RS.escapeHTML(rec.lotCode)}</div>
                            </td>
                            <td>${RS.escapeHTML(Passport.formatDisplayDate(rec.harvestDate))}</td>
                            <td>${RS.escapeHTML(Passport.formatDisplayDate(rec.listingDate))}</td>
                            <td style="font-size:0.8rem;max-width:220px;">${RS.escapeHTML(rec.practicesDeclared.slice(0, 2).join(', '))}${rec.practicesDeclared.length > 2 ? ` +${rec.practicesDeclared.length - 2}` : ''}</td>
                            <td style="font-size:0.8rem;color:var(--rs-text-muted);max-width:220px;">${RS.escapeHTML(rec.storageHandling.slice(0, 72))}${rec.storageHandling.length > 72 ? '...' : ''}</td>
                            <td>
                              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                                <button type="button" class="btn btn--outline btn--sm" data-trace-edit="${RS.escapeHTML(p.id)}">Update</button>
                                <button type="button" class="btn btn--gold btn--sm" data-open-passport="${RS.escapeHTML(p.id)}">View Passport</button>
                              </div>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
        }
      </div>

      <!-- My Farm Profile -->
      <div class="dash-panel" id="farmer-section-farm" ${showFarmProfile ? '' : 'style="display:none;"'}>
        <div class="dash-panel__head">
          <div>
            <h2 style="font-size:1.3rem;">My Farm Profile</h2>
            <p style="font-size:0.85rem;color:var(--rs-text-muted);">Update your grower profile and photo stored in LocalStorage.</p>
          </div>
        </div>
        <form id="farmer-profile-form" class="form-grid">
          <div class="form-group">
            <label class="form-label" for="fprof-name">Farmer Name *</label>
            <input class="form-control" id="fprof-name" type="text" value="${RS.escapeHTML(user.name)}" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="fprof-farm">Farm / Collective Name *</label>
            <input class="form-control" id="fprof-farm" type="text" value="${RS.escapeHTML(user.farmName || '')}" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="fprof-phone">Contact Phone</label>
            <input class="form-control" id="fprof-phone" type="text" value="${RS.escapeHTML(user.phone || '')}">
          </div>
          <div class="form-group">
            <label class="form-label" for="fprof-location">Farm Location *</label>
            <input class="form-control" id="fprof-location" type="text" value="${RS.escapeHTML(user.location || '')}" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="fprof-avatar">Profile Image URL</label>
            <input class="form-control" id="fprof-avatar" type="url" value="${RS.escapeHTML(user.avatar || '')}" placeholder="https://...">
          </div>
          <div class="form-group">
            <label class="form-label" for="fprof-spec">Farm Description / Specialty</label>
            <input class="form-control" id="fprof-spec" type="text" value="${RS.escapeHTML(user.specialty || '')}" placeholder="e.g. Tomatoes, Jaggery & Spices">
          </div>
          <div class="form-group form-group--full" style="flex-direction:row;justify-content:flex-end;">
            <button type="submit" class="btn btn--primary">Save Farm Profile</button>
          </div>
        </form>
      </div>
    `;

    bindFarmerEvents(container, user, activeTab, onNavigateTab);
    if (showSales) {
      renderAllCharts(user, myProducts, incomingOrders, insights);
    }
    RS.renderIcons();
  }

  function bindFarmerEvents(container, user, activeTab, onNavigateTab) {
    const quickAddBtn = container.querySelector('#farmer-quick-add-btn');
    if (quickAddBtn) {
      quickAddBtn.addEventListener('click', () => {
        editingProductId = null;
        if (typeof onNavigateTab === 'function') {
          onNavigateTab('add-product');
        } else {
          renderFarmerDashboard(container, user, 'add-product', onNavigateTab);
        }
      });
    }

    const presetSelect = container.querySelector('#fp-image-preset');
    const imageInput = container.querySelector('#fp-image');
    if (presetSelect && imageInput) {
      presetSelect.addEventListener('change', () => {
        imageInput.value = presetSelect.value;
      });
    }

    if (editingProductId) {
      const prod = Products.getProductById(editingProductId);
      if (prod && prod.farmerId === user.id) {
        container.querySelector('#fp-name').value = prod.name;
        container.querySelector('#fp-category').value = prod.category;
        container.querySelector('#fp-price').value = prod.price;
        container.querySelector('#fp-unit').value = prod.unit;
        container.querySelector('#fp-qty').value = prod.quantity;
        container.querySelector('#fp-min').value = prod.minOrder || 1;
        container.querySelector('#fp-location').value = prod.location;
        container.querySelector('#fp-grade').value = prod.grade || '';
        container.querySelector('#fp-image').value = prod.image || PRESET_IMAGES[0].url;
        container.querySelector('#fp-desc').value = prod.description || '';
      }
    }

    const cancelEditBtn = container.querySelector('#cancel-edit-btn');
    if (cancelEditBtn) {
      cancelEditBtn.addEventListener('click', () => {
        editingProductId = null;
        renderFarmerDashboard(container, user, activeTab, onNavigateTab);
      });
    }

    const form = container.querySelector('#farmer-product-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = container.querySelector('#fp-name').value.trim();
        const price = Number(container.querySelector('#fp-price').value);
        const quantity = Number(container.querySelector('#fp-qty').value);
        const location = container.querySelector('#fp-location').value.trim();
        const desc = container.querySelector('#fp-desc').value.trim();

        if (!name || price <= 0 || Number.isNaN(price) || quantity < 0 || Number.isNaN(quantity) || !location || !desc) {
          RS.showToast('Please enter valid product details, positive price, and non-negative quantity.', 'error');
          return;
        }

        const payload = {
          name,
          category: container.querySelector('#fp-category').value,
          price,
          unit: container.querySelector('#fp-unit').value,
          quantity,
          minOrder: Math.max(1, Number(container.querySelector('#fp-min').value) || 1),
          location,
          grade: container.querySelector('#fp-grade').value.trim() || 'Grade A • Farm Direct',
          image: container.querySelector('#fp-image').value.trim() || PRESET_IMAGES[0].url,
          description: desc,
          farmerId: user.id,
          farmerName: user.name,
          farmName: user.farmName || `${user.name}'s Farm`,
          available: quantity > 0
        };

        if (editingProductId) {
          Products.updateProduct(editingProductId, payload);
          RS.showToast(`Updated "${payload.name}".`);
          editingProductId = null;
        } else {
          Products.addProduct(payload);
          RS.showToast(`Published "${payload.name}" to the Customer Shop!`);
        }

        if (typeof onNavigateTab === 'function') {
          onNavigateTab('products');
        } else {
          renderFarmerDashboard(container, user, 'products', onNavigateTab);
        }
      });
    }

    container.querySelectorAll('[data-toggle-avail]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prod = Products.getProductById(btn.dataset.toggleAvail);
        if (!prod || prod.farmerId !== user.id) return;
        if (!prod.available && Number(prod.quantity) <= 0) {
          RS.showToast('Increase available quantity above 0 before activating.', 'error');
          return;
        }
        Products.updateProduct(prod.id, { available: !prod.available });
        RS.showToast(`${prod.name} is now ${!prod.available ? 'Active' : 'Deactivated'}.`);
        renderFarmerDashboard(container, user, activeTab, onNavigateTab);
      });
    });

    container.querySelectorAll('[data-edit-prod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prod = Products.getProductById(btn.dataset.editProd);
        if (!prod || prod.farmerId !== user.id) return;
        editingProductId = prod.id;
        renderFarmerDashboard(container, user, activeTab, onNavigateTab);
        const formPanel = container.querySelector('#farmer-section-add-product');
        if (formPanel) formPanel.scrollIntoView({ behavior: 'smooth' });
      });
    });

    container.querySelectorAll('[data-trace-prod], [data-trace-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.traceProd || btn.dataset.traceEdit;
        const prod = Products.getProductById(pid);
        if (!prod || prod.farmerId !== user.id) return;
        selectedTraceProductId = pid;
        if (btn.dataset.traceProd && typeof onNavigateTab === 'function') {
          onNavigateTab('traceability');
        } else {
          renderFarmerDashboard(container, user, activeTab, onNavigateTab);
          const panel = container.querySelector('#farmer-section-traceability');
          if (panel) panel.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    const ftProductSelect = container.querySelector('#ft-product');
    if (ftProductSelect) {
      ftProductSelect.addEventListener('change', () => {
        selectedTraceProductId = ftProductSelect.value;
        renderFarmerDashboard(container, user, activeTab, onNavigateTab);
      });
    }

    const traceForm = container.querySelector('#farmer-traceability-form');
    if (traceForm && Passport) {
      traceForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const productId = container.querySelector('#ft-product').value;
        const mode = container.querySelector('#ft-mode').value;
        const harvestDate = container.querySelector('#ft-date').value;
        const harvestQuantity = Number(container.querySelector('#ft-qty').value);
        const syncProductQty = Boolean(container.querySelector('#ft-sync-qty').checked);
        const lotCode = container.querySelector('#ft-lot').value.trim();
        const farmPhoto = container.querySelector('#ft-farm-photo').value.trim();
        const storageHandling = container.querySelector('#ft-storage').value.trim();

        const checkedPractices = [...container.querySelectorAll('input[name="ft-practice"]:checked')].map((el) => el.value);
        const customRaw = container.querySelector('#ft-custom-practices').value;
        const customPractices = customRaw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const practicesDeclared = Array.from(new Set([...checkedPractices, ...customPractices]));

        const res = Passport.savePassportForFarmer(productId, user, {
          harvestDate,
          harvestQuantity,
          syncProductQty,
          lotCode,
          farmPhoto,
          practicesDeclared,
          storageHandling,
          isNewHarvest: mode === 'harvest'
        });

        if (!res.ok) {
          RS.showToast(res.error || 'Could not update traceability record.', 'error');
          return;
        }
        selectedTraceProductId = productId;
        RS.showToast(mode === 'harvest' ? 'New harvest recorded & synced to Farm Passport!' : 'Traceability record updated & synced!');
        renderFarmerDashboard(container, user, activeTab, onNavigateTab);
      });
    }

    container.querySelectorAll('[data-del-prod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prod = Products.getProductById(btn.dataset.delProd);
        if (!prod || prod.farmerId !== user.id) return;
        if (editingProductId === prod.id) editingProductId = null;
        Products.deleteProduct(prod.id);
        RS.showToast(`Deleted "${prod.name}".`);
        renderFarmerDashboard(container, user, activeTab, onNavigateTab);
      });
    });

    container.querySelectorAll('[data-order-status]').forEach((select) => {
      select.addEventListener('change', () => {
        Orders.updateOrderStatus(select.dataset.orderStatus, select.value);
        RS.showToast(`Order ${select.dataset.orderStatus} updated to "${select.value}".`);
        renderFarmerDashboard(container, user, activeTab, onNavigateTab);
      });
    });

    const profForm = container.querySelector('#farmer-profile-form');
    if (profForm) {
      profForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const nextName = container.querySelector('#fprof-name').value.trim();
        const nextFarm = container.querySelector('#fprof-farm').value.trim();
        const nextPhone = container.querySelector('#fprof-phone').value.trim();
        const nextLoc = container.querySelector('#fprof-location').value.trim();
        const nextAvatar = container.querySelector('#fprof-avatar').value.trim();
        const nextSpec = container.querySelector('#fprof-spec').value.trim();

        const res = Auth.updateProfile({
          name: nextName,
          farmName: nextFarm,
          phone: nextPhone,
          location: nextLoc,
          avatar: nextAvatar || user.avatar,
          specialty: nextSpec
        });

        if (res.ok) {
          const all = Products.getAllProducts().map((p) =>
            p.farmerId === user.id ? { ...p, farmerName: nextName, farmName: nextFarm } : p
          );
          Products.saveAllProducts(all);
          RS.showToast('Farm profile saved.');
          renderFarmerDashboard(container, res.user, activeTab, onNavigateTab);
        }
      });
    }
  }

  function makeChart(id, config) {
    const canvas = document.getElementById(id);
    if (!canvas || typeof global.Chart === 'undefined') return;
    if (chartInstances[id]) {
      chartInstances[id].destroy();
    }
    chartInstances[id] = new global.Chart(canvas.getContext('2d'), config);
  }

  function renderAllCharts(user, myProducts, incomingOrders, insights) {
    // 1. Sales Over Time (grouped by order date)
    const dateMap = {};
    [...incomingOrders]
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .forEach((order) => {
        const label = new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
        const sum = order.items
          .filter((i) => i.farmerId === user.id)
          .reduce((s, i) => s + Number(i.price) * Number(i.qty), 0);
        dateMap[label] = (dateMap[label] || 0) + sum;
      });
    const timeLabels = Object.keys(dateMap).length ? Object.keys(dateMap) : ['No Orders'];
    const timeValues = Object.values(dateMap).length ? Object.values(dateMap) : [0];

    makeChart('chart-sales-time', {
      type: 'line',
      data: {
        labels: timeLabels,
        datasets: [{
          label: 'Revenue (₹)',
          data: timeValues,
          borderColor: '#173F2B',
          backgroundColor: 'rgba(62, 133, 84, 0.16)',
          fill: true,
          tension: 0.3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true } }
      }
    });

    // 2. Orders by Status
    const statusCounts = Orders.ORDER_STATUSES.map(
      (st) => incomingOrders.filter((o) => Orders.normalizeStatus(o.status) === st).length
    );
    makeChart('chart-orders-status', {
      type: 'doughnut',
      data: {
        labels: Orders.ORDER_STATUSES,
        datasets: [{
          data: statusCounts,
          backgroundColor: ['#D49A3A', '#3E8554', '#E8F0E5', '#23583D', '#173F2B']
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 11, font: { size: 11 } } } }
      }
    });

    // 3. Bestselling Products
    const top = insights.topSelling.slice(0, 5);
    makeChart('chart-bestsellers', {
      type: 'bar',
      data: {
        labels: top.length ? top.map((t) => t.name.slice(0, 18)) : ['No Sales Yet'],
        datasets: [{
          label: 'Units Sold',
          data: top.length ? top.map((t) => t.qty) : [0],
          backgroundColor: '#3E8554',
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true } }
      }
    });

    // 4. Category Distribution
    const catMap = {};
    myProducts.forEach((p) => {
      catMap[p.category] = (catMap[p.category] || 0) + 1;
    });
    const catLabels = Object.keys(catMap).length ? Object.keys(catMap) : ['None'];
    const catValues = Object.values(catMap).length ? Object.values(catMap) : [0];
    makeChart('chart-categories', {
      type: 'bar',
      data: {
        labels: catLabels,
        datasets: [{
          label: 'Products',
          data: catValues,
          backgroundColor: '#D49A3A',
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
      }
    });
  }

  global.addEventListener('fz:chartjs-loaded', () => {
    const user = Auth ? Auth.getCurrentUser() : null;
    if (document.getElementById('chart-sales-time') && user && user.role === 'farmer' && lastRenderContext && lastRenderContext.container) {
      renderFarmerDashboard(lastRenderContext.container, user, lastRenderContext.activeTab, lastRenderContext.onNavigateTab);
    }
  });

  global.FarmzyFarmerUI = {
    renderFarmerDashboard
  };
})(window);
