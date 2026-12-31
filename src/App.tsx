import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Profile } from './pages/Profile';
import { Team } from './pages/Team';
import { Box } from './pages/Box';
import { Pokedex } from './pages/Pokedex';
import { Combat } from './pages/Combat';
import './index.css';

export default function App() {
  return (
    <BrowserRouter basename="/poke-dnd">
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/perfil" element={<Profile />} />
          <Route path="/equipo" element={<Team />} />
          <Route path="/caja" element={<Box />} />
          <Route path="/pokedex" element={<Pokedex />} />
          <Route path="/combate" element={<Combat />} />
          <Route path="/config" element={<div className="p-4 text-gray-500">Configuración (próximamente)</div>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}