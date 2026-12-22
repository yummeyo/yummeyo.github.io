const GALLERY_SPREADSHEET_ID = '1WU2kgMGdXlizd_aFUwR-jaCquUB_Rxe4aR9nwSotSuI';
const BRANCH_DATA_CACHE_PREFIX = 'GALLERYDB_BRANCH_DATA_V4_';
const BRANCH_CACHE_TTL_SEC = 300; // 5 minutes
const ORDERS_SHEET_NAME = 'Orders';
const ORDER_TIMEZONE = 'Asia/Manila';
const MENU_TAB_NAME = 'Menu';

const BRANCH_CONFIGS = {
  all: {
    key: 'all',
    city: '',
    menuSheet: MENU_TAB_NAME,
    acronym: 'ALL',
    timezone: 'Asia/Manila',
    template: 'Index',
    titleSuffix: 'All Cakes'
  },
  cebu: {
    key: 'cebu',
    city: 'cebu',
    menuSheet: MENU_TAB_NAME,
    acronym: 'CEB',
    timezone: 'Asia/Manila',
    template: 'Index',
    titleSuffix: 'Cebu'
  },
  cebu2: {
    key: 'cebu2',
    city: 'cebu',
    menuSheet: MENU_TAB_NAME,
    acronym: 'CEB',
    timezone: 'Asia/Manila',
    template: 'Index',
    titleSuffix: 'Cebu Catalog'
  },
  manila: {
    key: 'manila',
    city: 'manila',
    menuSheet: MENU_TAB_NAME,
    acronym: 'MNL',
    timezone: 'Asia/Manila',
    template: 'Index',
    titleSuffix: 'Manila'
  },
  cavite: {
    key: 'cavite',
    city: 'cavite',
    menuSheet: MENU_TAB_NAME,
    acronym: 'CAV',
    timezone: 'Asia/Manila',
    template: 'Index',
    titleSuffix: 'Cavite'
  }
};

const BRANCH_DEFAULT_CONFIG = {
  page_title: 'Yummeo',
  page_heading: 'Customised Cake Gallery',
  image_folder: 'https://github.com/yummeyo/yummeyo.github.io/blob/main/img/',
  menu_sheet: MENU_TAB_NAME
};

function splitOptionList_(raw) {
  if (!raw) return [];
  return String(raw)
    .split(/[;|]/)
    .map(function(part) { return part.trim(); })
    .filter(Boolean);
}

function toTrimmedString_(val) {
  return val == null ? '' : String(val).trim();
}

const MENU_ITEM_SCHEMA = {
  name: {
    headers: ['name', 'item', 'cake', 'cake name', 'product', 'title'],
    split: false,
    toValue: toTrimmedString_
  },
  code: {
    headers: ['code', 'item code', 'sku', 'cake code'],
    split: false,
    toValue: toTrimmedString_
  },
  city: {
    headers: ['city', 'branch', 'branches', 'location'],
    split: true,
    toValue: function(arr) { return arr; }
  },
  description: {
    headers: ['description', 'desc', 'details', 'notes'],
    split: false,
    toValue: toTrimmedString_
  },
  homePage: {
    headers: ['home page', 'homepage', 'home', 'featured'],
    split: false,
    toValue: toTrimmedString_
  },
  suppliers: {
    headers: ['suppliers', 'supplier', 'vendors', 'vendor', 'bakers', 'baker'],
    split: true,
    toValue: function(arr) { return arr; }
  },
  size: {
    headers: ['size', 'sizes'],
    split: true,
    toValue: function(arr) { return arr; }
  },
  shape: {
    headers: ['shape', 'shapes'],
    split: true,
    toValue: function(arr) { return arr; }
  },
  flavor: {
    headers: ['flavor', 'flavors', 'flavour', 'flavours'],
    split: true,
    toValue: function(arr) { return arr; }
  },
  frosting: {
    headers: ['frosting', 'frostings', 'icing'],
    split: true,
    toValue: function(arr) { return arr; }
  },
  texture: {
    headers: ['texture', 'textures', 'sponge'],
    split: true,
    toValue: function(arr) { return arr; }
  },
  dietary: {
    headers: ['dietary', 'diet', 'allergens'],
    split: true,
    toValue: function(arr) { return arr; }
  }
};

