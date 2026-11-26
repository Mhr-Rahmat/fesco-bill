import type { Metadata } from 'next';
import Link from 'next/link';
import { Brand } from '@/components/brand';
export const metadata: Metadata = { title: 'Website administration', robots: { index: false, follow: false } };
export default function AdminLayout({ children }: {children: React.ReactNode}) { return <><header className="admin-header"><div className="container"><Brand locale="en"/><Link href="/en" className="text-link">View website</Link></div></header>{children}</>; }
