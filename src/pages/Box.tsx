import { useState, useEffect } from 'react';
import { Search, ChevronUp, ChevronDown } from 'lucide-react';
import { clsx } from 'clsx';
import { db } from '../db';
import type { PokemonInBox } from '../db';
import { loadPokemonData } from '../data/pokemon';
import type { PokemonData } from '../data/pokemon';
import { getActiveProfile } from '../db';
import { getPokemonSprite } from '../utils/sprites';

// Calcular HP máximo según nivel y CON del entrenador (regla del juego B3)
// Vida base = 10 + 5 × nivel. CON suma +5 PS por punto de modificador.
function calculateMaxHP(level: number, conModifier: number): number {
  const baseHP = 10 + 5 * level;
  const conBonus = conModifier * 5;
  return Math.max(1, baseHP + conBonus);
}

export function Box() {
  const [box, setBox] = useState<PokemonInBox[]>([]);
  const [pokemonData, setPokemonData] = useState<PokemonData[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'caughtAt' | 'level' | 'pokemonId'>('caughtAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [profile, setProfile] = useState<{ backgrounds?: { box?: string }; settings?: { useAnimatedSprites: boolean }; attributes?: { con: number } } | null>(null);

  useEffect(() => {
    const loadData = async () => {
      const profile = await getActiveProfile();
      const profileId = profile?.id || 1;
      const b = await db.box.where('profileId').equals(profileId).toArray();
      setBox(b);
      const data = await loadPokemonData();
      setPokemonData(data);
      if (profile) setProfile(profile);
    };
    loadData();
  }, []);

  const filteredBox = box
    .filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                 p.speciesName.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      if (sortBy === 'pokemonId') return dir * (a.pokemonId - b.pokemonId);
      if (sortBy === 'level') return dir * (a.level - b.level);
      return dir * (new Date(a.caughtAt).getTime() - new Date(b.caughtAt).getTime());
    });

  const useAnimatedSprites = profile?.settings?.useAnimatedSprites ?? true;
  const backgroundImage = profile?.backgrounds?.box;

  const releasePokemon = async (id: number) => {
    if (confirm('¿Liberar a este Pokémon? No se puede deshacer.')) {
      await db.box.delete(id);
      setBox(prev => prev.filter(p => p.id !== id));
    }
  };

  const moveToTeam = async (p: PokemonInBox) => {
    const profile = await getActiveProfile();
    const profileId = profile?.id || 1;
    // Obtener el teamId activo
    const activeSetup = await db.teamSetups.where({ profileId, isActive: true }).first();
    const activeTeamId = activeSetup?.id || 1;
    // Verificar si hay espacio en el equipo
    const team = await db.team.where({ profileId, teamId: activeTeamId }).toArray();
    if (team.length >= 6) {
      alert('El equipo está lleno (máx 6).');
      return;
    }
    // Recalcular HP al mover al equipo (usa CON del entrenador)
    const conMod = profile ? Math.floor((profile.attributes.con - 10) / 2) : 0;
    const maxHP = calculateMaxHP(p.level, conMod);
    const hpRatio = p.hp.max > 0 ? p.hp.current / p.hp.max : 1;
    const currentHP = Math.round(maxHP * hpRatio);
    // Mover a equipo
    await db.box.delete(p.id!);
    await db.team.add({
      profileId,
      teamId: activeTeamId,
      pokemonId: p.pokemonId,
      name: p.name,
      speciesName: p.speciesName,
      level: p.level,
      hp: { current: currentHP, max: maxHP },
      defense: p.defense,
      moves: p.moves,
      status: p.status,
      statStages: p.statStages,
      heldItem: p.heldItem,
      ethersUsed: 0,
      slot: team.length,
      isActive: team.length === 0,
    });
    setBox(prev => prev.filter(b => b.id !== p.id));
  };

  return (
    <div className="space-y-6" style={backgroundImage ? { backgroundImage: `url(${backgroundImage})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' } : {}}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Caja Pokémon</h1>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Buscar..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pokemon-red w-64"
            />
          </div>
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value as any)}
            className="px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pokemon-red text-sm"
          >
            <option value="caughtAt">Por captura</option>
            <option value="level">Por nivel</option>
            <option value="pokemonId">Por Pokédex</option>
          </select>
          <button onClick={() => setSortDir(d => d === 'asc' ? 'desc' : 'asc')} className="px-3 py-2 border border-gray-300 rounded-xl hover:bg-gray-50">
            {sortDir === 'asc' ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </button>
          <button onClick={() => setViewMode(v => v === 'grid' ? 'list' : 'grid')} className="px-3 py-2 border border-gray-300 rounded-xl hover:bg-gray-50">
            {viewMode === 'grid' ? '⬚' : '☰'}
          </button>
        </div>
      </div>

      <div className="text-sm text-gray-500">
        {box.length} Pokémon guardados
      </div>

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredBox.map(p => {
            const species = pokemonData.find(sp => sp.id === p.pokemonId);
            return (
              <BoxPokemonCard
                key={p.id}
                pokemon={p}
                species={species}
                onRelease={() => releasePokemon(p.id!)}
                onMoveToTeam={() => moveToTeam(p)}
                onEdit={() => setEditingId(p.id!)}
                editing={editingId === p.id}
                onSaveEdit={(updates: Partial<PokemonInBox>) => {
                  db.box.update(p.id!, updates);
                  setEditingId(null);
                }}
                useAnimatedSprites={useAnimatedSprites}
                profile={profile}
              />
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 border-b bg-gray-50 grid grid-cols-12 gap-2 text-xs font-semibold text-gray-500">
            <span className="col-span-2">Pokémon</span>
            <span>Nv</span>
            <span>PS</span>
            <span>Def</span>
            <span className="col-span-2">Movimientos</span>
            <span className="col-span-2">Estado</span>
            <span className="col-span-2">Captura</span>
            <span className="col-span-2">Acciones</span>
          </div>
          <div className="divide-y divide-gray-100">
            {filteredBox.map(p => {
              const species = pokemonData.find(sp => sp.id === p.pokemonId);
              return (
                <BoxPokemonRow
                  key={p.id}
                  pokemon={p}
                  species={species}
                  onRelease={() => releasePokemon(p.id!)}
                  onMoveToTeam={() => moveToTeam(p)}
                  onEdit={() => setEditingId(p.id!)}
                  editing={editingId === p.id}
                  onSaveEdit={(updates: Partial<PokemonInBox>) => {
                    db.box.update(p.id!, updates);
                    setEditingId(null);
                  }}
                  useAnimatedSprites={useAnimatedSprites}
                  profile={profile}
                />
              );
            })}
          </div>
        </div>
      )}

      {filteredBox.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">La caja está vacía</p>
          <p className="text-sm text-gray-400 mt-1">Los Pokémon capturados aparecerán aquí</p>
        </div>
      )}
    </div>
  );
}

function BoxPokemonCard({ pokemon, onRelease, onMoveToTeam, onEdit, editing, onSaveEdit, useAnimatedSprites = true, profile }: any) {
  const hpPercent = (pokemon.hp.current / pokemon.hp.max) * 100;
  const hpColor = hpPercent > 50 ? 'bg-pokemon-green' : hpPercent > 20 ? 'bg-pokemon-yellow' : 'bg-pokemon-red';
  const spriteUrl = getPokemonSprite(pokemon.pokemonId, { animated: useAnimatedSprites });
  const conMod = profile ? Math.floor((profile.attributes.con - 10) / 2) : 0;

  if (editing) {
    return (
      <div className="bg-white border-2 border-pokemon-red rounded-2xl p-3">
        <input
          type="text"
          defaultValue={pokemon.name}
          onBlur={e => onSaveEdit({ name: (e.target as HTMLInputElement).value })}
          onKeyDown={e => e.key === 'Enter' && onSaveEdit({ name: (e.target as HTMLInputElement).value })}
          className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-pokemon-red"
          autoFocus
        />
        <div className="flex gap-1 mt-2">
          <button onClick={() => onSaveEdit({ level: pokemon.level + 1, hp: { current: calculateMaxHP(pokemon.level + 1, conMod), max: calculateMaxHP(pokemon.level + 1, conMod) } })} className="flex-1 text-xs py-1 bg-pokemon-green text-white rounded">+Nv</button>
          <button onClick={() => onSaveEdit({ level: Math.max(1, pokemon.level - 1), hp: { current: calculateMaxHP(Math.max(1, pokemon.level - 1), conMod), max: calculateMaxHP(Math.max(1, pokemon.level - 1), conMod) } })} className="flex-1 text-xs py-1 bg-pokemon-red text-white rounded">-Nv</button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-3 hover:shadow-md transition-shadow min-h-[140px]">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <img
            src={spriteUrl}
            alt={pokemon.speciesName}
            className="w-10 h-10 image-rendering-pixelated object-contain flex-shrink-0"
            onError={(e) => {
              (e.target as HTMLImageElement).src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.pokemonId}.png`;
            }}
          />
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-gray-900 truncate">{pokemon.name}</div>
            {pokemon.name !== pokemon.speciesName && <div className="text-xs text-gray-500 truncate">{pokemon.speciesName}</div>}
            <div className="text-xs text-gray-400">#{pokemon.pokemonId.toString().padStart(4, '0')}</div>
          </div>
        </div>
        <div className="flex gap-1.5 flex-shrink-0 ml-2">
          <button onClick={onMoveToTeam} className="p-1.5 text-pokemon-blue hover:bg-pokemon-blue/10 rounded-lg transition-colors" title="Al equipo">↑</button>
          <button onClick={onEdit} className="p-1.5 text-gray-400 hover:text-pokemon-blue rounded-lg hover:bg-gray-100 transition-colors" title="Editar">✎</button>
          <button onClick={onRelease} className="p-1.5 text-gray-400 hover:text-pokemon-red rounded-lg hover:bg-gray-100 transition-colors" title="Liberar">🗑</button>
        </div>
      </div>

      <div className="flex items-center gap-2 text-sm text-gray-600">
        <span>Nv.{pokemon.level}</span>
        <span>•</span>
        <span>Def {pokemon.defense}</span>
      </div>

      <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
        <div className={clsx('h-full rounded-full', hpColor)} style={{ width: `${hpPercent}%` }} />
      </div>
      <div className="text-xs text-gray-500 mt-1">{pokemon.hp.current}/{pokemon.hp.max} PS</div>

      {pokemon.status && (
        <span className="inline-block mt-2 px-2 py-0.5 bg-pokemon-red/10 text-pokemon-red text-xs rounded-full">
          {pokemon.status}
        </span>
      )}

      {pokemon.heldItem && (
        <div className="mt-2 text-xs text-gray-500">🎒 {pokemon.heldItem}</div>
      )}
    </div>
  );
}

