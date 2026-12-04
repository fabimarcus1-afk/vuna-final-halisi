export const navItems = [
  { to: '/', label: 'Accueil', mobileLabel: 'Accueil', icon: 'home' },
  { to: '/auth', label: 'Identité & KYC', mobileLabel: 'Identité', icon: 'shield' },
  { to: '/exploitation', label: 'Tableau de bord', mobileLabel: 'Exploitation', icon: 'sprout' },
  { to: '/conseils', label: 'Assistant', mobileLabel: 'Assistant', icon: 'message' },
  { to: '/financement', label: 'Microcrédit', mobileLabel: 'Crédit', icon: 'wallet' },
] as const;
export function affordability(income:number, expenses:number, amount:number, months:number) {
  const available = Math.max(0, income - expenses);
  const installment = months > 0 ? amount / months : 0;
  return { available, installment, covered: available >= installment && available > 0 };
}
export function pageHead(title:string, description:string) {
  return {meta:[{title:`${title} · VUNA Halisi`},{name:'description',content:description},{property:'og:title',content:`${title} · VUNA Halisi`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]};
}