export interface FieldHelpEntry {
  title: string;
  short: string;
  description: string;
  example?: string;
}

export const FIELD_HELP: Record<string, FieldHelpEntry> = {
  productName: {
    title: 'Product Name',
    short: 'Customer-facing name shown in POS, catalogues & receipts.',
    description: 'The primary display name customers and staff see across mobile POS, quotations, catalogues, and printed receipts.',
    example: 'e.g. Premium Basmati Rice 50kg',
  },
  sku: {
    title: 'SKU (Stock Keeping Unit)',
    short: 'Unique internal inventory code for this product.',
    description: 'A unique identifier used to track stock levels, variants, warehouse movements, and sales reports without ambiguity.',
    example: 'e.g. RICE-BAS-50KG',
  },
  barcode: {
    title: 'Barcode',
    short: 'Scannable EAN/UPC code for mobile POS.',
    description: 'Scanned with the Storler mobile camera during POS checkout and warehouse stock release.',
    example: 'e.g. 6151100045123',
  },
  costPrice: {
    title: 'Cost Price',
    short: 'Purchase/landed cost per base unit (protected by RBAC).',
    description: 'Used to compute profit margins and enforce below-cost selling protection. Hidden from roles without pricing:view_cost permission.',
    example: 'e.g. 42,000',
  },
  sellingPrice: {
    title: 'Standard Selling Price',
    short: 'Default selling price per base unit.',
    description: 'Applied whenever no higher-priority price list, customer agreement, quantity tier, or promotion overrides it.',
    example: 'e.g. 50,000',
  },
  minSellingPrice: {
    title: 'Minimum Selling Price',
    short: 'Floor price below which manager approval is required.',
    description: 'Protects target margins during bargaining. Any negotiated price below this floor triggers an override approval request.',
    example: 'e.g. 46,500',
  },
  maxDiscountPercent: {
    title: 'Maximum Discount (%)',
    short: 'Upper cap on manual discount percentage.',
    description: 'Limits the maximum percentage discount permitted on this product before manager approval is required.',
    example: 'e.g. 15 (15% max)',
  },
  defaultPricingMethod: {
    title: 'Default Pricing Method',
    short: 'Business-wide default pricing model.',
    description: 'Defines how products are priced across your business or store unless overridden at the product level.',
    example: 'e.g. Hybrid (all enabled methods) or Fixed (retail only).',
  },
  pricingMode: {
    title: 'Product Pricing Mode',
    short: 'Per-product pricing behaviour or inherit business default.',
    description: 'Choose Inherit to follow business Pricing Settings, or lock this product to Fixed, Negotiable, Multi-List, Tiered, or Hybrid pricing.',
    example: 'Use Fixed for regulated items; Hybrid for wholesale/tiered items.',
  },
  negotiationMode: {
    title: 'Negotiation Mode',
    short: 'Controls whether staff can bargain prices at POS.',
    description: 'Disabled locks prices; Controlled allows discounts within role limits; Flexible with Approval enables bargaining with manager override tokens.',
    example: 'Select Controlled for most retail & wholesale teams.',
  },
  allowPriceIncrease: {
    title: 'Allow Price Increase',
    short: 'Permit selling above the resolved system price.',
    description: 'When disabled, increasing a product’s price above the resolved price triggers a policy violation requiring approval.',
  },
  enforceMinSellingPrice: {
    title: 'Enforce Minimum Selling Price',
    short: 'Require approval when price drops below product floor.',
    description: 'Ensures cashiers cannot sell below the configured minimum selling price without manager authorization.',
  },
  blockBelowCost: {
    title: 'Block Sales Below Cost',
    short: 'Prevent accidental loss-making sales.',
    description: 'Rejects or requires manager approval whenever the final unit price is lower than the product’s cost price.',
  },
  discountStacking: {
    title: 'Discount Stacking Policy',
    short: 'How multiple eligible discounts combine.',
    description: 'Determines whether the highest-priority rule wins (Priority First), the customer gets the lowest price (Best Price), or stackable rules combine (Stack All).',
  },
  maxCombinedDiscount: {
    title: 'Max Combined Discount (%)',
    short: 'Hard ceiling across stacked discounts.',
    description: 'Prevents stacked promotions and tiers from reducing a product’s price beyond this total percentage cap.',
    example: 'e.g. 50 (never exceed 50% combined off)',
  },
  taxInclusive: {
    title: 'Tax-Inclusive Pricing',
    short: 'Whether prices already include tax.',
    description: 'When enabled, tax is extracted from the selling price on receipts instead of being added on top at checkout.',
  },
  roundingMode: {
    title: 'Monetary Rounding Mode',
    short: 'Decimal rounding rule for totals & tax.',
    description: 'Ensures consistent decimal-safe monetary rounding across mobile POS, quotations, and receipts.',
  },
  priceList: {
    title: 'Price List',
    short: 'Named price tier (Retail, Wholesale, Distributor, VIP).',
    description: 'Allows maintaining distinct selling prices per customer segment or sales channel without duplicating products.',
    example: 'e.g. Wholesale Tier A',
  },
  quantityTier: {
    title: 'Quantity Tier',
    short: 'Volume-based unit price brackets.',
    description: 'Automatically lowers the unit price as purchase quantity crosses configured minimum and maximum thresholds.',
    example: 'e.g. 10–49 units at 4,500; 50+ units at 4,200',
  },
  unitConversion: {
    title: 'Alternative Selling Unit',
    short: 'Sell by Pack, Box, Carton, or Pallet with automatic stock conversion.',
    description: 'Conversion factor specifies how many base units are atomically deducted from inventory for each alternative unit sold.',
    example: 'e.g. Carton (factor 24) deducts 24 bottles.',
  },
  customerGroup: {
    title: 'Customer Group',
    short: 'Segment customers for automatic price lists & discounts.',
    description: 'Assigns a default price list and group discount automatically whenever a member customer is selected in POS or Quotations.',
  },
  taxRate: {
    title: 'Tax Rate (%)',
    short: 'Percentage tax applied at checkout.',
    description: 'Captured permanently in the transaction pricing snapshot so future tax changes never alter historical receipts.',
    example: 'e.g. 7.5 for 7.5% VAT',
  },
  stockQuantity: {
    title: 'Stock Quantity',
    short: 'On-hand base units in the selected store.',
    description: 'Inventory is always stored in base units and adjusted atomically upon sales, releases, and stock movements.',
  },
  reorderLevel: {
    title: 'Reorder Point',
    short: 'Low-stock alert threshold.',
    description: 'Triggers low-stock notifications to managers and warehouse staff when available stock reaches this level.',
  },
  expiryDate: {
    title: 'Effective / Expiry Date',
    short: 'Controls when a promotion, contract, or quotation expires.',
    description: 'Expired promotions and customer agreements are automatically ignored by the central pricing engine.',
  },
};

