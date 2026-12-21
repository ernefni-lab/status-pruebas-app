# Status Pruebas App (Mapa L1–L4 + HxH + Resumen)

App web móvil (PWA) para pegar tu mensaje de WhatsApp de pruebas y generar al instante las imágenes PNG listas para compartir:
1. **Mapa de Estaciones (`L1–L4` / `E1–E11`)** — detecta automáticamente el modelo por prefijo de serial (`GFL`, `SZF`, `SXT`, `SHV`, `YPI`, `ZFB`/`TGR`, `ZFS`) incluso cuando L2, L3 o L4 corren modelos distintos o mezclados.
2. **HxH Pruebas (`T1 / T2 / T3`)** — captura rápida con botones `+`/`−`, chips de comentarios y cálculo automático de `Total`, `% Cumplimiento` y `Yield`.
3. **Resumen por Línea + HCR** — conteo dinámico de `En pruebas`, `Por conectar`, `Fallas`, `Desconectar`, observaciones automáticas de modelos mezclados y bloque `HCR`.

## 1. Probar ahorita en tu celular (misma red Wi-Fi)
1. Ejecuta `iniciar_app.bat` en tu laptop (o `python server.py 8765`).
2. En tu celular (conectado al mismo Wi-Fi), abre el navegador y entra a la dirección que muestra la consola (ej. `http://192.168.100.11:8765`).
   *(Si Windows Firewall pregunta, permite el acceso en redes privadas).*

## 2. Dejarla lista en tu celular para usarla en la planta (con datos móviles / fuera de casa)

Tienes 2 formas muy fáciles:

### Opción A — Sin depender de red/túneles (Netlify Drop o GitHub Pages)
1. Entra a **https://app.netlify.com/drop** desde tu laptop y arrastra la carpeta `status-pruebas-app`.
2. Te da un enlace `https://...` al instante.
3. Abre ese enlace en tu celular:
   - **Android (Chrome):** Menú `⋮` → **Agregar a la pantalla principal** (o **Instalar app**).
   - **iPhone (Safari):** Botón **Compartir** → **Agregar a inicio**.
4. Funciona con icono de app en tu celular y guarda todo el turno en el teléfono.

### Opción B — Conectada a tu laptop siempre prendida (con respaldo automático en `backups/`)
1. Instala **Tailscale** (gratis) en tu laptop y en tu celular con la misma cuenta.
2. Deja corriendo `iniciar_app.bat` en tu laptop.
3. Desde cualquier lugar (datos móviles en la planta), abre `http://<IP-Tailscale-de-tu-laptop>:8765` en tu celular y agrégala a la pantalla de inicio.
4. Cada cambio se respalda solo en `backups/turno_YYYY-MM-DD_T2.json` en tu laptop (listo para conectarlo luego con el Bot de Telegram).