function include_(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function isKnownCityBranch_(key) {
  const clean = String(key || '').trim().toLowerCase();
  return Boolean(BRANCH_CONFIGS[clean] && clean !== 'all');
}

function getBranchConfig_(branchKey) {
  const clean = String(branchKey || '').trim().toLowerCase();
  if (!clean) return null;
  if (BRANCH_CONFIGS[clean]) return BRANCH_CONFIGS[clean];

  return {
    key: clean,
    city: '',
    supplierCode: clean,
    menuSheet: MENU_TAB_NAME,
    acronym: (clean.replace(/[^a-z0-9]/gi, '').slice(0, 3) || 'SUP').toUpperCase().padEnd(3, 'X'),
    timezone: ORDER_TIMEZONE,
    template: 'Index',
    titleSuffix: clean.toUpperCase()
  };
}

function resolveBranchMenuSheetName_(branchCfg, cfg) {
  if (branchCfg && branchCfg.menuSheet) {
    return String(branchCfg.menuSheet).trim();
  }
  if (cfg && cfg.menu_sheet) {
    return String(cfg.menu_sheet).trim();
  }
  return MENU_TAB_NAME;
}

function getWebAppBaseUrl_() {
  try {
    const url = ScriptApp.getService().getUrl();
    return url ? String(url).trim() : '';
  } catch (err) {
    return '';
  }
}

function doGet(e) {
  const params = (e && e.parameter) || {};
  const branchParam = String(params.branch || params.path || '').trim().toLowerCase();
  const cfg = getGalleryConfig_();
  const branchCfg = getBranchConfig_(branchParam);
  const webAppUrl = getWebAppBaseUrl_();

  const template = HtmlService.createTemplateFromFile('Index');
  template.branch = branchCfg ? branchCfg.key : '';
  template.initialBranch = branchCfg ? branchCfg.key : '';
  template.webAppUrl = webAppUrl;

  const pageTitle = branchCfg
    ? ((cfg.page_title || BRANCH_DEFAULT_CONFIG.page_title) + ' — ' + branchCfg.titleSuffix)
    : (cfg.page_title || BRANCH_DEFAULT_CONFIG.page_title);

  return template.evaluate()
    .setTitle(pageTitle)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function getEvaluatedBranchHtml(branchKey) {
  const branchCfg = getBranchConfig_(branchKey);
  if (!branchCfg) {
    throw new Error('Unknown branch: ' + String(branchKey || ''));
  }

  const template = HtmlService.createTemplateFromFile('Index');
  template.branch = branchCfg.key;
  template.initialBranch = branchCfg.key;
  template.webAppUrl = getWebAppBaseUrl_();
  return template.evaluate().getContent();
}

function getGalleryConfig_() {
  const cfg = Object.assign({}, BRANCH_DEFAULT_CONFIG);
  try {
    const ss = SpreadsheetApp.openById(GALLERY_SPREADSHEET_ID);
    const sheet = ss.getSheetByName('config');
    if (!sheet) return cfg;

    const values = sheet.getDataRange().getValues();
    values.forEach(function(row) {
      const key = String(row[0] || '').trim().toLowerCase();
      const val = row[1] != null ? String(row[1]).trim() : '';
      if (key && val !== '') {
        cfg[key] = val;
      }
    });
  } catch (err) {
    console.error('getGalleryConfig_ failed:', err);
  }
  return cfg;
}

function normalizeRawImageUrl_(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  if (raw.indexOf('github.com/') > -1 && raw.indexOf('/blob/') > -1) {
    return raw
      .replace('https://github.com/', 'https://raw.githubusercontent.com/')
      .replace('/blob/', '/');
  }
  return raw;
}

function buildCakeImageBaseUrl_(imageFolder, code) {
  const cleanCode = String(code || '').trim();
  if (!cleanCode) return '';

  let folder = String(imageFolder || BRANCH_DEFAULT_CONFIG.image_folder).trim();
  if (!folder) return '';
  if (folder.charAt(folder.length - 1) !== '/') folder += '/';

  return normalizeRawImageUrl_(folder) + encodeURIComponent(cleanCode);
}

function getSchemaHeaderCandidates_(schemaKey) {
  const field = MENU_ITEM_SCHEMA[schemaKey];
  if (!field) return [];
  return field.headers.map(function(h) { return String(h || '').trim().toLowerCase(); });
}

function findHeaderRowIndex_(values, requiredHeader) {
  const targets = Array.isArray(requiredHeader)
    ? requiredHeader.map(function(h) { return String(h || '').trim().toLowerCase(); })
    : [String(requiredHeader || '').trim().toLowerCase()];

  return values.findIndex(function(row) {
    return row.some(function(cell) {
      return targets.indexOf(String(cell || '').trim().toLowerCase()) > -1;
    });
  });
}

function resolveColumnIndices_(headers, schema) {
  const indices = {};
  Object.keys(schema).forEach(function(propKey) {
    const candidates = schema[propKey].headers.map(function(h) {
      return String(h || '').trim().toLowerCase();
    });
    indices[propKey] = candidates
      .map(function(h) { return headers.indexOf(h); })
      .find(function(idx) { return idx > -1; });
    if (indices[propKey] == null) indices[propKey] = -1;
  });
  return indices;
}

function getSupplierLookup_(ss, cityFilter) {
  const list = [];
  const byName = {};
  const byCode = {};

  const sheet = ss.getSheetByName('suppliers') || ss.getSheetByName('Suppliers');
  if (!sheet) {
    return { list: list, byName: byName, byCode: byCode };
  }

  const values = sheet.getDataRange().getDisplayValues();
  if (!values || values.length < 2) {
    return { list: list, byName: byName, byCode: byCode };
  }

  const headerIdx = findHeaderRowIndex_(values, ['name', 'supplier']);
  if (headerIdx === -1) {
    return { list: list, byName: byName, byCode: byCode };
  }

  const headers = values[headerIdx].map(function(h) {
    return String(h || '').trim().toLowerCase();
  });

  const cityIdx = headers.indexOf('city');
  const nameIdx = headers.indexOf('name') > -1 ? headers.indexOf('name') : headers.indexOf('supplier');
  const codeIdx = headers.indexOf('code');
  const whatsappIdx = headers.indexOf('whatsapp');
  const urlIdx = headers.indexOf('link') > -1 ? headers.indexOf('link') : headers.indexOf('url');
  const statusIdx = headers.indexOf('status');

  if (nameIdx === -1) {
    return { list: list, byName: byName, byCode: byCode };
  }

  const targetCity = String(cityFilter || '').trim().toLowerCase();

  values.slice(headerIdx + 1).forEach(function(row) {
    const name = String(row[nameIdx] || '').trim();
    const code = codeIdx > -1 ? String(row[codeIdx] || '').trim() : '';
    const status = statusIdx > -1 ? String(row[statusIdx] || '').trim().toLowerCase() : 'active';
    const cityRaw = cityIdx > -1 ? String(row[cityIdx] || '').trim() : '';
    const cityLower = cityRaw.toLowerCase();
    const whatsapp = whatsappIdx > -1 ? String(row[whatsappIdx] || '').trim() : '';
    const url = urlIdx > -1 ? String(row[urlIdx] || '').trim() : '';

    if (!name) return;
    if (status && status !== 'active') return;
    if (targetCity && cityLower && cityLower !== targetCity) return;

    const entry = {
      code: code,
      name: name,
      city: cityRaw || cityFilter || 'Other',
      whatsapp: whatsapp,
      url: url
    };

    list.push(entry);
    byName[name.toLowerCase()] = entry;
    if (code) {
      byCode[code.toLowerCase()] = entry;
    }
  });

  return { list: list, byName: byName, byCode: byCode };
}

function getPriceListMap_(ss) {
  const map = {};
  const sheet = ss.getSheetByName('PriceList') || ss.getSheetByName('pricelist');
  if (!sheet) return map;

  const values = sheet.getDataRange().getDisplayValues();
  if (!values || values.length < 2) return map;

  const headerIdx = findHeaderRowIndex_(values, ['code', 'item code', 'item/variety', 'variety', 'price', 'cost']);
  if (headerIdx === -1) return map;

  const headers = values[headerIdx].map(function(h) {
    return String(h || '').trim().toLowerCase();
  });

  const codeIdx = headers.indexOf('code') > -1 ? headers.indexOf('code') : headers.indexOf('item code');
  const varietyIdx = headers.indexOf('item/variety') > -1
    ? headers.indexOf('item/variety')
    : (headers.indexOf('variety') > -1 ? headers.indexOf('variety') : headers.indexOf('size'));
  const priceIdx = headers.indexOf('price') > -1 ? headers.indexOf('price') : headers.indexOf('cost');
  const shapeIdx = headers.indexOf('shape');
  const flavorIdx = headers.indexOf('flavor') > -1 ? headers.indexOf('flavor') : headers.indexOf('flavour');
  const frostingIdx = headers.indexOf('frosting');
  const textureIdx = headers.indexOf('texture');
  const dietaryIdx = headers.indexOf('dietary');
  const supplierIdx = headers.indexOf('supplier') > -1 ? headers.indexOf('supplier') : headers.indexOf('suppliers');

  if (priceIdx === -1) return map;

  let currentCodeKey = '*';
  let currentItemLabel = '';

  values.slice(headerIdx + 1).forEach(function(row) {
    const rawCode = codeIdx > -1 ? String(row[codeIdx] || '').trim().toLowerCase() : '';
    const rawVariety = varietyIdx > -1 ? String(row[varietyIdx] || '').trim() : '';
    const rawPrice = String(row[priceIdx] || '').trim();

    if (rawCode) {
      currentCodeKey = rawCode;
      currentItemLabel = rawVariety;
    }

    if (!rawPrice) return;

    const codeKey = currentCodeKey || '*';
    const inferredSize = rawVariety && rawVariety.toLowerCase() !== currentItemLabel.toLowerCase()
      ? rawVariety
      : '';

    if (!map[codeKey]) map[codeKey] = [];
    map[codeKey].push({
      code: codeKey,
      price: rawPrice,
      size: inferredSize,
      shape: shapeIdx > -1 ? String(row[shapeIdx] || '').trim() : '',
      flavor: flavorIdx > -1 ? String(row[flavorIdx] || '').trim() : '',
      frosting: frostingIdx > -1 ? String(row[frostingIdx] || '').trim() : '',
      texture: textureIdx > -1 ? String(row[textureIdx] || '').trim() : '',
      dietary: dietaryIdx > -1 ? String(row[dietaryIdx] || '').trim() : '',
      supplier: supplierIdx > -1 ? String(row[supplierIdx] || '').trim() : ''
    });
  });

  return map;
}

function getBranchMenuItems_(cfg, branchCfg, supplierLookup, priceListMap) {
  const sheetName = resolveBranchMenuSheetName_(branchCfg, cfg);
  const branchKey = String((branchCfg && branchCfg.key) || '').trim().toLowerCase();
  const isAllMode = (branchKey === 'all');
  const isSupplierMode = Boolean(branchCfg && branchCfg.supplierCode);
  const targetCity = String((branchCfg && branchCfg.city) || '').trim().toLowerCase();

  try {
    const ss = SpreadsheetApp.openById(GALLERY_SPREADSHEET_ID);
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) return [];

    const values = sheet.getDataRange().getDisplayValues();
    if (!values || values.length < 2) return [];

    const nameCandidates = getSchemaHeaderCandidates_('name');
    const headerIdx = findHeaderRowIndex_(values, nameCandidates);
    if (headerIdx === -1) return [];

    const headers = values[headerIdx].map(function(h) {
      return String(h || '').trim().toLowerCase();
    });
    const colIdx = resolveColumnIndices_(headers, MENU_ITEM_SCHEMA);
    if (colIdx.name === -1) return [];

    const allBranchSuppliers = (supplierLookup && supplierLookup.list) || [];
    const byName = (supplierLookup && supplierLookup.byName) || {};
    const byCode = (supplierLookup && supplierLookup.byCode) || {};
    const supplierFilterObj = isSupplierMode
      ? (byCode[branchCfg.supplierCode] || byName[branchCfg.supplierCode] || null)
      : null;
    const supplierFilterTarget = supplierFilterObj
      ? String(supplierFilterObj.name || '').trim().toLowerCase()
      : String((branchCfg && branchCfg.supplierCode) || '').trim().toLowerCase();

    return values.slice(headerIdx + 1)
      .filter(function(row) {
        return String(row[colIdx.name] || '').trim() !== '';
      })
      .map(function(row) {
        const extracted = {};
        Object.keys(MENU_ITEM_SCHEMA).forEach(function(propKey) {
          const spec = MENU_ITEM_SCHEMA[propKey];
          const idx = colIdx[propKey];
          const rawCell = idx > -1 ? row[idx] : '';
          extracted[propKey] = spec.split
            ? spec.toValue(splitOptionList_(rawCell))
            : spec.toValue(rawCell);
        });

        const rowCities = extracted.city.map(function(c) {
          return String(c || '').trim().toLowerCase();
        }).filter(Boolean);

        if (!isAllMode && !isSupplierMode && targetCity && rowCities.length && rowCities.indexOf(targetCity) === -1) {
          return null;
        }

        let resolvedSuppliers = [];
        if (extracted.suppliers.length) {
          extracted.suppliers.forEach(function(tok) {
            const cleanTok = tok.replace(/\s*\(d\)\s*$/i, '').trim();
            const lowerTok = cleanTok.toLowerCase();
            if (byName[lowerTok]) {
              resolvedSuppliers.push(byName[lowerTok]);
            } else if (byCode[lowerTok]) {
              resolvedSuppliers.push(byCode[lowerTok]);
            } else {
              resolvedSuppliers.push({
                code: '',
                name: cleanTok,
                city: extracted.city[0] || branchCfg.city || 'Other',
                whatsapp: '',
                url: ''
              });
            }
          });
        } else {
          resolvedSuppliers = allBranchSuppliers.slice();
        }

        if (isSupplierMode && supplierFilterTarget) {
          const matchesSupplier = resolvedSuppliers.some(function(sup) {
            const supName = String((sup && sup.name) || '').trim().toLowerCase();
            const supCode = String((sup && sup.code) || '').trim().toLowerCase();
            return supName === supplierFilterTarget || supCode === supplierFilterTarget;
          });
          if (!matchesSupplier) {
            return null;
          }
        }

        const codeKey = (extracted.code || '').trim().toLowerCase();
        const specificPrices = (codeKey && priceListMap && priceListMap[codeKey]) || [];
        const wildcardPrices = (priceListMap && priceListMap['*']) || [];
        const priceEntries = specificPrices.length ? specificPrices : wildcardPrices;

        return {
          name: extracted.name,
          code: extracted.code,
          city: extracted.city.join(', ') || branchCfg.city || '',
          imageBaseUrl: buildCakeImageBaseUrl_(cfg.image_folder, extracted.code),
          description: extracted.description,
          homePage: extracted.homePage,
          activeSuppliers: resolvedSuppliers,
          priceEntries: priceEntries,
          options: {
            size: extracted.size,
            shape: extracted.shape,
            flavor: extracted.flavor,
            frosting: extracted.frosting,
            texture: extracted.texture,
            dietary: extracted.dietary,
            suppliers: resolvedSuppliers
          }
        };
      })
      .filter(Boolean);
  } catch (err) {
    console.error('getBranchMenuItems_ failed:', err);
    return [];
  }
}

function getBranchAppData(branchKey) {
  const branchCfg = getBranchConfig_(branchKey) || BRANCH_CONFIGS.cebu;
  const cache = CacheService.getScriptCache();
  const cacheKey = BRANCH_DATA_CACHE_PREFIX + branchCfg.key;

  const cached = cache.get(cacheKey);
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch (e) {
      // Ignore invalid cache entry
    }
  }

  const ss = SpreadsheetApp.openById(GALLERY_SPREADSHEET_ID);
  const cfg = getGalleryConfig_();
  const cityLookupFilter = (branchCfg.key === 'all' || branchCfg.supplierCode) ? '' : branchCfg.city;
  const supplierLookup = getSupplierLookup_(ss, cityLookupFilter);
  const priceListMap = getPriceListMap_(ss);
  const menu = getBranchMenuItems_(cfg, branchCfg, supplierLookup, priceListMap);

  const matchedSupplier = branchCfg.supplierCode
    ? (supplierLookup.byCode[branchCfg.supplierCode] || supplierLookup.byName[branchCfg.supplierCode] || null)
    : null;

  const payload = {
    branch: branchCfg.key,
    city: matchedSupplier ? (matchedSupplier.city || '') : (branchCfg.city || ''),
    supplierFilter: matchedSupplier ? matchedSupplier.name : (branchCfg.supplierCode || ''),
    menuSheet: resolveBranchMenuSheetName_(branchCfg, cfg),
    config: cfg,
    menu: menu
  };

  try {
    cache.put(cacheKey, JSON.stringify(payload), BRANCH_CACHE_TTL_SEC);
  } catch (e) {
    // Skip caching if payload exceeds limit
  }

  return payload;
}

