import { Link, NavLink, Outlet, useMatch } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function Layout() {
  const { isAdmin } = useAuth();
  const immersive = useMatch('/reels/*') !== null;
  const home = useMatch({ path: '/', end: true }) !== null;
  return (
    <div className={`shell${immersive ? ' shell--immersive' : ''}`}>
      <header className="site-header">
        <div className="container site-header__inner">
          <Link to="/" className="brand" aria-label="Ancrage, le reflet des migrants — accueil">
            <img src="/logo.png" alt="Ancrage — le reflet des migrants" width="634" height="285" />
          </Link>
          <nav className="nav" aria-label="Navigation principale">
            <NavLink to="/" end>
              Accueil
            </NavLink>
            <NavLink to="/reels">Reels</NavLink>
            <NavLink to="/bibliotheque">Bibliothèque</NavLink>
            <NavLink to="/admin" className="nav__admin">
              {isAdmin ? 'Administration' : 'Connexion'}
            </NavLink>
          </nav>
        </div>
      </header>
      <main className={immersive ? 'main main--immersive' : home ? 'main main--home' : 'container main'}>
        <Outlet />
      </main>
      {!immersive && (
        <footer className="site-footer">
          <div className="container site-footer__inner">
            <img src="/logo.png" alt="Ancrage — le reflet des migrants" width="634" height="285" />
            <p>Site de démonstration : tous les contenus sont fictifs.</p>
          </div>
        </footer>
      )}
    </div>
  );
}
