import Dexie from 'dexie';
import type { Table } from 'dexie';

// Tipos de datos
export interface TrainerProfile {
  id?: number;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  // Atributos D&D
  attributes: {
    fue: number;
    des: number;
    con: number;
    int: number;
    sab: number;
    car: number;
  };
  // Bonos de clase
  classBonuses: {
    fue: number;
    des: number;
    con: number;
    int: number;
    sab: number;
    car: number;
  };
  // Clase de entrenador
  trainerClass?: string;
  // Imagen/avatar
  avatarUrl?: string;
  // Personalización de fondos
  backgrounds?: {
    team?: string;
    box?: string;
    pokedex?: string;
  };
  // Configuración de la app
  settings?: {
    useAnimatedSprites: boolean;
  };
  // Perfil activo actualmente
  isActive?: boolean;
}

export interface TeamSetup {
  id?: number;
  profileId: number;
  name: string;
  isActive: boolean;
  createdAt: Date;
}

export interface PokemonInTeam {
  id?: number;
  profileId: number;
  teamId: number;           // Referencia al equipo
  // Datos base del Pokémon
  pokemonId: number;          // ID nacional (1-1025)
  name: string;               // Nombre (puede ser apodo)
  speciesName: string;        // Nombre de especie oficial
  level: number;
  // Stats calculados
  hp: { current: number; max: number };
  defense: number;
  // Movimientos (máx 4)
  moves: Array<{
    id: string;
    name: string;
    type: string;
    category: 'physical' | 'special' | 'status';
    pp: { current: number; max: number };
    baseDamage: string;       // ej: "1d12", "2d8+2d4"
    isSTAB: boolean;
    effect?: string;
  }>;
  // Estados
  status?: 'burn' | 'poison' | 'paralysis' | 'sleep' | 'freeze' | null;
  confusion?: boolean;
  infatuation?: boolean;
  trapped?: boolean;
  // Subidas/bajadas (escalones -6 a +6)
  statStages: {
    attack: number;      // físico
    specialAttack: number; // especial
    defense: number;
    speed: number;
  };
  // Objeto equipado
  heldItem?: string;
  // PP de Éter/Éter Max gastados
  ethersUsed: number;
  // Orden en el equipo (0-5)
  slot: number;
  // En combate activo
  isActive: boolean;
}

export interface PokemonInBox {
  id?: number;
  profileId: number;
  pokemonId: number;
  name: string;
  speciesName: string;
  level: number;
  hp: { current: number; max: number };
  defense: number;
  moves: PokemonInTeam['moves'];
  status?: PokemonInTeam['status'];
  statStages: PokemonInTeam['statStages'];
  heldItem?: string;
  caughtAt: Date;
  caughtWith?: string; // tipo de bola
  location?: string;
  notes?: string;
}

export interface PokedexEntry {
  id?: number;
  profileId: number;
  pokemonId: number;
  seen: boolean;
  caught: boolean;
  caughtCount: number;
  firstCaughtAt?: Date;
  lastSeenAt?: Date;
  notes?: string;
}

export interface CombatLog {
  id?: number;
  profileId: number;
  timestamp: Date;
  round: number;
  actor: 'player' | 'enemy' | 'system';
  action: string;
  details?: string;
  // Para tracking de iniciativa
  initiative?: number;
}

// Base de datos
class AppDB extends Dexie {
  profiles!: Table<TrainerProfile, number>;
  team!: Table<PokemonInTeam, number>;
  box!: Table<PokemonInBox, number>;
  pokedex!: Table<PokedexEntry, number>;
  combatLog!: Table<CombatLog, number>;
  teamSetups!: Table<TeamSetup, number>;

  constructor() {
    super('PokemonDND_DB');
    this.version(3).stores({
      profiles: '++id, name, createdAt, updatedAt, isActive',
      team: '++id, profileId, teamId, pokemonId, slot, isActive',
      box: '++id, profileId, pokemonId, caughtAt',
      pokedex: '++id, profileId, pokemonId, [profileId+pokemonId]',
      combatLog: '++id, profileId, timestamp, round',
      teamSetups: '++id, profileId, name, isActive',
    });
  }
}

export const db = new AppDB();

// Helper para obtener perfil activo
export async function getActiveProfile(): Promise<TrainerProfile | null> {
  const profile = await db.profiles.filter(p => p.isActive === true).first();
  if (profile) return profile;
  // Fallback: el más reciente
  const fallback = await db.profiles.orderBy('updatedAt').reverse().first();
  return fallback || null;
}

export async function getAllProfiles(): Promise<TrainerProfile[]> {
  return await db.profiles.orderBy('updatedAt').reverse().toArray();
}

export async function setActiveProfile(profileId: number): Promise<void> {
  // Desactivar todos
  const all = await db.profiles.toArray();
  for (const p of all) {
    await db.profiles.update(p.id!, { isActive: p.id === profileId });
  }
}

export async function createProfile(name: string): Promise<TrainerProfile> {
  const now = new Date();
  // Ver si ya hay un perfil activo
  const active = await getActiveProfile();
  const profile: TrainerProfile = {
    name,
    createdAt: now,
    updatedAt: now,
    attributes: { fue: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 },
    classBonuses: { fue: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 },
    isActive: !active, // Si no hay ninguno activo, este lo será
  };
  const id = await db.profiles.add(profile);
  return { ...profile, id };
}

export async function updateProfile(profile: TrainerProfile): Promise<void> {
  profile.updatedAt = new Date();
  await db.profiles.put(profile);
}

export async function deleteProfile(profileId: number): Promise<void> {
  await db.transaction('rw', [db.profiles, db.team, db.box, db.pokedex, db.combatLog, db.teamSetups], async () => {
    await db.profiles.delete(profileId);
    await db.team.where('profileId').equals(profileId).delete();
    await db.box.where('profileId').equals(profileId).delete();
    await db.pokedex.where('profileId').equals(profileId).delete();
    await db.combatLog.where('profileId').equals(profileId).delete();
    await db.teamSetups.where('profileId').equals(profileId).delete();
    // Si borramos el activo, activar otro
    const active = await getActiveProfile();
    if (!active) {
      const next = await db.profiles.orderBy('updatedAt').reverse().first();
      if (next) await setActiveProfile(next.id!);
    }
  });
}