function clearBranchCache(branchName) {
  const cache = CacheService.getScriptCache();

  if (branchName) {
    const branchCfg = getBranchConfig_(branchName);
    if (!branchCfg) {
      throw new Error('Unknown branch: ' + String(branchName));
    }
    const key = BRANCH_DATA_CACHE_PREFIX + branchCfg.key;
    cache.remove(key);
    return { cleared: [branchCfg.key] };
  }

  const keys = Object.keys(BRANCH_CONFIGS).map(function(k) {
    return BRANCH_DATA_CACHE_PREFIX + BRANCH_CONFIGS[k].key;
  });
  cache.removeAll(keys);
  return { cleared: Object.keys(BRANCH_CONFIGS) };
}

function getOrCreateOrdersSheet_(ss) {
  let sheet = ss.getSheetByName(ORDERS_SHEET_NAME);
  const expectedHeaders = [
    'Order ID',
    'Order Time',
    'Branch',
    'Supplier',
    'Items',
    'Customer Details',
    'Order Status'
  ];

  if (!sheet) {
    sheet = ss.insertSheet(ORDERS_SHEET_NAME);
    sheet.appendRow(expectedHeaders);
    return sheet;
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(expectedHeaders);
  }
  return sheet;
}

function generateBranchOrderId_(sheet, branchCfg, yyyymmdd) {
  const acronym = branchCfg && branchCfg.acronym
    ? String(branchCfg.acronym).toUpperCase()
    : 'ORD';
  const prefix = acronym + '-' + yyyymmdd + '-';
  let maxSeq = 0;

  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const orderIds = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
    orderIds.forEach(function(r) {
      const val = String(r[0] || '').trim();
      if (val.indexOf(prefix) === 0) {
        const suffix = parseInt(val.slice(prefix.length), 10);
        if (!isNaN(suffix) && suffix > maxSeq) {
          maxSeq = suffix;
        }
      }
    });
  }

  const nextSeq = String(maxSeq + 1);
  const padded = nextSeq.length >= 3 ? nextSeq : ('000' + nextSeq).slice(-3);
  return prefix + padded;
}