function BoxPokemonRow({ pokemon, onRelease, onMoveToTeam, onEdit, editing, onSaveEdit, useAnimatedSprites = true, profile }: any) {
  const spriteUrl = getPokemonSprite(pokemon.pokemonId, { animated: useAnimatedSprites });
  const conMod = profile ? Math.floor((profile.attributes.con - 10) / 2) : 0;
  if (editing) {
    const [editLevel, setEditLevel] = useState(pokemon.level);
    const newMaxHP = calculateMaxHP(editLevel, conMod);
    return (
      <div className="p-2 bg-pokemon-red/5">
        <input
          type="text"
          defaultValue={pokemon.name}
          onBlur={e => onSaveEdit({ name: (e.target as HTMLInputElement).value })}
          className="col-span-2 px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-pokemon-red"
          autoFocus
        />
        <input
          type="number"
          value={editLevel}
          onChange={e => setEditLevel(parseInt(e.target.value) || 1)}
          className="px-2 py-1 border border-gray-300 rounded text-sm"
        />
        <div className="col-span-2 text-xs text-gray-500">PS máx: {newMaxHP}</div>
        <button onClick={() => onSaveEdit({ level: editLevel, hp: { current: newMaxHP, max: newMaxHP } })} className="col-span-2 text-xs py-1 bg-pokemon-green text-white rounded">Guardar</button>
      </div>
    );
  }

  return (
    <div className="p-3 hover:bg-gray-50 grid grid-cols-12 gap-2 items-center min-h-[48px]">
      <div className="col-span-3 flex items-center gap-2 min-w-0">
        <img
          src={spriteUrl}
          alt={pokemon.speciesName}
          className="w-8 h-8 image-rendering-pixelated object-contain flex-shrink-0"
          onError={(e) => {
            (e.target as HTMLImageElement).src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.pokemonId}.png`;
          }}
        />
        <div className="min-w-0">
          <span className="font-medium text-gray-900 truncate block">{pokemon.name}</span>
          {pokemon.name !== pokemon.speciesName && <span className="text-xs text-gray-500 truncate block">({pokemon.speciesName})</span>}
        </div>
      </div>
      <div className="text-center text-sm">Nv.{pokemon.level}</div>
      <div className="text-center text-sm">{pokemon.hp.current}/{pokemon.hp.max}</div>
      <div className="text-center text-sm">Def {pokemon.defense}</div>
      <div className="col-span-2 text-xs text-gray-500 truncate">
        {pokemon.moves.slice(0, 2).map((m: any) => m.name).join(', ') || '—'}
      </div>
      <div className="col-span-2">
        {pokemon.status ? (
          <span className="px-2 py-0.5 bg-pokemon-red/10 text-pokemon-red text-xs rounded-full">{pokemon.status}</span>
        ) : (
          <span className="text-gray-300">—</span>
        )}
      </div>
      <div className="col-span-2 text-xs text-gray-500">
        {new Date(pokemon.caughtAt).toLocaleDateString()}
      </div>
      <div className="col-span-2 flex gap-1.5 justify-end">
        <button onClick={onMoveToTeam} className="px-2.5 py-1 text-xs bg-pokemon-blue text-white rounded hover:bg-pokemon-blue/90">Equipo</button>
        <button onClick={onEdit} className="px-2.5 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50">Editar</button>
        <button onClick={onRelease} className="px-2.5 py-1 text-xs text-pokemon-red hover:bg-pokemon-red/10 rounded">Liberar</button>
      </div>
    </div>
  );
}