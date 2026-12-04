import { describe, expect, it } from 'vitest';
import {
  COUNTRIES,
  applyCountryDialCode,
  detectCountryByPhone,
  formatLocalityString,
  parseLocalityString,
} from '@/lib/locations';
import { profileSchema } from '@/lib/profile';

describe('Cascading locality selector', () => {
  it('detects supported countries from international dial codes and leaves other numbers for manual entry', () => {
    expect(detectCountryByPhone('+243999111222')?.code).toBe('CD');
    expect(detectCountryByPhone('00250788111222')?.code).toBe('RW');
    expect(detectCountryByPhone('+257 79 00 00 00')?.code).toBe('BI');
    expect(detectCountryByPhone('+242 06 111 22 33')?.code).toBe('CG');
    expect(detectCountryByPhone('+33 6 12 34 56 78')).toBeUndefined();
    expect(detectCountryByPhone('0999123456')).toBeUndefined();
  });

  it('updates or applies the selected country dial code to the phone input', () => {
    expect(applyCountryDialCode('', '+243')).toBe('+243 ');
    expect(applyCountryDialCode('+250 788 123', '+243')).toBe('+243 788 123');
    expect(applyCountryDialCode('999123456', '+243')).toBe('+243 999123456');
  });

  it('provides Sud-Kivu groupements and villages under RD Congo', () => {
    const drc = COUNTRIES.find((c) => c.code === 'CD');
    const sudKivu = drc?.provinces.find((p) => p.id === 'sud-kivu');
    expect(sudKivu?.groupements.length).toBeGreaterThan(5);
    expect(sudKivu?.groupements[0]?.villages.length).toBeGreaterThan(0);
  });

  it('formats locality within the 120-character profile limit and parses it back', () => {
    const result = formatLocalityString({
      village: 'Miti',
      groupement: 'Kabare · Miti / Mudaka',
      province: 'Sud-Kivu',
      countryName: 'RD Congo',
    });
    expect(result).toContain('Miti');
    expect(result).toContain('Sud-Kivu');
    expect(result.length).toBeLessThanOrEqual(120);

    const parsed = parseLocalityString(result, 'CD');
    expect(parsed).toEqual({
      countryCode: 'CD',
      provinceId: 'sud-kivu',
      groupementId: 'kabare-miti',
      village: 'Miti',
    });
  });

  it('allows manual registration with any phone format or manual locality', () => {
    const parsed = profileSchema.safeParse({
      full_name: 'Amina Diallo',
      phone: '+221 77 123 45 67',
      village: 'Rufisque · Dakar, Sénégal',
      activity: 'mixte',
      consent: true,
    });
    expect(parsed.success).toBe(true);
  });
});
