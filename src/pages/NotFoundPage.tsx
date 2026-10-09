import { Link } from 'react-router-dom'

/**
 * Página 404 para rutas no encontradas.
 */
function NotFoundPage() {
  return (
    <div>
      <h1>404</h1>
      <p>La página que buscas no existe.</p>
      <Link to="/">Volver a Ventas</Link>
    </div>
  )
}

export default NotFoundPage
