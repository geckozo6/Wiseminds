"use client";
import { useEffect } from "react";

/* Al llegar con #ancla, las secciones de arriba (mapa, fotos, perfiles) crecen
   cuando cargan y empujan el destino hacia abajo: el navegador ya hizo scroll y
   el visitante termina viendo otra sección. Re-anclamos mientras la página se
   acomoda y dejamos de hacerlo en cuanto la persona hace scroll por su cuenta. */
export default function AnclaEstable() {
  useEffect(() => {
    let parar = false;
    const alinear = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!id || parar) return;
      document.getElementById(id)?.scrollIntoView({ block: "start" });
    };
    const detener = () => { parar = true; };
    const ro = new ResizeObserver(alinear);
    const arrancar = () => {
      parar = false;
      ro.disconnect();
      if (!location.hash) return;
      alinear();
      ro.observe(document.body);
      setTimeout(() => ro.disconnect(), 4000);
    };
    arrancar();
    window.addEventListener("hashchange", arrancar);
    window.addEventListener("wheel", detener, { passive: true });
    window.addEventListener("touchmove", detener, { passive: true });
    window.addEventListener("keydown", detener);
    return () => {
      ro.disconnect();
      window.removeEventListener("hashchange", arrancar);
      window.removeEventListener("wheel", detener);
      window.removeEventListener("touchmove", detener);
      window.removeEventListener("keydown", detener);
    };
  }, []);
  return null;
}
