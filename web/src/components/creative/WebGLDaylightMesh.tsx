import { useEffect, useRef } from 'react';
import { Renderer, Program, Mesh, Triangle } from 'ogl';
import { cn } from '@/lib/utils';

interface WebGLDaylightMeshProps {
  className?: string;
  intensity?: number;
}

const VERT = /* glsl */ `
  attribute vec2 position;
  varying vec2 vUv;
  void main() {
    vUv = position * 0.5 + 0.5;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uIntensity;
  uniform vec2 uResolution;

  float waveField(vec2 p, float t) {
    float a = sin(p.x * 2.4 + t * 0.32) * cos(p.y * 1.9 - t * 0.24);
    float b = sin((p.x + p.y) * 3.1 - t * 0.18) * 0.45;
    return a + b;
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 p = (vUv - 0.5) * aspect;
    float field = waveField(p * 1.6, uTime);

    // Pure light editorial daylight palette (#F8FAFC -> #EFF6FF -> #E0F2FE with soft #2196F3 / #38BDF8 telemetry hints)
    vec3 basePaper = vec3(0.972, 0.980, 0.988);
    vec3 iceMist   = vec3(0.910, 0.955, 0.995);
    vec3 skyWash   = vec3(0.820, 0.925, 0.996);
    vec3 azure     = vec3(0.220, 0.741, 0.973);

    float band = smoothstep(-0.6, 0.9, field);
    float ridge = smoothstep(0.55, 0.95, abs(sin(field * 4.0 + uTime * 0.12)));

    vec3 col = mix(basePaper, iceMist, band * 0.85);
    col = mix(col, skyWash, smoothstep(0.15, 0.95, vUv.x) * 0.45 * uIntensity);
    col = mix(col, azure, ridge * 0.055 * uIntensity);

    // Soft top-right daylight falloff
    float glow = 1.0 - smoothstep(0.0, 0.95, length(vUv - vec2(0.84, 0.2)));
    col = mix(col, skyWash, glow * 0.25);

    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Architectural WebGL daylight atmosphere canvas built on OGL.
 * Renders pure light paper tones (#F8FAFC / #E0F2FE) with subtle contour drift.
 */
export function WebGLDaylightMesh({ className, intensity = 1 }: WebGLDaylightMeshProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let renderer: Renderer | null = null;
    let rafId = 0;

    try {
      renderer = new Renderer({
        dpr: Math.min(window.devicePixelRatio || 1, 1.5),
        alpha: true,
        antialias: false,
      });
      const gl = renderer.gl;
      gl.clearColor(0.972, 0.98, 0.988, 1);

      const geometry = new Triangle(gl);
      const program = new Program(gl, {
        vertex: VERT,
        fragment: FRAG,
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: intensity },
          uResolution: { value: [container.clientWidth || 800, container.clientHeight || 400] },
        },
      });
      const mesh = new Mesh(gl, { geometry, program });

      const resize = () => {
        if (!renderer || !container) return;
        const w = Math.max(container.clientWidth, 1);
        const h = Math.max(container.clientHeight, 1);
        renderer.setSize(w, h);
        program.uniforms.uResolution.value = [w, h];
      };

      const canvasEl = gl.canvas as HTMLCanvasElement;
      canvasEl.style.width = '100%';
      canvasEl.style.height = '100%';
      canvasEl.style.display = 'block';
      container.appendChild(canvasEl);

      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(container);

      const start = performance.now();
      const loop = (now: number) => {
        if (!renderer) return;
        program.uniforms.uTime.value = (now - start) * 0.001;
        renderer.render({ scene: mesh });
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);

      return () => {
        cancelAnimationFrame(rafId);
        observer.disconnect();
        if (canvasEl.parentNode === container) {
          container.removeChild(canvasEl);
        }
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      };
    } catch {
      return undefined;
    }
  }, [intensity]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-br from-[#F8FAFC] via-[#F1F5F9] to-[#E0F2FE]/60',
        className
      )}
    />
  );
}
