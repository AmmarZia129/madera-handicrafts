import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center">
      <h1 className="text-5xl">This piece isn&apos;t here</h1>
      <p className="mt-3 text-walnut-muted">The page or product you are looking for may have sold (one-of-a-kind pieces do that) or moved.</p>
      <Link href="/shop" className="btn-primary mt-6">Browse the shop</Link>
    </div>
  );
}
