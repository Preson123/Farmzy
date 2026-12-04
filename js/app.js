/* ==========================================================================
   Farmzy — Shared Application State, Brand Config, Seed Data & Core UI
   Note: Frontend demonstration using LocalStorage only (not production security).
   ========================================================================== */

(function (global) {
  'use strict';

  const BRAND_CONFIG = {
    name: 'Farmzy',
    slogan: 'Freshness from farms. Delivered to you.',
    tagline: 'Agricultural Grocery Marketplace Connecting Farmers & Buyers',
    email: 'namaste@farmzy.demo',
    phone: '+91 80 4120 7788',
    location: 'Bengaluru & Mandya Agri-Hub, Karnataka',
    currency: '₹'
  };

  const STORAGE_KEYS = {
    USERS: 'fz_users',
    CURRENT_USER: 'fz_current_user',
    PRODUCTS: 'fz_products',
    CART: 'fz_cart',
    WISHLIST: 'fz_wishlist',
    ORDERS: 'fz_orders',
    RECENTLY_VIEWED: 'fz_recently_viewed',
    DELIVERY_LOCATION: 'fz_delivery_location',
    SAVED_ADDRESSES: 'fz_saved_addresses',
    SEARCH_HISTORY: 'fz_search_history',
    COMPARE: 'fz_compare',
    REVIEWS: 'fz_reviews',
    PASSPORTS: 'fz_passports',
    SEEDED: 'fz_seeded_v5'
  };

  const DEMO_LOCATIONS = [
    'Indiranagar, Bengaluru 560038',
    'Koramangala, Bengaluru 560034',
    'Bandra West, Mumbai 400050',
    'Kothrud, Pune 411038',
    'Jubilee Hills, Hyderabad 500033',
    'Sector 17, Chandigarh 160017'
  ];

  const SHOP_CATEGORIES = [
    'Vegetables',
    'Fruits',
    'Rice & Grains',
    'Pulses & Lentils',
    'Dairy & Eggs',
    'Spices & Masalas',
    'Flour & Millets',
    'Oils',
    'Dry Fruits',
    'Organic Produce',
    'Seasonal Harvest'
  ];

  const FALLBACK_IMAGE = 'assets/images/produce-placeholder.svg';

  const SEED_USERS = [
    {
      id: 'farmer-1',
      name: 'Ramesh Gowda',
      email: 'ramesh@farmzy.in',
      password: 'demo123',
      role: 'farmer',
      location: 'Mandya, Karnataka',
      phone: '+91 98450 11223',
      farmName: 'Kaveri Natural Farms',
      specialty: 'Farm-Fresh Vegetables, Sugarcane Jaggery & Spices',
      experience: '14 years',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80'
    },
    {
      id: 'farmer-2',
      name: 'Lakshmi Devi',
      email: 'lakshmi@farmzy.in',
      password: 'demo123',
      role: 'farmer',
      location: 'Nashik, Maharashtra',
      phone: '+91 98220 44556',
      farmName: 'Sahyadri Harvest Collective',
      specialty: 'Red Onions, Alphonso Mangoes, Pulses & Cold-Pressed Oils',
      experience: '11 years',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80'
    },
    {
      id: 'farmer-3',
      name: 'Harpreet Singh',
      email: 'harpreet@farmzy.in',
      password: 'demo123',
      role: 'farmer',
      location: 'Ludhiana, Punjab',
      phone: '+91 98140 77889',
      farmName: 'Satluj Grain & Dairy Co-op',
      specialty: 'Basmati Rice, Whole Wheat Atta, Millets, Dairy & Dry Fruits',
      experience: '18 years',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80'
    },
    {
      id: 'buyer-1',
      name: 'Ananya Sharma',
      email: 'ananya@farmzy.in',
      password: 'demo123',
      role: 'buyer',
      location: 'Indiranagar, Bengaluru 560038',
      phone: '+91 99001 33445',
      businessName: 'GreenBasket Kitchens',
      buyerType: 'Household & Restaurant Buyer'
    }
  ];

  const SEED_PRODUCTS = [
    {
      id: 'prod-101',
      name: 'Nati Farm Tomatoes',
      category: 'Vegetables',
      price: 34,
      mrp: 42,
      unit: 'kg',
      quantity: 450,
      minOrder: 1,
      farmerId: 'farmer-1',
      farmerName: 'Ramesh Gowda',
      farmName: 'Kaveri Natural Farms',
      location: 'Mandya, Karnataka',
      harvestDate: 'Picked Yesterday',
      grade: 'Grade A',
      popularity: 96,
      bestseller: true,
      farmerPick: true,
      available: true,
      description: 'Vine-ripened desi Nati tomatoes grown in compost-enriched soil along the Kaveri basin.',
      image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-102',
      name: 'Nashik Red Onions',
      category: 'Vegetables',
      price: 28,
      mrp: 35,
      unit: 'kg',
      quantity: 1200,
      minOrder: 1,
      farmerId: 'farmer-2',
      farmerName: 'Lakshmi Devi',
      farmName: 'Sahyadri Harvest Collective',
      location: 'Nashik, Maharashtra',
      harvestDate: 'Cured Lot',
      grade: 'Export Grade 55mm+',
      popularity: 98,
      bestseller: true,
      available: true,
      description: 'Crisp, deep-crimson Nashik red onions with strong flavour and long shelf life.',
      image: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-108',
      name: 'Fresh Green Okra (Bhindi)',
      category: 'Vegetables',
      price: 42,
      unit: 'kg',
      quantity: 190,
      minOrder: 1,
      farmerId: 'farmer-1',
      farmerName: 'Ramesh Gowda',
      farmName: 'Kaveri Natural Farms',
      location: 'Mandya, Karnataka',
      harvestDate: 'Picked Today',
      grade: 'Tender Pods',
      popularity: 85,
      isRecent: true,
      available: true,
      description: 'Tender, bright green okra pods hand-sorted at dawn and packed in ventilated crates.',
      image: 'https://images.unsplash.com/photo-1604977042946-1eecc30f269e?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-103',
      name: 'Ratnagiri Alphonso Mangoes',
      category: 'Fruits',
      price: 680,
      mrp: 760,
      unit: 'dozen',
      quantity: 85,
      minOrder: 1,
      farmerId: 'farmer-2',
      farmerName: 'Lakshmi Devi',
      farmName: 'Sahyadri Harvest Collective',
      location: 'Ratnagiri, Maharashtra',
      harvestDate: 'Picked This Week',
      grade: 'GI-Tagged',
      popularity: 99,
      bestseller: true,
      farmerPick: true,
      available: true,
      description: 'Naturally hay-ripened Alphonso (Hapus) mangoes straight from coastal orchards with rich aroma and saffron-gold pulp.',
      image: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-109',
      name: 'Bhagwa Pomegranates',
      category: 'Fruits',
      price: 145,
      unit: 'kg',
      quantity: 260,
      minOrder: 1,
      farmerId: 'farmer-2',
      farmerName: 'Lakshmi Devi',
      farmName: 'Sahyadri Harvest Collective',
      location: 'Solapur, Maharashtra',
      harvestDate: 'Picked 2 Days Ago',
      grade: 'Ruby Arils • 250g+',
      popularity: 90,
      available: true,
      description: 'Juicy ruby-red Bhagwa pomegranates grown using drip irrigation and careful orchard care.',
      image: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-111',
      name: 'Yelakki Farm Bananas',
      category: 'Fruits',
      price: 68,
      unit: 'kg',
      quantity: 340,
      minOrder: 1,
      farmerId: 'farmer-1',
      farmerName: 'Ramesh Gowda',
      farmName: 'Kaveri Natural Farms',
      location: 'Mysuru, Karnataka',
      harvestDate: 'Fresh Bunches',
      grade: 'Sweet Petite',
      popularity: 87,
      available: true,
      description: 'Fragrant, honey-sweet Yelakki bananas cut at optimal maturity and naturally ripened.',
      image: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-117',
      name: 'Coorg Mandarin Oranges (Seasonal)',
      category: 'Fruits',
      price: 110,
      unit: 'kg',
      quantity: 0,
      minOrder: 1,
      farmerId: 'farmer-1',
      farmerName: 'Ramesh Gowda',
      farmName: 'Kaveri Natural Farms',
      location: 'Kodagu, Karnataka',
      harvestDate: 'Next Batch Soon',
      grade: 'GI-Tagged',
      popularity: 82,
      available: false,
      description: 'Loose-jacket Coorg mandarin oranges from Kodagu hill slopes. Currently sold out until the next seasonal picking.',
      image: 'https://images.unsplash.com/photo-1547514701-42782101795e?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-104',
      name: 'Aged Traditional Basmati Rice',
      category: 'Rice & Grains',
      price: 125,
      mrp: 145,
      unit: 'kg',
      quantity: 640,
      minOrder: 1,
      farmerId: 'farmer-3',
      farmerName: 'Harpreet Singh',
      farmName: 'Satluj Grain & Dairy Co-op',
      location: 'Ludhiana, Punjab',
      harvestDate: '12-Month Aged',
      grade: 'Extra Long Grain',
      popularity: 94,
      bestseller: true,
      available: true,
      description: 'Aromatic 1121 Basmati rice aged for 12 months and custom-milled on farm for fluffy non-sticky grains.',
      image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-118',
      name: 'Mandya Sona Masoori Rice',
      category: 'Rice & Grains',
      price: 68,
      unit: 'kg',
      quantity: 820,
      minOrder: 5,
      farmerId: 'farmer-1',
      farmerName: 'Ramesh Gowda',
      farmName: 'Kaveri Natural Farms',
      location: 'Mandya, Karnataka',
      harvestDate: 'Aged Harvest Lot',
      grade: 'Raw • Low Starch',
      popularity: 88,
      isRecent: true,
      available: true,
      description: 'Lightweight aromatic Sona Masoori rice grown along the Kaveri river basin, suited for daily home meals.',
      image: 'https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-113',
      name: 'Unpolished Farm Toor Dal',
      category: 'Pulses & Lentils',
      price: 158,
      mrp: 180,
      unit: 'kg',
      quantity: 290,
      minOrder: 1,
      farmerId: 'farmer-2',
      farmerName: 'Lakshmi Devi',
      farmName: 'Sahyadri Harvest Collective',
      location: 'Latur, Maharashtra',
      harvestDate: 'New Mill Lot',
      grade: 'Unpolished • Grade A',
      popularity: 93,
      bestseller: true,
      available: true,
      description: 'Protein-rich unpolished pigeon peas from Marathwada dryland farms without oil or marble-powder polish.',
      image: 'https://images.unsplash.com/photo-1515543904379-3d757afe72e4?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-114',
      name: 'Whole Green Moong Beans',
      category: 'Pulses & Lentils',
      price: 132,
      unit: 'kg',
      quantity: 220,
      minOrder: 1,
      farmerId: 'farmer-3',
      farmerName: 'Harpreet Singh',
      farmName: 'Satluj Grain & Dairy Co-op',
      location: 'Bathinda, Punjab',
      harvestDate: 'Cleaned & Graded',
      grade: 'High Sprout Rate',
      popularity: 84,
      available: true,
      description: 'Whole green gram ideal for sprouting, dals, and healthy daily meals. Sun-dried and cleanly sieved.',
      image: 'https://images.unsplash.com/photo-1612257416648-ee7a6c533b4f?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-115',
      name: 'Fresh A2 Gir Cow Milk',
      category: 'Dairy & Eggs',
      price: 78,
      unit: 'litre',
      quantity: 120,
      minOrder: 1,
      farmerId: 'farmer-3',
      farmerName: 'Harpreet Singh',
      farmName: 'Satluj Grain & Dairy Co-op',
      location: 'Ludhiana, Punjab',
      harvestDate: 'Morning Milking',
      grade: 'Chilled Glass Bottle',
      popularity: 95,
      farmerPick: true,
      isRecent: true,
      available: true,
      description: 'Fresh A2 milk from pasture-fed Gir cows, chilled at 4°C on the farm and packed in reusable bottles.',
      image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-119',
      name: 'Free-Range Country Hen Eggs (6 Pack)',
      category: 'Dairy & Eggs',
      price: 96,
      unit: '6-pack',
      quantity: 140,
      minOrder: 1,
      farmerId: 'farmer-1',
      farmerName: 'Ramesh Gowda',
      farmName: 'Kaveri Natural Farms',
      location: 'Mandya, Karnataka',
      harvestDate: 'Laid Within 24 hrs',
      grade: 'Farm Free-Range',
      popularity: 88,
      isRecent: true,
      available: true,
      description: 'Brown-shelled country eggs from free-ranging hens fed natural grains and farm greens.',
      image: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-110',
      name: 'Erode Sun-Cured Turmeric',
      category: 'Spices & Masalas',
      price: 210,
      unit: 'kg',
      quantity: 180,
      minOrder: 1,
      farmerId: 'farmer-1',
      farmerName: 'Ramesh Gowda',
      farmName: 'Kaveri Natural Farms',
      location: 'Erode, Tamil Nadu',
      harvestDate: 'Sun-Dried Fingers',
      grade: 'High Curcumin',
      popularity: 88,
      available: true,
      description: 'Deep golden sun-cured turmeric fingers with rich natural aroma and potency.',
      image: 'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-116',
      name: 'Idukki Green Cardamom (100g)',
      category: 'Spices & Masalas',
      price: 265,
      mrp: 295,
      unit: '100g pack',
      quantity: 95,
      minOrder: 1,
      farmerId: 'farmer-1',
      farmerName: 'Ramesh Gowda',
      farmName: 'Kaveri Natural Farms',
      location: 'Idukki, Kerala',
      harvestDate: 'Fresh Harvest',
      grade: '8mm Bold Pods',
      popularity: 89,
      farmerPick: true,
      available: true,
      description: 'Aromatic bold 8mm green cardamom pods harvested from shaded spice gardens in the Western Ghats.',
      image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-105',
      name: 'Sharbati Whole Wheat Atta',
      category: 'Flour & Millets',
      price: 54,
      unit: 'kg',
      quantity: 480,
      minOrder: 5,
      farmerId: 'farmer-3',
      farmerName: 'Harpreet Singh',
      farmName: 'Satluj Grain & Dairy Co-op',
      location: 'Ludhiana, Punjab',
      harvestDate: 'Chakki-Milled Fresh',
      grade: 'Whole Grain',
      popularity: 91,
      available: true,
      description: 'Stone-milled Sharbati whole wheat flour from Punjab harvests, retaining natural bran for soft rotis.',
      image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-112',
      name: 'Hassan Finger Millet (Ragi)',
      category: 'Flour & Millets',
      price: 62,
      unit: 'kg',
      quantity: 450,
      minOrder: 1,
      farmerId: 'farmer-3',
      farmerName: 'Harpreet Singh',
      farmName: 'Satluj Grain & Dairy Co-op',
      location: 'Hassan, Karnataka',
      harvestDate: 'Sun-Dried Lot',
      grade: 'Heirloom Millet',
      popularity: 86,
      available: true,
      description: 'Nutrient-dense heirloom Ragi cleaned and de-stoned for direct home milling or retail packs.',
      image: 'https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-120',
      name: 'Wood-Pressed Groundnut Oil',
      category: 'Oils',
      price: 295,
      mrp: 330,
      unit: 'litre',
      quantity: 110,
      minOrder: 1,
      farmerId: 'farmer-2',
      farmerName: 'Lakshmi Devi',
      farmName: 'Sahyadri Harvest Collective',
      location: 'Kolhapur, Maharashtra',
      harvestDate: 'Cold-Pressed Batch',
      grade: 'Single-Origin Ghani',
      popularity: 92,
      isRecent: true,
      farmerPick: true,
      available: true,
      description: 'Unrefined wood-pressed groundnut cooking oil extracted at low temperatures to preserve natural aroma.',
      image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-121',
      name: 'Kashmiri Mamra Almonds (250g)',
      category: 'Dry Fruits',
      price: 440,
      mrp: 495,
      unit: '250g pack',
      quantity: 75,
      minOrder: 1,
      farmerId: 'farmer-3',
      farmerName: 'Harpreet Singh',
      farmName: 'Satluj Grain & Dairy Co-op',
      location: 'Pulwama, J&K',
      harvestDate: 'New Season Crop',
      grade: 'Hand-Shelled',
      popularity: 90,
      isRecent: true,
      available: true,
      description: 'Crunchy, oil-rich Mamra almonds sourced directly from smallholder orchards in Kashmir.',
      image: 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-106',
      name: 'Unbleached Mandya Jaggery',
      category: 'Organic Produce',
      price: 85,
      unit: 'kg',
      quantity: 320,
      minOrder: 1,
      farmerId: 'farmer-1',
      farmerName: 'Ramesh Gowda',
      farmName: 'Kaveri Natural Farms',
      location: 'Mandya, Karnataka',
      harvestDate: 'Fresh Batch',
      grade: 'Natural Alemane',
      popularity: 92,
      farmerPick: true,
      available: true,
      description: 'Slow-boiled sugarcane jaggery blocks made in a traditional village alemane without artificial clarifiers.',
      image: 'https://images.unsplash.com/photo-1604467794349-0b74285de7e7?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-107',
      name: 'Coorg Wild Forest Honey',
      category: 'Organic Produce',
      price: 490,
      mrp: 540,
      unit: 'kg',
      quantity: 74,
      minOrder: 1,
      farmerId: 'farmer-1',
      farmerName: 'Ramesh Gowda',
      farmName: 'Kaveri Natural Farms',
      location: 'Kodagu, Karnataka',
      harvestDate: 'Cold-Filtered',
      grade: 'Harvest Batch',
      popularity: 91,
      bestseller: true,
      available: true,
      description: 'Raw multifloral forest honey collected by smallholder apiaries around coffee and cardamom estates.',
      image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'prod-122',
      name: 'Fresh Farm Sweet Corn (4 Cobs)',
      category: 'Seasonal Harvest',
      price: 55,
      mrp: 70,
      unit: '4-pack',
      quantity: 160,
      minOrder: 1,
      farmerId: 'farmer-2',
      farmerName: 'Lakshmi Devi',
      farmName: 'Sahyadri Harvest Collective',
      location: 'Pune, Maharashtra',
      harvestDate: 'Picked 6 AM Today',
      grade: 'Seasonal Sweet',
      popularity: 89,
      isRecent: true,
      available: true,
      description: 'Juicy, tender golden sweet corn cobs harvested early morning during peak winter harvest.',
      image: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=800&q=80'
    }
  ];

  const SEED_ORDERS = [
    {
      id: 'FZ-2026-8412',
      buyerId: 'buyer-1',
      buyerName: 'Ananya Sharma',
      buyerLocation: 'Indiranagar, Bengaluru 560038',
      createdAt: '2026-11-28T10:15:00.000Z',
      status: 'Delivered',
      subtotal: 4250,
      deliveryFee: 0,
      total: 4250,
      items: [
        {
          productId: 'prod-101',
          name: 'Nati Farm Tomatoes',
          farmerId: 'farmer-1',
          farmerName: 'Ramesh Gowda',
          price: 34,
          unit: 'kg',
          qty: 50,
          image: SEED_PRODUCTS[0].image
        },
        {
          productId: 'prod-106',
          name: 'Unbleached Mandya Jaggery',
          farmerId: 'farmer-1',
          farmerName: 'Ramesh Gowda',
          price: 85,
          unit: 'kg',
          qty: 30,
          image: SEED_PRODUCTS[19].image
        }
      ]
    },
    {
      id: 'FZ-2026-8459',
      buyerId: 'buyer-1',
      buyerName: 'Ananya Sharma',
      buyerLocation: 'Indiranagar, Bengaluru 560038',
      createdAt: '2026-12-02T14:40:00.000Z',
      status: 'Dispatched',
      subtotal: 2650,
      deliveryFee: 0,
      total: 2650,
      items: [
        {
          productId: 'prod-102',
          name: 'Nashik Red Onions',
          farmerId: 'farmer-2',
          farmerName: 'Lakshmi Devi',
          price: 28,
          unit: 'kg',
          qty: 50,
          image: SEED_PRODUCTS[1].image
        },
        {
          productId: 'prod-104',
          name: 'Aged Traditional Basmati Rice',
          farmerId: 'farmer-3',
          farmerName: 'Harpreet Singh',
          price: 125,
          unit: 'kg',
          qty: 10,
          image: SEED_PRODUCTS[7].image
        }
      ]
    },
    {
      id: 'FZ-2026-8490',
      buyerId: 'buyer-1',
      buyerName: 'Ananya Sharma',
      buyerLocation: 'Indiranagar, Bengaluru 560038',
      createdAt: '2026-12-03T18:20:00.000Z',
      status: 'Confirmed by Farmer',
      subtotal: 1470,
      deliveryFee: 40,
      total: 1510,
      items: [
        {
          productId: 'prod-107',
          name: 'Coorg Wild Forest Honey',
          farmerId: 'farmer-1',
          farmerName: 'Ramesh Gowda',
          price: 490,
          unit: 'kg',
          qty: 3,
          image: SEED_PRODUCTS[20].image
        }
      ]
    }
  ];

  const SEED_REVIEWS = [
    {
      id: 'rev-1',
      productId: 'prod-101',
      author: 'Ananya Sharma',
      rating: 5,
      comment: 'Firm, tangy desi tomatoes with zero bruising. Great for daily rasam and curries.',
      createdAt: '2026-11-29T11:00:00.000Z'
    },
    {
      id: 'rev-2',
      productId: 'prod-106',
      author: 'Ananya Sharma',
      rating: 5,
      comment: 'Rich caramel aroma and clean dark colour straight from the Mandya alemane.',
      createdAt: '2026-11-30T09:15:00.000Z'
    },
    {
      id: 'rev-3',
      productId: 'prod-103',
      author: 'Karthik R.',
      rating: 5,
      comment: 'Fragrant Ratnagiri Alphonso mangoes arrived evenly ripened in hay.',
      createdAt: '2026-12-01T15:30:00.000Z'
    },
    {
      id: 'rev-4',
      productId: 'prod-104',
      author: 'Meera Nair',
      rating: 4,
      comment: 'Long slender grains that cook fluffy without sticking.',
      createdAt: '2026-12-02T12:10:00.000Z'
    }
  ];

  function readStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      // Ignore storage quota errors in demo mode
    }
  }

  function ensureSeeded() {
    if (!localStorage.getItem(STORAGE_KEYS.SEEDED)) {
      writeStorage(STORAGE_KEYS.USERS, SEED_USERS);
      writeStorage(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
      writeStorage(STORAGE_KEYS.ORDERS, SEED_ORDERS);
      writeStorage(STORAGE_KEYS.REVIEWS, SEED_REVIEWS);
      if (!localStorage.getItem(STORAGE_KEYS.SAVED_ADDRESSES)) {
        writeStorage(STORAGE_KEYS.SAVED_ADDRESSES, [DEMO_LOCATIONS[0], DEMO_LOCATIONS[1]]);
      }
      if (!localStorage.getItem(STORAGE_KEYS.CART)) writeStorage(STORAGE_KEYS.CART, []);
      if (!localStorage.getItem(STORAGE_KEYS.WISHLIST)) writeStorage(STORAGE_KEYS.WISHLIST, []);
      if (!localStorage.getItem(STORAGE_KEYS.RECENTLY_VIEWED)) writeStorage(STORAGE_KEYS.RECENTLY_VIEWED, []);
      if (!localStorage.getItem(STORAGE_KEYS.SEARCH_HISTORY)) writeStorage(STORAGE_KEYS.SEARCH_HISTORY, []);
      if (!localStorage.getItem(STORAGE_KEYS.COMPARE)) writeStorage(STORAGE_KEYS.COMPARE, []);
      if (!localStorage.getItem(STORAGE_KEYS.DELIVERY_LOCATION)) writeStorage(STORAGE_KEYS.DELIVERY_LOCATION, DEMO_LOCATIONS[0]);
      localStorage.setItem(STORAGE_KEYS.SEEDED, '1');
    }
  }

  function getDeliveryLocation() {
    return readStorage(STORAGE_KEYS.DELIVERY_LOCATION, DEMO_LOCATIONS[0]);
  }

  function setDeliveryLocation(location) {
    writeStorage(STORAGE_KEYS.DELIVERY_LOCATION, location);
    document.dispatchEvent(new CustomEvent('fz:location-updated', { detail: location }));
  }

  function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatINR(amount) {
    const num = Number(amount) || 0;
    return BRAND_CONFIG.currency + num.toLocaleString('en-IN');
  }

  function renderIcons() {
    if (global.lucide && typeof global.lucide.createIcons === 'function') {
      global.lucide.createIcons();
    }
  }

  function applyBrandGlobals() {
    document.querySelectorAll('[data-brand-name]').forEach((el) => {
      el.textContent = BRAND_CONFIG.name;
    });
    document.querySelectorAll('[data-brand-slogan]').forEach((el) => {
      el.textContent = BRAND_CONFIG.slogan;
    });
    document.querySelectorAll('[data-brand-email]').forEach((el) => {
      el.textContent = BRAND_CONFIG.email;
    });
  }

  function showToast(message, type) {
    let container = document.getElementById('rs-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'rs-toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'toast' + (type === 'error' ? ' toast--error' : '');
    toast.innerHTML = `
      <i data-lucide="${type === 'error' ? 'alert-circle' : 'check-circle-2'}" style="width:18px;height:18px;flex-shrink:0;"></i>
      <span>${escapeHTML(message)}</span>
    `;
    container.appendChild(toast);
    renderIcons();

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(12px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3000);
  }

  function initHeaderUI() {
    applyBrandGlobals();

    const mobileBtn = document.getElementById('mobile-menu-btn');
    const navLinks = document.getElementById('nav-links');
    if (mobileBtn && navLinks && !mobileBtn.dataset.bound) {
      mobileBtn.dataset.bound = '1';
      mobileBtn.addEventListener('click', () => {
        const isOpen = navLinks.classList.toggle('is-open');
        mobileBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });

      navLinks.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
          navLinks.classList.remove('is-open');
          mobileBtn.setAttribute('aria-expanded', 'false');
        });
      });
    }

    updateNavUserAndBadges();
    renderIcons();
  }

  function updateNavUserAndBadges() {
    const user = readStorage(STORAGE_KEYS.CURRENT_USER, null);
    const cart = readStorage(STORAGE_KEYS.CART, []);
    const wishlist = readStorage(STORAGE_KEYS.WISHLIST, []);

    const totalItems = cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);

    document.querySelectorAll('#nav-cart-count, [data-cart-count]').forEach((el) => {
      const prev = Number(el.textContent) || 0;
      el.textContent = totalItems;
      el.classList.toggle('is-empty', totalItems === 0);
      if (totalItems > prev) {
        el.classList.remove('is-bumped');
        void el.offsetWidth;
        el.classList.add('is-bumped');
      }
    });

    const wishCountEl = document.getElementById('nav-wishlist-count');
    if (wishCountEl) {
      wishCountEl.textContent = wishlist.length;
      wishCountEl.classList.toggle('is-empty', wishlist.length === 0);
    }

    const authSlot = document.getElementById('nav-auth-slot');
    if (authSlot) {
      if (user && user.role === 'buyer') {
        const initials = (user.name || 'U')
          .split(' ')
          .map((p) => p[0])
          .join('')
          .slice(0, 2)
          .toUpperCase();
        authSlot.innerHTML = `
          <a href="#account" class="user-pill" data-shop-nav="account" title="Customer Account: ${escapeHTML(user.name)}">
            <span class="user-pill__avatar">${escapeHTML(initials)}</span>
            <span class="user-pill__label">${escapeHTML(user.name.split(' ')[0])}</span>
          </a>
        `;
      } else if (user && user.role === 'farmer') {
        authSlot.innerHTML = `
          <a href="farmer.html" class="user-pill" title="Open Farmer Portal">
            <span class="user-pill__avatar">F</span>
            <span class="user-pill__label">Farmer Portal</span>
          </a>
        `;
      } else {
        authSlot.innerHTML = `
          <a href="login.html?role=buyer&next=shop.html" class="btn btn--primary btn--sm nav-signin-btn">
            <i data-lucide="log-in" style="width:15px;height:15px;"></i>
            <span>Sign In</span>
          </a>
        `;
      }
      renderIcons();
    }
  }

  function initFloatingBasketButton() {
    if (document.getElementById('floating-shop-btn')) return;

    const pathLower = window.location.pathname.toLowerCase();
    const isShopPage = pathLower.endsWith('/shop.html') || pathLower === 'shop.html';
    const isHomePage =
      document.body.dataset.landingOnly === '1' ||
      pathLower === '/' ||
      pathLower.endsWith('/index.html') ||
      pathLower === 'index.html';

    if (isShopPage) {
      const el = document.createElement('button');
      el.type = 'button';
      el.id = 'floating-shop-btn';
      el.className = 'floating-shop-btn floating-shop-btn--basket';
      el.setAttribute('data-open-cart', '');
      el.setAttribute('title', 'Open Farmzy Basket');
      el.setAttribute('aria-label', 'Open Farmzy Basket');
      el.innerHTML = `
        <span class="floating-shop-btn__tooltip">Open Basket</span>
        <span class="floating-shop-btn__icon">
          <i data-lucide="shopping-basket" style="width:22px;height:22px;"></i>
          <span class="floating-shop-btn__badge is-empty" data-cart-count>0</span>
        </span>
        <span class="floating-shop-btn__label">Open Basket</span>
      `;
      document.body.appendChild(el);

      el.addEventListener('click', (e) => {
        e.preventDefault();
        if (global.FarmzyCart) global.FarmzyCart.openDrawer();
      });

      updateNavUserAndBadges();
      renderIcons();
      return;
    }

    if (isHomePage) {
      const link = document.createElement('a');
      link.href = 'shop.html';
      link.id = 'floating-shop-btn';
      link.className = 'floating-shop-btn';
      link.setAttribute('title', 'Shop Fresh Produce');
      link.setAttribute('aria-label', 'Shop Fresh Produce');
      link.innerHTML = `
        <span class="floating-shop-btn__tooltip">Shop Now</span>
        <span class="floating-shop-btn__icon" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
        </span>
        <span class="floating-shop-btn__label">Shop Now</span>
      `;
      document.body.appendChild(link);
    }
  }

  function initNavbarScroll() {
    const header = document.querySelector('.site-header');
    if (!header) return;
    const onScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 10);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function initScrollReveals() {
    const els = document.querySelectorAll('.reveal');
    if (!els.length) return;

    const reducedMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || typeof global.IntersectionObserver === 'undefined') {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new global.IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -20px 0px' }
    );

    els.forEach((el) => observer.observe(el));
  }

  function resetDemoData() {
    Object.values(STORAGE_KEYS).forEach((key) => {
      try {
        localStorage.removeItem(key);
      } catch (err) {
        // Ignore storage errors
      }
    });
    ensureSeeded();
    if (global.FarmzyPassport && typeof global.FarmzyPassport.ensurePassports === 'function') {
      global.FarmzyPassport.ensurePassports();
    }
    updateNavUserAndBadges();
    document.dispatchEvent(new CustomEvent('rs:cart-updated', { detail: [] }));
    document.dispatchEvent(new CustomEvent('rs:wishlist-updated'));
    document.dispatchEvent(new CustomEvent('rs:orders-updated'));
    document.dispatchEvent(new CustomEvent('rs:auth-changed', { detail: null }));
  }

  ensureSeeded();

  global.Farmzy = {
    BRAND_CONFIG,
    STORAGE_KEYS,
    DEMO_LOCATIONS,
    SHOP_CATEGORIES,
    FALLBACK_IMAGE,
    SEED_USERS,
    readStorage,
    writeStorage,
    getDeliveryLocation,
    setDeliveryLocation,
    resetDemoData,
    escapeHTML,
    formatINR,
    renderIcons,
    applyBrandGlobals,
    showToast,
    initHeaderUI,
    updateNavUserAndBadges,
    initFloatingBasketButton,
    initNavbarScroll,
    initScrollReveals
  };

  document.addEventListener('DOMContentLoaded', () => {
    initHeaderUI();
    initNavbarScroll();
    initFloatingBasketButton();
    initScrollReveals();
    global.__fzDomReady = true;
  });
  global.addEventListener('load', renderIcons);
})(window);
