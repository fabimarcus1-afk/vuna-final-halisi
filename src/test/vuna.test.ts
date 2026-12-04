import { describe,it,expect } from 'vitest';
import { affordability } from '../lib/vuna';
describe('Financing preparation',()=>{
  it('calculates disposable income after expenses',()=>expect(affordability(200,120,300,6).available).toBe(80));
  it('calculates principal-only monthly repayments',()=>expect(affordability(200,120,300,6).installment).toBe(50));
  it('does not treat a deficit as available income',()=>expect(affordability(100,120,300,6).covered).toBe(false));
});