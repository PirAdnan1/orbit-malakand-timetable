import { redirect } from 'next/navigation';
import { getSession, ROLE_PAGES } from '@/lib/auth';
export default async function Home() {
  const me = await getSession();
  const p = me ? ROLE_PAGES[me.role] : [];
  redirect('/' + (p === '*' ? 'dashboard' : (p as string[])[0] || 'login'));
}
