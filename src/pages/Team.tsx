import { useState, useEffect } from 'react';
import { Plus, Trash2, Edit, ChevronDown, ChevronUp } from 'lucide-react';
import { clsx } from 'clsx';
import { getActiveProfile } from '../db';
import { loadPokemonData } from '../data/pokemon';
import type { PokemonData } from '../data/pokemon';
import { db } from '../db';
import type { PokemonInTeam } from '../db';
import { getPokemonSprite } from '../utils/sprites';

const STAT_LABELS = {
  attack: 'ATQ Fís',
  specialAttack: 'ATQ Esp',
  defense: 'DEF',
  speed: 'VEL',
};

export function Team() {
  const [profile, setProfile] = useState<{ name: string; attributes: any } | null>(null);
  const [team, setTeam] = useState<PokemonInTeam[]>([]);
  const [pokemonData, setPokemonData] = useState<PokemonData[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Cargar perfil y equipo
  useEffect(() => {
    getActiveProfile().then(p => {
      if (p) setProfile(p);
    });
    const loadData = async () => {
      const t = await db.team.toArray();
      setTeam(t.sort((a, b) => a.slot - b.slot));
      const data = await loadPokemonData();
      setPokemonData(data);
    };
    loadData();
  }, []);

  // Guardar cambios en equipo
  const saveTeam = async (newTeam: PokemonInTeam[]) => {
    const profile = await getActiveProfile();
    const profileId = profile?.id || 1;
    await db.team.clear();
    await db.team.bulkPut(newTeam.map((p, i) => ({ ...p, profileId, slot: i })));
    const t = await db.team.toArray();
    setTeam(t.sort((a, b) => a.slot - b.slot));
  };

  const addPokemon = async (pkmn: PokemonData, nickname?: string) => {
    const profile = await getActiveProfile();
    const profileId = profile?.id || 1;
    const species = pokemonData.find(p => p.id === pkmn.id)!;
    const newMon: PokemonInTeam = {
      profileId,
      pokemonId: pkmn.id,
      name: nickname || pkmn.nombre,
      speciesName: pkmn.nombre,
      level: 5,
      hp: { current: 15 + (species.defensa === 10 ? 0 : 0), max: 15 },
      defense: species.defensa,
      moves: [],
      statStages: { attack: 0, specialAttack: 0, defense: 0, speed: 0 },
      ethersUsed: 0,
      slot: team.length,
      isActive: team.length === 0,
    };
    await saveTeam([...team, newMon]);

    // Marcar como visto y capturado en la Pokédex automáticamente
    const entry = await db.pokedex.where({ profileId, pokemonId: pkmn.id }).first();
    if (entry) {
      await db.pokedex.update(entry.id!, {
        seen: true,
        caught: true,
        caughtCount: entry.caughtCount + 1,
        firstCaughtAt: entry.firstCaughtAt || new Date(),
        lastSeenAt: new Date()
      });
    } else {
      await db.pokedex.add({
        profileId,
        pokemonId: pkmn.id,
        seen: true,
        caught: true,
        caughtCount: 1,
        firstCaughtAt: new Date(),
        lastSeenAt: new Date()
      });
    }

    setShowAddModal(false);
  };

  const removePokemon = (index: number) => {
    const newTeam = team.filter((_, i) => i !== index);
    saveTeam(newTeam);
  };

  const updatePokemon = (index: number, updates: Partial<PokemonInTeam>) => {
    const newTeam = [...team];
    newTeam[index] = { ...newTeam[index], ...updates };
    saveTeam(newTeam);
  };

  const changePP = (index: number, moveIndex: number, delta: number) => {
    const p = team[index];
    const move = p.moves[moveIndex];
    if (!move) return;
    const newPP = Math.max(0, Math.min(move.pp.max, move.pp.current + delta));
    const newMoves = [...p.moves];
    newMoves[moveIndex] = { ...move, pp: { ...move.pp, current: newPP } };
    updatePokemon(index, { moves: newMoves });
  };

  const reorderTeam = (fromIndex: number, toIndex: number) => {
    const newTeam = [...team];
    const [removed] = newTeam.splice(fromIndex, 1);
    newTeam.splice(toIndex, 0, removed);
    saveTeam(newTeam);
  };

  // Búsqueda para modal
  const filteredPokemon = pokemonData
    .filter(p => p.nombre.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Mi Equipo</h1>
        <button onClick={() => setShowAddModal(true)} className="bg-pokemon-red text-white px-4 py-2 rounded-xl font-semibold flex items-center gap-2 hover:bg-pokemon-red/90">
          <Plus className="w-5 h-5" />
          Añadir Pokémon
        </button>
      </div>

      {profile && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 mb-6">
          <div className="flex items-center gap-4">
            <div className="text-3xl font-bold text-pokemon-red">{profile.name}</div>
            <div className="flex gap-2 text-sm">
              {(['fue', 'des', 'con', 'int', 'sab', 'car'] as const).map(attr => (
                <span key={attr} className="px-2 py-1 bg-gray-100 rounded text-gray-700">
                  {attr.toUpperCase()} {profile.attributes[attr]} ({Math.floor((profile.attributes[attr] - 10) / 2) >= 0 ? '+' : ''}{Math.floor((profile.attributes[attr] - 10) / 2)})
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Equipo */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {team.map((p, i) => (
          <TeamPokemonCard
            key={p.id}
            pokemon={p}
            index={i}
            onPPChange={changePP}
            onRemove={() => removePokemon(i)}
            onEdit={() => setEditingIndex(i)}
            onMoveUp={() => i > 0 && reorderTeam(i, i - 1)}
            onMoveDown={() => i < team.length - 1 && reorderTeam(i, i + 1)}
            isActive={p.isActive}
          />
        ))}

        {/* Slot vacío */}
        {team.length < 6 && (
          <div className="col-span-1 md:col-span-1 lg:col-span-1 border-2 border-dashed border-gray-300 rounded-2xl p-8 text-center hover:border-pokemon-red hover:bg-pokemon-red/5 transition-colors cursor-pointer"
               onClick={() => setShowAddModal(true)}>
            <Plus className="w-12 h-12 text-gray-300 mx-auto mb-2" />
            <p className="text-gray-500">Slot vacío</p>
            <p className="text-xs text-gray-400 mt-1">Click para añadir</p>
          </div>
        )}
      </div>

      {team.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 mb-4">Tu equipo está vacío</p>
          <button onClick={() => setShowAddModal(true)} className="bg-pokemon-red text-white px-6 py-3 rounded-xl font-semibold hover:bg-pokemon-red/90">
            Añadir mi primer Pokémon
          </button>
        </div>
      )}

      {/* Modal añadir Pokémon */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[80vh] flex flex-col">
            <div className="p-4 border-b flex justify-between items-center sticky top-0 bg-white">
              <h2 className="text-xl font-bold">Añadir Pokémon</h2>
              <button onClick={() => setShowAddModal(false)} className="text-gray-500 hover:text-gray-700 text-2xl">×</button>
            </div>
            <div className="p-4 border-b">
              <input
                type="text"
                placeholder="Buscar Pokémon..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pokemon-red"
              />
            </div>
            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {filteredPokemon.slice(0, 50).map(p => (
                <button
                  key={p.id}
                  onClick={() => addPokemon(p)}
                  className="p-3 border border-gray-200 rounded-xl hover:border-pokemon-red hover:bg-pokemon-red/5 transition-colors text-left"
                >
                  <div className="font-semibold text-gray-900">{p.nombre}</div>
                  <div className="text-xs text-gray-500">Nº {p.id} • Gen {p.gen}</div>
                  <div className="text-xs text-gray-500">Etapa {p.etapa}/{p.total_etapas} • Def {p.defensa}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal editar Pokémon */}
      {editingIndex !== null && team[editingIndex] && (
        <EditPokemonModal
          pokemon={team[editingIndex]}
          onClose={() => setEditingIndex(null)}
          onSave={(updates: Partial<PokemonInTeam>) => updatePokemon(editingIndex, updates)}
        />
      )}
    </div>
  );
}

function TeamPokemonCard({
  pokemon,
  index,
  onPPChange,
  onRemove,
  onEdit,
  onMoveUp,
  onMoveDown,
  isActive,
}: any) {
  const hpPercent = (pokemon.hp.current / pokemon.hp.max) * 100;
  const hpColor = hpPercent > 50 ? 'bg-pokemon-green' : hpPercent > 20 ? 'bg-pokemon-yellow' : 'bg-pokemon-red';
  const spriteUrl = getPokemonSprite(pokemon.pokemonId, { animated: true });

  return (
    <div className={clsx('bg-white rounded-2xl border shadow-sm overflow-hidden', isActive && 'ring-2 ring-pokemon-red')}>
      {/* Header */}
      <div className={clsx('px-4 py-3 flex items-center justify-between', isActive ? 'bg-pokemon-red/10' : 'bg-gray-50')}>
        <div className="flex items-center gap-2">
          <img
            src={spriteUrl}
            alt={pokemon.speciesName}
            className="w-10 h-10 image-rendering-pixelated object-contain"
            onError={(e) => {
              (e.target as HTMLImageElement).src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.pokemonId}.png`;
            }}
          />
          <span className="text-sm font-bold text-pokemon-red">{index + 1}</span>
          <span className="font-semibold text-gray-900">{pokemon.name}</span>
          {pokemon.name !== pokemon.speciesName && (
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">{pokemon.speciesName}</span>
          )}
          {isActive && <span className="text-xs text-pokemon-red bg-pokemon-red/10 px-2 py-0.5 rounded">ACTIVO</span>}
        </div>
        <div className="flex items-center gap-1">
          <button onClick={onMoveUp} disabled={index === 0} className="p-1 text-gray-400 hover:text-pokemon-red disabled:opacity-30"><ChevronUp className="w-4 h-4" /></button>
          <button onClick={onMoveDown} disabled={false} className="p-1 text-gray-400 hover:text-pokemon-red"><ChevronDown className="w-4 h-4" /></button>
          <button onClick={onEdit} className="p-1 text-gray-400 hover:text-pokemon-blue"><Edit className="w-4 h-4" /></button>
          <button onClick={onRemove} className="p-1 text-gray-400 hover:text-pokemon-red"><Trash2 className="w-4 h-4" /></button>
        </div>
      </div>

      {/* Info */}
      <div className="px-4 pb-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Nv. {pokemon.level}</span>
          <span className="text-gray-600">Def {pokemon.defense}</span>
          {pokemon.heldItem && <span className="text-gray-600">🎒 {pokemon.heldItem}</span>}
        </div>

        {/* HP Bar */}
        <div className="mt-2">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-gray-600">PS</span>
            <span className="font-mono text-gray-900">{pokemon.hp.current} / {pokemon.hp.max}</span>
          </div>
          <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
            <div className={clsx('h-full rounded-full transition-all', hpColor)} style={{ width: `${hpPercent}%` }} />
          </div>
        </div>

        {/* Estados */}
        {(pokemon.status || pokemon.confusion || pokemon.trapped) && (
          <div className="mt-2 flex flex-wrap gap-1">
            {pokemon.status && (
              <span className="px-2 py-0.5 bg-pokemon-red/10 text-pokemon-red text-xs rounded-full">
                {pokemon.status}
              </span>
            )}
            {pokemon.confusion && (
              <span className="px-2 py-0.5 bg-pokemon-purple/10 text-pokemon-purple text-xs rounded-full">
                Confuso
              </span>
            )}
            {pokemon.trapped && (
              <span className="px-2 py-0.5 bg-pokemon-brown/10 text-pokemon-brown text-xs rounded-full">
                Atrapado
              </span>
            )}
          </div>
        )}

        {/* Subidas/bajadas */}
        <div className="mt-2">
          {(['attack', 'specialAttack', 'defense', 'speed'] as const).map(stat => {
            const val = pokemon.statStages[stat];
            if (val === 0) return null;
            return (
              <span key={stat} className={clsx('inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold mr-1 mb-1',
                val > 0 ? 'bg-pokemon-green/10 text-pokemon-green' : 'bg-pokemon-red/10 text-pokemon-red')}>
                {STAT_LABELS[stat]} {val > 0 ? '+' : ''}{val}
              </span>
            );
          })}
        </div>

        {/* Movimientos */}
        <div className="mt-3 border-t pt-3">
          <div className="font-semibold text-sm text-gray-900 mb-2">Movimientos</div>
          {pokemon.moves.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-2">Sin movimientos</p>
          ) : (
            pokemon.moves.map((move: any, mi: number) => (
              <div key={mi} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg mb-1">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className={clsx('w-2 h-2 rounded-full', move.category === 'physical' ? 'bg-pokemon-red' : move.category === 'special' ? 'bg-pokemon-blue' : 'bg-pokemon-yellow')} />
                  <span className="font-medium text-sm truncate">{move.name}</span>
                  <span className="text-xs text-gray-500">{move.type}</span>
                  <span className="text-xs text-gray-400">{move.baseDamage}</span>
                  {move.isSTAB && <span className="text-xs text-pokemon-yellow bg-pokemon-yellow/10 px-1.5 py-0.5 rounded">STAB</span>}
                </div>
                <div className="flex items-center gap-1 ml-2">
                  <button onClick={() => onPPChange(index, mi, -1)} className="p-1 text-gray-400 hover:text-pokemon-red text-xs">−</button>
                  <span className="font-mono text-sm w-12 text-center">{move.pp.current}/{move.pp.max}</span>
                  <button onClick={() => onPPChange(index, mi, 1)} className="p-1 text-gray-400 hover:text-pokemon-green text-xs">+</button>
                </div>
              </div>
            ))
          )}
          <button onClick={() => {}} className="w-full text-sm text-pokemon-red hover:text-pokemon-red/80 py-1">+ Añadir movimiento</button>
        </div>
      </div>
    </div>
  );
}

function EditPokemonModal({ pokemon, onClose, onSave }: any) {
  const [nickname, setNickname] = useState(pokemon.name);
  const [level, setLevel] = useState(pokemon.level);
  const [heldItem, setHeldItem] = useState(pokemon.heldItem || '');

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6">
        <h2 className="text-xl font-bold mb-4">Editar {pokemon.speciesName}</h2>
        <div className="space-y-4">
          <input
            type="text"
            value={nickname}
            onChange={e => setNickname(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pokemon-red"
            placeholder="Apodo"
          />
          <div>
            <label className="text-sm text-gray-600">Nivel</label>
            <input
              type="number"
              min="1"
              max="100"
              value={level}
              onChange={e => setLevel(parseInt(e.target.value) || 1)}
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pokemon-red mt-1"
            />
          </div>
          <div>
            <label className="text-sm text-gray-600">Objeto equipado</label>
            <input
              type="text"
              value={heldItem}
              onChange={e => setHeldItem(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pokemon-red mt-1"
              placeholder="Ej: Piedra Fuego, Cinturón Negro..."
            />
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="flex-1 px-4 py-2 border border-gray-300 rounded-xl font-semibold hover:bg-gray-50">
            Cancelar
          </button>
          <button onClick={() => { onSave({ name: nickname, level, heldItem: heldItem || undefined }); onClose(); }} className="flex-1 px-4 py-2 bg-pokemon-red text-white rounded-xl font-semibold hover:bg-pokemon-red/90">
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
}