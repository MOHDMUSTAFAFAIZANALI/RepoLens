export const sample = {
  name:'orbit / storefront',
  scope:'Sample project',
  files:{
    'src/App.tsx':`import { Catalog } from './views/Catalog';
import { Cart } from './views/Cart';
import { Checkout } from './views/Checkout';
import { useState } from 'react';

export function App() {
  const [items, setItems] = useState<number[]>([]);
  return (
    <main>
      <Catalog add={p => setItems([...items, p])} />
      <Cart items={items} />
      {items.length > 0 && <Checkout items={items} />}
    </main>
  );
}`,
    'src/views/Catalog.tsx':`import { products } from '../data/products';
import { money } from '../lib/money';

export function Catalog({ add }) {
  return products.map(p => (
    <button key={p.name} onClick={() => add(p.price)}>
      {p.name} · {money(p.price)}
    </button>
  ));
}`,
    'src/views/Cart.tsx':`import { total } from '../lib/total';
import { money } from '../lib/money';

export function Cart({ items }) {
  if (!items.length) return <p>Your cart is empty.</p>;
  return <strong>{money(total(items))}</strong>;
}`,
    'src/views/Checkout.tsx':`import { total } from '../lib/total';
import { submit } from '../data/orders';

export function Checkout({ items }) {
  const pay = () => submit(items, total(items));
  return <button onClick={pay}>Place order</button>;
}`,
    'src/data/products.ts':`export const products = [
  { name: 'Orbit mug', price: 12 },
  { name: 'Field notes', price: 8 }
];`,
    'src/lib/money.ts':`const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD'
});

export function money(value: number) {
  return usd.format(value);
}`,
    'src/lib/total.ts':`export function total(items: number[]) {
  return items.reduce((sum, cost) => sum + cost, 0);
}`,
    'src/data/orders.ts':`export async function submit(items: number[], amount: number) {
  if (!items.length) throw Error('Empty order');
  return { items, amount, state: 'draft' };
}`,
    'package.json':`{
  "name": "storefront",
  "scripts": { "dev": "vite", "build": "vite build" },
  "dependencies": { "react": "^19.0.0" }
}`,
    'README.md':'# Storefront\n\nA small example for exploring a shopping cart and order flow.'
  }
};
