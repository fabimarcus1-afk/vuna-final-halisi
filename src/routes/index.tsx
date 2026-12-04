import { createFileRoute } from '@tanstack/react-router';
import { pageHead } from '@/lib/vuna';
import { VunaWelcome } from '@/components/vuna-welcome';

export const Route = createFileRoute('/')({
  head: () => pageHead('Accueil', 'Vuna Halisi, le compagnon des agriculteurs et éleveurs du Sud-Kivu.'),
  component: VunaWelcome,
});
