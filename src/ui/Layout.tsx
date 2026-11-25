import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { BookIcon, HomeIcon, SearchIcon } from './Icons';
import { ReadingSettings } from './ReadingSettings';

export function Layout({ searchBar }: { searchBar?: ReactNode }) {
  return (
    <div className="shell">
      <header className="topbar">
        <span className="brand">Formação Bíblica</span>
        <div className="topbar-search">{searchBar}</div>
      </header>
      <nav className="sidenav" aria-label="Principal">
        <NavLink to="/" end>
          <HomeIcon />
          <span>Início</span>
        </NavLink>
        <NavLink to="/biblia">
          <BookIcon />
          <span>Bíblia</span>
        </NavLink>
        <NavLink to="/busca" className="only-mobile">
          <SearchIcon />
          <span>Buscar</span>
        </NavLink>
        <ReadingSettings />
      </nav>
      <div className="content">
        <Outlet />
      </div>
    </div>
  );
}
