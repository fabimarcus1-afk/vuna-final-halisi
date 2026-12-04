import { z } from 'zod';

export const profileSchema = z.object({
  full_name: z.string().trim().min(2, 'Indiquez votre nom complet.').max(120),
  phone: z
    .string()
    .trim()
    .min(6, 'Indiquez votre numéro de téléphone.')
    .max(30)
    .regex(/^[+\d ().-]{6,30}$/, 'Numéro de téléphone invalide.'),
  village: z.string().trim().max(120),
  activity: z.enum(['culture', 'elevage', 'mixte']),
  consent: z.literal(true, { errorMap: () => ({ message: 'Votre accord est nécessaire pour enregistrer le profil.' }) }),
}).strict();