'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import { Loader2 } from 'lucide-react';
import { useApp } from '@/store/app';

export function SplashScreen() {
  const navigate = useApp((s) => s.navigate);

  useEffect(() => {
    const timer = setTimeout(() => navigate('welcome'), 1300);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-background"
      role="status"
      aria-label="A carregar"
    >
      <Image
        src="/splash.png"
        alt=""
        fill
        priority
        unoptimized
        sizes="100vw"
        className="object-cover"
      />
      <Loader2 className="relative w-12 h-12 animate-spin text-gold" aria-hidden />
    </div>
  );
}