function normalizeWhatsappNumber_(rawNum) {
  const digits = String(rawNum || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.indexOf('09') === 0 && digits.length === 11) {
    return '63' + digits.slice(1);
  }
  if (digits.indexOf('9') === 0 && digits.length === 10) {
    return '63' + digits;
  }
  return digits;
}

function buildSupplierWhatsappUrl_(rawWhatsapp, orderId, orderTime, branchKey, supplierFormatted, formattedItems, customerName, customerPhone, deliveryAddress, totalFormatted) {
  const phone = normalizeWhatsappNumber_(rawWhatsapp);
  const lines = [
    'Order ID: ' + orderId,
    'Order Time: ' + orderTime,
    'Branch: ' + branchKey,
    'Supplier: ' + supplierFormatted,
    '',
    'Items:',
    formattedItems,
    '',
    'Customer: ' + customerName + ' (' + customerPhone + ')',
    'Delivery Address: ' + deliveryAddress,
    'Total: ' + totalFormatted
  ];
  const encodedText = encodeURIComponent(lines.join('\n'));
  if (!phone) {
    return 'https://wa.me/?text=' + encodedText;
  }
  return 'https://wa.me/' + phone + '?text=' + encodedText;
}

function submitBranchSupplierOrder(payload, spreadsheetId) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid order payload.');
  }

  const customer = payload.customer || {};
  const customerName = String(customer.name || '').trim();
  const customerPhone = String(customer.phone || '').trim();
  const deliveryAddress = String(customer.address || '').trim();

  if (!customerName || !customerPhone || !deliveryAddress) {
    throw new Error('Customer Name, Phone Number, and Delivery Address are required.');
  }

  const supplierName = String(payload.supplier || '').trim();
  const items = Array.isArray(payload.items) ? payload.items : [];
  if (!supplierName || !items.length) {
    throw new Error('No items found for the selected supplier.');
  }

  const targetSheetId = spreadsheetId || GALLERY_SPREADSHEET_ID;
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const ss = SpreadsheetApp.openById(targetSheetId);
    const ordersSheet = getOrCreateOrdersSheet_(ss);

    const branchKey = String(payload.branch || '').trim().toLowerCase() || 'cebu';
    const branchCfg = getBranchConfig_(branchKey) || BRANCH_CONFIGS.cebu;
    const tz = branchCfg.timezone || ORDER_TIMEZONE;

    const now = new Date();
    const yyyymmdd = Utilities.formatDate(now, tz, 'yyyyMMdd');
    const orderStamp = Utilities.formatDate(now, tz, 'yyyy-MM-dd HH:mm:ss');
    const orderId = generateBranchOrderId_(ordersSheet, branchCfg, yyyymmdd);
    const orderTimeText = "'OT-" + orderStamp;
    const orderTimeDisplay = 'OT-' + orderStamp;

    const supplierCode = String(payload.supplierCode || '').trim().toUpperCase();
    const supplierFormatted = supplierCode ? (supplierCode + '-' + supplierName) : supplierName;

    const formattedItems = items.map(function(it) {
      const itemLabel = it.code
        ? (String(it.name || '').trim() + ' (' + String(it.code || '').trim() + ')')
        : String(it.name || '').trim();
      const optsLabel = String(it.selectedSummary || '').trim() || 'Standard';
      const unitCostLabel = String(it.unitCostFormatted || it.unitPrice || '').trim();
      const totalCostLabel = String(it.totalCostFormatted || it.price || '').trim();
      return itemLabel + ' - ' + optsLabel + ' - ' + unitCostLabel + ' - ' + totalCostLabel;
    }).join('\n');

    const customerDetailsText = [
      customerName,
      customerPhone,
      deliveryAddress
    ].join('\n');

    const orderStatus = 'Sent';

    ordersSheet.appendRow([
      orderId,
      orderTimeText,
      branchKey,
      supplierFormatted,
      formattedItems,
      customerDetailsText,
      orderStatus
    ]);

    const newRowIdx = ordersSheet.getLastRow();
    ordersSheet.getRange(newRowIdx, 1, 1, 7)
      .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP)
      .setVerticalAlignment('top');

    const whatsappUrl = buildSupplierWhatsappUrl_(
      payload.supplierWhatsapp,
      orderId,
      orderTimeDisplay,
      branchKey,
      supplierFormatted,
      formattedItems,
      customerName,
      customerPhone,
      deliveryAddress,
      payload.totalFormatted || ''
    );

    return {
      ok: true,
      orderId: orderId,
      orderTime: orderTimeDisplay,
      supplier: supplierFormatted,
      status: orderStatus,
      whatsappUrl: whatsappUrl
    };
  } finally {
    lock.releaseLock();
  }
}