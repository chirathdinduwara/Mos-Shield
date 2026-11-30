// DEMO ONLY. A hard-coded list cannot prove a bottle is genuine, because a QR code can be copied.
// Real verification needs a server that checks one-time codes issued by the company.
const BATCHES = {
  'MOS-DEMO-0001': {
    product: 'Mos Shield Herbal Essential Oil, 20 ml',
    batch: 'DEMO-01',
    status: 'Demo code. Not a real verification.',
  },
};

export function lookupBatch(code) {
  return BATCHES[code] ?? null;
}
