import { useState, useEffect } from 'react';
import { Search, Eye, CheckCircle } from 'lucide-react';
import { clsx } from 'clsx';
import { loadPokemonData, POKEMON_TYPES } from '../data/pokemon';
import type { PokemonData } from '../data/pokemon';
import { db } from '../db';
import type { PokedexEntry } from '../db';

export function Pokedex() {
  const [pokemonData, setPokemonData] = useState<PokemonData[]>([]);
  const [pokedex, setPokedex] = useState<PokedexEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'seen' | 'caught' | 'missing'>('all');
  const [selectedPokemon, setSelectedPokemon] = useState<PokemonData | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    loadPokemonData().then(setPokemonData);
    db.pokedex.where('profileId').equals(1).toArray().then(p => setPokedex(p));
  }, []);

  const getEntry = (id: number) => pokedex.find(e => e.pokemonId === id);
  const isSeen = (id: number) => getEntry(id)?.seen ?? false;
  const isCaught = (id: number) => getEntry(id)?.caught ?? false;

  const filtered = pokemonData
    .filter(p => p.nombre.toLowerCase().includes(searchQuery.toLowerCase()))
    .filter(p => filterType === 'all' || (p as any).types?.includes(filterType)) // TODO: tipos reales
    .filter(p => {
      if (filterStatus === 'all') return true;
      if (filterStatus === 'seen') return isSeen(p.id);
      if (filterStatus === 'caught') return isCaught(p.id);
      if (filterStatus === 'missing') return !isSeen(p.id);
      return true;
    });

  const toggleSeen = async (id: number) => {
    const entry = getEntry(id);
    if (entry) {
      await db.pokedex.update(entry.id!, { seen: !entry.seen, lastSeenAt: new Date() });
      setPokedex(prev => prev.map(e => e.id === entry.id ? { ...e, seen: !e.seen, lastSeenAt: new Date() } : e));
    } else {
      await db.pokedex.add({ profileId: 1, pokemonId: id, seen: true, caught: false, caughtCount: 0, lastSeenAt: new Date() });
      setPokedex(prev => [...prev, { profileId: 1, pokemonId: id, seen: true, caught: false, caughtCount: 0, lastSeenAt: new Date() }]);
    }
  };

  const toggleCaught = async (id: number) => {
    const entry = getEntry(id);
    if (entry) {
      const newCaught = !entry.caught;
      await db.pokedex.update(entry.id!, { caught: newCaught, caughtCount: newCaught ? entry.caughtCount + 1 : entry.caughtCount, firstCaughtAt: newCaught && !entry.firstCaughtAt ? new Date() : entry.firstCaughtAt });
      setPokedex(prev => prev.map(e => e.id === entry.id ? { ...e, caught: newCaught, caughtCount: newCaught ? e.caughtCount + 1 : e.caughtCount, firstCaughtAt: newCaught && !e.firstCaughtAt ? new Date() : e.firstCaughtAt } : e));
    }
  };

  const seenCount = pokedex.filter(e => e.seen).length;
  const caughtCount = pokedex.filter(e => e.caught).length;
  const total = pokemonData.length;

  return (
    <div className="space-y-6">
      {/* Header stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm text-center">
          <div className="text-3xl font-bold text-pokemon-blue">{seenCount}</div>
          <div className="text-sm text-gray-500">Vistos</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm text-center">
          <div className="text-3xl font-bold text-pokemon-green">{caughtCount}</div>
          <div className="text-sm text-gray-500">Capturados</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm text-center">
          <div className="text-3xl font-bold text-pokemon-red">{Math.round((caughtCount / total) * 100)}%</div>
          <div className="text-sm text-gray-500">Completado</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Buscar Pokémon..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pokemon-red"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value as any)} className="px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pokemon-red text-sm">
            <option value="all">Todos</option>
            <option value="caught">Capturados</option>
            <option value="seen">Solo vistos</option>
            <option value="missing">Faltantes</option>
          </select>
          <select value={filterType} onChange={e => setFilterType(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pokemon-red text-sm">
            <option value="all">Todos los tipos</option>
            {POKEMON_TYPES.map((t: string) => <option key={t} value={t}>{t}</option>)}
          </select>
          <button onClick={() => setViewMode(v => v === 'grid' ? 'list' : 'grid')} className="px-3 py-2 border border-gray-300 rounded-xl hover:bg-gray-50">
            {viewMode === 'grid' ? '☰' : '⬚'}
          </button>
        </div>
      </div>

      {/* Grid/List */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2">
          {filtered.map(p => {
            const entry = getEntry(p.id);
            return (
              <PokedexCard
                key={p.id}
                pokemon={p}
                entry={entry}
                onToggleSeen={() => toggleSeen(p.id)}
                onToggleCaught={() => toggleCaught(p.id)}
                onClick={() => setSelectedPokemon(p)}
              />
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 border-b bg-gray-50 grid grid-cols-12 gap-2 text-xs font-semibold text-gray-500">
            <span className="col-span-2">#</span>
            <span className="col-span-3">Pokémon</span>
            <span className="col-span-2">Gen</span>
            <span className="col-span-2">Estado</span>
            <span className="col-span-3">Acciones</span>
          </div>
          <div className="divide-y divide-gray-100">
            {filtered.map(p => {
              const entry = getEntry(p.id);
              return (
                <PokedexRow
                  key={p.id}
                  pokemon={p}
                  entry={entry}
                  onToggleSeen={() => toggleSeen(p.id)}
                  onToggleCaught={() => toggleCaught(p.id)}
                  onClick={() => setSelectedPokemon(p)}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Modal detalle */}
      {selectedPokemon && (
        <PokedexDetailModal
          pokemon={selectedPokemon}
          entry={getEntry(selectedPokemon.id)}
          onClose={() => setSelectedPokemon(null)}
          onToggleSeen={() => toggleSeen(selectedPokemon.id)}
          onToggleCaught={() => toggleCaught(selectedPokemon.id)}
        />
      )}
    </div>
  );
}

function PokedexCard({ pokemon, entry, onToggleSeen, onToggleCaught, onClick }: any) {
  const seen = entry?.seen ?? false;
  const caught = entry?.caught ?? false;

  return (
    <button
      onClick={onClick}
      className={clsx('p-3 rounded-xl border transition-colors relative', seen ? 'bg-gray-50 border-gray-200' : 'bg-gray-100 border-gray-200 opacity-60')}
    >
      <div className="absolute top-1 right-1 flex gap-1">
        <button onClick={e => { e.stopPropagation(); onToggleSeen(); }} className={clsx('p-1 rounded', seen ? 'text-pokemon-blue bg-pokemon-blue/10' : 'text-gray-400')}>
          <Eye className="w-4 h-4" />
        </button>
        <button onClick={e => { e.stopPropagation(); onToggleCaught(); }} className={clsx('p-1 rounded', caught ? 'text-pokemon-green bg-pokemon-green/10' : 'text-gray-400')}>
          <CheckCircle className="w-4 h-4" />
        </button>
      </div>

      <div className="text-center">
        <div className="text-2xl mb-1">{getSpriteEmoji(pokemon.id)}</div>
        <div className="font-semibold text-gray-900 text-sm">{pokemon.nombre}</div>
        <div className="text-xs text-gray-500">#{pokemon.id.toString().padStart(4, '0')}</div>
      </div>

      {!seen && (
        <div className="absolute inset-0 bg-black/60 rounded-xl flex items-center justify-center">
          <span className="text-white font-bold">?</span>
        </div>
      )}
    </button>
  );
}

function PokedexRow({ pokemon, entry, onToggleSeen, onToggleCaught, onClick }: any) {
  const seen = entry?.seen ?? false;
  const caught = entry?.caught ?? false;

  return (
    <button onClick={onClick} className={clsx('p-3 hover:bg-gray-50 grid grid-cols-12 gap-2 items-center', seen ? '' : 'opacity-60')}>
      <div className="col-span-2 text-center font-mono text-gray-500">#{pokemon.id.toString().padStart(4, '0')}</div>
      <div className="col-span-3 flex items-center gap-3">
        <span className="text-2xl">{getSpriteEmoji(pokemon.id)}</span>
        <span className="font-medium text-gray-900">{pokemon.nombre}</span>
      </div>
      <div className="col-span-2 text-center text-sm text-gray-500">Gen {pokemon.gen}</div>
      <div className="col-span-2 flex items-center justify-center gap-2">
        <button onClick={e => { e.stopPropagation(); onToggleSeen(); }} className={clsx('p-1.5 rounded', seen ? 'text-pokemon-blue bg-pokemon-blue/10' : 'text-gray-400')}>
          <Eye className="w-4 h-4" />
        </button>
        <button onClick={e => { e.stopPropagation(); onToggleCaught(); }} className={clsx('p-1.5 rounded', caught ? 'text-pokemon-green bg-pokemon-green/10' : 'text-gray-400')}>
          <CheckCircle className="w-4 h-4" />
        </button>
        {caught && entry && entry.caughtCount > 1 && (
          <span className="text-xs text-pokemon-yellow bg-pokemon-yellow/10 px-2 py-0.5 rounded">x{entry.caughtCount}</span>
        )}
      </div>
    </button>
  );
}

function PokedexDetailModal({ pokemon, entry, onClose, onToggleSeen, onToggleCaught }: any) {
  const seen = entry?.seen ?? false;
  const caught = entry?.caught ?? false;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col">
        <div className="p-4 border-b flex justify-between items-center sticky top-0 bg-white">
          <div className="flex items-center gap-3">
            <span className="text-4xl">{getSpriteEmoji(pokemon.id)}</span>
            <div>
              <h2 className="text-xl font-bold">{pokemon.nombre}</h2>
              <div className="text-sm text-gray-500">#{pokemon.id.toString().padStart(4, '0')} • Gen {pokemon.gen} • Etapa {pokemon.etapa}/{pokemon.total_etapas}</div>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={onToggleSeen} className={clsx('px-3 py-1.5 rounded-lg text-sm font-medium', seen ? 'bg-pokemon-blue text-white' : 'bg-gray-100 text-gray-600')}>
              {seen ? 'Visto ✓' : 'Marcar visto'}
            </button>
            <button onClick={onToggleCaught} className={clsx('px-3 py-1.5 rounded-lg text-sm font-medium', caught ? 'bg-pokemon-green text-white' : 'bg-gray-100 text-gray-600')}>
              {caught ? 'Capturado ✓' : 'Capturar'}
            </button>
            <button onClick={onClose} className="p-2 text-gray-500 hover:text-gray-700">×</button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Stats */}
          <div className="bg-gray-50 rounded-xl p-4">
            <h3 className="font-semibold mb-3">Datos de evolución (D&D)</h3>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="bg-white p-3 rounded-lg">
                <div className="text-2xl font-bold text-pokemon-red">{pokemon.defensa}</div>
                <div className="text-xs text-gray-500">Defensa base</div>
              </div>
              <div className="bg-white p-3 rounded-lg">
                <div className="text-2xl font-bold text-pokemon-blue">{pokemon.total_etapas}</div>
                <div className="text-xs text-gray-500">Etapas totales</div>
              </div>
              <div className="bg-white p-3 rounded-lg">
                <div className="text-2xl font-bold text-pokemon-green">{pokemon.etapa}</div>
                <div className="text-xs text-gray-500">Etapa actual</div>
              </div>
            </div>
          </div>

          {/* Evoluciones */}
          <div>
            <h3 className="font-semibold mb-3">Línea evolutiva</h3>
            <div className="space-y-2">
              {pokemon.evoluciones.map((evo: any, i: number) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                  <span className="text-2xl">{getSpriteEmoji(evo.target_id)}</span>
                  <div className="flex-1">
                    <div className="font-medium">{evo.target_name}</div>
                    <div className="text-sm text-gray-500">
                      {evo.metodo === 'piedra' ? `💎 ${evo.piedra}` :
                       evo.metodo === 'intercambio' ? '🔄 Intercambio' :
                       evo.metodo === 'amistad' ? '💚 Amistad (100)' :
                       evo.metodo === 'objeto' ? `🎁 ${evo.piedra}` :
                       `📈 ${evo.nivel_regla}`}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Captura info */}
          {caught && entry && (
            <div className="bg-pokemon-green/5 border border-pokemon-green/20 rounded-xl p-4">
              <h3 className="font-semibold mb-2">Registro de captura</h3>
              <div className="grid grid-cols-3 gap-2 text-sm">
                <div>Veces capturado: <span className="font-bold">{entry.caughtCount}</span></div>
                <div>Primera vez: <span className="font-bold">{entry.firstCaughtAt ? new Date(entry.firstCaughtAt).toLocaleDateString() : '—'}</span></div>
                <div>Última vez: <span className="font-bold">{entry.lastSeenAt ? new Date(entry.lastSeenAt).toLocaleDateString() : '—'}</span></div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function getSpriteEmoji(id: number): string {
  // Placeholder - en producción usar sprites reales
  const emojis = ['🌱','🦎','🔥','💧','⚡','🌿','🐛','🦋','🐦','🐭','🐍','🐴','🐑','🐒','🐔','🦅','🦁','🐺','🐰','🐷','🐸','🐙','🐘','🦏','🦒','🦓','🦍','🦧','🦣','🦥','🦦','🦨','🦩','🦚','🦜','🦢','🦩','🦚','🦜','🦢'];
  return emojis[id % emojis.length] || '❓';
}