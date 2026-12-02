import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ContentPage } from './pages/ContentPage';
import { HomePage } from './pages/HomePage';
import { LibraryPage } from './pages/LibraryPage';
import { NotFound } from './pages/NotFound';
import { ReelsPage } from './pages/ReelsPage';
import { AdminGuard } from './pages/admin/AdminGuard';
import { DashboardPage } from './pages/admin/DashboardPage';
import { EditorPage } from './pages/admin/EditorPage';
import { GenresPage } from './pages/admin/GenresPage';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="bibliotheque" element={<LibraryPage />} />
        <Route path="reels" element={<ReelsPage />} />
        <Route path="reels/:id" element={<ReelsPage />} />
        <Route path="contenu/:id" element={<ContentPage />} />
        <Route path="admin" element={<AdminGuard />}>
          <Route index element={<DashboardPage />} />
          <Route path="contenu/nouveau" element={<EditorPage />} />
          <Route path="contenu/:id" element={<EditorPage />} />
          <Route path="genres" element={<GenresPage />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
