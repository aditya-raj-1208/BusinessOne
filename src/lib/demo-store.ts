import type {
  Customer,
  DailySummary,
  LedgerEntry,
  MissedDemand,
  Product,
  Reservation,
  Sale,
  SaleDraft,
  Shop,
  Supplier,
} from '../types';

const DEMO_SHOP_ID = 'demo-shop-001';

const initialShop: Shop = {
  id: DEMO_SHOP_ID,
  name: 'Gupta Hardware & Electricals',
  phone: '9876543210',
  language_pref: 'hinglish',
  created_at: new Date().toISOString(),
};

const initialProducts: Product[] = [
  {
    id: 'prod-01',
    shop_id: DEMO_SHOP_ID,
    name: '10mm Bolts (Box)',
    aliases: ['10mm bolts', '10mm bolt', 'bolts', 'bolt', 'box bolts'],
    selling_price_paise: 20000,
    cost_price_paise: 15000,
    stock_qty: 25,
    reorder_level: 10,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-02',
    shop_id: DEMO_SHOP_ID,
    name: 'Switches',
    aliases: ['switch', 'switches', 'electric switch', 'modular switch'],
    selling_price_paise: 10000,
    cost_price_paise: 7000,
    stock_qty: 28,
    reorder_level: 10,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-03',
    shop_id: DEMO_SHOP_ID,
    name: 'Paint Tins (1L)',
    aliases: ['paint tins', 'paint tin', 'paint', 'paint dabba', 'rang'],
    selling_price_paise: 80000,
    cost_price_paise: 60000,
    stock_qty: 12,
    reorder_level: 5,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-04',
    shop_id: DEMO_SHOP_ID,
    name: 'Wire Rolls (90m)',
    aliases: ['wire', 'wire roll', 'wire rolls', 'taar', 'cable'],
    selling_price_paise: 120000,
    cost_price_paise: 95000,
    stock_qty: 8,
    reorder_level: 5,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-05',
    shop_id: DEMO_SHOP_ID,
    name: 'Screwdrivers',
    aliases: ['screwdriver', 'pechkas', 'screw driver'],
    selling_price_paise: 15000,
    cost_price_paise: 10000,
    stock_qty: 18,
    reorder_level: 6,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-06',
    shop_id: DEMO_SHOP_ID,
    name: 'PVC Insulation Tape',
    aliases: ['tape', 'pvc tape', 'bijli tape', 'insulation tape'],
    selling_price_paise: 2500,
    cost_price_paise: 1500,
    stock_qty: 4,
    reorder_level: 15,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-07',
    shop_id: DEMO_SHOP_ID,
    name: 'Sandpaper Sheets',
    aliases: ['sandpaper', 'regmaal', 'sand paper'],
    selling_price_paise: 2000,
    cost_price_paise: 1200,
    stock_qty: 50,
    reorder_level: 20,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-08',
    shop_id: DEMO_SHOP_ID,
    name: 'Claw Hammer',
    aliases: ['hammer', 'hathoda', 'hathodi'],
    selling_price_paise: 35000,
    cost_price_paise: 26000,
    stock_qty: 9,
    reorder_level: 4,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-09',
    shop_id: DEMO_SHOP_ID,
    name: 'Combination Pliers',
    aliases: ['pliers', 'plass', 'plas'],
    selling_price_paise: 22000,
    cost_price_paise: 16000,
    stock_qty: 14,
    reorder_level: 5,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-10',
    shop_id: DEMO_SHOP_ID,
    name: 'Door Locks (Heavy)',
    aliases: ['lock', 'locks', 'taala', 'door lock'],
    selling_price_paise: 45000,
    cost_price_paise: 32000,
    stock_qty: 3,
    reorder_level: 5,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-11',
    shop_id: DEMO_SHOP_ID,
    name: 'SS Door Hinges (Pair)',
    aliases: ['hinges', 'kabja', 'door hinges'],
    selling_price_paise: 12000,
    cost_price_paise: 8500,
    stock_qty: 22,
    reorder_level: 8,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-12',
    shop_id: DEMO_SHOP_ID,
    name: 'LED Bulb 9W',
    aliases: ['led bulb', 'bulb', 'led', '9w bulb'],
    selling_price_paise: 9000,
    cost_price_paise: 6000,
    stock_qty: 35,
    reorder_level: 12,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-13',
    shop_id: DEMO_SHOP_ID,
    name: 'Extension Board 4-Socket',
    aliases: ['extension', 'extension cord', 'board', 'spike guard'],
    selling_price_paise: 32000,
    cost_price_paise: 24000,
    stock_qty: 7,
    reorder_level: 4,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-14',
    shop_id: DEMO_SHOP_ID,
    name: 'PVC Pipe 1-inch (10ft)',
    aliases: ['pvc pipe', 'pipe', 'paip'],
    selling_price_paise: 28000,
    cost_price_paise: 21000,
    stock_qty: 16,
    reorder_level: 6,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-15',
    shop_id: DEMO_SHOP_ID,
    name: 'Fevicol SH (500g)',
    aliases: ['fevicol', 'glue', 'adhesive'],
    selling_price_paise: 18000,
    cost_price_paise: 13500,
    stock_qty: 11,
    reorder_level: 5,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-16',
    shop_id: DEMO_SHOP_ID,
    name: 'White Cement (1kg)',
    aliases: ['white cement', 'cement', 'safed cement'],
    selling_price_paise: 6000,
    cost_price_paise: 4200,
    stock_qty: 2,
    reorder_level: 10,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-17',
    shop_id: DEMO_SHOP_ID,
    name: 'Iron Nails 2-inch (1kg)',
    aliases: ['nails', 'keel', 'iron nails'],
    selling_price_paise: 11000,
    cost_price_paise: 8000,
    stock_qty: 20,
    reorder_level: 8,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-18',
    shop_id: DEMO_SHOP_ID,
    name: 'Drill Bit Set (5pc)',
    aliases: ['drill bit', 'drill bits', 'bit set'],
    selling_price_paise: 26000,
    cost_price_paise: 19000,
    stock_qty: 10,
    reorder_level: 4,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-19',
    shop_id: DEMO_SHOP_ID,
    name: 'Wall Putty (5kg)',
    aliases: ['putty', 'wall putty'],
    selling_price_paise: 24000,
    cost_price_paise: 18000,
    stock_qty: 13,
    reorder_level: 5,
    created_at: new Date().toISOString(),
  },
  {
    id: 'prod-20',
    shop_id: DEMO_SHOP_ID,
    name: 'Paint Brush 3-inch',
    aliases: ['brush', 'paint brush', 'kuchi'],
    selling_price_paise: 8000,
    cost_price_paise: 5500,
    stock_qty: 19,
    reorder_level: 6,
    created_at: new Date().toISOString(),
  },
];

