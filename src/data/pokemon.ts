// Tipos de datos de Pokémon
export interface PokemonData {
  id: number;
  nombre: string;
  gen: number;
  etapa: number;
  total_etapas: number;
  defensa: number;
  metodo_desde_anterior?: string;
  piedra_desde_anterior?: string;
  extra_desde_anterior?: string;
  nivel_regla_desde_anterior?: string;
  evoluciones: Array<{
    target_id: number;
    target_name: string;
    metodo: string;
    piedra?: string;
    extra?: string;
    nivel_regla: string;
    nivel_juego?: number;
  }>;
}

export interface PokemonSpecies {
  id: number;
  name: string;
  types: string[];
  baseStats: { hp: number; attack: number; defense: number; spAttack: number; spDefense: number; speed: number };
  abilities: string[];
  height: number;
  weight: number;
}

// Cargar datos desde JSON embebido
let pokemonCache: PokemonData[] | null = null;

export async function loadPokemonData(): Promise<PokemonData[]> {
  if (pokemonCache) return pokemonCache;
  const res = await fetch('./pokemon-data.json');
  pokemonCache = await res.json();
  return pokemonCache!;
}

export function getPokemonById(id: number): PokemonData | undefined {
  return pokemonCache?.find(p => p.id === id);
}

export function getPokemonByName(name: string): PokemonData | undefined {
  return pokemonCache?.find(p => p.nombre.toLowerCase() === name.toLowerCase());
}

// Tipos y efectividades (generación 9)
export const POKEMON_TYPES = [
  'Normal', 'Fuego', 'Agua', 'Eléctrico', 'Planta', 'Hielo',
  'Lucha', 'Veneno', 'Tierra', 'Volador', 'Psíquico', 'Bicho',
  'Roca', 'Fantasma', 'Dragón', 'Siniestro', 'Acero', 'Hada'
] as const;

export type PokemonType = typeof POKEMON_TYPES[number];

