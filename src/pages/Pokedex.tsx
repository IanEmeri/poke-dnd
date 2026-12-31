import { useState, useEffect } from 'react';
import { Search, Eye, CheckCircle, Lock } from 'lucide-react';
import { clsx } from 'clsx';
import { loadPokemonData } from '../data/pokemon';
import type { PokemonData } from '../data/pokemon';
import { db } from '../db';
import type { PokedexEntry } from '../db';
import { getActiveProfile } from '../db';
import { getPokemonSprite, getSilhouetteSprite } from '../utils/sprites';

export function Pokedex() {
  const [pokemonData, setPokemonData] = useState<PokemonData[]>([]);
  const [pokedex, setPokedex] = useState<PokedexEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'seen' | 'caught' | 'missing'>('all');
  const [selectedPokemon, setSelectedPokemon] = useState<PokemonData | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [profile, setProfile] = useState<{ settings?: { useAnimatedSprites: boolean }; backgrounds?: { pokedex?: string } } | null>(null);

  useEffect(() => {
    const loadData = async () => {
      const profile = await getActiveProfile();
      const profileId = profile?.id || 1;
      const data = await loadPokemonData();
      setPokemonData(data);
      const p = await db.pokedex.where('profileId').equals(profileId).toArray();
      setPokedex(p);
      if (profile) setProfile(profile);
    };
    loadData();
  }, []);

  const getEntry = (id: number) => pokedex.find(e => e.pokemonId === id);
  const isSeen = (id: number) => getEntry(id)?.seen ?? false;
  const isCaught = (id: number) => getEntry(id)?.caught ?? false;

  const filtered = pokemonData
    .filter(p => p.nombre.toLowerCase().includes(searchQuery.toLowerCase()))
    .filter(p => {
      if (filterStatus === 'all') return true;
      if (filterStatus === 'seen') return isSeen(p.id);
      if (filterStatus === 'caught') return isCaught(p.id);
      if (filterStatus === 'missing') return !isSeen(p.id);
      return true;
    });

  const toggleSeen = async (id: number) => {
    const profile = await getActiveProfile();
    const profileId = profile?.id || 1;
    const entry = getEntry(id);
    if (entry) {
      await db.pokedex.update(entry.id!, { seen: !entry.seen, lastSeenAt: new Date() });
      setPokedex(prev => prev.map(e => e.id === entry.id ? { ...e, seen: !e.seen, lastSeenAt: new Date() } : e));
    } else {
      await db.pokedex.add({ profileId, pokemonId: id, seen: true, caught: false, caughtCount: 0, lastSeenAt: new Date() });
      setPokedex(prev => [...prev, { profileId, pokemonId: id, seen: true, caught: false, caughtCount: 0, lastSeenAt: new Date() }]);
    }
  };

  const toggleCaught = async (id: number) => {
    const profile = await getActiveProfile();
    const profileId = profile?.id || 1;
    const entry = getEntry(id);
    if (entry) {
      const newCaught = !entry.caught;
      await db.pokedex.update(entry.id!, {
        caught: newCaught,
        seen: newCaught ? true : entry.seen, // Si se captura, también se marca como visto
        caughtCount: newCaught ? entry.caughtCount + 1 : entry.caughtCount,
        firstCaughtAt: newCaught && !entry.firstCaughtAt ? new Date() : entry.firstCaughtAt
      });
      setPokedex(prev => prev.map(e => e.id === entry.id ? { ...e, caught: newCaught, seen: newCaught ? true : e.seen, caughtCount: newCaught ? e.caughtCount + 1 : e.caughtCount } : e));
    } else {
      await db.pokedex.add({ profileId, pokemonId: id, seen: true, caught: true, caughtCount: 1, firstCaughtAt: new Date(), lastSeenAt: new Date() });
      setPokedex(prev => [...prev, { profileId, pokemonId: id, seen: true, caught: true, caughtCount: 1, firstCaughtAt: new Date(), lastSeenAt: new Date() }]);
    }
  };

  const seenCount = pokedex.filter(e => e.seen).length;
  const caughtCount = pokedex.filter(e => e.caught).length;
  const total = pokemonData.length;
  const useAnimatedSprites = profile?.settings?.useAnimatedSprites ?? true;
  const backgroundImage = profile?.backgrounds?.pokedex;

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-4 bg-[#FDF6E2] min-h-screen text-[#2D2D2D] border-4 border-[#8B5A2B] rounded-lg shadow-2xl" style={backgroundImage ? { backgroundImage: `url(${backgroundImage})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' } : {}}>
      {/* Medieval Header Title */}
      <div className="text-center border-b-2 border-[#8B5A2B] pb-4">
        <h1 className="text-3xl font-bold tracking-wider text-[#5C2C16] uppercase font-serif">Códice de Bestias (Pokédex)</h1>
        <p className="text-sm italic text-[#7C5A3B]">Registro oficial de criaturas del reino</p>
      </div>

      {/* Header stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-[#F4E4BC] p-4 rounded border-2 border-[#A0522D] text-center shadow-inner">
          <div className="text-3xl font-bold text-[#000080]">{seenCount}</div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#5C2C16]">Vistos</div>
        </div>
        <div className="bg-[#F4E4BC] p-4 rounded border-2 border-[#A0522D] text-center shadow-inner">
          <div className="text-3xl font-bold text-[#2E8B57]">{caughtCount}</div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#5C2C16]">Capturados</div>
        </div>
        <div className="bg-[#F4E4BC] p-4 rounded border-2 border-[#A0522D] text-center shadow-inner">
          <div className="text-3xl font-bold text-[#8B0000]">{Math.round((caughtCount / total) * 100)}%</div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#5C2C16]">Descubierto</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-[#F4E4BC] p-4 rounded border-2 border-[#A0522D] shadow-inner space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7C5A3B] w-5 h-5" />
          <input
            type="text"
            placeholder="Buscar criatura por nombre..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-[#FCF9F0] border-2 border-[#8B5A2B] rounded focus:ring-2 focus:ring-[#8B0000] text-[#2D2D2D]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value as any)} className="px-3 py-2 bg-[#FCF9F0] border-2 border-[#8B5A2B] rounded text-sm text-[#2D2D2D]">
            <option value="all">Todas las entradas</option>
            <option value="caught">Capturadas</option>
            <option value="seen">Vistas</option>
            <option value="missing">Desconocidas</option>
          </select>
          <button onClick={() => setViewMode(v => v === 'grid' ? 'list' : 'grid')} className="px-3 py-2 bg-[#FCF9F0] border-2 border-[#8B5A2B] rounded text-sm font-semibold hover:bg-[#F4E4BC]">
            {viewMode === 'grid' ? 'Vista Lista' : 'Vista Cuadrícula'}
          </button>
        </div>
      </div>

      {/* Grid/List */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {filtered.slice(0, 48).map(p => {
            const entry = getEntry(p.id);
            return (
              <PokedexCard
                key={p.id}
                pokemon={p}
                entry={entry}
                onToggleSeen={() => toggleSeen(p.id)}
                onToggleCaught={() => toggleCaught(p.id)}
                onClick={() => isCaught(p.id) && setSelectedPokemon(p)}
                useAnimatedSprites={useAnimatedSprites}
              />
            );
          })}
          {filtered.length > 48 && (
            <div className="col-span-full text-center py-4 text-sm text-[#7C5A3B]">
              Mostrando 48 de {filtered.length} criaturas. Usa la búsqueda para encontrar específicas.
            </div>
          )}
        </div>
      ) : (
        <div className="bg-[#F4E4BC] rounded border-2 border-[#A0522D] overflow-hidden">
          <div className="px-4 py-3 border-b-2 border-[#A0522D] bg-[#EEDC82] grid grid-cols-12 gap-2 text-xs font-bold uppercase text-[#5C2C16]">
            <span className="col-span-2">Nº</span>
            <span className="col-span-4">Criatura</span>
            <span className="col-span-3">Estado</span>
            <span className="col-span-3 text-right">Acción</span>
          </div>
          <div className="divide-y divide-[#D2B48C]">
            {filtered.map(p => {
              const entry = getEntry(p.id);
              return (
                <PokedexRow
                  key={p.id}
                  pokemon={p}
                  entry={entry}
                  onToggleSeen={() => toggleSeen(p.id)}
                  onToggleCaught={() => toggleCaught(p.id)}
                  onClick={() => isCaught(p.id) && setSelectedPokemon(p)}
                  useAnimatedSprites={useAnimatedSprites}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Modal detalle (Solo si está capturado) */}
      {selectedPokemon && (
        <PokedexDetailModal
          pokemon={selectedPokemon}
          onClose={() => setSelectedPokemon(null)}
          useAnimatedSprites={useAnimatedSprites}
        />
      )}
    </div>
  );
}

function PokedexCard({ pokemon, entry, onToggleSeen, onToggleCaught, onClick, useAnimatedSprites = true }: any) {
  const seen = entry?.seen ?? false;
  const caught = entry?.caught ?? false;
  const spriteUrl = getPokemonSprite(pokemon.id, { animated: useAnimatedSprites });
  const silhouetteUrl = getSilhouetteSprite(pokemon.id);

  return (
    <div
      onClick={onClick}
      className={clsx(
        'p-3 rounded border-2 transition-all relative flex flex-col items-center cursor-pointer',
        caught ? 'bg-[#FCF9F0] border-[#8B5A2B] shadow hover:bg-[#FFF8DC]' :
        seen ? 'bg-[#E5D3B3] border-[#A0522D]' : 'bg-[#2D2D2D] border-[#1A1A1A] opacity-80'
      )}
    >
      <div className="absolute top-1 right-1 flex gap-1 z-10">
        <button onClick={e => { e.stopPropagation(); onToggleSeen(); }} className={clsx('p-1 rounded text-xs', seen ? 'text-blue-900 bg-blue-200' : 'text-gray-400 bg-gray-700')} title="Marcar Visto">
          <Eye className="w-3 h-3" />
        </button>
        <button onClick={e => { e.stopPropagation(); onToggleCaught(); }} className={clsx('p-1 rounded text-xs', caught ? 'text-green-900 bg-green-200' : 'text-gray-400 bg-gray-700')} title="Marcar Capturado">
          <CheckCircle className="w-3 h-3" />
        </button>
      </div>

      <div className="text-center w-full min-h-[120px]">
        <div className="my-2 relative min-h-[96px]">
          {caught ? (
            <img
              src={spriteUrl}
              alt={pokemon.nombre}
              className="w-24 h-24 mx-auto image-rendering-pixelated object-contain"
              loading="lazy"
              onError={(e) => {
                // Fallback a sprite estático si falla el animado
                (e.target as HTMLImageElement).src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`;
              }}
            />
          ) : (
            <img
              src={silhouetteUrl}
              alt="??"
              className="w-24 h-24 mx-auto brightness-0 contrast-200 opacity-30 image-rendering-pixelated object-contain"
              loading="lazy"
              onError={(e) => {
                (e.target as HTMLImageElement).src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`;
              }}
            />
          )}
        </div>
        <div className={clsx('font-serif font-bold text-sm truncate', caught ? 'text-[#2D2D2D]' : 'text-gray-400')}>
          {caught ? pokemon.nombre : '???'}
        </div>
        <div className="text-xs font-mono text-[#7C5A3B]">#{pokemon.id.toString().padStart(4, '0')}</div>
      </div>

      {!caught && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <Lock className="w-6 h-6 text-gray-500 opacity-50" />
        </div>
      )}
    </div>
  );
}

function PokedexRow({ pokemon, entry, onToggleSeen, onToggleCaught, onClick, useAnimatedSprites = true }: any) {
  const seen = entry?.seen ?? false;
  const caught = entry?.caught ?? false;
  const spriteUrl = getPokemonSprite(pokemon.id, { animated: useAnimatedSprites });
  const silhouetteUrl = getSilhouetteSprite(pokemon.id);

  return (
    <div onClick={onClick} className={clsx('p-3 grid grid-cols-12 gap-2 items-center cursor-pointer hover:bg-[#F4E4BC]', caught ? '' : 'opacity-70')}>
      <div className="col-span-2 font-mono text-sm text-[#7C5A3B]">#{pokemon.id.toString().padStart(4, '0')}</div>
      <div className="col-span-4 flex items-center gap-2">
        {caught ? (
          <img
            src={spriteUrl}
            alt={pokemon.nombre}
            className="w-10 h-10 image-rendering-pixelated object-contain"
            onError={(e) => {
              (e.target as HTMLImageElement).src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`;
            }}
          />
        ) : (
          <img
            src={silhouetteUrl}
            alt="??"
            className="w-10 h-10 brightness-0 contrast-200 opacity-30 image-rendering-pixelated object-contain"
            onError={(e) => {
              (e.target as HTMLImageElement).src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`;
            }}
          />
        )}
        <span className={clsx('font-serif font-semibold', caught ? 'text-[#2D2D2D]' : 'text-gray-500')}>{caught ? pokemon.nombre : '???'}</span>
      </div>
      <div className="col-span-3 text-sm">
        {caught ? <span className="text-[#2E8B57] font-bold">Capturado</span> : seen ? <span className="text-[#000080]">Visto</span> : <span className="text-gray-500">Desconocido</span>}
      </div>
      <div className="col-span-3 flex justify-end gap-1">
        <button onClick={e => { e.stopPropagation(); onToggleSeen(); }} className={clsx('px-2 py-1 text-xs rounded border', seen ? 'bg-blue-100 text-blue-900 border-blue-300' : 'bg-gray-200 text-gray-700')}>Visto</button>
        <button onClick={e => { e.stopPropagation(); onToggleCaught(); }} className={clsx('px-2 py-1 text-xs rounded border', caught ? 'bg-green-100 text-green-900 border-green-300' : 'bg-gray-200 text-gray-700')}>Capturado</button>
      </div>
    </div>
  );
}

function PokedexDetailModal({ pokemon, onClose, useAnimatedSprites = true }: any) {
  const animatedUrl = getPokemonSprite(pokemon.id, { animated: useAnimatedSprites });

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 font-serif">
      <div className="bg-[#FDF6E2] border-4 border-[#8B5A2B] rounded-lg max-w-xl w-full max-h-[85vh] flex flex-col shadow-2xl">
        <div className="p-4 border-b-2 border-[#8B5A2B] flex justify-between items-center bg-[#F4E4BC]">
          <div className="flex items-center gap-3">
            <img src={animatedUrl} alt={pokemon.nombre} className="w-20 h-20 image-rendering-pixelated" />
            <div>
              <h2 className="text-xl font-bold text-[#5C2C16]">{pokemon.nombre}</h2>
              <div className="text-xs text-[#7C5A3B]">Nº {pokemon.id.toString().padStart(4, '0')} • Generación {pokemon.gen} • Etapa {pokemon.etapa}/{pokemon.total_etapas}</div>
            </div>
          </div>
          <button onClick={onClose} className="text-2xl font-bold text-[#5C2C16] hover:text-red-700">×</button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4 text-[#2D2D2D]">
          <div className="bg-[#FCF9F0] border-2 border-[#D2B48C] rounded p-4">
            <h3 className="font-bold text-[#5C2C16] mb-2">Atributos D&D</h3>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-[#F4E4BC] p-2 rounded border border-[#A0522D]">
                <div className="text-xl font-bold text-[#8B0000]">{pokemon.defensa}</div>
                <div className="text-xs text-[#7C5A3B]">Defensa Base</div>
              </div>
              <div className="bg-[#F4E4BC] p-2 rounded border border-[#A0522D]">
                <div className="text-xl font-bold text-[#000080]">{pokemon.total_etapas}</div>
                <div className="text-xs text-[#7C5A3B]">Etapas Evolutivas</div>
              </div>
              <div className="bg-[#F4E4BC] p-2 rounded border border-[#A0522D]">
                <div className="text-xl font-bold text-[#2E8B57]">{pokemon.etapa}</div>
                <div className="text-xs text-[#7C5A3B]">Etapa Actual</div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-bold text-[#5C2C16] mb-2">Línea de Evolución</h3>
            <div className="space-y-2">
              {pokemon.evoluciones.map((evo: any, i: number) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-[#FCF9F0] border border-[#D2B48C] rounded">
                  <img src={getPokemonSprite(evo.target_id, { animated: true })} alt={evo.target_name} className="w-12 h-12 image-rendering-pixelated" />
                  <div className="flex-1">
                    <div className="font-bold">{evo.target_name}</div>
                    <div className="text-xs text-[#7C5A3B]">
                      {evo.metodo === 'piedra' ? `💎 Piedra: ${evo.piedra}` :
                       evo.metodo === 'intercambio' ? '🔄 Intercambio requerido' :
                       evo.metodo === 'amistad' ? '💚 Amistad requerida' :
                       `📈 ${evo.nivel_regla}`}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}