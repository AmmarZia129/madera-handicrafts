import { FlaskConical } from 'lucide-react';

// Shown whenever Supabase env vars are absent: sample products, demo admin,
// orders stored only in this browser. Nothing here is a real sale.
export default function DemoBanner({ admin = false }: { admin?: boolean }) {
  return (
    <div className="bg-cream px-4 py-2 text-center text-xs font-medium text-walnut-soft">
      <FlaskConical size={13} className="mr-1 inline" />
      {admin
        ? 'Demo admin — Supabase is not configured. Changes and orders are stored only in this browser. Connect Supabase (see README) for the real protected admin.'
        : 'Demo / sample mode — products shown are labelled samples and orders are stored only in this browser. Connect Supabase to go live (see README).'}
    </div>
  );
}