const initialCustomers: Customer[] = [
  {
    id: 'cust-01',
    shop_id: DEMO_SHOP_ID,
    name: 'Varma',
    phone: '9811001101',
    credit_limit_paise: 500000,
    balance_due_paise: 0,
  },
  {
    id: 'cust-02',
    shop_id: DEMO_SHOP_ID,
    name: 'Meena',
    phone: '9811001102',
    credit_limit_paise: 500000,
    balance_due_paise: 0,
  },
  {
    id: 'cust-03',
    shop_id: DEMO_SHOP_ID,
    name: 'Suresh',
    phone: '9811001103',
    credit_limit_paise: 500000,
    balance_due_paise: 0,
  },
  {
    id: 'cust-04',
    shop_id: DEMO_SHOP_ID,
    name: 'Aman',
    phone: '9811001104',
    credit_limit_paise: 500000,
    balance_due_paise: 0,
  },
  {
    id: 'cust-05',
    shop_id: DEMO_SHOP_ID,
    name: 'Pooja',
    phone: '9811001105',
    credit_limit_paise: 500000,
    balance_due_paise: 0,
  },
];

const initialSuppliers: Supplier[] = [
  {
    id: 'sup-01',
    shop_id: DEMO_SHOP_ID,
    name: 'Gupta Hardware Wholesale',
    phone: '9822002201',
    balance_due_paise: 120000,
  },
  {
    id: 'sup-02',
    shop_id: DEMO_SHOP_ID,
    name: 'Sharma Electricals',
    phone: '9822002202',
    balance_due_paise: 50000,
  },
  {
    id: 'sup-03',
    shop_id: DEMO_SHOP_ID,
    name: 'Asian Paints Depot',
    phone: '9822002203',
    balance_due_paise: 0,
  },
];

class DemoStore {
  private shop: Shop = { ...initialShop };
  private products: Product[] = initialProducts.map((p) => ({ ...p, aliases: [...p.aliases] }));
  private customers: Customer[] = initialCustomers.map((c) => ({ ...c }));
  private suppliers: Supplier[] = initialSuppliers.map((s) => ({ ...s }));
  private sales: Sale[] = [];
  private ledgerEntries: LedgerEntry[] = [];
  private reservations: Reservation[] = [];
  private missedDemand: MissedDemand[] = [];

  constructor() {
    this.seedTwoMonthHistory();
  }