export const OPTION_HELP: Record<string, Record<string, string>> = {
  negotiationMode: {
    DISABLED: 'Prices are strictly locked; staff cannot override at POS.',
    CONTROLLED: 'Staff can discount within role limits; deeper discounts require manager approval.',
    FLEXIBLE_WITH_APPROVAL: 'Open bargaining with mandatory manager approval whenever limits or floors are exceeded.',
  },
  stackingMode: {
    PRIORITY_FIRST: 'Applies the single highest-priority eligible rule.',
    BEST_PRICE: 'Automatically selects whichever eligible rule gives the lowest price.',
    STACK_ALL: 'Combines all eligible stackable rules up to the max combined discount cap.',
    EXCLUSIVE: 'Strictly applies one discount source with zero stacking.',
  },
  roundingMode: {
    HALF_UP: 'Standard commercial rounding (0.5 rounds up).',
    HALF_EVEN: 'Banker’s rounding to reduce cumulative bias.',
    UP: 'Always round up to the next decimal step.',
    DOWN: 'Always round down (truncate).',
  },
  pricingMode: {
    INHERIT: 'Inherits the business or store default pricing configuration.',
    FIXED: 'Always sells at the fixed standard price (no lists, tiers, or promos).',
    NEGOTIABLE: 'Allows bargaining within configured role limits and price floor.',
    MULTI_LIST: 'Resolves prices from Retail, Wholesale, or custom price lists.',
    TIERED: 'Applies volume-based quantity tiers automatically.',
    HYBRID: 'Combines price lists, tiers, customer agreements, and promotions.',
  },
};
