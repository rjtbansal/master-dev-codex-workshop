import createGlobe, { type Globe, type Marker } from "cobe";
import { Move, Pause, Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { UserCity } from "@/data/insights";

const defaultTilt = 0.23;

export function WorldGlobe({
  cities,
  selectedCountry,
}: {
  cities: UserCity[];
  selectedCountry: string | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<Globe | null>(null);
  const pointerRef = useRef<number | null>(null);
  const rotationRef = useRef(0);
  const tiltRef = useRef(defaultTilt);
  const pausedRef = useRef(false);
  const previousPauseRef = useRef<boolean | null>(null);
  const [paused, setPaused] = useState(false);
  const [available, setAvailable] = useState(true);

  const focusedCity = cities
    .filter((city) => city.country === selectedCountry)
    .reduce<UserCity | null>(
      (largest, city) => !largest || city.active > largest.active ? city : largest,
      null,
    );
  const globeLabel = `Interactive Earth displaying ${cities.length} worldwide user locations`;

  const markers = useMemo<Marker[]>(
    () =>
      cities.map((city, index) => {
        const isHighlighted = city.country === selectedCountry;
        const size = Math.max(0.036, Math.min(0.082, 0.034 + city.active / 46000));
        let color: Marker["color"] =
          index % 4 === 0
            ? [0.53, 0.96, 0.78]
            : index % 5 === 0
              ? [0.47, 0.68, 1]
              : [0.72, 0.57, 1];

        if (selectedCountry) {
          color = isHighlighted ? [0.53, 0.96, 0.78] : [0.36, 0.34, 0.52];
        }

        return {
          location: [city.lat, city.lng],
          size: isHighlighted ? size * 1.3 : size,
          color,
        };
      }),
    [cities, selectedCountry],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const frame = frameRef.current;
    if (!canvas || !frame) return;

    let globe: Globe;
    let animationFrameId = 0;
    let width = frame.offsetWidth;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    try {
      globe = createGlobe(canvas, {
        devicePixelRatio: dpr,
        width: width * dpr,
        height: width * dpr,
        phi: rotationRef.current,
        theta: tiltRef.current,
        dark: 1,
        diffuse: 1.35,
        mapSamples: 22000,
        mapBrightness: 4.6,
        mapBaseBrightness: 0.055,
        baseColor: [0.15, 0.16, 0.23],
        markerColor: [0.72, 0.57, 1],
        glowColor: [0.11, 0.13, 0.23],
        scale: 1.05,
        offset: [0, 0],
        opacity: 0.94,
      });
      globeRef.current = globe;
      setAvailable(true);
    } catch {
      setAvailable(false);
      return;
    }

    const observer = new ResizeObserver(([entry]) => {
      if (entry) width = entry.contentRect.width;
    });
    observer.observe(frame);
    canvas.style.opacity = "1";

    const animate = () => {
      if (
        pointerRef.current === null &&
        !pausedRef.current &&
        !reduceMotion.matches
      ) {
        rotationRef.current += 0.0019;
      }

      globe.update({
        phi: rotationRef.current,
        theta: tiltRef.current,
        width: width * dpr,
        height: width * dpr,
      });
      animationFrameId = window.requestAnimationFrame(animate);
    };

    animationFrameId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      observer.disconnect();
      globe.destroy();
      globeRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (focusedCity) {
      previousPauseRef.current ??= pausedRef.current;
      // COBE's front-facing meridian at zero rotation is 90° west.
      rotationRef.current = ((-90 - focusedCity.lng) * Math.PI) / 180;
      tiltRef.current = (focusedCity.lat * Math.PI) / 180;
      pausedRef.current = true;
      setPaused(true);
    } else if (previousPauseRef.current !== null) {
      tiltRef.current = defaultTilt;
      pausedRef.current = previousPauseRef.current;
      previousPauseRef.current = null;
      setPaused(pausedRef.current);
    }
  }, [focusedCity]);

  useEffect(() => {
    globeRef.current?.update({ markers });
  }, [markers]);

  return (
    <div
      className="globe-orbit"
      aria-label={focusedCity ? `${globeLabel}. Highlighting ${focusedCity.country}` : globeLabel}
    >
      <div ref={frameRef} className="globe-frame">
        <canvas
          ref={canvasRef}
          className="globe-canvas"
          aria-label="Drag to rotate the worldwide user globe"
          data-globe-rotation="0"
          onPointerDown={(event) => {
            pointerRef.current = event.clientX;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (pointerRef.current !== null) {
              rotationRef.current += (event.clientX - pointerRef.current) / 170;
              pointerRef.current = event.clientX;
              event.currentTarget.dataset.globeRotation =
                rotationRef.current.toFixed(6);
            }
          }}
          onPointerUp={() => {
            pointerRef.current = null;
          }}
          onPointerCancel={() => {
            pointerRef.current = null;
          }}
        />
        {!available && (
          <div className="globe-fallback">
            <span>Interactive globe requires WebGL</span>
          </div>
        )}
      </div>
      {focusedCity && (
        <span className="globe-focus">
          <span className="live-dot" />
          {focusedCity.country} highlighted
        </span>
      )}
      <div className="globe-controls">
        <span className="drag-hint">
          <Move aria-hidden="true" />
          Drag to explore
        </span>
        <Button
          variant="ghost"
          size="icon"
          aria-label={paused ? "Resume globe rotation" : "Pause globe rotation"}
          title={paused ? "Resume rotation" : "Pause rotation"}
          onClick={() => {
            pausedRef.current = !pausedRef.current;
            if (previousPauseRef.current !== null) {
              previousPauseRef.current = pausedRef.current;
            }
            setPaused(pausedRef.current);
          }}
        >
          {paused ? (
            <Play data-icon="inline-start" />
          ) : (
            <Pause data-icon="inline-start" />
          )}
        </Button>
      </div>
    </div>
  );
}