  private seedTwoMonthHistory(): void {
    const now = new Date();
    const daysAgo = (d: number, hour = 14) => {
      const dt = new Date(now);
      dt.setDate(dt.getDate() - d);
      dt.setHours(hour, 15, 0, 0);
      return dt.toISOString();
    };

    // Seed rich multi-day (Today, Yesterday, 2-3 days ago) & 2-month sales for all 5 customers
    const seededSales: Sale[] = [
      // Today (Day 0)
      {
        id: 'sale-hist-t1',
        shop_id: DEMO_SHOP_ID,
        customer_id: 'cust-03',
        customer_name: 'Suresh',
        total_paise: 70000,
        cash_paise: 50000,
        upi_paise: 20000,
        credit_paise: 0,
        discount_paise: 0,
        status: 'confirmed',
        idempotency_key: '11111111-1111-4111-8111-000000000011',
        reversal_of: null,
        created_by: 'demo-owner',
        confirmed_at: daysAgo(0, 10),
        created_at: daysAgo(0, 10),
        items: [
          { id: 'si-t1', sale_id: 'sale-hist-t1', product_id: 'prod-08', product_name: 'Claw Hammer', qty: 2, unit_price_paise: 35000, cost_price_paise: 26000 },
        ],
      },
      {
        id: 'sale-hist-t2',
        shop_id: DEMO_SHOP_ID,
        customer_id: 'cust-04',
        customer_name: 'Aman',
        total_paise: 45000,
        cash_paise: 25000,
        upi_paise: 0,
        credit_paise: 20000,
        discount_paise: 0,
        status: 'confirmed',
        idempotency_key: '11111111-1111-4111-8111-000000000012',
        reversal_of: null,
        created_by: 'demo-owner',
        confirmed_at: daysAgo(0, 13),
        created_at: daysAgo(0, 13),
        items: [
          { id: 'si-t2', sale_id: 'sale-hist-t2', product_id: 'prod-10', product_name: 'Door Locks (Heavy)', qty: 1, unit_price_paise: 45000, cost_price_paise: 32000 },
        ],
      },
      // Yesterday (Day 1)
      {
        id: 'sale-hist-y1',
        shop_id: DEMO_SHOP_ID,
        customer_id: 'cust-05',
        customer_name: 'Pooja',
        total_paise: 54000,
        cash_paise: 0,
        upi_paise: 54000,
        credit_paise: 0,
        discount_paise: 0,
        status: 'confirmed',
        idempotency_key: '11111111-1111-4111-8111-000000000013',
        reversal_of: null,
        created_by: 'demo-owner',
        confirmed_at: daysAgo(1, 11),
        created_at: daysAgo(1, 11),
        items: [
          { id: 'si-y1', sale_id: 'sale-hist-y1', product_id: 'prod-12', product_name: 'LED Bulb 9W', qty: 6, unit_price_paise: 9000, cost_price_paise: 6000 },
        ],
      },
      {
        id: 'sale-hist-y2',
        shop_id: DEMO_SHOP_ID,
        customer_id: 'cust-01',
        customer_name: 'Varma',
        total_paise: 96000,
        cash_paise: 60000,
        upi_paise: 20000,
        credit_paise: 16000,
        discount_paise: 0,
        status: 'confirmed',
        idempotency_key: '11111111-1111-4111-8111-000000000014',
        reversal_of: null,
        created_by: 'demo-owner',
        confirmed_at: daysAgo(1, 16),
        created_at: daysAgo(1, 16),
        items: [
          { id: 'si-y2', sale_id: 'sale-hist-y2', product_id: 'prod-19', product_name: 'Wall Putty (5kg)', qty: 4, unit_price_paise: 24000, cost_price_paise: 18000 },
        ],
      },
      {
        id: 'sale-hist-y3',
        shop_id: DEMO_SHOP_ID,
        customer_id: 'cust-02',
        customer_name: 'Meena',
        total_paise: 32000,
        cash_paise: 32000,
        upi_paise: 0,
        credit_paise: 0,
        discount_paise: 0,
        status: 'confirmed',
        idempotency_key: '11111111-1111-4111-8111-000000000015',
        reversal_of: null,
        created_by: 'demo-owner',
        confirmed_at: daysAgo(1, 19),
        created_at: daysAgo(1, 19),
        items: [
          { id: 'si-y3', sale_id: 'sale-hist-y3', product_id: 'prod-13', product_name: 'Extension Board 4-Socket', qty: 1, unit_price_paise: 32000, cost_price_paise: 24000 },
        ],
      },
      // 2 Days Ago (Day 2)
      {
        id: 'sale-hist-d2a',
        shop_id: DEMO_SHOP_ID,
        customer_id: 'cust-03',
        customer_name: 'Suresh',
        total_paise: 112000,
        cash_paise: 70000,
        upi_paise: 22000,
        credit_paise: 20000,
        discount_paise: 0,
        status: 'confirmed',
        idempotency_key: '11111111-1111-4111-8111-000000000016',
        reversal_of: null,
        created_by: 'demo-owner',
        confirmed_at: daysAgo(2, 12),
        created_at: daysAgo(2, 12),
        items: [
          { id: 'si-d2a', sale_id: 'sale-hist-d2a', product_id: 'prod-14', product_name: 'PVC Pipe 1-inch (10ft)', qty: 4, unit_price_paise: 28000, cost_price_paise: 21000 },
        ],
      },
      {
        id: 'sale-hist-d2b',
        shop_id: DEMO_SHOP_ID,
        customer_id: 'cust-04',
        customer_name: 'Aman',
        total_paise: 44000,
        cash_paise: 44000,
        upi_paise: 0,
        credit_paise: 0,
        discount_paise: 0,
        status: 'confirmed',
        idempotency_key: '11111111-1111-4111-8111-000000000017',
        reversal_of: null,
        created_by: 'demo-owner',
        confirmed_at: daysAgo(2, 17),
        created_at: daysAgo(2, 17),
        items: [
          { id: 'si-d2b', sale_id: 'sale-hist-d2b', product_id: 'prod-09', product_name: 'Combination Pliers', qty: 2, unit_price_paise: 22000, cost_price_paise: 16000 },
        ],
      },
      // 3 Days Ago (Day 3)
      {
        id: 'sale-hist-d3a',
        shop_id: DEMO_SHOP_ID,
        customer_id: 'cust-05',
        customer_name: 'Pooja',
        total_paise: 80000,
        cash_paise: 30000,
        upi_paise: 30000,
        credit_paise: 20000,
        discount_paise: 0,
        status: 'confirmed',
        idempotency_key: '11111111-1111-4111-8111-000000000018',
        reversal_of: null,
        created_by: 'demo-owner',
        confirmed_at: daysAgo(3, 15),
        created_at: daysAgo(3, 15),
        items: [
          { id: 'si-d3a', sale_id: 'sale-hist-d3a', product_id: 'prod-03', product_name: 'Paint Tins (1L)', qty: 1, unit_price_paise: 80000, cost_price_paise: 60000 },
        ],
      },
      // Older 2-Month History
      {
        id: 'sale-hist-01',
        shop_id: DEMO_SHOP_ID,
        customer_id: 'cust-01',
        customer_name: 'Varma',
        total_paise: 120000,
        cash_paise: 80000,
        upi_paise: 0,
        credit_paise: 40000,
        discount_paise: 0,
        status: 'confirmed',
        idempotency_key: '11111111-1111-4111-8111-000000000001',
        reversal_of: null,
        created_by: 'demo-owner',
        confirmed_at: daysAgo(45, 11),
        created_at: daysAgo(45, 11),
        items: [
          {
            id: 'si-hist-01',
            sale_id: 'sale-hist-01',
            product_id: 'prod-04',
            product_name: 'Wire Rolls (90m)',
            qty: 1,
            unit_price_paise: 120000,
            cost_price_paise: 95000,
          },
        ],
      },
      {
        id: 'sale-hist-02',
        shop_id: DEMO_SHOP_ID,
        customer_id: 'cust-01',
        customer_name: 'Varma',
        total_paise: 80000,
        cash_paise: 50000,
        upi_paise: 30000,
        credit_paise: 0,
        discount_paise: 0,
        status: 'confirmed',
        idempotency_key: '11111111-1111-4111-8111-000000000002',
        reversal_of: null,
        created_by: 'demo-owner',
        confirmed_at: daysAgo(34, 16),
        created_at: daysAgo(34, 16),
        items: [
          {
            id: 'si-hist-02',
            sale_id: 'sale-hist-02',
            product_id: 'prod-03',
            product_name: 'Paint Tins (1L)',
            qty: 1,
            unit_price_paise: 80000,
            cost_price_paise: 60000,
          },
        ],
      },
      {
        id: 'sale-hist-03',
        shop_id: DEMO_SHOP_ID,
        customer_id: 'cust-01',
        customer_name: 'Varma',
        total_paise: 60000,
        cash_paise: 20000,
        upi_paise: 20000,
        credit_paise: 20000,
        discount_paise: 0,
        status: 'confirmed',
        idempotency_key: '11111111-1111-4111-8111-000000000003',
        reversal_of: null,
        created_by: 'demo-owner',
        confirmed_at: daysAgo(12, 13),
        created_at: daysAgo(12, 13),
        items: [
          {
            id: 'si-hist-03',
            sale_id: 'sale-hist-03',
            product_id: 'prod-01',
            product_name: '10mm Bolts (Box)',
            qty: 3,
            unit_price_paise: 20000,
            cost_price_paise: 15000,
          },
        ],
      },
      {
        id: 'sale-hist-04',
        shop_id: DEMO_SHOP_ID,
        customer_id: 'cust-02',
        customer_name: 'Meena',
        total_paise: 50000,
        cash_paise: 0,
        upi_paise: 50000,
        credit_paise: 0,
        discount_paise: 0,
        status: 'confirmed',
        idempotency_key: '11111111-1111-4111-8111-000000000004',
        reversal_of: null,
        created_by: 'demo-owner',
        confirmed_at: daysAgo(6, 17),
        created_at: daysAgo(6, 17),
        items: [
          {
            id: 'si-hist-04',
            sale_id: 'sale-hist-04',
            product_id: 'prod-02',
            product_name: 'Switches',
            qty: 5,
            unit_price_paise: 10000,
            cost_price_paise: 7000,
          },
        ],
      },
    ];

    this.sales = seededSales;

    // Matching Customer + Supplier Ledger Entries
    this.ledgerEntries = [
      // Customer Ledger (Varma, Suresh, Aman, Pooja)
      {
        id: 'led-hist-01',
        shop_id: DEMO_SHOP_ID,
        entity_type: 'customer',
        entity_id: 'cust-01',
        entry_type: 'sale',
        amount_paise: 40000,
        running_balance_paise: 40000,
        reference_id: 'sale-hist-01',
        note: 'Sale (Wire Rolls (90m) x1)',
        created_at: daysAgo(45, 11),
      },
      {
        id: 'led-hist-02',
        shop_id: DEMO_SHOP_ID,
        entity_type: 'customer',
        entity_id: 'cust-01',
        entry_type: 'payment',
        amount_paise: -40000,
        running_balance_paise: 0,
        reference_id: null,
        note: 'Cash payment received',
        created_at: daysAgo(30, 18),
      },
      {
        id: 'led-hist-03',
        shop_id: DEMO_SHOP_ID,
        entity_type: 'customer',
        entity_id: 'cust-01',
        entry_type: 'sale',
        amount_paise: 20000,
        running_balance_paise: 20000,
        reference_id: 'sale-hist-03',
        note: 'Sale (10mm Bolts (Box) x3)',
        created_at: daysAgo(12, 13),
      },
      {
        id: 'led-hist-04',
        shop_id: DEMO_SHOP_ID,
        entity_type: 'customer',
        entity_id: 'cust-01',
        entry_type: 'sale',
        amount_paise: 16000,
        running_balance_paise: 36000,
        reference_id: 'sale-hist-y2',
        note: 'Sale (Wall Putty x4)',
        created_at: daysAgo(1, 16),
      },
      {
        id: 'led-hist-05',
        shop_id: DEMO_SHOP_ID,
        entity_type: 'customer',
        entity_id: 'cust-03',
        entry_type: 'sale',
        amount_paise: 20000,
        running_balance_paise: 20000,
        reference_id: 'sale-hist-d2a',
        note: 'Sale (PVC Pipe x4)',
        created_at: daysAgo(2, 12),
      },
      {
        id: 'led-hist-06',
        shop_id: DEMO_SHOP_ID,
        entity_type: 'customer',
        entity_id: 'cust-04',
        entry_type: 'sale',
        amount_paise: 20000,
        running_balance_paise: 20000,
        reference_id: 'sale-hist-t2',
        note: 'Sale (Door Locks x1)',
        created_at: daysAgo(0, 13),
      },
      {
        id: 'led-hist-07',
        shop_id: DEMO_SHOP_ID,
        entity_type: 'customer',
        entity_id: 'cust-05',
        entry_type: 'sale',
        amount_paise: 20000,
        running_balance_paise: 20000,
        reference_id: 'sale-hist-d3a',
        note: 'Sale (Paint Tins x1)',
        created_at: daysAgo(3, 15),
      },
      // Supplier Ledger (all 3 suppliers)
      {
        id: 'led-sup-01',
        shop_id: DEMO_SHOP_ID,
        entity_type: 'supplier',
        entity_id: 'sup-01',
        entry_type: 'purchase',
        amount_paise: 250000,
        running_balance_paise: 250000,
        reference_id: null,
        note: '20 boxes 10mm Bolts & Hammers',
        created_at: daysAgo(10, 11),
      },
      {
        id: 'led-sup-02',
        shop_id: DEMO_SHOP_ID,
        entity_type: 'supplier',
        entity_id: 'sup-01',
        entry_type: 'payment',
        amount_paise: -130000,
        running_balance_paise: 120000,
        reference_id: null,
        note: 'UPI transfer to Gupta Wholesale',
        created_at: daysAgo(2, 16),
      },
      {
        id: 'led-sup-03',
        shop_id: DEMO_SHOP_ID,
        entity_type: 'supplier',
        entity_id: 'sup-02',
        entry_type: 'purchase',
        amount_paise: 150000,
        running_balance_paise: 150000,
        reference_id: null,
        note: 'Switches & Wire Rolls batch',
        created_at: daysAgo(8, 12),
      },
      {
        id: 'led-sup-04',
        shop_id: DEMO_SHOP_ID,
        entity_type: 'supplier',
        entity_id: 'sup-02',
        entry_type: 'payment',
        amount_paise: -100000,
        running_balance_paise: 50000,
        reference_id: null,
        note: 'Cash payout',
        created_at: daysAgo(1, 14),
      },
      {
        id: 'led-sup-05',
        shop_id: DEMO_SHOP_ID,
        entity_type: 'supplier',
        entity_id: 'sup-03',
        entry_type: 'purchase',
        amount_paise: 180000,
        running_balance_paise: 180000,
        reference_id: null,
        note: 'Paint Tins & Wall Putty stock',
        created_at: daysAgo(5, 10),
      },
      {
        id: 'led-sup-06',
        shop_id: DEMO_SHOP_ID,
        entity_type: 'supplier',
        entity_id: 'sup-03',
        entry_type: 'payment',
        amount_paise: -180000,
        running_balance_paise: 0,
        reference_id: null,
        note: 'Full invoice settled',
        created_at: daysAgo(3, 18),
      },
    ];

    const setBal = (id: string, val: number) => {
      const c = this.customers.find((x) => x.id === id);
      if (c) c.balance_due_paise = val;
    };
    setBal('cust-01', 36000);
    setBal('cust-03', 20000);
    setBal('cust-04', 20000);
    setBal('cust-05', 20000);
  }

