export interface PriceablePack {
  id: string;
  name: string;
  price: number; // minor units (integer cents)
  checkoutUrl: string;
}

export interface BundleConfig {
  price: number; // minor units (integer cents)
  url: string;
}

export interface LedgerSummary {
  selectedCount: number;
  selectedTotal: number;
  effectiveTotal: number;
  bundleApplies: boolean;
  bundleSavings: number;
  isDefaultAllPacks: boolean;
  checkoutMode: 'bundle' | 'single' | 'receipt';
  checkoutUrl: string;
}

export function formatMoney(minorUnits: number, currency = 'USD'): string {
  const safe = Math.round(minorUnits);
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const whole = Math.floor(abs / 100);
  const cents = abs % 100;
  const symbol = currency === 'USD' ? '$' : `${currency} `;
  if (cents === 0) {
    return `${sign}${symbol}${whole}`;
  }
  return `${sign}${symbol}${whole}.${String(cents).padStart(2, '0')}`;
}

export function computeLedgerSummary(
  packs: PriceablePack[],
  selectedIds: string[],
  bundle: BundleConfig | null
): LedgerSummary {
  const selectedSet = new Set(selectedIds);
  const selectedPacks = packs.filter((p) => selectedSet.has(p.id));
  const selectedTotal = selectedPacks.reduce((sum, p) => sum + p.price, 0);

  if (selectedPacks.length === 0) {
    if (bundle) {
      return {
        selectedCount: 0,
        selectedTotal: 0,
        effectiveTotal: bundle.price,
        bundleApplies: true,
        bundleSavings: Math.max(
          0,
          packs.reduce((sum, p) => sum + p.price, 0) - bundle.price
        ),
        isDefaultAllPacks: true,
        checkoutMode: 'bundle',
        checkoutUrl: bundle.url,
      };
    }
    const allTotal = packs.reduce((sum, p) => sum + p.price, 0);
    return {
      selectedCount: 0,
      selectedTotal: 0,
      effectiveTotal: allTotal,
      bundleApplies: false,
      bundleSavings: 0,
      isDefaultAllPacks: true,
      checkoutMode: packs.length === 1 ? 'single' : 'receipt',
      checkoutUrl: packs[0]?.checkoutUrl ?? '',
    };
  }

  if (selectedPacks.length === 1) {
    const only = selectedPacks[0];
    return {
      selectedCount: 1,
      selectedTotal: only.price,
      effectiveTotal: only.price,
      bundleApplies: false,
      bundleSavings: 0,
      isDefaultAllPacks: false,
      checkoutMode: 'single',
      checkoutUrl: only.checkoutUrl,
    };
  }

  // Multiple selected packs
  if (bundle && selectedTotal >= bundle.price) {
    return {
      selectedCount: selectedPacks.length,
      selectedTotal,
      effectiveTotal: bundle.price,
      bundleApplies: true,
      bundleSavings: selectedTotal - bundle.price,
      isDefaultAllPacks: false,
      checkoutMode: 'bundle',
      checkoutUrl: bundle.url,
    };
  }

  return {
    selectedCount: selectedPacks.length,
    selectedTotal,
    effectiveTotal: selectedTotal,
    bundleApplies: false,
    bundleSavings: 0,
    isDefaultAllPacks: false,
    checkoutMode: 'receipt',
    checkoutUrl: '',
  };
}
