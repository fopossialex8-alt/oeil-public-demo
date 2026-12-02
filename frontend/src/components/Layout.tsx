import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function Layout() {
  const { isAdmin } = useAuth();
  return (
    <>
      <header className="site-header">
        <div className="container site-header__inner">
          <Link to="/" className="brand" aria-label="Ancrage, le reflet des migrants — accueil">
            <img src="/logo.png" alt="Ancrage — le reflet des migrants" width="888" height="396" />
          </Link>
          <nav className="nav" aria-label="Navigation principale">
            <NavLink to="/" end>
              Accueil
            </NavLink>
            <NavLink to="/bibliotheque">Bibliothèque</NavLink>
            <NavLink to="/admin" className="nav__admin">
              {isAdmin ? 'Administration' : 'Connexion'}
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="container main">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="container">
          Ancrage, le reflet des migrants — site de démonstration. Tous les contenus sont fictifs.
        </div>
      </footer>
    </>
  );
}
