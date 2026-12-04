/* ==========================================================================
   Farmzy — Farm Passport & Product Traceability (LocalStorage + SVG QR)
   Distinguishes farmer-declared origin records from independent certification.
   ========================================================================== */

(function (global) {
  'use strict';

  const RS = global.Farmzy;

  /* ------------------------------------------------------------------------
     Compact ISO/IEC 18004 QR Code Generator (Byte mode, ECC Level L, V1-V8)
     Ensures QR codes always render crisply with zero external CDN dependency.
     ------------------------------------------------------------------------ */
  const QR = (function () {
    // Version capacity (Byte mode, ECC Level L) and RS block specs
    // [version, size, dataCodewords, ecPerBlock, blocksG1, dataG1, blocksG2, dataG2, alignCoords]
    const SPECS = [
      null,
      [1, 21, 19, 7, 1, 19, 0, 0, []],
      [2, 25, 34, 10, 1, 34, 0, 0, [6, 18]],
      [3, 29, 55, 15, 1, 55, 0, 0, [6, 22]],
      [4, 33, 80, 20, 1, 80, 0, 0, [6, 26]],
      [5, 37, 108, 26, 1, 108, 0, 0, [6, 30]],
      [6, 41, 136, 18, 2, 68, 0, 0, [6, 34]],
      [7, 45, 156, 20, 2, 78, 0, 0, [6, 22, 38]],
      [8, 49, 194, 24, 2, 97, 0, 0, [6, 24, 42]]
    ];

    const EXP = new Uint8Array(512);
    const LOG = new Uint8Array(256);
    (function initGF() {
      let x = 1;
      for (let i = 0; i < 255; i++) {
        EXP[i] = x;
        LOG[x] = i;
        x <<= 1;
        if (x & 0x100) x ^= 0x11d;
      }
      for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
    })();

    function gfMul(a, b) {
      if (a === 0 || b === 0) return 0;
      return EXP[LOG[a] + LOG[b]];
    }

    function rsGenPoly(deg) {
      let poly = [1];
      for (let i = 0; i < deg; i++) {
        const next = new Array(poly.length + 1).fill(0);
        const factor = EXP[i];
        for (let j = 0; j < poly.length; j++) {
          next[j] ^= poly[j];
          next[j + 1] ^= gfMul(poly[j], factor);
        }
        poly = next;
      }
      return poly;
    }

    function rsRemainder(data, ecLen) {
      const gen = rsGenPoly(ecLen);
      const res = data.concat(new Array(ecLen).fill(0));
      for (let i = 0; i < data.length; i++) {
        const coef = res[i];
        if (coef !== 0) {
          for (let j = 0; j < gen.length; j++) {
            res[i + j] ^= gfMul(gen[j], coef);
          }
        }
      }
      return res.slice(data.length);
    }

    function toUtf8Bytes(str) {
      if (typeof TextEncoder !== 'undefined') {
        return Array.from(new TextEncoder().encode(str));
      }
      const out = [];
      for (let i = 0; i < str.length; i++) {
        out.push(str.charCodeAt(i) & 0xff);
      }
      return out;
    }

    function pickVersion(byteLen) {
      for (let v = 1; v < SPECS.length; v++) {
        const cap = SPECS[v][2] - 2; // 4-bit mode + 8-bit count + 4-bit terminator worst case
        if (byteLen <= cap) return SPECS[v];
      }
      return null;
    }

    function encodeData(bytes, spec) {
      const totalData = spec[2];
      const bits = [];
      const pushBits = (val, len) => {
        for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
      };

      pushBits(0b0100, 4); // Byte mode
      pushBits(bytes.length, 8); // Versions 1-9 use 8-bit count
      bytes.forEach((b) => pushBits(b, 8));

      const maxBits = totalData * 8;
      const termLen = Math.min(4, maxBits - bits.length);
      pushBits(0, termLen);
      while (bits.length % 8 !== 0) bits.push(0);

      const codewords = [];
      for (let i = 0; i < bits.length; i += 8) {
        let b = 0;
        for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
        codewords.push(b);
      }
      const pads = [0xec, 0x11];
      let pi = 0;
      while (codewords.length < totalData) {
        codewords.push(pads[pi % 2]);
        pi++;
      }

      // Split into RS blocks & interleave
      const ecLen = spec[3];
      const blocks = [];
      let offset = 0;
      for (let i = 0; i < spec[4]; i++) {
        const d = codewords.slice(offset, offset + spec[5]);
        offset += spec[5];
        blocks.push({ d, ec: rsRemainder(d, ecLen) });
      }
      for (let i = 0; i < spec[6]; i++) {
        const d = codewords.slice(offset, offset + spec[7]);
        offset += spec[7];
        blocks.push({ d, ec: rsRemainder(d, ecLen) });
      }

      const finalBytes = [];
      const maxD = Math.max(spec[5], spec[7]);
      for (let i = 0; i < maxD; i++) {
        blocks.forEach((blk) => {
          if (i < blk.d.length) finalBytes.push(blk.d[i]);
        });
      }
      for (let i = 0; i < ecLen; i++) {
        blocks.forEach((blk) => finalBytes.push(blk.ec[i]));
      }
      return finalBytes;
    }

    function createMatrix(spec) {
      const size = spec[1];
      const mod = Array.from({ length: size }, () => new Array(size).fill(null));
      const fn = Array.from({ length: size }, () => new Array(size).fill(false));

      const setFn = (r, c, val) => {
        if (r >= 0 && r < size && c >= 0 && c < size) {
          mod[r][c] = val ? 1 : 0;
          fn[r][c] = true;
        }
      };

      const drawFinder = (r0, c0) => {
        for (let dr = -1; dr <= 7; dr++) {
          for (let dc = -1; dc <= 7; dc++) {
            const r = r0 + dr;
            const c = c0 + dc;
            if (r < 0 || r >= size || c < 0 || c >= size) continue;
            const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
            const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
            const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
            setFn(r, c, inOuter && (onBorder || inInner));
          }
        }
      };

      drawFinder(0, 0);
      drawFinder(0, size - 7);
      drawFinder(size - 7, 0);

      // Timing patterns
      for (let i = 8; i < size - 8; i++) {
        setFn(6, i, i % 2 === 0);
        setFn(i, 6, i % 2 === 0);
      }

      // Alignment patterns
      const coords = spec[8];
      for (let i = 0; i < coords.length; i++) {
        for (let j = 0; j < coords.length; j++) {
          const r = coords[i];
          const c = coords[j];
          if (fn[r][c]) continue;
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
              setFn(r + dr, c + dc, dark);
            }
          }
        }
      }

      // Dark module & reserve format info areas
      setFn(size - 8, 8, true);
      for (let i = 0; i < 9; i++) {
        if (!fn[8][i]) { fn[8][i] = true; mod[8][i] = 0; }
        if (!fn[i][8]) { fn[i][8] = true; mod[i][8] = 0; }
      }
      for (let i = 0; i < 8; i++) {
        if (!fn[8][size - 1 - i]) { fn[8][size - 1 - i] = true; mod[8][size - 1 - i] = 0; }
      }
      for (let i = 0; i < 7; i++) {
        if (!fn[size - 1 - i][8]) { fn[size - 1 - i][8] = true; mod[size - 1 - i][8] = 0; }
      }

      // Reserve version info for >= V7
      if (spec[0] >= 7) {
        for (let r = 0; r < 6; r++) {
          for (let c = size - 11; c < size - 8; c++) {
            fn[r][c] = true;
            fn[c][r] = true;
            mod[r][c] = 0;
            mod[c][r] = 0;
          }
        }
      }

      return { size, mod, fn };
    }

    function placeData(mat, bytes, maskId) {
      const { size, mod, fn } = mat;
      const maskCond = (r, c) => {
        switch (maskId) {
          case 0: return (r + c) % 2 === 0;
          case 1: return r % 2 === 0;
          case 2: return c % 3 === 0;
          case 3: return (r + c) % 3 === 0;
          case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
          case 5: return ((r * c) % 2 + (r * c) % 3) === 0;
          case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
          case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
          default: return false;
        }
      };

      let bitIdx = 0;
      const totalBits = bytes.length * 8;
      let dir = -1;
      for (let col = size - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        for (let i = 0; i < size; i++) {
          const r = dir === -1 ? size - 1 - i : i;
          for (let dc = 0; dc < 2; dc++) {
            const c = col - dc;
            if (fn[r][c]) continue;
            let bit = 0;
            if (bitIdx < totalBits) {
              bit = (bytes[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            mod[r][c] = bit ^ (maskCond(r, c) ? 1 : 0);
          }
        }
        dir *= -1;
      }
    }

    function writeFormatAndVersion(mat, version, maskId) {
      const { size, mod } = mat;
      // ECC L = 01
      const data5 = (0b01 << 3) | maskId;
      let rem = data5 << 10;
      for (let i = 4; i >= 0; i--) {
        if (rem & (1 << (i + 10))) rem ^= 0x537 << i;
      }
      const fmt = ((data5 << 10) | rem) ^ 0x5412;

      for (let i = 0; i <= 5; i++) mod[8][i] = (fmt >> (14 - i)) & 1;
      mod[8][7] = (fmt >> 8) & 1;
      mod[8][8] = (fmt >> 7) & 1;
      mod[7][8] = (fmt >> 6) & 1;
      for (let i = 9; i <= 14; i++) mod[14 - i][8] = (fmt >> (14 - i)) & 1;

      for (let i = 0; i < 7; i++) mod[size - 1 - i][8] = (fmt >> (14 - i)) & 1;
      for (let i = 7; i < 15; i++) mod[8][size - 15 + i] = (fmt >> (14 - i)) & 1;

      if (version >= 7) {
        let vRem = version << 12;
        for (let i = 5; i >= 0; i--) {
          if (vRem & (1 << (i + 12))) vRem ^= 0x1f25 << i;
        }
        const vBits = (version << 12) | vRem;
        for (let i = 0; i < 18; i++) {
          const bit = (vBits >> i) & 1;
          const r = Math.floor(i / 3);
          const c = size - 11 + (i % 3);
          mod[r][c] = bit;
          mod[c][r] = bit;
        }
      }
    }

    function penalty(mod) {
      const n = mod.length;
      let score = 0;
      for (let r = 0; r < n; r++) {
        let run = 1;
        for (let c = 1; c < n; c++) {
          if (mod[r][c] === mod[r][c - 1]) {
            run++;
            if (run === 5) score += 3;
            else if (run > 5) score += 1;
          } else {
            run = 1;
          }
        }
      }
      for (let c = 0; c < n; c++) {
        let run = 1;
        for (let r = 1; r < n; r++) {
          if (mod[r][c] === mod[r - 1][c]) {
            run++;
            if (run === 5) score += 3;
            else if (run > 5) score += 1;
          } else {
            run = 1;
          }
        }
      }
      for (let r = 0; r < n - 1; r++) {
        for (let c = 0; c < n - 1; c++) {
          const s = mod[r][c] + mod[r + 1][c] + mod[r][c + 1] + mod[r + 1][c + 1];
          if (s === 0 || s === 4) score += 3;
        }
      }
      return score;
    }

    function generateMatrix(text) {
      const bytes = toUtf8Bytes(text);
      let spec = pickVersion(bytes.length);
      if (!spec) {
        // Fallback trim if extraordinarily long URL
        spec = SPECS[8];
      }
      const clampedBytes = bytes.slice(0, spec[2] - 2);
      const data = encodeData(clampedBytes, spec);

      let bestMat = null;
      let bestScore = Infinity;
      for (let mask = 0; mask < 8; mask++) {
        const mat = createMatrix(spec);
        placeData(mat, data, mask);
        writeFormatAndVersion(mat, spec[0], mask);
        const sc = penalty(mat.mod);
        if (sc < bestScore) {
          bestScore = sc;
          bestMat = mat.mod;
        }
      }
      return bestMat;
    }

    function renderSVG(text, sizePx = 148) {
      const mod = generateMatrix(text);
      const n = mod.length;
      const quiet = 3;
      const total = n + quiet * 2;
      let rects = '';
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (mod[r][c]) {
            rects += `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="#173F2B"/>`;
          }
        }
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${sizePx}" height="${sizePx}" shape-rendering="crispEdges" role="img" aria-label="Farm Passport QR Code" style="display:block;border-radius:10px;background:#FFFFFF;border:1px solid #D9E2D5;">
        <rect width="${total}" height="${total}" fill="#FFFFFF"/>
        ${rects}
      </svg>`;
    }

    return { generateMatrix, renderSVG };
  })();

  /* ------------------------------------------------------------------------
     Seeded & Default Traceability Records
     ------------------------------------------------------------------------ */
  const FARM_LANDSCAPES = {
    'farmer-1': 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80',
    'farmer-2': 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=800&q=80',
    'farmer-3': 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80'
  };

  const PRACTICE_PRESETS = [
    'Compost & Farmyard Manure Enriched Soil',
    'Drip / Water-Efficient Irrigation',
    'Hand-Picked & Field-Sorted at Dawn',
    'Sun-Dried / Naturally Cured',
    'No Artificial Waxing or Bleach',
    'Crop Rotation Followed',
    'Pasture-Fed / Free-Range Care',
    'Ventilated Reusable Crates'
  ];

  const SEED_PASSPORTS = {
    'prod-101': {
      harvestDate: '2026-12-03',
      listingDate: '2026-12-03',
      lotCode: 'LOT-KM-261203',
      practicesDeclared: [
        'Compost & Farmyard Manure Enriched Soil',
        'Drip / Water-Efficient Irrigation',
        'Hand-Picked & Field-Sorted at Dawn',
        'No Artificial Waxing or Bleach'
      ],
      storageHandling: 'Pre-cooled under farm shade house and packed in breathable ventilated crates before dispatch.'
    },
    'prod-102': {
      harvestDate: '2026-11-26',
      listingDate: '2026-11-28',
      lotCode: 'LOT-SH-261126',
      practicesDeclared: ['Sun-Dried / Naturally Cured', 'Hand-Picked & Field-Sorted at Dawn', 'Crop Rotation Followed'],
      storageHandling: 'Cured in open-air bamboo sheds to reduce moisture and packed in breathable mesh sacks.'
    },
    'prod-108': {
      harvestDate: '2026-12-04',
      listingDate: '2026-12-04',
      lotCode: 'LOT-KM-261204',
      practicesDeclared: ['Hand-Picked & Field-Sorted at Dawn', 'Compost & Farmyard Manure Enriched Soil', 'Ventilated Reusable Crates'],
      storageHandling: 'Trimmed and sorted within 2 hours of dawn picking; stored in misted shade crates prior to dispatch.'
    },
    'prod-103': {
      harvestDate: '2026-12-01',
      listingDate: '2026-12-02',
      lotCode: 'LOT-SH-261201',
      practicesDeclared: ['Naturally Hay-Ripened (No Carbide)', 'Hand-Picked & Field-Sorted at Dawn', 'No Artificial Waxing or Bleach'],
      storageHandling: 'Laid in clean paddy straw bedding inside ventilated corrugated harvest boxes at 22-25°C.'
    },
    'prod-109': {
      harvestDate: '2026-12-02',
      listingDate: '2026-12-02',
      lotCode: 'LOT-SH-261202',
      practicesDeclared: ['Drip / Water-Efficient Irrigation', 'Hand-Picked & Field-Sorted at Dawn'],
      storageHandling: 'Wiped clean dry, graded by fruit weight (250g+), and packed in cushioned single-layer trays.'
    },
    'prod-111': {
      harvestDate: '2026-12-03',
      listingDate: '2026-12-03',
      lotCode: 'LOT-KM-261203B',
      practicesDeclared: ['Naturally Bunch-Matured', 'No Artificial Waxing or Bleach'],
      storageHandling: 'Cut in whole bunches, de-handed carefully to avoid latex bruising, stored in cool dry shade.'
    },
    'prod-117': {
      harvestDate: '2026-11-20',
      listingDate: '2026-11-21',
      lotCode: 'LOT-KM-261120',
      practicesDeclared: ['Shade-Grown Hill Orchard', 'Hand-Picked & Field-Sorted at Dawn'],
      storageHandling: 'Current lot exhausted; held in cool hill-slope storage crates between pickings.'
    },
    'prod-104': {
      harvestDate: '2025-11-18',
      listingDate: '2026-11-25',
      lotCode: 'LOT-SG-251118',
      practicesDeclared: ['12-Month Grain Ageing', 'No Artificial Polishing', 'Crop Rotation Followed'],
      storageHandling: 'Stored in moisture-monitored breathable jute bags for 12 months before custom on-farm milling.'
    },
    'prod-118': {
      harvestDate: '2026-10-12',
      listingDate: '2026-11-27',
      lotCode: 'LOT-KM-261012',
      practicesDeclared: ['Kaveri Basin Irrigated Plot', 'Sun-Dried / Naturally Cured'],
      storageHandling: 'Cleaned, de-stoned, and stored in dry food-safe woven sacks off warehouse pallets.'
    },
    'prod-113': {
      harvestDate: '2026-11-15',
      listingDate: '2026-11-29',
      lotCode: 'LOT-SH-261115',
      practicesDeclared: ['Unpolished Lentil Milling', 'Sun-Dried / Naturally Cured', 'No Artificial Waxing or Bleach'],
      storageHandling: 'Sun-dried after hulling without water-oil polish; sealed in moisture-barrier food packs.'
    },
    'prod-114': {
      harvestDate: '2026-11-19',
      listingDate: '2026-11-30',
      lotCode: 'LOT-SG-261119',
      practicesDeclared: ['Sun-Dried / Naturally Cured', 'Crop Rotation Followed'],
      storageHandling: 'Gravity-cleaned and sieved for uniform grain size; stored in cool dry grain silos.'
    },
    'prod-115': {
      harvestDate: '2026-12-04',
      listingDate: '2026-12-04',
      lotCode: 'LOT-SG-261204M',
      practicesDeclared: ['Pasture-Fed / Free-Range Care', 'Farm-Chilled 4°C Cold Chain'],
      storageHandling: 'Rapidly chilled to 4°C within 45 minutes of morning milking and filled in sanitized glass bottles.'
    },
    'prod-119': {
      harvestDate: '2026-12-03',
      listingDate: '2026-12-04',
      lotCode: 'LOT-KM-261203E',
      practicesDeclared: ['Pasture-Fed / Free-Range Care', 'Natural Grain & Green Fodder'],
      storageHandling: 'Collected twice daily, dry-wiped, dated, and packed in molded pulp egg cartons at cool ambient storage.'
    },
    'prod-110': {
      harvestDate: '2026-10-28',
      listingDate: '2026-11-26',
      lotCode: 'LOT-KM-261028',
      practicesDeclared: ['Sun-Dried / Naturally Cured', 'No Artificial Colour or Lead Chromate'],
      storageHandling: 'Boiled in traditional pans, sun-cured on clean concrete yards for 14 days, stored in lined sacks.'
    },
    'prod-116': {
      harvestDate: '2026-11-22',
      listingDate: '2026-11-28',
      lotCode: 'LOT-KM-261122',
      practicesDeclared: ['Shade-Grown Under Forest Canopy', 'Hand-Picked & Field-Sorted at Dawn'],
      storageHandling: 'Slow-cured in low-heat curing chambers to retain natural green colour and volatile oils; sealed pouches.'
    },
    'prod-105': {
      harvestDate: '2026-11-29',
      listingDate: '2026-12-01',
      lotCode: 'LOT-SG-261129',
      practicesDeclared: ['Slow Stone-Chakki Milling', 'Whole Grain Retention'],
      storageHandling: 'Milled in small weekly batches to keep natural wheat germ fresh; packed in laminated kraft bags.'
    },
    'prod-112': {
      harvestDate: '2026-11-12',
      listingDate: '2026-11-26',
      lotCode: 'LOT-SG-261112',
      practicesDeclared: ['Rainfed Dryland Crop', 'Sun-Dried / Naturally Cured'],
      storageHandling: 'De-stoned, dry-winnowed on farm floor, and stored in dry airtight bins.'
    },
    'prod-120': {
      harvestDate: '2026-11-30',
      listingDate: '2026-12-01',
      lotCode: 'LOT-SH-261130',
      practicesDeclared: ['Single-Origin Cold Ghani Pressing', 'No Solvent Extraction or Bleaching'],
      storageHandling: 'Extracted below 45°C in wooden ghani, naturally settled for 48 hours, bottled in food-grade glass.'
    },
    'prod-121': {
      harvestDate: '2026-10-18',
      listingDate: '2026-11-29',
      lotCode: 'LOT-SG-261018',
      practicesDeclared: ['Hand-Shelled Orchard Crop', 'Sun-Dried / Naturally Cured'],
      storageHandling: 'Dried under crisp mountain sun and vacuum-sealed to prevent rancidity.'
    },
    'prod-106': {
      harvestDate: '2026-12-01',
      listingDate: '2026-12-02',
      lotCode: 'LOT-KM-261201J',
      practicesDeclared: ['Traditional Wood-Fired Alemane', 'No Artificial Waxing or Bleach'],
      storageHandling: 'Clarified using wild okra plant mucilage without chemical hydros; cooled and wrapped in food parchment.'
    },
    'prod-107': {
      harvestDate: '2026-11-24',
      listingDate: '2026-11-27',
      lotCode: 'LOT-KM-261124H',
      practicesDeclared: ['Cold-Filtered Raw Honey', 'No Added Sugar Syrup or Heating'],
      storageHandling: 'Gravity-strained through stainless mesh only to preserve pollen grains; stored in amber-sheltered glass jars.'
    },
    'prod-122': {
      harvestDate: '2026-12-04',
      listingDate: '2026-12-04',
      lotCode: 'LOT-SH-261204C',
      practicesDeclared: ['Hand-Picked & Field-Sorted at Dawn', 'Drip / Water-Efficient Irrigation'],
      storageHandling: 'Harvested in husks at 6 AM to lock in natural sweetness; transported in iced breathable crates.'
    }
  };

  function getTodayISO() {
    return new Date().toISOString().slice(0, 10);
  }

  function makeDefaultRecord(product) {
    const seed = SEED_PASSPORTS[product.id] || {};
    const users = RS.readStorage(RS.STORAGE_KEYS.USERS, []);
    const farmer = users.find((u) => u.id === product.farmerId) || {};
    const harvestDate = seed.harvestDate || (/^\d{4}-\d{2}-\d{2}$/.test(product.harvestDate || '') ? product.harvestDate : getTodayISO());
    const listingDate = seed.listingDate || product.listingDate || getTodayISO();

    return {
      productId: product.id,
      farmerId: product.farmerId,
      lotCode: seed.lotCode || 'LOT-' + String(product.id).replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-6),
      harvestDate,
      listingDate,
      harvestQuantity: Number(product.quantity) || 0,
      practicesDeclared: Array.isArray(seed.practicesDeclared) && seed.practicesDeclared.length
        ? seed.practicesDeclared
        : ['Farmer-Declared Direct Harvest', 'Field-Sorted & Packed on Farm'],
      storageHandling: seed.storageHandling || 'Cleaned, graded, and held in cool ventilated farm storage prior to dispatch.',
      farmPhoto: seed.farmPhoto || FARM_LANDSCAPES[product.farmerId] || 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80',
      farmerLocation: product.location || farmer.location || 'India',
      updatedAt: new Date().toISOString(),
      history: [
        {
          date: harvestDate,
          title: 'Harvest Recorded by Farmer',
          detail: `Batch harvested at ${product.location || farmer.location || 'origin farm'}.`
        },
        {
          date: listingDate,
          title: 'Listed on Farmzy Marketplace',
          detail: `Published under ${product.farmName || farmer.farmName || product.farmerName} (${product.quantity} ${product.unit}).`
        }
      ]
    };
  }

  function ensurePassports() {
    const existing = RS.readStorage(RS.STORAGE_KEYS.PASSPORTS, null);
    const products = RS.readStorage(RS.STORAGE_KEYS.PRODUCTS, []);
    if (!existing || typeof existing !== 'object') {
      const map = {};
      products.forEach((p) => {
        map[p.id] = makeDefaultRecord(p);
      });
      RS.writeStorage(RS.STORAGE_KEYS.PASSPORTS, map);
      return map;
    }
    return existing;
  }

  function getAllPassportsMap() {
    return ensurePassports();
  }

  function getPassportForProduct(productId) {
    const product = global.FarmzyProducts ? global.FarmzyProducts.getProductById(productId) : null;
    if (!product) return null;

    const map = ensurePassports();
    const record = map[productId] || makeDefaultRecord(product);
    const users = RS.readStorage(RS.STORAGE_KEYS.USERS, []);
    const farmer = users.find((u) => u.id === product.farmerId) || {};

    return {
      productId: product.id,
      productName: product.name,
      category: product.category,
      quantity: product.quantity,
      unit: product.unit,
      available: product.available,
      price: product.price,
      grade: product.grade || 'Standard Farm Grade',
      productImage: product.image,
      farmerId: product.farmerId,
      farmerName: product.farmerName || farmer.name || 'Partner Farmer',
      farmName: product.farmName || farmer.farmName || 'Partner Farm',
      farmLocation: record.farmerLocation || product.location || farmer.location || 'India',
      farmerAvatar: farmer.avatar || '',
      farmerExperience: farmer.experience || '',
      lotCode: record.lotCode || 'LOT-FZ',
      harvestDate: record.harvestDate || product.harvestDate || getTodayISO(),
      listingDate: record.listingDate || product.listingDate || getTodayISO(),
      harvestQuantity: record.harvestQuantity !== undefined ? record.harvestQuantity : product.quantity,
      practicesDeclared: Array.isArray(record.practicesDeclared) ? record.practicesDeclared : [],
      storageHandling: record.storageHandling || 'Standard cool, dry ventilated farm handling.',
      farmPhoto: record.farmPhoto || FARM_LANDSCAPES[product.farmerId] || FARM_LANDSCAPES['farmer-1'],
      history: Array.isArray(record.history) && record.history.length ? record.history : makeDefaultRecord(product).history,
      updatedAt: record.updatedAt || new Date().toISOString()
    };
  }

  function savePassportForFarmer(productId, user, payload) {
    if (!user || user.role !== 'farmer') {
      return { ok: false, error: 'Only signed-in farmer accounts can update harvest & traceability records.' };
    }

    const product = global.FarmzyProducts ? global.FarmzyProducts.getProductById(productId) : null;
    if (!product) {
      return { ok: false, error: 'Selected product could not be found.' };
    }
    if (product.farmerId !== user.id) {
      return { ok: false, error: 'Unauthorized: Farmers can only modify traceability records for their own products.' };
    }

    const map = ensurePassports();
    const prev = map[productId] || makeDefaultRecord(product);
    const nextHarvestDate = String(payload.harvestDate || prev.harvestDate || getTodayISO()).trim();
    const nextHarvestQty = payload.harvestQuantity !== undefined && payload.harvestQuantity !== ''
      ? Math.max(0, Number(payload.harvestQuantity) || 0)
      : Number(product.quantity);

    const practicesList = Array.isArray(payload.practicesDeclared)
      ? payload.practicesDeclared.map((s) => String(s).trim()).filter(Boolean)
      : prev.practicesDeclared;

    const storageText = String(payload.storageHandling || '').trim() || prev.storageHandling;
    const lotCode = String(payload.lotCode || '').trim() || prev.lotCode;
    const farmPhoto = String(payload.farmPhoto || '').trim() || prev.farmPhoto;

    const history = Array.isArray(prev.history) ? prev.history.slice() : [];
    const actionLabel = payload.isNewHarvest ? 'New Harvest Batch Recorded' : 'Traceability Record Updated';
    history.unshift({
      date: nextHarvestDate,
      title: actionLabel,
      detail: `${nextHarvestQty} ${product.unit} · ${practicesList[0] || 'Farmer-declared handling'} · ${storageText.slice(0, 80)}`
    });

    const updatedRecord = {
      ...prev,
      productId,
      farmerId: user.id,
      lotCode,
      harvestDate: nextHarvestDate,
      listingDate: prev.listingDate || product.listingDate || getTodayISO(),
      harvestQuantity: nextHarvestQty,
      practicesDeclared: practicesList.length ? practicesList : ['Farmer-Declared Direct Harvest'],
      storageHandling: storageText,
      farmPhoto,
      farmerLocation: product.location || user.location || prev.farmerLocation,
      history: history.slice(0, 8),
      updatedAt: new Date().toISOString()
    };

    map[productId] = updatedRecord;
    RS.writeStorage(RS.STORAGE_KEYS.PASSPORTS, map);

    // Sync harvest date (and optionally product quantity) back onto product record
    if (global.FarmzyProducts) {
      const prodUpdates = {};
      if (product.harvestDate !== nextHarvestDate) {
        prodUpdates.harvestDate = nextHarvestDate;
      }
      if (payload.syncProductQty) {
        prodUpdates.quantity = nextHarvestQty;
        prodUpdates.available = nextHarvestQty > 0;
      }
      if (Object.keys(prodUpdates).length > 0) {
        global.FarmzyProducts.updateProduct(productId, prodUpdates);
      }
    }

    document.dispatchEvent(new CustomEvent('fz:passport-updated', { detail: { productId } }));
    return { ok: true, record: updatedRecord };
  }

  function deletePassportForProduct(productId) {
    const map = RS.readStorage(RS.STORAGE_KEYS.PASSPORTS, {});
    if (map[productId]) {
      delete map[productId];
      RS.writeStorage(RS.STORAGE_KEYS.PASSPORTS, map);
    }
  }

  function buildPassportUrl(productId) {
    try {
      const base = new URL('shop.html', global.location.href);
      base.search = '';
      base.hash = '';
      base.searchParams.set('passport', productId);
      return base.toString();
    } catch (err) {
      return `shop.html?passport=${encodeURIComponent(productId)}`;
    }
  }

  function formatDisplayDate(dateStr) {
    if (!dateStr) return 'Recently Recorded';
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const d = new Date(dateStr + 'T00:00:00');
      if (!Number.isNaN(d.getTime())) {
        return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
      }
    }
    return dateStr;
  }

  function ensurePassportModalDOM() {
    if (document.getElementById('fz-passport-modal')) return;
    const modal = document.createElement('div');
    modal.id = 'fz-passport-modal';
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-card passport-modal-card" role="dialog" aria-modal="true" aria-labelledby="fz-passport-title">
        <button type="button" class="modal-close" id="fz-passport-close" aria-label="Close Farm Passport">
          <i data-lucide="x" style="width:18px;height:18px;"></i>
        </button>
        <div id="fz-passport-body"></div>
      </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('#fz-passport-close')) {
        closePassportModal();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) {
        closePassportModal();
      }
    });
  }

  function closePassportModal() {
    const modal = document.getElementById('fz-passport-modal');
    if (modal) modal.classList.remove('is-open');
    document.documentElement.classList.remove('fz-passport-lock');
    document.body.classList.remove('fz-passport-lock');
  }

  function openPassportModal(productId) {
    const data = getPassportForProduct(productId);
    if (!data) {
      RS.showToast('Farm Passport record not found for this product.', 'error');
      return;
    }

    ensurePassportModalDOM();
    const modal = document.getElementById('fz-passport-modal');
    const body = document.getElementById('fz-passport-body');
    const passportUrl = buildPassportUrl(data.productId);
    const qrSvg = QR.renderSVG(passportUrl, 144);
    const isOut = !data.available || Number(data.quantity) <= 0;

    const journeySteps = [
      {
        stage: '1. Farm Cultivation & Care',
        status: 'Farmer Declared',
        detail: `${data.farmName} (${data.farmLocation}) · ${data.practicesDeclared.slice(0, 2).join(', ') || 'Standard cultivation'}`
      },
      {
        stage: '2. Harvest Recorded',
        status: formatDisplayDate(data.harvestDate),
        detail: `Harvested under batch ${data.lotCode} by ${data.farmerName}`
      },
      {
        stage: '3. Post-Harvest Handling & Storage',
        status: 'Farmer Declared',
        detail: data.storageHandling
      },
      {
        stage: '4. Marketplace Listing',
        status: formatDisplayDate(data.listingDate),
        detail: `Listed on Farmzy (${data.productId}) · ${isOut ? 'Currently out of stock' : `${data.quantity} ${data.unit} available`}`
      }
    ];

    body.innerHTML = `
      <!-- Fixed Provenance Document Header -->
      <div class="passport-hero">
        <div class="passport-hero__top">
          <div class="passport-hero__brand">
            <img src="assets/logo-icon.svg" alt="Farmzy" style="width:30px;height:30px;border-radius:7px;background:rgba(255,255,255,0.95);padding:3px;">
            <div class="passport-hero__meta">
              <div class="passport-hero__kicker">Farmzy Provenance &amp; Traceability Document</div>
              <div class="passport-hero__batch">Batch ${RS.escapeHTML(data.lotCode)} · Product ID ${RS.escapeHTML(data.productId)}</div>
            </div>
          </div>
          <span class="passport-declared-pill">Farmer-Declared Record</span>
        </div>

        <h2 id="fz-passport-title" class="passport-hero__title">${RS.escapeHTML(data.productName)}</h2>
        <p class="passport-hero__sub">
          Grown by <strong>${RS.escapeHTML(data.farmerName)}</strong> at <strong>${RS.escapeHTML(data.farmName)}</strong> · ${RS.escapeHTML(data.farmLocation)}
        </p>
      </div>

      <!-- Independently Scrollable Provenance Body -->
      <div class="passport-doc">

        <!-- Product & Farm Photography -->
        <div class="passport-photos">
          <figure class="passport-photo-card">
            <img src="${RS.escapeHTML(data.productImage)}" alt="${RS.escapeHTML(data.productName)}" onerror="this.onerror=null;this.src='${RS.FALLBACK_IMAGE}';">
            <figcaption>Produce Listing Photo · ${RS.escapeHTML(data.category)}</figcaption>
          </figure>
          <figure class="passport-photo-card">
            <img src="${RS.escapeHTML(data.farmPhoto)}" alt="${RS.escapeHTML(data.farmName)}" onerror="this.onerror=null;this.src='${RS.FALLBACK_IMAGE}';">
            <figcaption>Farm Origin Visual · ${RS.escapeHTML(data.farmName)}</figcaption>
          </figure>
        </div>

        <!-- Distinction Notice (No fake certification claims) -->
        <div class="passport-notice">
          <i data-lucide="info" style="width:18px;height:18px;color:var(--rs-gold-dark);flex-shrink:0;margin-top:2px;"></i>
          <div>
            <strong>Transparency Note — Self-Declared Origin Record:</strong>
            Harvest dates, growing practices, and storage notes shown below are supplied directly by the farmer in this demonstration app. Farmzy displays supplied provenance data and does not represent independent laboratory testing or third-party certification.
          </div>
        </div>

        <!-- Two-column Structured Passport Grid -->
        <div class="passport-grid">
          <!-- Column A: Marketplace & Harvest Specs -->
          <section class="passport-section">
            <h3 class="passport-section__title">
              <i data-lucide="clipboard-list" style="width:16px;height:16px;color:var(--rs-green);"></i>
              Product &amp; Harvest Identification
            </h3>
            <dl class="passport-dl">
              <div><dt>Product ID</dt><dd><code>${RS.escapeHTML(data.productId)}</code></dd></div>
              <div><dt>Product Name</dt><dd>${RS.escapeHTML(data.productName)}</dd></div>
              <div><dt>Category</dt><dd>${RS.escapeHTML(data.category)}</dd></div>
              <div><dt>Harvest Date</dt><dd>${RS.escapeHTML(formatDisplayDate(data.harvestDate))} <span class="passport-tag-declared">Farmer Declared</span></dd></div>
              <div><dt>Listing Date</dt><dd>${RS.escapeHTML(formatDisplayDate(data.listingDate))} <span class="passport-tag-system">Catalog Record</span></dd></div>
              <div><dt>Available Stock</dt><dd>${isOut ? 'Out of Stock' : `${RS.escapeHTML(data.quantity)} ${RS.escapeHTML(data.unit)}`}</dd></div>
              <div><dt>Pricing Unit</dt><dd>${RS.escapeHTML(data.unit)} (${RS.formatINR(data.price)})</dd></div>
            </dl>
          </section>

          <!-- Column B: Farmer Identity & Practices -->
          <section class="passport-section">
            <h3 class="passport-section__title">
              <i data-lucide="tractor" style="width:16px;height:16px;color:var(--rs-green);"></i>
              Farm Identity &amp; Declared Practices
            </h3>
            <div class="passport-farmer-box">
              ${data.farmerAvatar ? `<img src="${RS.escapeHTML(data.farmerAvatar)}" alt="${RS.escapeHTML(data.farmerName)}" onerror="this.style.display='none';">` : ''}
              <div>
                <strong>${RS.escapeHTML(data.farmerName)}</strong>
                <div style="font-size:0.84rem;color:var(--rs-text-muted);">${RS.escapeHTML(data.farmName)}</div>
                <div style="font-size:0.8rem;color:var(--rs-green);font-weight:600;">${RS.escapeHTML(data.farmLocation)}${data.farmerExperience ? ` · ${RS.escapeHTML(data.farmerExperience)}` : ''}</div>
              </div>
            </div>

            <div style="margin-top:12px;">
              <div class="passport-sublabel">Growing Practices Declared by Farmer</div>
              <div class="passport-practice-list">
                ${data.practicesDeclared.map((pr) => `<span class="passport-practice-chip">${RS.escapeHTML(pr)}</span>`).join('')}
              </div>
            </div>

            <div style="margin-top:12px;">
              <div class="passport-sublabel">Storage &amp; Handling Notes</div>
              <p class="passport-handling-text">${RS.escapeHTML(data.storageHandling)}</p>
            </div>
          </section>
        </div>

        <!-- Product Journey Timeline -->
        <section class="passport-section" style="margin-top:16px;">
          <h3 class="passport-section__title">
            <i data-lucide="route" style="width:16px;height:16px;color:var(--rs-green);"></i>
            Product Journey Timeline
          </h3>
          <div class="passport-timeline">
            ${journeySteps
              .map(
                (st) => `
              <div class="passport-timeline-step">
                <div class="passport-timeline-dot"></div>
                <div class="passport-timeline-body">
                  <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                    <strong>${RS.escapeHTML(st.stage)}</strong>
                    <span class="passport-timeline-date">${RS.escapeHTML(st.status)}</span>
                  </div>
                  <p>${RS.escapeHTML(st.detail)}</p>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </section>

        <!-- Harvest Log History (Farmer Recorded Events) -->
        ${
          data.history.length
            ? `<section class="passport-section" style="margin-top:16px;">
                <h3 class="passport-section__title">
                  <i data-lucide="history" style="width:16px;height:16px;color:var(--rs-green);"></i>
                  Recorded Batch Activity (${data.history.length})
                </h3>
                <div style="display:grid;gap:8px;">
                  ${data.history
                    .slice(0, 4)
                    .map(
                      (ev) => `
                    <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:0.84rem;padding:8px 12px;background:var(--rs-cream);border:1px solid var(--rs-border);border-radius:var(--radius-sm);">
                      <div><strong>${RS.escapeHTML(ev.title)}</strong> — <span style="color:var(--rs-text-muted);">${RS.escapeHTML(ev.detail)}</span></div>
                      <span style="color:var(--rs-green);font-weight:700;white-space:nowrap;">${RS.escapeHTML(formatDisplayDate(ev.date))}</span>
                    </div>
                  `
                    )
                    .join('')}
                </div>
              </section>`
            : ''
        }

        <!-- QR Code & Direct Shareable Passport URL -->
        <section class="passport-qr-panel">
          <div class="passport-qr-box" id="fz-passport-qr-svg">
            ${qrSvg}
          </div>
          <div class="passport-qr-meta">
            <span class="section-eyebrow" style="margin-bottom:6px;">Scan or Open Direct Passport URL</span>
            <h3 style="font-size:1.15rem;margin-bottom:4px;">Digital Farm Passport QR</h3>
            <p style="font-size:0.84rem;color:var(--rs-text-muted);margin-bottom:10px;">
              Scan this QR code or open the direct link below to jump straight to this product's Farm Passport in Farmzy.
            </p>
            <div class="passport-url-row">
              <a href="${RS.escapeHTML(passportUrl)}" id="fz-passport-fallback-link" class="passport-fallback-link">${RS.escapeHTML(passportUrl)}</a>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
              <a href="${RS.escapeHTML(passportUrl)}" class="btn btn--primary btn--sm" id="fz-passport-open-url-btn">Open Passport URL</a>
              <button type="button" class="btn btn--outline btn--sm" id="fz-passport-copy-btn">Copy Link</button>
              <button type="button" class="btn btn--ghost btn--sm" id="fz-passport-print-btn">Print Passport</button>
            </div>
          </div>
        </section>
      </div>
    `;

    modal.classList.add('is-open');
    document.documentElement.classList.add('fz-passport-lock');
    document.body.classList.add('fz-passport-lock');
    const scrollDoc = body.querySelector('.passport-doc');
    if (scrollDoc) scrollDoc.scrollTop = 0;
    RS.renderIcons();

    const copyBtn = document.getElementById('fz-passport-copy-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(passportUrl).then(
            () => RS.showToast('Passport link copied to clipboard.'),
            () => RS.showToast('Passport URL: ' + passportUrl)
          );
        } else {
          RS.showToast('Passport URL ready to copy.');
        }
      });
    }

    const printBtn = document.getElementById('fz-passport-print-btn');
    if (printBtn) {
      printBtn.addEventListener('click', () => {
        if (typeof global.print === 'function') global.print();
      });
    }
  }

  ensurePassports();

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-open-passport]');
    if (!trigger) return;
    e.preventDefault();
    e.stopPropagation();
    openPassportModal(trigger.dataset.openPassport);
  });

  global.FarmzyPassport = {
    PRACTICE_PRESETS,
    FARM_LANDSCAPES,
    QR,
    ensurePassports,
    getAllPassportsMap,
    getPassportForProduct,
    savePassportForFarmer,
    deletePassportForProduct,
    buildPassportUrl,
    formatDisplayDate,
    openPassportModal,
    closePassportModal
  };
})(window);
