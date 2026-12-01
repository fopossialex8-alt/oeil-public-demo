import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { LoginPage } from './LoginPage';

/** Affiche la connexion tant que l'administrateur n'est pas authentifié, puis la zone d'administration. */
export function AdminGuard() {
  const { isAdmin, logout } = useAuth();
  if (!isAdmin) return <LoginPage />;
  return (
    <>
      <div className="admin-bar">
        <nav aria-label="Administration">
          <NavLink to="/admin" end>
            Tableau de bord
          </NavLink>
          <NavLink to="/admin/contenu/nouveau">Nouveau contenu</NavLink>
          <NavLink to="/admin/genres">Genres</NavLink>
        </nav>
        <button className="btn btn--ghost" onClick={logout}>
          Se déconnecter
        </button>
      </div>
      <Outlet />
    </>
  );
}
