import { HashRouter, Route, Routes } from 'react-router-dom';
import { BibleProvider } from './ui/BibleContext';
import { Home } from './ui/Home';
import { Layout } from './ui/Layout';
import { requestPersistentStorage } from './data/backup';
import { NotesPage, usePersistentStorage } from './ui/notes/NotesPage';
import { ProgressPage } from './ui/progress/ProgressPage';
import { BookPicker } from './ui/reader/BookPicker';
import { ChapterView } from './ui/reader/ChapterView';
import { SearchBar } from './ui/search/SearchBar';
import { SearchResults } from './ui/search/SearchResults';
import { SettingsProvider } from './ui/settings';

export function AppRoutes() {
  usePersistentStorage(requestPersistentStorage);
  return (
    <SettingsProvider>
      <Routes>
        <Route element={<Layout searchBar={<SearchBar />} />}>
          <Route index element={<Home />} />
          <Route path="biblia" element={<BookPicker />} />
          <Route path="biblia/:bookId/:chapter" element={<ChapterView />} />
          <Route path="busca" element={<SearchResults />} />
          <Route path="progresso" element={<ProgressPage />} />
          <Route path="notas" element={<NotesPage />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </SettingsProvider>
  );
}

export default function App() {
  return (
    <HashRouter>
      <BibleProvider>
        <AppRoutes />
      </BibleProvider>
    </HashRouter>
  );
}