  getShop(): Shop {
    return { ...this.shop };
  }

  updateShop(updates: Partial<Pick<Shop, 'name' | 'language_pref' | 'phone'>>): Shop {
    this.shop = { ...this.shop, ...updates };
    return { ...this.shop };
  }

  getProducts(): Product[] {
    return this.products.map((p) => ({ ...p, aliases: [...p.aliases] }));
  }

  addProduct(
    input: Omit<Product, 'id' | 'shop_id' | 'created_at'>
  ): Product {
    const product: Product = {
      ...input,
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      shop_id: this.shop.id,
      created_at: new Date().toISOString(),
    };
    this.products.unshift(product);
    return { ...product };
  }

  updateProduct(id: string, updates: Partial<Product>): Product {
    const idx = this.products.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Product not found');
    this.products[idx] = { ...this.products[idx], ...updates };
    return { ...this.products[idx] };
  }

  getCustomers(): Customer[] {
    return this.customers.map((c) => ({ ...c }));
  }

  addCustomer(input: { name: string; phone: string; credit_limit_paise?: number }): Customer {
    const customer: Customer = {
      id: `cust-${crypto.randomUUID().slice(0, 8)}`,
      shop_id: this.shop.id,
      name: input.name,
      phone: input.phone,
      credit_limit_paise: input.credit_limit_paise ?? 500000,
      balance_due_paise: 0,
    };
    this.customers.push(customer);
    return { ...customer };
  }

