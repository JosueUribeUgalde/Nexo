import { createBrowserRouter } from 'react-router-dom'
import MainLayout from '../layouts/MainLayout'
import VentasPage from '../pages/VentasPage'
import InventarioPage from '../pages/InventarioPage'
import HistorialPage from '../pages/HistorialPage'
import NotFoundPage from '../pages/NotFoundPage'

/**
 * Definición central de rutas de la aplicación.
 * Agregar nuevas pantallas aquí como hijas de MainLayout.
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { index: true, element: <VentasPage /> },
      { path: 'inventario', element: <InventarioPage /> },
      { path: 'historial', element: <HistorialPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
