import { Suspense, useState } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { BellRing, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAccount } from '@/components/vuna-shell';
import { supabase } from '@/integrations/supabase/client';
import { dueReminders, localDateKey } from '@/lib/reminders';

export function WelcomeReminders() {
  const { user } = useAccount();
  if (!user) return null;
  return <Suspense fallback={null}><AccountReminders key={user.id} userId={user.id} /></Suspense>;
}

function AccountReminders({ userId }: { userId: string }) {
  const [hidden, setHidden] = useState<string[]>([]);
  const { data } = useSuspenseQuery({
    queryKey: ['welcome-reminders', userId],
    queryFn: async () => {
      const { data, error } = await supabase.from('farm_records').select('id,name,notes,due_date,completed')
        .eq('user_id', userId).eq('kind', 'rappel').eq('completed', false).not('due_date', 'is', null)
        .lte('due_date', localDateKey(new Date())).order('due_date');
      // Do not interrupt welcome access when reminder retrieval fails.
      return error ? [] : data ?? [];
    },
    refetchInterval: 60000,
    staleTime: 0,
  });
  const reminders = dueReminders(data, localDateKey(new Date())).filter(row => !hidden.includes(row.id));
  const reminder = reminders[0];
  if (!reminder) return null;
  return <aside className="welcome-reminders" aria-label="Rappels de mon exploitation" aria-live="polite">
    <BellRing className="mt-0.5 shrink-0 text-entry-symbol" size={17} aria-hidden="true" />
    <div className="min-w-0 flex-1">
      <Button variant="link" className="welcome-reminder-link" asChild><Link to="/exploitation">{reminder.name}</Link></Button>
      <p className="mt-1 text-xs opacity-70">{reminder.due_date === localDateKey(new Date()) ? 'Aujourd’hui' : 'À ne pas oublier'}{reminders.length > 1 ? ` · ${reminders.length} rappels` : ''}</p>
    </div>
    <Button variant="ghost" size="icon" className="-mr-1.5 -mt-1 min-h-[44px] min-w-[44px] shrink-0 rounded-xl text-entry-foreground hover:bg-entry-button hover:text-entry-foreground" aria-label={`Masquer le rappel ${reminder.name}`} title="Masquer pour cette visite" onClick={() => setHidden(ids => [...ids, reminder.id])}><X size={15} /></Button>
  </aside>;
}