# wiseminds.mx

Next.js (App Router) con exportación estática. Un repo, dos sitios: `npm run build` arma `out-hd/` (horadorada.mx, archivos normales) y `out-wm/` (wiseminds.mx, archivos `*.wm.tsx`); ver `next.config.ts`. Se publican en Neubox por FTPS desde GitHub Actions.

- Datos oficiales: `lib/site.ts` · Preguntas: `lib/faqs.ts` · Directorio: `lib/directorio.ts`
- `npm run build && npm run verificar`: la verificación bloquea la publicación si hay datos contradictorios o `[PENDIENTE…]`.
- Solo `main` sube al sitio. Secrets (pestaña Secrets): `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`, `FTP_DIR`.
