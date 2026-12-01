import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function Layout() {
  const { isAdmin } = useAuth();
  return (
    <>
      <header className="site-header">
        <div className="container site-header__inner">
          <Link to="/" className="brand" aria-label="Œil Public — accueil">
            <span className="brand__mark" aria-hidden="true">
              ◉
            </span>
            Œil Public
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
          Œil Public — site de démonstration. Tous les contenus sont fictifs.
        </div>
      </footer>
    </>
  );
}
