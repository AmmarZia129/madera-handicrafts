'use client';
import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import ProductCard from './ProductCard';
import { formatPKR } from '@/lib/pricing';
import type { Category, Product } from '@/lib/types';

export default function ShopClient({ products, categories, initialCategory }: { products: Product[]; categories: Category[]; initialCategory: string }) {
  const maxPrice = Math.max(1000, ...products.map((p) => p.price));
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(initialCategory || 'all');
  const [availability, setAvailability] = useState('all');
  const [priceCap, setPriceCap] = useState(maxPrice);
  const [sort, setSort] = useState('featured');

  const visible = useMemo(() => {
    let list = products.filter((p) =>
      (category === 'all' || p.categorySlug === category) &&
      (availability === 'all' || p.availability === availability) &&
      p.price <= priceCap &&
      (`${p.name} ${p.description} ${p.woodType} ${p.categoryName}`.toLowerCase().includes(query.toLowerCase())),
    );
    if (sort === 'price-low') list = [...list].sort((a, b) => a.price - b.price);
    if (sort === 'price-high') list = [...list].sort((a, b) => b.price - a.price);
    if (sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'featured') list = [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
    return list;
  }, [products, query, category, availability, priceCap, sort]);

  return (
    <div>
      <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search size={16} className="absolute left-3 top-3.5 text-walnut-muted" />
          <input aria-label="Search products" placeholder="Search boards, clocks, sheesham…" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
        </div>
        <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="all">All categories</option>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        <select aria-label="Availability" value={availability} onChange={(e) => setAvailability(e.target.value)}>
          <option value="all">All availability</option>
          <option value="in_stock">In stock</option>
          <option value="one_of_a_kind">One of a kind</option>
          <option value="made_to_order">Made to order</option>
        </select>
        <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="featured">Sort: Featured</option>
          <option value="price-low">Price: Low to high</option>
          <option value="price-high">Price: High to low</option>
          <option value="name">Name A–Z</option>
        </select>
        <div className="sm:col-span-2 lg:col-span-5">
          <label htmlFor="price">Max price: {formatPKR(priceCap)}</label>
          <input id="price" type="range" min={500} max={maxPrice} step={250} value={priceCap} onChange={(e) => setPriceCap(Number(e.target.value))} className="accent-[#B68A59]" />
        </div>
      </div>
      <p className="mt-4 text-sm text-walnut-muted">{visible.length} piece{visible.length === 1 ? '' : 's'} found</p>
      {visible.length === 0
        ? <p className="card mt-4 p-8 text-center text-walnut-muted">No pieces match those filters yet — try widening the price or clearing the search.</p>
        : <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{visible.map((p) => <ProductCard key={p.id} product={p} />)}</div>}
    </div>
  );
}
