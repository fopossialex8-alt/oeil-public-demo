import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function NotFound() {
  useDocumentTitle('Page introuvable');
  return (
    <section className="center">
      <h1>Page introuvable</h1>
      <p>Cette page n'existe pas ou a été retirée.</p>
      <Link className="btn" to="/">
        Retour à l'accueil
      </Link>
    </section>
  );
}
