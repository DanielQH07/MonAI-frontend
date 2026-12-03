export interface Bank {
  bin: string;
  code: string;
  name: string;
}

export let banks: readonly Bank[] = [];
let loading: Promise<void> | undefined;

function isBank(value: unknown): value is Bank {
  if (typeof value !== 'object' || value === null) return false;
  const bank = value as Partial<Bank>;
  return typeof bank.bin === 'string' && /^\d{6}$/.test(bank.bin) &&
    typeof bank.code === 'string' && bank.code.trim().length > 0 &&
    typeof bank.name === 'string' && bank.name.trim().length > 0;
}

export function loadBanks(): Promise<void> {
  if (banks.length) return Promise.resolve();
  loading ??= (async () => {
    const response = await fetch('/api/banks', { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw Error('Bank catalog unavailable');
    const { banks: list } = await response.json();
    if (!Array.isArray(list) || !list.length || !list.every(isBank)) throw Error('Invalid bank catalog');
    banks = list;
  })().finally(() => { loading = undefined; });
  return loading;
}
