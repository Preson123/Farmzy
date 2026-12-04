/* ==========================================================================
   Farmzy — Products, Reviews, Compare, Search History & Product Detail Modal
   ========================================================================== */

(function (global) {
  'use strict';

  const RS = global.Farmzy;

  function getAllProducts() {
    return RS.readStorage(RS.STORAGE_KEYS.PRODUCTS, []);
  }

  function saveAllProducts(products) {
    RS.writeStorage(RS.STORAGE_KEYS.PRODUCTS, products);
  }

  function getProductById(id) {
    return getAllProducts().find((p) => p.id === id) || null;
  }

  /* Wishlist */
  function getWishlist() {
    return RS.readStorage(RS.STORAGE_KEYS.WISHLIST, []);
  }

  function isWishlisted(productId) {
    return getWishlist().includes(productId);
  }

  function toggleWishlist(productId) {
    const wishlist = getWishlist();
    const idx = wishlist.indexOf(productId);
    let added = false;

    if (idx === -1) {
      wishlist.push(productId);
      added = true;
    } else {
      wishlist.splice(idx, 1);
    }

    RS.writeStorage(RS.STORAGE_KEYS.WISHLIST, wishlist);
    RS.updateNavUserAndBadges();

    document.querySelectorAll(`[data-wishlist-btn="${productId}"]`).forEach((btn) => {
      btn.classList.toggle('is-active', added);
    });

    RS.showToast(added ? 'Saved to your wishlist.' : 'Removed from wishlist.');
    document.dispatchEvent(new CustomEvent('rs:wishlist-updated'));
    return added;
  }

  function removeUnavailableFromWishlist() {
    const wishlist = getWishlist();
    const all = getAllProducts();
    const filtered = wishlist.filter((id) => {
      const p = all.find((item) => item.id === id);
      return p && p.available && Number(p.quantity) > 0;
    });
    const removedCount = wishlist.length - filtered.length;
    RS.writeStorage(RS.STORAGE_KEYS.WISHLIST, filtered);
    RS.updateNavUserAndBadges();
    document.dispatchEvent(new CustomEvent('rs:wishlist-updated'));
    return removedCount;
  }

  /* Compare (up to 3 items) */
  function getCompareList() {
    return RS.readStorage(RS.STORAGE_KEYS.COMPARE, []);
  }

  function isInCompare(productId) {
    return getCompareList().includes(productId);
  }

  function toggleCompare(productId) {
    const list = getCompareList();
    const idx = list.indexOf(productId);
    let added = false;

    if (idx === -1) {
      if (list.length >= 3) {
        RS.showToast('Compare up to 3 products at a time. Remove one to add another.', 'error');
        return false;
      }
      list.push(productId);
      added = true;
    } else {
      list.splice(idx, 1);
    }

    RS.writeStorage(RS.STORAGE_KEYS.COMPARE, list);
    document.querySelectorAll(`[data-compare-btn="${productId}"]`).forEach((btn) => {
      btn.classList.toggle('is-active', added);
    });
    document.dispatchEvent(new CustomEvent('fz:compare-updated', { detail: list }));
    RS.showToast(added ? 'Added to comparison tray.' : 'Removed from comparison.');
    return added;
  }

  function clearCompare() {
    RS.writeStorage(RS.STORAGE_KEYS.COMPARE, []);
    document.querySelectorAll('[data-compare-btn]').forEach((btn) => btn.classList.remove('is-active'));
    document.dispatchEvent(new CustomEvent('fz:compare-updated', { detail: [] }));
  }

  /* Search History */
  function getSearchHistory() {
    return RS.readStorage(RS.STORAGE_KEYS.SEARCH_HISTORY, []);
  }

  function addSearchHistory(term) {
    const clean = String(term || '').trim();
    if (clean.length < 2) return;
    const prev = getSearchHistory().filter((q) => q.toLowerCase() !== clean.toLowerCase());
    RS.writeStorage(RS.STORAGE_KEYS.SEARCH_HISTORY, [clean, ...prev].slice(0, 6));
  }

  function clearSearchHistory() {
    RS.writeStorage(RS.STORAGE_KEYS.SEARCH_HISTORY, []);
  }

  /* Recently Viewed */
  function recordRecentlyViewed(productId) {
    let recent = RS.readStorage(RS.STORAGE_KEYS.RECENTLY_VIEWED, []);
    recent = [productId, ...recent.filter((id) => id !== productId)].slice(0, 8);
    RS.writeStorage(RS.STORAGE_KEYS.RECENTLY_VIEWED, recent);
  }

  function getRecentlyViewedProducts() {
    const recentIds = RS.readStorage(RS.STORAGE_KEYS.RECENTLY_VIEWED, []);
    const all = getAllProducts();
    return recentIds.map((id) => all.find((p) => p.id === id)).filter(Boolean);
  }

  /* Reviews & Ratings */
  function getReviewsForProduct(productId) {
    const all = RS.readStorage(RS.STORAGE_KEYS.REVIEWS, []);
    return all.filter((r) => r.productId === productId);
  }

  function getAverageRating(productId) {
    const reviews = getReviewsForProduct(productId);
    if (!reviews.length) return { avg: 0, count: 0 };
    const total = reviews.reduce((s, r) => s + Number(r.rating || 0), 0);
    return {
      avg: (total / reviews.length).toFixed(1),
      count: reviews.length
    };
  }

  function addReview(productId, rating, comment, authorName) {
    const all = RS.readStorage(RS.STORAGE_KEYS.REVIEWS, []);
    const newRev = {
      id: 'rev-' + Date.now(),
      productId,
      author: authorName || 'Farmzy Customer',
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      comment: String(comment || '').trim(),
      createdAt: new Date().toISOString()
    };
    all.unshift(newRev);
    RS.writeStorage(RS.STORAGE_KEYS.REVIEWS, all);
    document.dispatchEvent(new CustomEvent('rs:products-updated'));
    return newRev;
  }

  function getAvailabilityMeta(product) {
    if (!product.available || Number(product.quantity) <= 0) {
      return { label: 'Out of Stock', cls: 'status-pill--out' };
    }
    if (Number(product.quantity) <= 25) {
      return { label: `Low Stock (${product.quantity} ${product.unit})`, cls: 'status-pill--low' };
    }
    return { label: `${product.quantity} ${product.unit} left`, cls: 'status-pill--available' };
  }

  function getCartQtyForProduct(productId) {
    const cart = RS.readStorage(RS.STORAGE_KEYS.CART, []);
    const found = cart.find((item) => item.productId === productId);
    return found ? Number(found.qty) || 0 : 0;
  }

  function buildCardActionControl(product) {
    const isUnavailable = !product.available || Number(product.quantity) <= 0;
    if (isUnavailable) {
      return `<button type="button" class="btn btn--ghost btn--sm" disabled style="opacity:0.55;cursor:not-allowed;">Out of Stock</button>`;
    }

    const inCartQty = getCartQtyForProduct(product.id);
    if (inCartQty > 0) {
      return `
        <div class="card-qty-stepper" data-stepper-for="${RS.escapeHTML(product.id)}">
          <button type="button" data-card-dec="${RS.escapeHTML(product.id)}" aria-label="Decrease quantity">-</button>
          <span>${inCartQty}</span>
          <button type="button" data-card-inc="${RS.escapeHTML(product.id)}" aria-label="Increase quantity">+</button>
        </div>
      `;
    }

    return `
      <button type="button" class="btn btn--primary btn--sm card-add-btn" data-add-cart="${RS.escapeHTML(product.id)}">
        <i data-lucide="plus" style="width:14px;height:14px;"></i>
        Add
      </button>
    `;
  }

  function buildProductCardHTML(product) {
    const wishActive = isWishlisted(product.id) ? 'is-active' : '';
    const compareActive = isInCompare(product.id) ? 'is-active' : '';
    const avail = getAvailabilityMeta(product);
    const ratingInfo = getAverageRating(product.id);
    const hasDeal = Number(product.mrp) > Number(product.price);

    return `
      <article class="product-card" data-product-id="${RS.escapeHTML(product.id)}">
        <div class="product-card__media" data-open-product="${RS.escapeHTML(product.id)}">
          <img src="${RS.escapeHTML(product.image)}" alt="${RS.escapeHTML(product.name)}" loading="lazy" onerror="this.onerror=null;this.src='${RS.FALLBACK_IMAGE}';">
          ${product.grade ? `<span class="product-card__badge">${RS.escapeHTML(product.grade)}</span>` : ''}
          <button type="button" class="product-card__compare ${compareActive}" data-compare-btn="${RS.escapeHTML(product.id)}" title="Compare product" aria-label="Compare product">
            <i data-lucide="scale" style="width:15px;height:15px;"></i>
          </button>
          <button type="button" class="product-card__wishlist ${wishActive}" data-wishlist-btn="${RS.escapeHTML(product.id)}" title="Save to wishlist" aria-label="Toggle wishlist">
            <i data-lucide="heart" style="width:16px;height:16px;"></i>
          </button>
        </div>
        <div class="product-card__body">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <span class="product-card__category">${RS.escapeHTML(product.category)}</span>
            ${
              ratingInfo.count > 0
                ? `<span style="font-size:0.75rem;font-weight:700;color:var(--rs-gold-dark);display:inline-flex;align-items:center;gap:3px;">★ ${ratingInfo.avg} (${ratingInfo.count})</span>`
                : ''
            }
          </div>
          <h3 class="product-card__title" data-open-product="${RS.escapeHTML(product.id)}">${RS.escapeHTML(product.name)}</h3>
          <div class="product-card__farmer">
            <i data-lucide="map-pin" style="width:13px;height:13px;color:var(--rs-green);flex-shrink:0;"></i>
            <span>${RS.escapeHTML(product.farmName || product.farmerName)} · ${RS.escapeHTML(product.location)}</span>
          </div>
          <div class="product-card__meta-row">
            <span class="status-pill ${avail.cls}">${RS.escapeHTML(avail.label)}</span>
            <span>Unit: ${RS.escapeHTML(product.unit)}</span>
          </div>
          <button type="button" class="product-card__passport-btn" data-open-passport="${RS.escapeHTML(product.id)}">
            <i data-lucide="qr-code" style="width:13px;height:13px;"></i>
            <span>View Farm Passport</span>
          </button>
          <div class="product-card__footer">
            <div class="product-card__price">
              ${RS.formatINR(product.price)}
              ${hasDeal ? `<s style="font-size:0.78rem;color:var(--rs-text-muted);font-weight:500;margin-left:3px;">${RS.formatINR(product.mrp)}</s>` : ''}
              <span>/ ${RS.escapeHTML(product.unit)}</span>
            </div>
            <div class="product-card__actions" data-card-action-slot="${RS.escapeHTML(product.id)}" data-rendered-qty="${(!product.available || Number(product.quantity) <= 0) ? 'oos' : getCartQtyForProduct(product.id)}">
              ${buildCardActionControl(product)}
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function syncCardActionSlots() {
    let updated = false;
    document.querySelectorAll('[data-card-action-slot]').forEach((slot) => {
      const product = getProductById(slot.dataset.cardActionSlot);
      if (!product) return;
      const qtyKey = (!product.available || Number(product.quantity) <= 0)
        ? 'oos'
        : String(getCartQtyForProduct(product.id));
      if (slot.dataset.renderedQty !== qtyKey) {
        slot.dataset.renderedQty = qtyKey;
        slot.innerHTML = buildCardActionControl(product);
        updated = true;
      }
    });
    if (updated) RS.renderIcons();
  }

  function bindProductGridEvents(containerEl) {
    if (!containerEl || containerEl.dataset.rsBound) return;
    containerEl.dataset.rsBound = '1';

    containerEl.addEventListener('click', (e) => {
      const wishBtn = e.target.closest('[data-wishlist-btn]');
      if (wishBtn) {
        e.stopPropagation();
        toggleWishlist(wishBtn.dataset.wishlistBtn);
        return;
      }

      const cmpBtn = e.target.closest('[data-compare-btn]');
      if (cmpBtn) {
        e.stopPropagation();
        toggleCompare(cmpBtn.dataset.compareBtn);
        return;
      }

      if (e.target.closest('[data-open-passport]')) {
        return;
      }

      const cartBtn = e.target.closest('[data-add-cart]');
      if (cartBtn) {
        e.stopPropagation();
        const product = getProductById(cartBtn.dataset.addCart);
        if (product && global.FarmzyCart) {
          global.FarmzyCart.addItem(product.id, product.minOrder || 1);
          syncCardActionSlots();
        }
        return;
      }

      const decBtn = e.target.closest('[data-card-dec]');
      if (decBtn) {
        e.stopPropagation();
        if (global.FarmzyCart) {
          global.FarmzyCart.updateQty(decBtn.dataset.cardDec, -1);
          syncCardActionSlots();
        }
        return;
      }

      const incBtn = e.target.closest('[data-card-inc]');
      if (incBtn) {
        e.stopPropagation();
        if (global.FarmzyCart) {
          global.FarmzyCart.updateQty(incBtn.dataset.cardInc, 1);
          syncCardActionSlots();
        }
        return;
      }

      const openTrigger = e.target.closest('[data-open-product]');
      if (openTrigger) {
        openProductModal(openTrigger.dataset.openProduct);
      }
    });
  }

  function ensureProductModalDOM() {
    if (document.getElementById('rs-product-modal')) return;

    const modal = document.createElement('div');
    modal.id = 'rs-product-modal';
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-card" style="max-width:860px;" role="dialog" aria-modal="true" aria-labelledby="rs-modal-title">
        <button type="button" class="modal-close" id="rs-modal-close" aria-label="Close product details">
          <i data-lucide="x" style="width:18px;height:18px;"></i>
        </button>
        <div id="rs-modal-body"></div>
      </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('#rs-modal-close')) {
        closeProductModal();
      }
    });
  }

  function closeProductModal() {
    const modal = document.getElementById('rs-product-modal');
    if (modal) modal.classList.remove('is-open');
  }

  function openProductModal(productId) {
    const product = getProductById(productId);
    if (!product) return;

    recordRecentlyViewed(product.id);
    ensureProductModalDOM();

    const modal = document.getElementById('rs-product-modal');
    const body = document.getElementById('rs-modal-body');
    const avail = getAvailabilityMeta(product);
    const wishActive = isWishlisted(product.id);
    const cmpActive = isInCompare(product.id);
    const isUnavailable = !product.available || Number(product.quantity) <= 0;
    const minQty = Number(product.minOrder) || 1;
    const reviews = getReviewsForProduct(product.id);
    const ratingInfo = getAverageRating(product.id);
    const hasDeal = Number(product.mrp) > Number(product.price);

    const farmerUser = RS.readStorage(RS.STORAGE_KEYS.USERS, []).find((u) => u.id === product.farmerId);
    const related = getAllProducts()
      .filter((p) => p.id !== product.id && (p.category === product.category || p.farmerId === product.farmerId))
      .slice(0, 3);

    body.innerHTML = `
      <div class="product-modal-grid">
        <div class="product-modal-media">
          <img src="${RS.escapeHTML(product.image)}" alt="${RS.escapeHTML(product.name)}" onerror="this.onerror=null;this.src='${RS.FALLBACK_IMAGE}';">
        </div>
        <div class="product-modal-content">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-right:32px;flex-wrap:wrap;">
            <span class="product-card__category">${RS.escapeHTML(product.category)}</span>
            <span class="status-pill ${avail.cls}">${RS.escapeHTML(avail.label)}</span>
          </div>
          <h2 id="rs-modal-title" style="font-size:1.65rem;">${RS.escapeHTML(product.name)}</h2>
          <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;">
            <span style="font-size:1.5rem;font-weight:700;color:var(--rs-green-dark);">
              ${RS.formatINR(product.price)} <span style="font-size:0.9rem;font-weight:500;color:var(--rs-text-muted);">per ${RS.escapeHTML(product.unit)}</span>
            </span>
            ${hasDeal ? `<s style="color:var(--rs-text-muted);font-size:0.95rem;">${RS.formatINR(product.mrp)}</s>` : ''}
            ${ratingInfo.count ? `<span style="font-size:0.86rem;font-weight:700;color:var(--rs-gold-dark);">★ ${ratingInfo.avg} (${ratingInfo.count} reviews)</span>` : ''}
          </div>
          <p style="font-size:0.94rem;color:var(--rs-text-muted);">${RS.escapeHTML(product.description)}</p>

          <!-- Transparent Farmer & Origin Card -->
          <div style="background:var(--rs-cream);border:1px solid var(--rs-border);border-radius:var(--radius-md);padding:14px;display:grid;gap:8px;font-size:0.86rem;">
            <div style="display:flex;align-items:center;gap:10px;">
              ${farmerUser && farmerUser.avatar ? `<img src="${RS.escapeHTML(farmerUser.avatar)}" alt="" style="width:38px;height:38px;border-radius:50%;object-fit:cover;" onerror="this.style.display='none';">` : ''}
              <div>
                <strong>${RS.escapeHTML(product.farmerName)}</strong> · ${RS.escapeHTML(product.farmName || 'Partner Farm')}
                <div style="font-size:0.78rem;color:var(--rs-text-muted);">${RS.escapeHTML(product.location)}${farmerUser && farmerUser.experience ? ` · ${RS.escapeHTML(farmerUser.experience)} farming` : ''}</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;color:var(--rs-text-muted);">
              <i data-lucide="calendar" style="width:15px;height:15px;color:var(--rs-green);"></i>
              <span><strong>Harvest Batch:</strong> ${RS.escapeHTML(product.harvestDate || 'Fresh Harvest')} · ${RS.escapeHTML(product.grade || 'Standard Grade')}</span>
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
            <label for="rs-modal-qty" style="font-size:0.86rem;font-weight:600;">Qty (${RS.escapeHTML(product.unit)}):</label>
            <input type="number" id="rs-modal-qty" min="${minQty}" max="${Math.max(minQty, product.quantity)}" value="${minQty}" style="width:88px;padding:8px 10px;border:1.5px solid var(--rs-border);border-radius:var(--radius-sm);font-weight:600;" ${isUnavailable ? 'disabled' : ''}>
            <span style="font-size:0.8rem;color:var(--rs-text-muted);">Min order: ${minQty} ${RS.escapeHTML(product.unit)}</span>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" id="rs-modal-add-cart" class="btn btn--primary" style="flex:1;" ${isUnavailable ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}>
              <i data-lucide="shopping-basket" style="width:16px;height:16px;"></i>
              ${isUnavailable ? 'Out of Stock' : 'Add to Cart'}
            </button>
            <button type="button" id="rs-modal-compare" class="btn btn--ghost btn--sm">
              <i data-lucide="scale" style="width:15px;height:15px;"></i>
              <span>${cmpActive ? 'Comparing' : 'Compare'}</span>
            </button>
            <button type="button" id="rs-modal-wish" class="btn btn--outline btn--sm">
              <i data-lucide="heart" style="width:15px;height:15px;"></i>
              <span>${wishActive ? 'Wishlisted' : 'Save'}</span>
            </button>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:4px;flex-wrap:wrap;">
            <button type="button" id="rs-modal-trace" class="btn btn--gold btn--sm" data-open-passport="${RS.escapeHTML(product.id)}" style="width:100%;">
              <i data-lucide="qr-code" style="width:15px;height:15px;"></i>
              <span>Trace this Product (View Farm Passport)</span>
            </button>
          </div>
        </div>
      </div>

      <div style="padding:20px 28px 26px;border-top:1px solid var(--rs-border);background:var(--rs-cream);display:grid;gap:20px;">
        <!-- Customer Reviews -->
        <div>
          <h3 style="font-size:1.1rem;margin-bottom:10px;">Customer Reviews (${reviews.length})</h3>
          ${
            reviews.length === 0
              ? `<p style="font-size:0.86rem;color:var(--rs-text-muted);">No customer reviews yet for this harvest.</p>`
              : `<div style="display:grid;gap:8px;">
                  ${reviews
                    .slice(0, 3)
                    .map(
                      (r) => `
                    <div style="background:var(--rs-white);border:1px solid var(--rs-border);border-radius:var(--radius-sm);padding:10px 14px;font-size:0.85rem;">
                      <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
                        <strong>${RS.escapeHTML(r.author)}</strong>
                        <span style="color:var(--rs-gold-dark);font-weight:700;">${'★'.repeat(r.rating)}</span>
                      </div>
                      <p style="color:var(--rs-text-muted);">${RS.escapeHTML(r.comment)}</p>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
          }
        </div>

        <!-- Related Products -->
        ${
          related.length
            ? `<div>
                <h3 style="font-size:1.1rem;margin-bottom:10px;">Related Farm Produce</h3>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;">
                  ${related
                    .map(
                      (rel) => `
                    <button type="button" data-switch-modal="${RS.escapeHTML(rel.id)}" style="background:var(--rs-white);border:1px solid var(--rs-border);border-radius:var(--radius-md);padding:10px;display:flex;align-items:center;gap:10px;text-align:left;">
                      <img src="${RS.escapeHTML(rel.image)}" alt="" style="width:48px;height:48px;border-radius:8px;object-fit:cover;" onerror="this.onerror=null;this.src='${RS.FALLBACK_IMAGE}';">
                      <div style="min-width:0;">
                        <div style="font-weight:700;font-size:0.85rem;color:var(--rs-green-dark);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${RS.escapeHTML(rel.name)}</div>
                        <div style="font-size:0.78rem;color:var(--rs-text-muted);">${RS.formatINR(rel.price)} / ${RS.escapeHTML(rel.unit)}</div>
                      </div>
                    </button>
                  `
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }
      </div>
    `;

    modal.classList.add('is-open');
    RS.renderIcons();

    const addCartBtn = document.getElementById('rs-modal-add-cart');
    if (addCartBtn && !isUnavailable) {
      addCartBtn.addEventListener('click', () => {
        const qtyInput = document.getElementById('rs-modal-qty');
        const qty = Math.max(minQty, Number(qtyInput ? qtyInput.value : minQty) || minQty);
        if (global.FarmzyCart) {
          global.FarmzyCart.addItem(product.id, qty);
          syncCardActionSlots();
          closeProductModal();
        }
      });
    }

    const cmpBtn = document.getElementById('rs-modal-compare');
    if (cmpBtn) {
      cmpBtn.addEventListener('click', () => {
        const nowActive = toggleCompare(product.id);
        const span = cmpBtn.querySelector('span');
        if (span) span.textContent = nowActive ? 'Comparing' : 'Compare';
      });
    }

    const wishBtn = document.getElementById('rs-modal-wish');
    if (wishBtn) {
      wishBtn.addEventListener('click', () => {
        const nowActive = toggleWishlist(product.id);
        const span = wishBtn.querySelector('span');
        if (span) span.textContent = nowActive ? 'Wishlisted' : 'Save';
      });
    }

    body.querySelectorAll('[data-switch-modal]').forEach((btn) => {
      btn.addEventListener('click', () => openProductModal(btn.dataset.switchModal));
    });
  }

  function openCompareModal() {
    const ids = getCompareList();
    const products = ids.map((id) => getProductById(id)).filter(Boolean);
    if (!products.length) {
      RS.showToast('Select 2 or 3 products using the scale icon to compare.', 'error');
      return;
    }

    let modal = document.getElementById('fz-compare-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'fz-compare-modal';
      modal.className = 'modal-backdrop';
      modal.innerHTML = `
        <div class="modal-card" style="max-width:900px;padding:28px;" role="dialog" aria-modal="true" aria-labelledby="fz-compare-title">
          <button type="button" class="modal-close" id="fz-compare-close" aria-label="Close comparison">
            <i data-lucide="x" style="width:18px;height:18px;"></i>
          </button>
          <div id="fz-compare-body"></div>
        </div>
      `;
      document.body.appendChild(modal);
      modal.addEventListener('click', (e) => {
        if (e.target === modal || e.target.closest('#fz-compare-close')) {
          modal.classList.remove('is-open');
        }
      });
    }

    const body = document.getElementById('fz-compare-body');
    body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:18px;padding-right:34px;flex-wrap:wrap;">
        <div>
          <span class="section-eyebrow" style="margin-bottom:6px;">Side-by-Side Comparison</span>
          <h2 id="fz-compare-title" style="font-size:1.55rem;">Compare Selected Produce (${products.length})</h2>
        </div>
        <button type="button" id="fz-compare-clear-all" class="btn btn--ghost btn--sm">Clear Comparison</button>
      </div>
      <div class="table-wrap">
        <table class="rs-table">
          <thead>
            <tr>
              <th>Attribute</th>
              ${products.map((p) => `<th>${RS.escapeHTML(p.name)}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Photo</strong></td>
              ${products.map((p) => `<td><img src="${RS.escapeHTML(p.image)}" alt="" style="width:84px;height:62px;object-fit:cover;border-radius:8px;" onerror="this.onerror=null;this.src='${RS.FALLBACK_IMAGE}';"></td>`).join('')}
            </tr>
            <tr>
              <td><strong>Price per Unit</strong></td>
              ${products.map((p) => `<td><strong style="color:var(--rs-green-dark);">${RS.formatINR(p.price)}</strong> / ${RS.escapeHTML(p.unit)}</td>`).join('')}
            </tr>
            <tr>
              <td><strong>Farm &amp; Grower</strong></td>
              ${products.map((p) => `<td>${RS.escapeHTML(p.farmName || p.farmerName)}<br><span style="font-size:0.78rem;color:var(--rs-text-muted);">${RS.escapeHTML(p.farmerName)}</span></td>`).join('')}
            </tr>
            <tr>
              <td><strong>Farm Location</strong></td>
              ${products.map((p) => `<td>${RS.escapeHTML(p.location)}</td>`).join('')}
            </tr>
            <tr>
              <td><strong>Availability</strong></td>
              ${products.map((p) => { const a = getAvailabilityMeta(p); return `<td><span class="status-pill ${a.cls}">${RS.escapeHTML(a.label)}</span></td>`; }).join('')}
            </tr>
            <tr>
              <td><strong>Description</strong></td>
              ${products.map((p) => `<td style="font-size:0.82rem;color:var(--rs-text-muted);max-width:220px;">${RS.escapeHTML(p.description)}</td>`).join('')}
            </tr>
            <tr>
              <td><strong>Action</strong></td>
              ${products
                .map((p) => {
                  const unavail = !p.available || Number(p.quantity) <= 0;
                  return `
                    <td>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <button type="button" class="btn btn--primary btn--sm" data-cmp-add="${RS.escapeHTML(p.id)}" ${unavail ? 'disabled style="opacity:0.5;"' : ''}>Add</button>
                        <button type="button" class="btn btn--ghost btn--sm" data-cmp-rem="${RS.escapeHTML(p.id)}">Remove</button>
                      </div>
                    </td>
                  `;
                })
                .join('')}
            </tr>
          </tbody>
        </table>
      </div>
    `;

    modal.classList.add('is-open');
    RS.renderIcons();

    document.getElementById('fz-compare-clear-all').addEventListener('click', () => {
      clearCompare();
      modal.classList.remove('is-open');
    });

    body.querySelectorAll('[data-cmp-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (global.FarmzyCart) global.FarmzyCart.addItem(btn.dataset.cmpAdd, 1);
      });
    });

    body.querySelectorAll('[data-cmp-rem]').forEach((btn) => {
      btn.addEventListener('click', () => {
        toggleCompare(btn.dataset.cmpRem);
        if (getCompareList().length === 0) {
          modal.classList.remove('is-open');
        } else {
          openCompareModal();
        }
      });
    });
  }

  function addProduct(productInput) {
    const products = getAllProducts();
    const newProduct = {
      id: 'prod-' + Date.now(),
      popularity: 80,
      available: true,
      featured: false,
      isRecent: true,
      minOrder: 1,
      harvestDate: new Date().toISOString().slice(0, 10),
      listingDate: new Date().toISOString().slice(0, 10),
      grade: 'Grade A • Farm Direct',
      ...productInput,
      price: Number(productInput.price) || 0,
      quantity: Number(productInput.quantity) || 0
    };
    products.unshift(newProduct);
    saveAllProducts(products);
    if (global.FarmzyPassport) {
      const currentUser = global.FarmzyAuth ? global.FarmzyAuth.getCurrentUser() : null;
      const actor = currentUser && currentUser.id === newProduct.farmerId
        ? currentUser
        : { id: newProduct.farmerId, role: 'farmer', name: newProduct.farmerName, location: newProduct.location };
      global.FarmzyPassport.savePassportForFarmer(newProduct.id, actor, {
        harvestDate: newProduct.harvestDate,
        harvestQuantity: newProduct.quantity,
        practicesDeclared: productInput.practicesDeclared || ['Farmer-Declared Direct Harvest', 'Field-Sorted & Packed on Farm'],
        storageHandling: productInput.storageHandling || 'Graded and held in cool ventilated farm storage prior to dispatch.',
        isNewHarvest: true
      });
    }
    document.dispatchEvent(new CustomEvent('rs:products-updated'));
    return newProduct;
  }

  function updateProduct(productId, updates) {
    const products = getAllProducts();
    const idx = products.findIndex((p) => p.id === productId);
    if (idx === -1) return null;
    const nextQty = updates.quantity !== undefined ? Math.max(0, Number(updates.quantity) || 0) : Number(products[idx].quantity);
    const nextAvail = nextQty === 0 ? false : (updates.available !== undefined ? Boolean(updates.available) : products[idx].available);
    products[idx] = {
      ...products[idx],
      ...updates,
      price: updates.price !== undefined ? Math.max(1, Number(updates.price) || 1) : products[idx].price,
      quantity: nextQty,
      minOrder: updates.minOrder !== undefined ? Math.max(1, Number(updates.minOrder) || 1) : (products[idx].minOrder || 1),
      available: nextAvail
    };
    saveAllProducts(products);
    document.dispatchEvent(new CustomEvent('rs:products-updated'));
    return products[idx];
  }

  function deleteProduct(productId) {
    const products = getAllProducts().filter((p) => p.id !== productId);
    saveAllProducts(products);

    const cart = RS.readStorage(RS.STORAGE_KEYS.CART, []);
    const nextCart = cart.filter((i) => i.productId !== productId);
    if (nextCart.length !== cart.length) {
      RS.writeStorage(RS.STORAGE_KEYS.CART, nextCart);
      document.dispatchEvent(new CustomEvent('rs:cart-updated', { detail: nextCart }));
    }

    const wishlist = RS.readStorage(RS.STORAGE_KEYS.WISHLIST, []);
    const nextWishlist = wishlist.filter((id) => id !== productId);
    if (nextWishlist.length !== wishlist.length) {
      RS.writeStorage(RS.STORAGE_KEYS.WISHLIST, nextWishlist);
      document.dispatchEvent(new CustomEvent('rs:wishlist-updated'));
    }

    const cmp = getCompareList();
    const nextCmp = cmp.filter((id) => id !== productId);
    if (nextCmp.length !== cmp.length) {
      RS.writeStorage(RS.STORAGE_KEYS.COMPARE, nextCmp);
      document.dispatchEvent(new CustomEvent('fz:compare-updated', { detail: nextCmp }));
    }

    const recent = RS.readStorage(RS.STORAGE_KEYS.RECENTLY_VIEWED, []);
    const nextRecent = recent.filter((id) => id !== productId);
    if (nextRecent.length !== recent.length) {
      RS.writeStorage(RS.STORAGE_KEYS.RECENTLY_VIEWED, nextRecent);
    }

    if (global.FarmzyPassport) {
      global.FarmzyPassport.deletePassportForProduct(productId);
    }

    RS.updateNavUserAndBadges();
    document.dispatchEvent(new CustomEvent('rs:products-updated'));
  }

  document.addEventListener('rs:cart-updated', syncCardActionSlots);

  global.FarmzyProducts = {
    getAllProducts,
    saveAllProducts,
    getProductById,
    getWishlist,
    isWishlisted,
    toggleWishlist,
    removeUnavailableFromWishlist,
    getCompareList,
    isInCompare,
    toggleCompare,
    clearCompare,
    openCompareModal,
    getSearchHistory,
    addSearchHistory,
    clearSearchHistory,
    recordRecentlyViewed,
    getRecentlyViewedProducts,
    getReviewsForProduct,
    getAverageRating,
    addReview,
    getAvailabilityMeta,
    buildProductCardHTML,
    syncCardActionSlots,
    bindProductGridEvents,
    openProductModal,
    closeProductModal,
    addProduct,
    updateProduct,
    deleteProduct
  };
})(window);