  getSuppliers(): Supplier[] {
    return this.suppliers.map((s) => ({ ...s }));
  }

  addSupplier(input: { name: string; phone: string }): Supplier {
    const existing = this.suppliers.find(
      (s) => s.name.toLowerCase() === input.name.toLowerCase()
    );
    if (existing) return { ...existing };
    const supplier: Supplier = {
      id: `sup-${crypto.randomUUID().slice(0, 8)}`,
      shop_id: this.shop.id,
      name: input.name,
      phone: input.phone,
      balance_due_paise: 0,
    };
    this.suppliers.push(supplier);
    return { ...supplier };
  }

  getSales(): Sale[] {
    return this.sales.map((s) => ({ ...s }));
  }

  getLedgerEntries(entityType: 'customer' | 'supplier', entityId?: string): LedgerEntry[] {
    return this.ledgerEntries
      .filter((e) => e.entity_type === entityType && (!entityId || e.entity_id === entityId))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  confirmSale(draft: SaleDraft): Sale {
    // Idempotency check
    const existing = this.sales.find((s) => s.idempotency_key === draft.idempotency_key);
    if (existing) {
      return { ...existing };
    }

    // Validate stock
    for (const item of draft.items) {
      const product = this.products.find((p) => p.id === item.product_id);
      if (!product) throw new Error(`Product ${item.product_name} not found`);
      if (product.stock_qty < item.qty) {
        throw new Error(`Insufficient stock for ${product.name}`);
      }
    }

    const saleId = `sale-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    // Deduct stock
    for (const item of draft.items) {
      const product = this.products.find((p) => p.id === item.product_id);
      if (product) {
        product.stock_qty -= item.qty;
      }
    }

    // Auto-create customer if name is provided without id
    let resolvedCustomerId = draft.customer_id;
    if (!resolvedCustomerId && draft.customer_name) {
      const existingCust = this.customers.find(
        (c) => c.name.toLowerCase() === draft.customer_name!.toLowerCase()
      );
      if (existingCust) {
        resolvedCustomerId = existingCust.id;
      } else {
        const created = this.addCustomer({
          name: draft.customer_name,
          phone: draft.customer_phone ?? '',
        });
        resolvedCustomerId = created.id;
      }
    }

    // Update customer balance if credit > 0
    if (resolvedCustomerId && draft.credit_paise > 0) {
      const customer = this.customers.find((c) => c.id === resolvedCustomerId);
      if (customer) {
        customer.balance_due_paise += draft.credit_paise;
        this.ledgerEntries.push({
          id: `led-${crypto.randomUUID().slice(0, 8)}`,
          shop_id: this.shop.id,
          entity_type: 'customer',
          entity_id: customer.id,
          entry_type: 'sale',
          amount_paise: draft.credit_paise,
          running_balance_paise: customer.balance_due_paise,
          reference_id: saleId,
          note: `Sale (${draft.items.map((i) => `${i.product_name} x${i.qty}`).join(', ')})`,
          created_at: now,
        });
      }
    }

    const sale: Sale = {
      id: saleId,
      shop_id: this.shop.id,
      customer_id: resolvedCustomerId,
      customer_name: draft.customer_name ?? undefined,
      total_paise: draft.total_paise,
      cash_paise: draft.cash_paise,
      upi_paise: draft.upi_paise,
      credit_paise: draft.credit_paise,
      discount_paise: draft.discount_paise,
      status: 'confirmed',
      idempotency_key: draft.idempotency_key,
      reversal_of: null,
      created_by: 'demo-owner',
      confirmed_at: now,
      created_at: now,
      items: draft.items.map((i) => ({
        id: `si-${crypto.randomUUID().slice(0, 8)}`,
        sale_id: saleId,
        product_id: i.product_id,
        product_name: i.product_name,
        qty: i.qty,
        unit_price_paise: i.unit_price_paise,
        cost_price_paise: i.cost_price_paise,
      })),
    };

    this.sales.unshift(sale);
    return { ...sale };
  }

  recordCustomerPayment(customerId: string, amountPaise: number, note = 'Payment received'): Customer {
    const customer = this.customers.find((c) => c.id === customerId);
    if (!customer) throw new Error('Customer not found');

    customer.balance_due_paise -= amountPaise;
    this.ledgerEntries.push({
      id: `led-${crypto.randomUUID().slice(0, 8)}`,
      shop_id: this.shop.id,
      entity_type: 'customer',
      entity_id: customer.id,
      entry_type: 'payment',
      amount_paise: -amountPaise,
      running_balance_paise: customer.balance_due_paise,
      reference_id: null,
      note,
      created_at: new Date().toISOString(),
    });
    return { ...customer };
  }

  recordSupplierTransaction(
    supplierId: string,
    entryType: 'purchase' | 'payment',
    amountPaise: number,
    note: string
  ): Supplier {
    const supplier = this.suppliers.find((s) => s.id === supplierId);
    if (!supplier) throw new Error('Supplier not found');

    const delta = entryType === 'purchase' ? amountPaise : -amountPaise;
    supplier.balance_due_paise += delta;
    this.ledgerEntries.push({
      id: `led-${crypto.randomUUID().slice(0, 8)}`,
      shop_id: this.shop.id,
      entity_type: 'supplier',
      entity_id: supplier.id,
      entry_type: entryType,
      amount_paise: delta,
      running_balance_paise: supplier.balance_due_paise,
      reference_id: null,
      note,
      created_at: new Date().toISOString(),
    });
    return { ...supplier };
  }

  getReservations(): Reservation[] {
    const now = Date.now();
    // Expire reservations on access (no cron needed)
    for (const res of this.reservations) {
      if (res.status === 'held' && new Date(res.expires_at).getTime() < now) {
        res.status = 'expired';
        // Return held stock
        const product = this.products.find((p) => p.id === res.product_id);
        if (product) product.stock_qty += res.qty;
      }
    }
    return this.reservations.map((r) => ({ ...r }));
  }

  createReservation(input: {
    customer_id: string | null;
    customer_name?: string;
    product_id: string;
    qty: number;
    pickup_time: string;
  }): Reservation {
    const product = this.products.find((p) => p.id === input.product_id);
    if (!product) throw new Error('Product not found');
    if (product.stock_qty < input.qty) {
      throw new Error(`Insufficient stock for ${product.name}`);
    }

    product.stock_qty -= input.qty;
    const pickupMs = new Date(input.pickup_time).getTime();
    const expiresAt = new Date((Number.isNaN(pickupMs) ? Date.now() : pickupMs) + 3600 * 1000).toISOString();

    const reservation: Reservation = {
      id: `res-${crypto.randomUUID().slice(0, 8)}`,
      shop_id: this.shop.id,
      customer_id: input.customer_id,
      customer_name: input.customer_name,
      product_id: input.product_id,
      product_name: product.name,
      qty: input.qty,
      pickup_time: input.pickup_time,
      status: 'held',
      expires_at: expiresAt,
      created_at: new Date().toISOString(),
    };
    this.reservations.unshift(reservation);
    return { ...reservation };
  }

  completeReservation(reservationId: string): Sale {
    const res = this.reservations.find((r) => r.id === reservationId);
    if (!res) throw new Error('Reservation not found');
    if (res.status !== 'held') throw new Error('Reservation is not active');

    const product = this.products.find((p) => p.id === res.product_id);
    if (!product) throw new Error('Product not found');

    res.status = 'completed';
    const total = product.selling_price_paise * res.qty;
    const saleId = `sale-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    const sale: Sale = {
      id: saleId,
      shop_id: this.shop.id,
      customer_id: res.customer_id,
      customer_name: res.customer_name,
      total_paise: total,
      cash_paise: total,
      upi_paise: 0,
      credit_paise: 0,
      discount_paise: 0,
      status: 'confirmed',
      idempotency_key: crypto.randomUUID(),
      reversal_of: null,
      created_by: 'demo-owner',
      confirmed_at: now,
      created_at: now,
      items: [
        {
          id: `si-${crypto.randomUUID().slice(0, 8)}`,
          sale_id: saleId,
          product_id: product.id,
          product_name: product.name,
          qty: res.qty,
          unit_price_paise: product.selling_price_paise,
          cost_price_paise: product.cost_price_paise ?? 0,
        },
      ],
    };
    this.sales.unshift(sale);
    return { ...sale };
  }

  cancelReservation(reservationId: string): void {
    const res = this.reservations.find((r) => r.id === reservationId);
    if (!res || res.status !== 'held') return;
    res.status = 'cancelled';
    const product = this.products.find((p) => p.id === res.product_id);
    if (product) product.stock_qty += res.qty;
  }

  recordMissedDemand(productNameRaw: string): MissedDemand {
    const entry: MissedDemand = {
      id: `md-${crypto.randomUUID().slice(0, 8)}`,
      shop_id: this.shop.id,
      product_name_raw: productNameRaw,
      created_at: new Date().toISOString(),
    };
    this.missedDemand.unshift(entry);
    return { ...entry };
  }

  getMissedDemand(): MissedDemand[] {
    return this.missedDemand.map((m) => ({ ...m }));
  }

  reverseSale(saleId: string): Sale {
    const original = this.sales.find((s) => s.id === saleId);
    if (!original) throw new Error('Sale not found');
    if (original.status === 'reversed') return { ...original };

    original.status = 'reversed';

    // Restore stock
    for (const item of original.items ?? []) {
      const product = this.products.find((p) => p.id === item.product_id);
      if (product) product.stock_qty += item.qty;
    }

    // Append negative reversal ledger entry if credit was used
    if (original.customer_id && original.credit_paise > 0) {
      const customer = this.customers.find((c) => c.id === original.customer_id);
      if (customer) {
        customer.balance_due_paise -= original.credit_paise;
        this.ledgerEntries.push({
          id: `led-${crypto.randomUUID().slice(0, 8)}`,
          shop_id: this.shop.id,
          entity_type: 'customer',
          entity_id: customer.id,
          entry_type: 'reversal',
          amount_paise: -original.credit_paise,
          running_balance_paise: customer.balance_due_paise,
          reference_id: original.id,
          note: 'Sale reversed',
          created_at: new Date().toISOString(),
        });
      }
    }

    const now = new Date().toISOString();
    const reversalSale: Sale = {
      id: `sale-${crypto.randomUUID().slice(0, 8)}`,
      shop_id: this.shop.id,
      customer_id: original.customer_id,
      customer_name: original.customer_name,
      total_paise: 0,
      cash_paise: 0,
      upi_paise: 0,
      credit_paise: 0,
      discount_paise: 0,
      status: 'reversed',
      idempotency_key: crypto.randomUUID(),
      reversal_of: original.id,
      created_by: 'demo-owner',
      confirmed_at: now,
      created_at: now,
    };
    this.sales.unshift(reversalSale);
    return { ...reversalSale };
  }

  getDailySummary(): DailySummary {
    const todayStr = new Date().toDateString();
    const todaysSales = this.sales.filter(
      (s) => s.status === 'confirmed' && new Date(s.created_at).toDateString() === todayStr
    );

    return todaysSales.reduce<DailySummary>(
      (acc, s) => ({
        total_sales_paise: acc.total_sales_paise + s.total_paise,
        cash_paise: acc.cash_paise + s.cash_paise,
        upi_paise: acc.upi_paise + s.upi_paise,
        credit_paise: acc.credit_paise + s.credit_paise,
        sale_count: acc.sale_count + 1,
      }),
      { total_sales_paise: 0, cash_paise: 0, upi_paise: 0, credit_paise: 0, sale_count: 0 }
    );
  }

  getReorderSuggestions(): Array<{ product: Product; suggestedQty: number }> {
    return this.products
      .filter((p) => p.stock_qty <= p.reorder_level)
      .map((p) => ({
        product: { ...p },
        suggestedQty: Math.max(p.reorder_level * 2 - p.stock_qty, 10),
      }));
  }
}

export const demoStore = new DemoStore();
