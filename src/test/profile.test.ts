import { describe, expect, it } from 'vitest';
import { profileSchema } from '@/lib/profile';
const profile = { full_name: 'Test Producteur', phone: '+243000000000', village: 'Test', activity: 'culture', consent: true };
describe('Farmer profiles', () => {
  it.each(['culture', 'elevage', 'mixte'])('accepts the documented activity %s', activity => {
    expect(profileSchema.parse({ ...profile, activity }).activity).toBe(activity);
  });
  it('requires consent before saving personal information', () => {
    expect(profileSchema.safeParse({ ...profile, consent: false }).success).toBe(false);
  });
  it('rejects browser-supplied identity ownership', () => {
    expect(profileSchema.safeParse({ ...profile, id: 'another-user' }).success).toBe(false);
  });
  it('rejects phone numbers containing invalid or script-like characters', () => {
    expect(profileSchema.safeParse({ ...profile, phone: '<script>123</script>' }).success).toBe(false);
  });
});