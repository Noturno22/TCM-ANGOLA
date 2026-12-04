/**
 * GlobeMap (web) — usa o SVG interativo real dentro de um iframe, como no web app.
 * Em mobile nativo usa GlobeMap.native.tsx (fallback sem WebView).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { GLOBE_SVG } from '@/components/rooms/globeSvg';
import { onlineForRegion, REGIONS, type RoomRegion } from '@/lib/rooms/regions';
import { isSupabaseConfigured } from '@/lib/supabase';
import { typography } from '@/theme';

export interface GlobeMapProps {
  onSelect: (regionId: string) => void;
  size?: number;
  onlineByRegion?: Record<string, number>;
}

interface GlobeHover {
  region: RoomRegion;
  players: number;
  x: number;
  y: number;
}

function findRegionId(lng: number, lat: number): string | null {
  let best: string | null = null;
  let bestDist = 1.5;
  for (const region of REGIONS) {
    const d = Math.max(Math.abs(region.lon - lng), Math.abs(region.lat - lat));
    if (d < bestDist) {
      bestDist = d;
      best = region.id;
    }
  }
  return best;
}

function buildGlobeHtml(svg: string): string {
  const scriptMatch = svg.match(/<script[^>]*>([\s\S]*?)<\/script>/i);
  const scriptContent = scriptMatch
    ? scriptMatch[1].replace(/^<!\[CDATA\[/, '').replace(/\]\]>$/, '')
    : '';
  const svgWithoutScript = svg.replace(/<script[^>]*>[\s\S]*?<\/script>/i, '');
  return `<!doctype html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><style>html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:transparent}body{display:flex;align-items:center;justify-content:center}svg{width:100%;height:100%;display:block}</style></head><body>${svgWithoutScript}<script>(function(){function post(msg){try{parent.postMessage(msg,'*')}catch(e){}}try{window.parent.postMessage=function(msg){post(msg)}}catch(e){}})();</script><script>${scriptContent}</script></body></html>`;
}

export function GlobeMap({ onSelect, size, onlineByRegion }: GlobeMapProps) {
  const { width } = useWindowDimensions();
  const globeSize = Math.max(220, Math.min(size ?? width - 24, width - 24, 560));
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const html = useMemo(() => buildGlobeHtml(GLOBE_SVG), []);
  const [hover, setHover] = useState<GlobeHover | null>(null);
  const [tipSize, setTipSize] = useState({ w: 0, h: 0 });

  const countFor = (region: RoomRegion, svgPlayers?: number): number => {
    if (onlineByRegion) return onlineByRegion[region.id] ?? 0;
    if (isSupabaseConfigured) return 0;
    if (typeof svgPlayers === 'number') return svgPlayers;
    return onlineForRegion(region, null, true);
  };

  useEffect(() => {
    function onMessage(ev: MessageEvent) {
      const frameWindow = frameRef.current?.contentWindow;
      if (frameWindow && ev.source !== frameWindow) return;
      const data = ev.data as {
        type?: string;
        lon?: number;
        lat?: number;
        players?: number;
        x?: number;
        y?: number;
        hover?: boolean;
      };
      if (!data) return;
      if (data.type === 'globe:hover') {
        if (
          data.hover === false ||
          typeof data.lon !== 'number' ||
          typeof data.lat !== 'number' ||
          typeof data.x !== 'number' ||
          typeof data.y !== 'number'
        ) {
          setHover(null);
          return;
        }
        const hoverRegionId = findRegionId(data.lon, data.lat);
        const region = hoverRegionId ? REGIONS.find((r) => r.id === hoverRegionId) : undefined;
        if (!region) {
          setHover(null);
          return;
        }
        setHover({
          region,
          players: countFor(region, data.players),
          x: data.x,
          y: data.y,
        });
        return;
      }
      if (data.type !== 'globe:location') return;
      if (typeof data.lon !== 'number' || typeof data.lat !== 'number') return;
      setHover(null);
      const regionId = findRegionId(data.lon, data.lat);
      if (regionId) onSelect(regionId);
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onSelect, onlineByRegion]);

  let tipLeft = 0;
  let tipTop = 0;
  if (hover) {
    const pad = 8;
    const tw = tipSize.w || 150;
    const th = tipSize.h || 62;
    tipLeft = hover.x + 14;
    tipTop = hover.y - th - 12;
    if (tipLeft + tw > globeSize - pad) tipLeft = hover.x - 14 - tw;
    if (tipLeft < pad) tipLeft = pad;
    if (tipLeft + tw > globeSize - pad) tipLeft = Math.max(pad, globeSize - pad - tw);
    if (tipTop < pad) tipTop = hover.y + 18;
    if (tipTop + th > globeSize - pad) tipTop = Math.max(pad, globeSize - pad - th);
  }

  return (
    <View
      style={{ width: globeSize, height: globeSize, alignSelf: 'center', position: 'relative', overflow: 'hidden', backgroundColor: 'transparent' }}
    >
      <iframe
        ref={frameRef as any}
        title="Globo interativo"
        srcDoc={html}
        sandbox="allow-scripts"
        style={{ width: '100%', height: '100%', border: '0', background: 'transparent' }}
      />
      {hover && (
        <View
          pointerEvents="none"
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            const h = e.nativeEvent.layout.height;
            setTipSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
          }}
          style={{
            position: 'absolute',
            left: tipLeft,
            top: tipTop,
            maxWidth: 170,
            backgroundColor: 'rgba(5,12,8,0.95)',
            borderWidth: 1,
            borderColor: '#2DFF7E',
            borderRadius: 10,
            paddingHorizontal: 10,
            paddingVertical: 7,
          }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700', fontFamily: typography.fontFamily.body }}>
            {hover.region.flag} {hover.region.name}
          </Text>
          <Text style={{ color: '#2DFF7E', fontSize: 11, marginTop: 2, fontFamily: typography.fontFamily.body }}>
            {hover.players} jogadores online
          </Text>
          <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 11, marginTop: 2, fontFamily: typography.fontFamily.body }}>
            Toca para abrir a sala
          </Text>
        </View>
      )}
    </View>
  );
}
