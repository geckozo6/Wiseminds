"use client";

import { useEffect, useRef } from "react";

// Agujero negro procedural (WebGL, sin video ni librerías). Arranca después de cargar la página,
// se pausa fuera de pantalla y respeta "reducir movimiento". Mientras tanto se ve un degradado CSS.
const FRAG = `
precision mediump float;
uniform vec2 r;
uniform float t;

float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i=0;i<5;i++){ v += a*n(p); p *= 2.03; a *= 0.5; } return v; }

// Disco de acreción visto de lado, girando (más rápido cerca del centro).
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float disk(vec2 q){
  float rad = length(q);
  float band = smoothstep(0.17, 0.26, rad) * (1.0 - smoothstep(0.55, 1.35, rad));
  // Giro sin usar el ángulo (atan deja una costura): se rota el plano, más rápido cerca del centro.
  vec2 w = rot(t*0.35/(rad+0.15)) * q;
  float swirl = fbm(w*3.0 + rad*4.0);
  float streak = fbm(vec2(rad*30.0, 0.0) + (rot(t*0.5/(rad+0.2)) * q)*2.5);
  return band * (0.35 + 0.9*swirl*swirl + 0.45*streak);
}

void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5*r) / r.y;
  vec2 c = vec2(r.x > r.y ? 0.28 : 0.0, r.x > r.y ? 0.14 : 0.22);
  vec2 p = uv - c;
  p *= mat2(0.94, -0.34, 0.34, 0.94);   // inclinación diagonal
  float d = length(p);

  // Lente gravitacional: la luz se curva cerca del horizonte.
  vec2 lp = p * (1.0 + 0.012/(d*d+0.002));

  float tilt = 0.22;
  float shadow = smoothstep(0.16, 0.19, d);
  vec2 fq = mix(p, lp, shadow);
  float front = disk(vec2(fq.x, fq.y/tilt));
  // Parte trasera del disco, desviada por encima del agujero.
  float back = disk(vec2(lp.x, (abs(lp.y) - 0.04)/0.75)) * smoothstep(0.0, 0.08, p.y) * 0.7;

  float ring = exp(-abs(d-0.2)*90.0) * 0.9 + exp(-abs(d-0.45)*240.0) * 0.12;

  vec3 col = vec3(0.0);
  // Estrellas
  vec2 sg = gl_FragCoord.xy / 2.0;
  float s = step(0.997, h(floor(sg))) * (0.4 + 0.6*sin(t*1.5 + h(floor(sg))*40.0));
  col += vec3(s) * 0.6;
  // Bruma azul de fondo
  col += vec3(0.05, 0.09, 0.2) * fbm(uv*1.6 + t*0.02) * 0.9;

  vec3 hot = vec3(0.92, 0.95, 1.0), cold = vec3(0.25, 0.42, 0.8);
  // Fondo, parte trasera del disco y anillo: el agujero los tapa.
  col += mix(cold, hot, clamp(back*0.9, 0.0, 1.0)) * back * 0.95;
  col += vec3(0.75, 0.83, 1.0) * ring;
  col *= shadow;
  // Parte delantera del disco: pasa por delante del agujero (mitad inferior).
  float fv = front * mix(shadow, 1.0, smoothstep(0.02, -0.02, p.y));
  col += mix(cold, hot, clamp(fv*0.9, 0.0, 1.0)) * fv * 0.95;

  // Viñeta para que el texto se lea
  col *= 1.0 - 0.55*smoothstep(0.35, 1.2, length(uv - vec2(0.0, -0.35)));
  gl_FragColor = vec4(col, 1.0);
}`;

const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;

export default function BlackHole() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let visible = true;
    let stop = () => {};

    const start = () => {
      const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
      if (!gl) return;
      const sh = (type: number, src: string) => {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      };
      const prog = gl.createProgram()!;
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const uR = gl.getUniformLocation(prog, "r");
      const uT = gl.getUniformLocation(prog, "t");

      // Resolución reducida: el efecto es difuso y así cuesta poco en móvil.
      const resize = () => {
        const scale = Math.min(window.devicePixelRatio || 1, 1.5) * (window.innerWidth < 700 ? 0.5 : 0.65);
        canvas.width = Math.round(canvas.clientWidth * scale);
        canvas.height = Math.round(canvas.clientHeight * scale);
        gl.viewport(0, 0, canvas.width, canvas.height);
      };
      resize();
      window.addEventListener("resize", resize);

      const t0 = performance.now();
      const frame = (now: number) => {
        gl.uniform2f(uR, canvas.width, canvas.height);
        gl.uniform1f(uT, 8 + (now - t0) / 1000);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!reduce && visible) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      canvas.classList.add("is-on");

      const io = new IntersectionObserver(([e]) => {
        const was = visible;
        visible = e.isIntersecting;
        if (visible && !was && !reduce) raf = requestAnimationFrame(frame);
      });
      io.observe(canvas);
      stop = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        window.removeEventListener("resize", resize);
      };
    };

    // Después de la carga y cuando el navegador esté libre.
    const later = () => {
      const ric = (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
      if (ric) ric(start);
      else setTimeout(start, 200);
    };
    if (document.readyState === "complete") later();
    else window.addEventListener("load", later, { once: true });
    return () => {
      window.removeEventListener("load", later);
      stop();
    };
  }, []);

  return <canvas ref={ref} className="hero-canvas" aria-hidden="true" />;
}
