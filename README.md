# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
# NexoPOS

Punto de venta progresivo con persistencia local. El catálogo, las ventas y la configuración del impuesto se guardan en IndexedDB mediante Dexie; una venta puede registrarse sin conexión después de cargar la aplicación.

## Desarrollo

Requisitos: Node.js compatible con la versión instalada de Vite y npm.

```bash
npm install
npm run dev
```

Validaciones disponibles:

```bash
npm run lint
npm run build
npm run preview
```

La PWA se genera con el build de producción. La instalación y el service worker requieren HTTPS o `localhost`; primero hay que abrir la aplicación con conexión para cachear su shell.

## Funciones actuales

- Búsqueda de productos por nombre y SKU, filtros de categoría y escáner USB tipo teclado.
- Catálogo local: alta, edición, stock, precio, costo y desactivación de productos.
- Carrito con cantidad, descuentos por artículo y por venta, e impuesto configurable (16% inicial).
- Cobro en efectivo, tarjeta o transferencia; cálculo de cambio para efectivo.
- Registro local atómico de la venta y descuento de existencias; estado inicial `pending_sync`.
- Historial local con filtros por fecha, método de pago y estado de sincronización.
- Comprobante imprimible o guardable como PDF desde el diálogo de impresión del navegador.
- Indicador global de conexión, manifest instalable y caché del shell de la aplicación.

## Límites actuales

La sincronización con Supabase, autenticación, sincronización de cambios de inventario, escáner de cámara y control de turnos de caja todavía no están implementados. Las ventas quedan en IndexedDB con estado pendiente y permanecen allí tras recargar. El lector USB funciona como entrada de texto si termina cada lectura con Enter.

Para probar una venta: agrega productos, selecciona método de pago, completa el cobro y revisa el comprobante. En `/historial` puedes verificar que quedó registrada y pendiente. La base local se conserva en el navegador, por lo que borrar sus datos elimina las ventas que aún no se hayan sincronizado.
    extends: [
