import { NavLink } from 'react-router-dom';
import { clsx } from 'clsx';
import { Users, Box, BookOpen, Sword, Dice2, Heart, Zap, Shield } from 'lucide-react';

export function Home() {
  const stats = [
    { icon: Users, label: 'Equipo', desc: '6 Pokémon activos', path: '/equipo', color: 'bg-pokemon-red' },
    { icon: Box, label: 'Caja', desc: 'Pokémon guardados', path: '/caja', color: 'bg-pokemon-blue' },
    { icon: BookOpen, label: 'Pokédex', desc: '1025 especies', path: '/pokedex', color: 'bg-pokemon-green' },
    { icon: Sword, label: 'Combate', desc: 'Tracker completo', path: '/combate', color: 'bg-pokemon-purple' },
  ];

  const features = [
    { icon: Dice2, title: 'Sistema D&D 5e', desc: 'Atributos, iniciativa, subidas/bajadas, críticos' },
    { icon: Heart, title: 'HP/PP/Estados', desc: 'Tracking en tiempo real con guardado automático' },
    { icon: Zap, title: 'STAB y Tipos', desc: 'Efectividades, afinidades de clase, objetos' },
    { icon: Shield, title: 'Offline-first', desc: 'Funciona sin internet, datos en tu celular' },
  ];

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="text-center py-8">
        <div className="inline-flex items-center gap-3 bg-pokemon-red/10 text-pokemon-red px-6 py-3 rounded-full mb-6">
          <span className="text-3xl">⚡</span>
          <span className="font-bold text-lg">Pokémon × D&D</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
          Tu compañero de aventura <span className="text-pokemon-red">PokéD&D</span>
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Crea tu entrenador, gestiona tu equipo, rastrea combate y completa la Pokédex.
          Todo guardado localmente en tu celular — funciona sin internet.
        </p>
      </section>

      {/* Quick stats */}
      <section>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Acceso rápido</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map(s => (
            <NavLink
              key={s.path}
              to={s.path}
              className={clsx(
                'group p-5 rounded-2xl border border-gray-200 bg-white shadow-sm',
                'hover:shadow-lg hover:-translate-y-1 transition-all',
                'flex flex-col items-center text-center'
              )}
            >
              <div className={clsx('w-14 h-14 rounded-xl flex items-center justify-center mb-3', s.color)}>
                <s.icon className="w-7 h-7 text-white" />
              </div>
              <h3 className="font-semibold text-gray-900 group-hover:text-pokemon-red transition-colors">
                {s.label}
              </h3>
              <p className="text-sm text-gray-500 mt-1">{s.desc}</p>
            </NavLink>
          ))}
        </div>
      </section>

      {/* Features */}
      <section>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Características</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {features.map(f => (
            <div key={f.title} className="p-5 bg-white rounded-2xl border border-gray-200 shadow-sm flex gap-4">
              <div className="w-12 h-12 bg-pokemon-red/10 rounded-xl flex items-center justify-center flex-shrink-0">
                <f.icon className="w-6 h-6 text-pokemon-red" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">{f.title}</h3>
                <p className="text-sm text-gray-600 mt-1">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Rules summary */}
      <section className="bg-pokemon-red/5 border border-pokemon-red/20 rounded-2xl p-6">
        <h2 className="text-xl font-bold text-pokemon-red mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5" /> Reglas clave del sistema
        </h2>
        <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-700">
          <ul className="space-y-2">
            <li>• <strong>Golpe:</strong> d20 + mod vs Defensa (FUE=Físico, INT=Especial, CAR=Estado)</li>
            <li>• <strong>Piso/Techo:</strong> Defensa 12 → 1-5 falla, 6-12 medio, 13+ completo</li>
            <li>• <strong>Crítico 20:</strong> Daño normal + máx del dado base (+12 con 1d12)</li>
            <li>• <strong>Subidas:</strong> +4/+6/+8 daño por escalón según nivel</li>
          </ul>
          <ul className="space-y-2">
            <li>• <strong>Iniciativa:</strong> d20+DES una vez; ≥20 = turno extra rotativo</li>
            <li>• <strong>Estados:</strong> d20+atrib vs defensa propia; fallo = pierde turno</li>
            <li>• <strong>Evolución:</strong> Nivel 6/12 (3 etapas), Nivel 8 (2 etapas), Piedra, Intercambio, Amistad</li>
            <li>• <strong>Captura:</strong> Superar defensa + 3 intentos; DM tira dados según nivel</li>
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section className="text-center">
        <NavLink
          to="/perfil"
          className="inline-flex items-center gap-2 bg-pokemon-red text-white px-8 py-4 rounded-xl font-semibold text-lg hover:bg-pokemon-red/90 transition-colors shadow-lg"
        >
          <Dice2 className="w-5 h-5" />
          Crear mi entrenador
        </NavLink>
        <p className="text-sm text-gray-500 mt-3">Tus datos se quedan en tu dispositivo</p>
      </section>
    </div>
  );
}