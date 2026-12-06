import { describe, expect, it } from 'vitest';
import type { HealthEvent } from '@/types';
import { givenAfterExpiry, medicineLog, milkSafeFrom } from '@/lib/medicines';

let n = 0;
const treat = (cowTag: string, date: string, over: Partial<HealthEvent> = {}): HealthEvent => ({
  id: `h${++n}`, farmId: 'f', cowId: cowTag, cowTag, date, type: 'treatment', createdAt: `${date}T08:00:00Z`, ...over,
});

describe('when the milk is safe to sell', () => {
  it('is the day after the withdrawal ends, and nothing without a withdrawal', () => {
    expect(milkSafeFrom({ withdrawalEndDate: '2026-10-26' })).toBe('2026-10-27');
    expect(milkSafeFrom({ withdrawalEndDate: '2026-12-31' })).toBe('2027-01-01');
    expect(milkSafeFrom({})).toBeNull();
  });
});

describe('expired medicine', () => {
  it('is flagged only when given after its expiry date', () => {
    expect(givenAfterExpiry({ date: '2026-11-02', expiryDate: '2026-11-01' })).toBe(true);
    expect(givenAfterExpiry({ date: '2026-11-01', expiryDate: '2026-11-01' })).toBe(false);
    expect(givenAfterExpiry({ date: '2026-11-02' })).toBe(false);
  });
});

describe('the medicine batch log', () => {
  it('groups by medicine and batch, ignoring case and spaces, newest first', () => {
    const log = medicineLog([
      treat('GH-01', '2026-10-01', { medicineName: 'PenStrep', batchNumber: 'ab12', boughtFrom: 'Rongai Agrovet', expiryDate: '2026-10-15' }),
      treat('GH-02', '2026-10-20', { medicineName: ' penstrep ', batchNumber: 'AB12 ' }),
      treat('GH-01', '2026-11-05', { medicineName: 'PenStrep', batchNumber: 'CD34' }),
      treat('GH-03', '2026-09-01', { medicineName: 'Albendazole' }),
      treat('GH-04', '2026-09-02', { diagnosis: 'Limping' }), // no medicine: left out
    ]);
    expect(log.map((g) => `${g.medicine}/${g.batch}`)).toEqual(['PenStrep/CD34', 'PenStrep/AB12', 'Albendazole/null']);
    expect(log[1]).toMatchObject({ uses: 2, cows: ['GH-01', 'GH-02'], boughtFrom: 'Rongai Agrovet', firstUsed: '2026-10-01', lastUsed: '2026-10-20', usedAfterExpiry: true });
    expect(log[2]).toMatchObject({ batch: null, usedAfterExpiry: false });
  });
});
