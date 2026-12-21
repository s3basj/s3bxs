import type { Metadata } from 'next';
import Image from 'next/image';
import { Github, Linkedin, Instagram, MapPin, Wallet } from 'lucide-react';
import Reveal from './components/Reveal';
import SkyClock from './components/SkyClock';

const socialLinks = [
  { icon: Github, href: 'https://github.com/s3basj', label: 'GitHub' },
  { icon: Linkedin, href: 'https://www.linkedin.com/in/sebastian-jaramillo3/', label: 'LinkedIn' },
  { icon: Instagram, href: 'https://instagram.com/s3basj', label: 'Instagram' },
];

const roles = ['Ingeniero Civil', 'Diseñador UX/UI', 'Desarrollador Full Stack'];

// El canonical se define por página (no en el layout) para que no se herede.
export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

export default function Home() {
  return (
    <main className="paper flex min-h-svh flex-col overflow-x-clip px-4 pt-4 text-[#343537] md:px-8 md:pt-6">
      <header className="reveal relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between rounded-full border border-[#343537]/10 bg-white/60 px-5 py-2.5 backdrop-blur">
        <span className="font-pixel text-sm tracking-wider">S3BXS</span>
        <div className="flex items-center gap-4 md:gap-6">
          <SkyClock className="font-pixel hidden text-[11px] text-[#343537]/75 sm:inline md:text-xs" />
          <a
            href="https://finance.s3bxs.com"
            className="font-pixel group flex items-center gap-1.5 rounded-full border border-[#343537]/15 py-1 pr-2.5 pl-2 text-[11px] text-[#343537]/70 transition hover:border-[#00d4ff] hover:text-[#00708a] focus-visible:ring-2 focus-visible:ring-[#00d4ff] focus-visible:outline-none md:text-xs"
          >
            <Wallet className="h-3.5 w-3.5 transition-transform group-hover:-rotate-6" aria-hidden />
            Finanzas
          </a>
        </div>
      </header>

      <section className="relative flex flex-1 items-end overflow-hidden px-2 pt-10 md:px-2">
        <div className="mx-auto grid w-full max-w-7xl items-end gap-6 md:grid-cols-[1.2fr_1fr]">
          <div className="self-center pb-6 text-center md:pb-24 md:text-left">
            <Reveal>
              <p className="font-pixel mb-4 text-xs text-[#00708a] md:text-sm">Hola, soy</p>
              <h1 className="text-[clamp(2.6rem,7.5vw,6.5rem)] leading-[0.9] font-black tracking-tighter italic">
                SEBASTIÁN{' '}
                <br />
                JARAMILLO
              </h1>
            </Reveal>

            <Reveal delay={0.1}>
              <ul className="mt-6 flex flex-col items-center gap-1 text-base font-medium text-[#343537]/70 md:flex-row md:flex-wrap md:items-center md:gap-3 md:text-xl">
                {/* El separador va al final de cada rol (no al inicio del siguiente):
                    si la línea se parte, el "|" nunca queda solo al comienzo. */}
                {roles.map((role, i) => (
                  <li key={role} className="flex items-center gap-3 whitespace-nowrap">
                    {role}
                    {i < roles.length - 1 && <span className="hidden text-[#00d4ff] md:inline" aria-hidden>|</span>}
                  </li>
                ))}
              </ul>

              <p className="mt-5 flex items-center justify-center gap-2 text-sm text-[#343537]/70 md:justify-start md:text-base">
                <MapPin className="h-4 w-4 text-[#00b8e0]" aria-hidden />
                San Juan de Pasto, Colombia
              </p>
            </Reveal>

            <Reveal delay={0.2}>
              <nav aria-label="Redes sociales" className="mt-8 flex justify-center gap-5 md:justify-start md:gap-7">
                {socialLinks.map(({ icon: Icon, href, label }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col items-center gap-1.5 focus-visible:outline-none"
                  >
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#343537] text-[#f2f2f3] shadow-md transition duration-300 group-hover:-translate-y-1 group-hover:bg-[#00d4ff] group-hover:text-[#343537] group-hover:shadow-[0_8px_20px_-6px_rgba(0,212,255,0.7)] group-focus-visible:ring-2 group-focus-visible:ring-[#00d4ff] group-focus-visible:ring-offset-2">
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="text-xs font-medium text-[#343537]/75 transition-colors group-hover:text-[#343537]">
                      {label}
                    </span>
                  </a>
                ))}
              </nav>

              <p className="mt-10 text-xs text-[#343537]/75 md:text-sm">Trabajando en algo increíble. Vuelve pronto.</p>
              <p className="font-pixel mt-2 text-xs text-[#343537]/75">© {new Date().getFullYear()} Sebastián Jaramillo</p>
            </Reveal>
          </div>

          {/* Foto anclada abajo */}
          <Reveal y={40} delay={0.15} className="relative mx-auto h-[min(62svh,640px)] w-full max-w-[420px] md:h-[min(82svh,780px)] md:max-w-none">
            <div className="absolute bottom-[12%] left-1/2 aspect-square w-[85%] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(0,212,255,0.28),rgba(0,212,255,0)_68%)]" aria-hidden />
            <Image
              src="/img/one.png"
              alt="Sebastián Jaramillo"
              fill
              sizes="(min-width: 768px) 40vw, 90vw"
              priority
              className="object-contain object-bottom"
            />
          </Reveal>
        </div>
      </section>
    </main>
  );
}
