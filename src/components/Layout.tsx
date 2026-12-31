import { Outlet, NavLink } from 'react-router-dom';
import { clsx } from 'clsx';
import { Home, Users, Box, BookOpen, Sword, User, Settings } from 'lucide-react';

const navItems = [
  { path: '/', label: 'Inicio', icon: Home },
  { path: '/perfil', label: 'Perfil', icon: User },
  { path: '/equipo', label: 'Equipo', icon: Users },
  { path: '/caja', label: 'Caja', icon: Box },
  { path: '/pokedex', label: 'Pokédex', icon: BookOpen },
  { path: '/combate', label: 'Combate', icon: Sword },
  { path: '/config', label: 'Config', icon: Settings },
];

export function Layout() {

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-pokemon-red text-white shadow-lg sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <NavLink to="/" className="flex items-center gap-2 font-bold text-xl">
              <span className="text-yellow-300">⚡</span>
              <span>PokéD&D</span>
            </NavLink>
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map(item => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => clsx(
                    'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'text-white/80 hover:bg-white/10'
                  )}
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
          {/* Mobile nav */}
          <div className="md:hidden border-t border-white/20 pt-2 pb-3">
            <div className="grid grid-cols-4 gap-1">
              {navItems.slice(0, 4).map(item => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => clsx(
                    'flex flex-col items-center gap-1 px-2 py-2 rounded-lg text-xs transition-colors',
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'text-white/80 hover:bg-white/10'
                  )}
                >
                  <item.icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1 mt-1">
              {navItems.slice(4).map(item => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => clsx(
                    'flex flex-col items-center gap-1 px-2 py-2 rounded-lg text-xs transition-colors',
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'text-white/80 hover:bg-white/10'
                  )}
                >
                  <item.icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-6 pb-24">
        <Outlet />
      </main>

      {/* Mobile bottom nav */}
      <footer className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50">
        <div className="grid grid-cols-4">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => clsx(
                'flex flex-col items-center gap-1 py-2 text-xs transition-colors',
                isActive
                  ? 'text-pokemon-red'
                  : 'text-gray-500'
              )}
            >
              <item.icon className="w-6 h-6" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      </footer>
    </div>
  );
}