// Tabla de efectividades: atacante -> defensor -> multiplicador
// 0 = inmune, 0.5 = poco efectivo, 1 = normal, 2 = super efectivo
export const TYPE_EFFECTIVENESS: Record<PokemonType, Record<PokemonType, number>> = {
  Normal:    { Normal: 1, Fuego: 1, Agua: 1, Eléctrico: 1, Planta: 1, Hielo: 1, Lucha: 1, Veneno: 1, Tierra: 1, Volador: 1, Psíquico: 1, Bicho: 1, Roca: 0.5, Fantasma: 0, Dragón: 1, Siniestro: 1, Acero: 0.5, Hada: 1 },
  Fuego:     { Normal: 1, Fuego: 0.5, Agua: 0.5, Eléctrico: 1, Planta: 2, Hielo: 2, Lucha: 1, Veneno: 1, Tierra: 1, Volador: 1, Psíquico: 1, Bicho: 2, Roca: 0.5, Fantasma: 1, Dragón: 0.5, Siniestro: 1, Acero: 2, Hada: 1 },
  Agua:      { Normal: 1, Fuego: 2, Agua: 0.5, Eléctrico: 1, Planta: 0.5, Hielo: 1, Lucha: 1, Veneno: 1, Tierra: 2, Volador: 1, Psíquico: 1, Bicho: 1, Roca: 2, Fantasma: 1, Dragón: 0.5, Siniestro: 1, Acero: 1, Hada: 1 },
  Eléctrico: { Normal: 1, Fuego: 1, Agua: 2, Eléctrico: 0.5, Planta: 0.5, Hielo: 1, Lucha: 1, Veneno: 1, Tierra: 0, Volador: 2, Psíquico: 1, Bicho: 1, Roca: 1, Fantasma: 1, Dragón: 0.5, Siniestro: 1, Acero: 1, Hada: 1 },
  Planta:    { Normal: 1, Fuego: 0.5, Agua: 2, Eléctrico: 1, Planta: 0.5, Hielo: 1, Lucha: 1, Veneno: 0.5, Tierra: 2, Volador: 0.5, Psíquico: 1, Bicho: 0.5, Roca: 2, Fantasma: 1, Dragón: 0.5, Siniestro: 1, Acero: 0.5, Hada: 1 },
  Hielo:     { Normal: 1, Fuego: 0.5, Agua: 0.5, Eléctrico: 1, Planta: 2, Hielo: 0.5, Lucha: 1, Veneno: 1, Tierra: 2, Volador: 2, Psíquico: 1, Bicho: 1, Roca: 1, Fantasma: 1, Dragón: 2, Siniestro: 1, Acero: 0.5, Hada: 1 },
  Lucha:     { Normal: 2, Fuego: 1, Agua: 1, Eléctrico: 1, Planta: 1, Hielo: 2, Lucha: 1, Veneno: 0.5, Tierra: 1, Volador: 0.5, Psíquico: 0.5, Bicho: 0.5, Roca: 2, Fantasma: 0, Dragón: 1, Siniestro: 2, Acero: 2, Hada: 0.5 },
  Veneno:    { Normal: 1, Fuego: 1, Agua: 1, Eléctrico: 1, Planta: 2, Hielo: 1, Lucha: 1, Veneno: 0.5, Tierra: 0.5, Volador: 1, Psíquico: 1, Bicho: 1, Roca: 0.5, Fantasma: 0.5, Dragón: 1, Siniestro: 1, Acero: 0, Hada: 2 },
  Tierra:    { Normal: 1, Fuego: 2, Agua: 1, Eléctrico: 2, Planta: 0.5, Hielo: 1, Lucha: 1, Veneno: 2, Tierra: 1, Volador: 0, Psíquico: 1, Bicho: 0.5, Roca: 2, Fantasma: 1, Dragón: 1, Siniestro: 1, Acero: 2, Hada: 1 },
  Volador:   { Normal: 1, Fuego: 1, Agua: 1, Eléctrico: 0.5, Planta: 2, Hielo: 1, Lucha: 2, Veneno: 1, Tierra: 1, Volador: 1, Psíquico: 1, Bicho: 2, Roca: 0.5, Fantasma: 1, Dragón: 1, Siniestro: 1, Acero: 0.5, Hada: 1 },
  Psíquico:  { Normal: 1, Fuego: 1, Agua: 1, Eléctrico: 1, Planta: 1, Hielo: 1, Lucha: 2, Veneno: 2, Tierra: 1, Volador: 1, Psíquico: 0.5, Bicho: 1, Roca: 1, Fantasma: 1, Dragón: 1, Siniestro: 0, Acero: 0.5, Hada: 1 },
  Bicho:     { Normal: 1, Fuego: 0.5, Agua: 1, Eléctrico: 1, Planta: 2, Hielo: 1, Lucha: 0.5, Veneno: 0.5, Tierra: 1, Volador: 0.5, Psíquico: 2, Bicho: 1, Roca: 1, Fantasma: 0.5, Dragón: 1, Siniestro: 2, Acero: 0.5, Hada: 0.5 },
  Roca:      { Normal: 1, Fuego: 2, Agua: 1, Eléctrico: 1, Planta: 1, Hielo: 2, Lucha: 0.5, Veneno: 1, Tierra: 0.5, Volador: 2, Psíquico: 1, Bicho: 2, Roca: 1, Fantasma: 1, Dragón: 1, Siniestro: 1, Acero: 0.5, Hada: 1 },
  Fantasma:  { Normal: 0, Fuego: 1, Agua: 1, Eléctrico: 1, Planta: 1, Hielo: 1, Lucha: 1, Veneno: 1, Tierra: 1, Volador: 1, Psíquico: 2, Bicho: 1, Roca: 1, Fantasma: 2, Dragón: 1, Siniestro: 0.5, Acero: 1, Hada: 1 },
  Dragón:    { Normal: 1, Fuego: 1, Agua: 1, Eléctrico: 1, Planta: 1, Hielo: 1, Lucha: 1, Veneno: 1, Tierra: 1, Volador: 1, Psíquico: 1, Bicho: 1, Roca: 1, Fantasma: 1, Dragón: 2, Siniestro: 1, Acero: 0.5, Hada: 0 },
  Siniestro: { Normal: 1, Fuego: 1, Agua: 1, Eléctrico: 1, Planta: 1, Hielo: 1, Lucha: 0.5, Veneno: 1, Tierra: 1, Volador: 1, Psíquico: 2, Bicho: 1, Roca: 1, Fantasma: 2, Dragón: 1, Siniestro: 0.5, Acero: 1, Hada: 0.5 },
  Acero:     { Normal: 1, Fuego: 0.5, Agua: 0.5, Eléctrico: 0.5, Planta: 1, Hielo: 2, Lucha: 1, Veneno: 1, Tierra: 1, Volador: 1, Psíquico: 1, Bicho: 1, Roca: 2, Fantasma: 1, Dragón: 1, Siniestro: 1, Acero: 0.5, Hada: 2 },
  Hada:      { Normal: 1, Fuego: 0.5, Agua: 1, Eléctrico: 1, Planta: 1, Hielo: 1, Lucha: 2, Veneno: 0.5, Tierra: 1, Volador: 1, Psíquico: 1, Bicho: 1, Roca: 1, Fantasma: 1, Dragón: 2, Siniestro: 2, Acero: 0.5, Hada: 1 },
};

// Calcular multiplicador total para un Pokémon con 1 o 2 tipos
export function getEffectiveness(attackType: PokemonType, defenderTypes: PokemonType[]): number {
  if (defenderTypes.length === 0) return 1;
  if (defenderTypes.length === 1) return TYPE_EFFECTIVENESS[attackType][defenderTypes[0]];
  return TYPE_EFFECTIVENESS[attackType][defenderTypes[0]] * TYPE_EFFECTIVENESS[attackType][defenderTypes[1]];
}

// Ataques de estado - atributo para salvación
export const STATUS_SAVE_ATTRIBUTE: Record<string, 'fue' | 'des' | 'con' | 'int' | 'sab' | 'car' | 'none'> = {
  paralizado: 'con',
  congelado: 'con',
  dormido: 'int',
  enamorado: 'int',
  confuso: 'int',
  atrapado: 'fue',
  quemado: 'none',
  envenenado: 'none',
};

// Defensas por tipo de movimiento (según documento Ian)
export const MOVE_TYPE_DEFENSE: Record<string, 'fue' | 'des' | 'con' | 'int' | 'sab' | 'car'> = {
  physical: 'fue',
  special: 'int',
  status: 'car',
};

// Subidas/bajadas - valores por nivel (documento Ian)
export const STAT_STAGE_DAMAGE = {
  1: 4,  2: 4,  3: 4,  4: 4,  5: 4,
  6: 6,  7: 6,  8: 6,  9: 6, 10: 6, 11: 6,
  12: 8, 13: 8, 14: 8, 15: 8, 16: 8,
};

export function getStageDamageBonus(level: number): number {
  if (level <= 5) return 4;
  if (level <= 11) return 6;
  return 8;
}