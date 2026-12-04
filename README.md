# NexoPOS

Punto de venta **offline-first** para comercios pequeños. Funciona sin internet, guarda todo en el equipo y sincroniza con la nube cuando hay conexión.

![Estado](https://img.shields.io/badge/estado-en%20desarrollo-yellow)
![React](https://img.shields.io/badge/React-19-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6)
![PWA](https://img.shields.io/badge/PWA-instalable-5a0fc8)

## Capturas

![Pantalla de ventas](docs/ventas.png)

| Inventario | Historial de ventas |
|---|---|
| ![Inventario](docs/inventario.png) | ![Historial](docs/historial.png) |

## Características

**Ventas**
- Búsqueda por nombre o SKU, filtros por categoría y lector USB (tipo teclado).
- Carrito con descuentos por artículo y por venta, e impuesto configurable (16 % inicial).
- Cobro en efectivo, tarjeta o transferencia, con cálculo de cambio.
- Registro atómico de la venta y descuento de existencias.
- Comprobante imprimible o guardable como PDF.

**Inventario e historial**
- Alta, edición, stock, precio, costo y desactivación de productos.
- Historial con filtros por fecha, método de pago y estado de sincronización.

**Offline y cuentas**
- Datos en IndexedDB (Dexie); se puede vender sin conexión.
- Sincronización automática con Supabase (ventas, inventario y catálogo).
- Registro, inicio de sesión y recuperación de contraseña.
- PIN local por cuenta para entrar sin internet (periodo de gracia de 30 días).
- Datos separados por cuenta, en el equipo y en el servidor (RLS).
- PWA instalable con caché del shell de la aplicación.

## Tecnologías

React 19 · TypeScript · Vite · React Router · Zustand · Dexie (IndexedDB) · Supabase · vite-plugin-pwa

## Cómo funciona

```
UI (React) ─► Dexie / IndexedDB (una base por cuenta) ─► syncNow() ─► Supabase
```

1. Toda lectura y escritura va primero a la base local.
2. Las ventas quedan en `pending_sync` hasta que se suben.
3. La sincronización sube ventas, luego cambios de inventario y al final baja el catálogo remoto.
4. Sin sesión en línea se entra con el PIN local; si pasan 30 días sin validar en línea, se vuelve a pedir internet.

## Demo

Selecciona **Probar demo sin iniciar sesión** en la pantalla de acceso para explorar ventas, inventario e historial con productos de ejemplo. Si Supabase no está configurado, usa **Probar demo** en la barra lateral.

La demo usa una base independiente en IndexedDB: los productos y ventas de prueba permanecen en ese navegador, no se mezclan con cuentas reales ni se envían a Supabase. Se pueden perder si se borran los datos del navegador. Para volver a la aplicación normal, selecciona **Salir de la demo**.

## Instalación

Requisitos: Node.js 20.19+ o 22.12+ y una cuenta de [Supabase](https://supabase.com) (opcional; sin ella la app funciona solo en modo local).

```bash
git clone https://github.com/JosueUribeUgalde/Nexo.git
cd Nexo
npm install
cp .env.example .env.local   # en Windows: copy .env.example .env.local
npm run dev
```

### Configurar Supabase

1. Crea un proyecto y copia la URL y la clave `anon` en `.env.local`:
   ```
   VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-clave-anon-publica
   VITE_SEED_DEMO=false   # true carga productos de demostración
   ```
2. Ejecuta [`supabase/schema.sql`](supabase/schema.sql) en **SQL Editor**.
3. En **Authentication → URL Configuration**, agrega la URL de tu app en *Site URL* y *Redirect URLs* (necesario para recuperar contraseña).

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compila y genera la PWA |
| `npm run preview` | Sirve el build de producción |
| `npm run lint` | Revisa el código con ESLint |

La instalación de la PWA y el service worker requieren HTTPS o `localhost`, y abrir la app una vez con conexión.

Para desplegar en Vercel, configura `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en **Settings → Environment Variables** para el entorno Production si deseas habilitar cuentas y sincronización. Usa la clave pública `anon`, nunca la clave `service_role`, y vuelve a desplegar después de cambiar las variables. Agrega la URL de Vercel a la configuración de redirecciones de Supabase. Sin esas variables siguen disponibles el modo local y el botón de demo. `vercel.json` permite abrir directamente las rutas de la aplicación.

## Estructura

```
src/
├── components/   componentes reutilizables
├── db/           base local (Dexie), modelos y lógica de ventas
├── hooks/        sesión y sincronización
├── layouts/      layout principal
├── lib/          Supabase y acceso local (PIN)
├── pages/        Ventas, Inventario, Historial, Login
├── services/     sincronización con Supabase
└── store/        carrito (Zustand)
supabase/schema.sql   tablas, políticas RLS y trigger de stock
```

## Hoja de ruta

- [ ] Reportes (ventas por día, productos más vendidos, utilidad)
- [ ] Cierre de caja por turno
- [ ] Devoluciones y cancelaciones
- [ ] Alertas de stock bajo y escáner por cámara
- [ ] Roles (dueño y cajero)
- [ ] Pruebas automatizadas

## Licencia

Distribuido bajo la licencia MIT. Consulta el archivo [LICENSE](LICENSE).

## Autor

Josué Uribe Ugalde · [GitHub](https://github.com/JosueUribeUgalde)
