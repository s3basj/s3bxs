import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Página no encontrada | Sebastián Jaramillo',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main className="paper flex min-h-svh flex-col items-center justify-center px-6 text-center text-[#343537]">
      <div className="reveal flex flex-col items-center">
        <p className="font-pixel mb-4 text-xs text-[#00708a] md:text-sm">Error 404</p>
        <h1 className="text-[clamp(2.6rem,9vw,6.5rem)] leading-[0.9] font-black tracking-tighter italic">
          PÁGINA NO{' '}
          <br />
          ENCONTRADA
        </h1>
        <p className="mt-6 max-w-md text-base text-[#343537]/75 md:text-lg">
          La página que buscas no existe o cambió de lugar.
        </p>
        <Link
          href="/"
          className="font-pixel group mt-10 inline-flex items-center gap-2 rounded-full bg-[#343537] px-6 py-3 text-sm text-[#f2f2f3] shadow-md transition duration-300 hover:-translate-y-1 hover:bg-[#00d4ff] hover:text-[#343537] hover:shadow-[0_8px_20px_-6px_rgba(0,212,255,0.7)] focus-visible:ring-2 focus-visible:ring-[#00d4ff] focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden />
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
