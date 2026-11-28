'use client';
import { Protected } from '@/components/Chrome';
import Builder from '@/components/Builder';
export default function Page() { return <Protected roles={['CREATOR', 'ADMIN']}><Builder /></Protected>; }
