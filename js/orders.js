/* ==========================================================================
   Farmzy — Order Placement, 5-Step Timeline & Reorder Logic
   ========================================================================== */

(function (global) {
  'use strict';

  const RS = global.Farmzy;
  const ORDER_STATUSES = [
    'Order Placed',
    'Confirmed by Farmer',
    'Packed',
    'Dispatched',
    'Delivered'
  ];

  const FARMER_STATUS_OPTIONS = [
    'Order Placed',
    'Confirmed by Farmer',
    'Packed',
    'Dispatched',
    'Delivered'
  ];

  function normalizeStatus(status) {
    if (status === 'Confirmed') return 'Confirmed by Farmer';
    if (status === 'Packed at Farm') return 'Packed';
    return ORDER_STATUSES.includes(status) ? status : 'Order Placed';
  }

  function getOrderStepIndex(status) {
    return Math.max(0, ORDER_STATUSES.indexOf(normalizeStatus(status)));
  }

  function getOrders() {
    return RS.readStorage(RS.STORAGE_KEYS.ORDERS, []);
  }

  function saveOrders(orders) {
    RS.writeStorage(RS.STORAGE_KEYS.ORDERS, orders);
    document.dispatchEvent(new CustomEvent('rs:orders-updated'));
  }

  function generateOrderId() {
    const existingIds = new Set(getOrders().map((o) => o.id));
    let candidate = '';
    do {
      const num = Math.floor(1000 + Math.random() * 9000);
      candidate = `FZ-2026-${num}`;
    } while (existingIds.has(candidate));
    return candidate;
  }

  function placeOrderFromCart(details) {
    const cartState = global.FarmzyCart.getTotals();
    if (!cartState.items.length) {
      return { ok: false, error: 'Your basket is empty.' };
    }

    const currentUser = global.FarmzyAuth ? global.FarmzyAuth.getCurrentUser() : null;
    if (!currentUser) {
      return { ok: false, error: 'Please sign in as a Customer to place your demo order.' };
    }
    if (currentUser.role !== 'buyer') {
      return { ok: false, error: 'Farmer accounts cannot place Customer orders. Please sign in with a Customer account.' };
    }

    const opts = typeof details === 'string' ? { address: details } : (details || {});
    const buyerName = opts.customerName || currentUser.name;
    const buyerPhone = opts.customerPhone || currentUser.phone || '';
    const buyerLocation = opts.address || currentUser.location || RS.getDeliveryLocation();

    const allProducts = global.FarmzyProducts.getAllProducts();

    for (const item of cartState.items) {
      const prod = allProducts.find((p) => p.id === item.productId);
      if (!prod || !prod.available || Number(prod.quantity) <= 0) {
        return { ok: false, error: `"${item.product.name}" is out of stock. Please remove it from your basket.` };
      }
      if (Number(item.qty) > Number(prod.quantity)) {
        return { ok: false, error: `Only ${prod.quantity} ${prod.unit} of "${prod.name}" remaining in stock.` };
      }
    }

    const orderItems = cartState.items.map((item) => {
      const prod = allProducts.find((p) => p.id === item.productId);
      prod.quantity = Math.max(0, Number(prod.quantity) - Number(item.qty));
      if (prod.quantity === 0) {
        prod.available = false;
      }
      return {
        productId: item.product.id,
        name: item.product.name,
        farmerId: item.product.farmerId,
        farmerName: item.product.farmerName,
        price: item.product.price,
        unit: item.product.unit,
        qty: item.qty,
        image: item.product.image
      };
    });

    global.FarmzyProducts.saveAllProducts(allProducts);

    const newOrder = {
      id: generateOrderId(),
      buyerId: currentUser.id,
      buyerName,
      buyerPhone,
      buyerLocation,
      paymentMode: opts.paymentMode || 'Demo Checkout',
      createdAt: new Date().toISOString(),
      status: 'Order Placed',
      subtotal: cartState.subtotal,
      deliveryFee: cartState.deliveryFee,
      total: cartState.total,
      items: orderItems
    };

    const orders = getOrders();
    orders.unshift(newOrder);
    saveOrders(orders);
    global.FarmzyCart.clearCart();

    return { ok: true, order: newOrder };
  }

  function updateOrderStatus(orderId, nextStatus) {
    const orders = getOrders();
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx === -1) return null;
    orders[idx].status = normalizeStatus(nextStatus);
    saveOrders(orders);
    return orders[idx];
  }

  function reorderOrder(orderId) {
    const order = getOrders().find((o) => o.id === orderId);
    if (!order || !global.FarmzyCart || !global.FarmzyProducts) return { added: 0, skipped: 0 };

    let added = 0;
    let skipped = 0;
    order.items.forEach((item) => {
      const prod = global.FarmzyProducts.getProductById(item.productId);
      if (!prod || !prod.available || Number(prod.quantity) <= 0) {
        skipped++;
        return;
      }
      const addQty = Math.min(Number(prod.quantity), Number(item.qty) || 1);
      global.FarmzyCart.addItem(prod.id, addQty);
      added++;
    });

    return { added, skipped };
  }

  function getOrdersForFarmer(farmerId) {
    return getOrders().filter((order) =>
      order.items.some((item) => item.farmerId === farmerId)
    );
  }

  function getOrdersForBuyer(buyerId) {
    if (!buyerId) return [];
    return getOrders().filter((order) => order.buyerId === buyerId);
  }

  global.FarmzyOrders = {
    ORDER_STATUSES,
    FARMER_STATUS_OPTIONS,
    normalizeStatus,
    getOrderStepIndex,
    getOrders,
    placeOrderFromCart,
    updateOrderStatus,
    reorderOrder,
    getOrdersForFarmer,
    getOrdersForBuyer
  };
})(window);
