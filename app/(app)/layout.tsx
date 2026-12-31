import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { StoreProvider } from '@/components/store';
import { Shell } from '@/components/shell';

export const dynamic = 'force-dynamic';
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await getSession();
  if (!me) redirect('/login');
  return <StoreProvider me={me}><Shell>{children}</Shell></StoreProvider>;
}
