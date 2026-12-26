'use client';
// Re-exports used by checkout so its imports stay in one place.
export { demoOrders, localSettings, storedUtm, useCart } from './local-store';
export { getBrowserSupabase as getBrowserSupabaseSafe } from './supabase';
