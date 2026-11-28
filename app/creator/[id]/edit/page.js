'use client';
import { useParams } from 'next/navigation';
import { Protected } from '@/components/Chrome';
import Builder from '@/components/Builder';
function Edit() { const { id } = useParams(); return <Builder simId={id} />; }
export default function Page() { return <Protected roles={['CREATOR', 'ADMIN']}><Edit /></Protected>; }
