import { useState, useEffect } from 'react';
import { Plus, Trash2, Edit, ChevronDown, ChevronUp, FolderPlus, Users, Box } from 'lucide-react';
import { clsx } from 'clsx';
import { getActiveProfile } from '../db';
import { loadPokemonData } from '../data/pokemon';
import type { PokemonData } from '../data/pokemon';
import { db } from '../db';
import type { PokemonInTeam, TeamSetup } from '../db';
import { getPokemonSprite } from '../utils/sprites';

// Calcular HP máximo según nivel y CON del entrenador (regla del juego B3)
// Vida base = 10 + 5 × nivel. CON suma +5 PS por punto de modificador.
function calculateMaxHP(level: number, conModifier: number): number {
  const baseHP = 10 + 5 * level;
  const conBonus = conModifier * 5;
  return Math.max(1, baseHP + conBonus);
}

const STAT_LABELS = {
  attack: 'ATQ Fís',
  specialAttack: 'ATQ Esp',
  defense: 'DEF',
  speed: 'VEL',
};

export function Team() {
  const [profile, setProfile] = useState<{ name: string; attributes: any; settings?: { useAnimatedSprites: boolean }; backgrounds?: { team?: string } } | null>(null);
  const [team, setTeam] = useState<PokemonInTeam[]>([]);
  const [pokemonData, setPokemonData] = useState<PokemonData[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  // Multi-team support
  const [teamSetups, setTeamSetups] = useState<TeamSetup[]>([]);
  const [activeTeamId, setActiveTeamId] = useState<number | null>(null);
  const [showTeamManager, setShowTeamManager] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const useAnimatedSprites = profile?.settings?.useAnimatedSprites ?? true;
  const backgroundImage = profile?.backgrounds?.team;

  // Cargar perfil y equipo
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const profile = await getActiveProfile();
        if (profile) setProfile(profile);
        const profileId = profile?.id || 1;
        const data = await loadPokemonData();
        setPokemonData(data);
        const setups = await db.teamSetups.where({ profileId }).toArray();
        const active = setups.find(s => s.isActive);
        if (active) {
          setActiveTeamId(active.id!);
          const t = await db.team.where({ profileId, teamId: active.id }).toArray();
          setTeam(t.sort((a, b) => a.slot - b.slot));
        } else if (setups.length > 0) {
          // Si no hay activo pero hay equipos, activar el primero
          const first = setups[0];
          await db.teamSetups.update(first.id!, { isActive: true });
          setActiveTeamId(first.id!);
          const t = await db.team.where({ profileId, teamId: first.id }).toArray();
          setTeam(t.sort((a, b) => a.slot - b.slot));
        }
        setTeamSetups(setups);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  // Recargar equipo cuando cambia el teamId activo
  useEffect(() => {
    if (activeTeamId && !isLoading) {
      const loadTeamData = async () => {
        const profile = await getActiveProfile();
        const profileId = profile?.id || 1;
        const t = await db.team.where({ profileId, teamId: activeTeamId }).toArray();
        setTeam(t.sort((a, b) => a.slot - b.slot));
      };
      loadTeamData();
    }
  }, [activeTeamId, isLoading]);

  // Guardar cambios en equipo
  const saveTeam = async (newTeam: PokemonInTeam[], teamId?: number) => {
    const profile = await getActiveProfile();
    const profileId = profile?.id || 1;
    const targetTeamId = teamId || activeTeamId;
    if (!targetTeamId) {
      console.warn('saveTeam: no targetTeamId available, skipping save');
      return;
    }
    await db.team.where({ profileId, teamId: targetTeamId }).delete();
    await db.team.bulkPut(newTeam.map((p, i) => ({ ...p, profileId, teamId: targetTeamId, slot: i })));
    const t = await db.team.where({ profileId, teamId: targetTeamId }).toArray();
    setTeam(t.sort((a, b) => a.slot - b.slot));
  };

  const loadTeam = async (teamId: number) => {
    const profile = await getActiveProfile();
    const profileId = profile?.id || 1;
    const t = await db.team.where({ profileId, teamId }).toArray();
    setTeam(t.sort((a, b) => a.slot - b.slot));
    setActiveTeamId(teamId);
    // Marcar este como activo en BD
    await db.teamSetups.update(teamId, { isActive: true });
    // Desactivar los demás
    const others = await db.teamSetups.where({ profileId }).filter(s => s.id !== teamId).toArray();
    for (const other of others) {
      await db.teamSetups.update(other.id!, { isActive: false });
    }
    const setups = await db.teamSetups.where({ profileId }).toArray();
    setTeamSetups(setups);
  };

  const createTeamSetup = async () => {
    if (!newTeamName.trim()) return;
    const profile = await getActiveProfile();
    const profileId = profile?.id || 1;
    // Desactivar otros
    const currentSetups = await db.teamSetups.where({ profileId }).toArray();
    for (const s of currentSetups) {
      await db.teamSetups.update(s.id!, { isActive: false });
    }
    const id = await db.teamSetups.add({
      profileId,
      name: newTeamName.trim(),
      isActive: true,
      createdAt: new Date(),
    });
    const setups = await db.teamSetups.where({ profileId }).toArray();
    setTeamSetups(setups);
    setActiveTeamId(id);
    setNewTeamName('');
    setShowTeamManager(false);
    setTeam([]); // Equipo nuevo vacío
  };

  const deleteTeamSetup = async (teamId: number) => {
    const profile = await getActiveProfile();
    const profileId = profile?.id || 1;
    await db.team.where({ profileId, teamId }).delete();
    await db.teamSetups.delete(teamId);
    const setups = await db.teamSetups.where({ profileId }).toArray();
    setTeamSetups(setups);
    if (activeTeamId === teamId) {
      const next = setups[0];
      if (next) {
        await loadTeam(next.id!);
      } else {
        setTeam([]);
        setActiveTeamId(null);
      }
    }
  };

  const addPokemon = async (pkmn: PokemonData, nickname?: string) => {
    const profile = await getActiveProfile();
    const profileId = profile?.id || 1;
    const species = pokemonData.find(p => p.id === pkmn.id)!;
    const conMod = profile ? Math.floor((profile.attributes.con - 10) / 2) : 0;
    const maxHP = calculateMaxHP(5, conMod);
    // Asegurar que hay un teamId activo
    let targetTeamId = activeTeamId;
    if (!targetTeamId) {
      const setups = await db.teamSetups.where({ profileId }).toArray();
      const active = setups.find(s => s.isActive);
      if (active) {
        targetTeamId = active.id!;
      } else if (setups.length > 0) {
        targetTeamId = setups[0].id!;
        await db.teamSetups.update(targetTeamId, { isActive: true });
      } else {
        // Crear equipo por defecto
        targetTeamId = await db.teamSetups.add({
          profileId,
          name: 'Equipo 1',
          isActive: true,
          createdAt: new Date(),
        });
        setTeamSetups([...setups, { id: targetTeamId, profileId, name: 'Equipo 1', isActive: true, createdAt: new Date() }]);
      }
      setActiveTeamId(targetTeamId);
    }
    const newMon: PokemonInTeam = {
      profileId,
      teamId: targetTeamId,
      pokemonId: pkmn.id,
      name: nickname || pkmn.nombre,
      speciesName: pkmn.nombre,
      level: 5,
      hp: { current: maxHP, max: maxHP },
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

  const moveToBox = async (index: number) => {
    const profile = await getActiveProfile();
    const profileId = profile?.id || 1;
    const pokemon = team[index];
    // Guardar en caja
    await db.box.add({
      profileId,
      pokemonId: pokemon.pokemonId,
      name: pokemon.name,
      speciesName: pokemon.speciesName,
      level: pokemon.level,
      hp: pokemon.hp,
      defense: pokemon.defense,
      moves: pokemon.moves,
      status: pokemon.status,
      statStages: pokemon.statStages,
      heldItem: pokemon.heldItem,
      caughtAt: new Date(),
      caughtWith: 'Equipo',
      location: 'Equipo',
    });
    // Quitar del equipo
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

  const activeTeam = teamSetups.find(t => t.id === activeTeamId);

  return (
    <div className="space-y-6" style={backgroundImage ? { backgroundImage: `url(${backgroundImage})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' } : {}}>
      {/* Header con selector de equipo */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold text-gray-900">Mi Equipo</h1>
          {activeTeam && (
            <span className="bg-pokemon-red/10 text-pokemon-red px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2">
              <Users className="w-4 h-4" />
              {activeTeam.name}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowTeamManager(true)} className="bg-gray-100 text-gray-700 px-3 py-2 rounded-xl font-semibold hover:bg-gray-200 flex items-center gap-2">
            <FolderPlus className="w-4 h-4" />
            Equipos
          </button>
          <button onClick={() => setShowAddModal(true)} className="bg-pokemon-red text-white px-4 py-2 rounded-xl font-semibold flex items-center gap-2 hover:bg-pokemon-red/90">
            <Plus className="w-5 h-5" />
            Añadir Pokémon
          </button>
        </div>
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
            onMoveToBox={() => moveToBox(i)}
            isActive={p.isActive}
            useAnimatedSprites={useAnimatedSprites}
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
          profile={profile}
        />
      )}

      {/* Modal gestor de equipos */}
      {showTeamManager && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Gestor de Equipos</h2>
              <button onClick={() => setShowTeamManager(false)} className="text-gray-500 hover:text-gray-700 text-2xl">×</button>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Nuevo equipo</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTeamName}
                  onChange={e => setNewTeamName(e.target.value)}
                  placeholder="Nombre del equipo (ej: Equipo Competitivo)"
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pokemon-red"
                />
                <button onClick={createTeamSetup} className="bg-pokemon-red text-white px-4 py-2 rounded-xl font-semibold hover:bg-pokemon-red/90 flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  Crear
                </button>
              </div>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {teamSetups.map(setup => (
                <div key={setup.id} className={clsx('p-3 rounded-xl border flex items-center justify-between', setup.id === activeTeamId ? 'border-pokemon-red bg-pokemon-red/5' : 'border-gray-200')}>
                  <div className="flex items-center gap-3">
                    <div className={clsx('w-2 h-2 rounded-full', setup.isActive ? 'bg-pokemon-green' : 'bg-gray-300')} />
                    <div>
                      <div className="font-medium text-gray-900">{setup.name}</div>
                      <div className="text-xs text-gray-500">Creado: {new Date(setup.createdAt).toLocaleDateString()}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {setup.id !== activeTeamId && (
                      <button onClick={() => { loadTeam(setup.id!); setShowTeamManager(false); }} className="px-3 py-1 text-sm bg-pokemon-green text-white rounded-lg hover:bg-pokemon-green/90">
                        Cargar
                      </button>
                    )} else {
                      <span className="px-3 py-1 text-sm bg-gray-200 text-gray-600 rounded-lg">Activo</span>
                    }
                    {teamSetups.length > 1 && (
                      <button onClick={() => deleteTeamSetup(setup.id!)} className="p-1 text-gray-400 hover:text-pokemon-red" title="Eliminar equipo">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {teamSetups.length === 0 && (
                <div className="text-center py-4 text-gray-500">
                  No hay equipos guardados. Crea uno arriba.
                </div>
              )}
            </div>
          </div>
        </div>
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
  onMoveToBox,
  isActive,
  useAnimatedSprites = true,
}: any) {
  const hpPercent = (pokemon.hp.current / pokemon.hp.max) * 100;
  const hpColor = hpPercent > 50 ? 'bg-pokemon-green' : hpPercent > 20 ? 'bg-pokemon-yellow' : 'bg-pokemon-red';
  const spriteUrl = getPokemonSprite(pokemon.pokemonId, { animated: useAnimatedSprites });

  return (
    <div className={clsx('bg-white rounded-2xl border shadow-sm overflow-hidden', isActive && 'ring-2 ring-pokemon-red')}>
      {/* Header */}
      <div className={clsx('px-4 py-3 flex items-center justify-between', isActive ? 'bg-pokemon-red/10' : 'bg-gray-50')}>
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <img
            src={spriteUrl}
            alt={pokemon.speciesName}
            className="w-10 h-10 image-rendering-pixelated object-contain flex-shrink-0"
            onError={(e) => {
              (e.target as HTMLImageElement).src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.pokemonId}.png`;
            }}
          />
          <span className="text-sm font-bold text-pokemon-red flex-shrink-0">{index + 1}</span>
          <span className="font-semibold text-gray-900 truncate">{pokemon.name}</span>
          {pokemon.name !== pokemon.speciesName && (
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded flex-shrink-0">{pokemon.speciesName}</span>
          )}
          {isActive && <span className="text-xs text-pokemon-red bg-pokemon-red/10 px-2 py-0.5 rounded flex-shrink-0">ACTIVO</span>}
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">
          <button onClick={onMoveUp} disabled={index === 0} className="p-1.5 text-gray-400 hover:text-pokemon-red disabled:opacity-30 rounded-lg hover:bg-gray-100 transition-colors" title="Subir"><ChevronUp className="w-4 h-4" /></button>
          <button onClick={onMoveDown} disabled={index === 5} className="p-1.5 text-gray-400 hover:text-pokemon-red rounded-lg hover:bg-gray-100 transition-colors" title="Bajar"><ChevronDown className="w-4 h-4" /></button>
          <button onClick={onEdit} className="p-1.5 text-gray-400 hover:text-pokemon-blue rounded-lg hover:bg-gray-100 transition-colors" title="Editar"><Edit className="w-4 h-4" /></button>
          <button onClick={onMoveToBox} className="p-1.5 text-gray-400 hover:text-pokemon-blue rounded-lg hover:bg-gray-100 transition-colors" title="Enviar a Caja"><Box className="w-4 h-4" /></button>
          <button onClick={onRemove} className="p-1.5 text-gray-400 hover:text-pokemon-red rounded-lg hover:bg-gray-100 transition-colors" title="Eliminar"><Trash2 className="w-4 h-4" /></button>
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

function EditPokemonModal({ pokemon, onClose, onSave, profile }: any) {
  const [nickname, setNickname] = useState(pokemon.name);
  const [level, setLevel] = useState(pokemon.level);
  const [heldItem, setHeldItem] = useState(pokemon.heldItem || '');

  // Recalcular HP cuando cambia el nivel (usa CON del entrenador)
  const conMod = profile ? Math.floor((profile.attributes.con - 10) / 2) : 0;
  const newMaxHP = calculateMaxHP(level, conMod);
  const hpRatio = pokemon.hp.max > 0 ? pokemon.hp.current / pokemon.hp.max : 1;
  const newCurrentHP = Math.round(newMaxHP * hpRatio);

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
          <button onClick={() => { onSave({ name: nickname, level, heldItem: heldItem || undefined, hp: { current: newCurrentHP, max: newMaxHP } }); onClose(); }} className="flex-1 px-4 py-2 bg-pokemon-red text-white rounded-xl font-semibold hover:bg-pokemon-red/90">
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
}