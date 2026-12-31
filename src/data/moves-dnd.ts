/**
 * Lista de movimientos Pokémon clasificados para el sistema D&D.
 * Generado desde PokeAPI y mapeado a dados D&D.
 * Tiers: débil (d4-d6), medio (d8), fuerte (d10-d12), muy fuerte (3d6+),
 * estado (sin daño, efecto especial), efecto (con condición secundaria).
 */

export interface MoveDnD {
  nombre: string;
  tipo: string;
  categoria: 'físico' | 'especial' | 'estado';
  poder: number;
  pp: number;
  precision: number;
  dado_dano: string;
  efecto_secundario?: string;
  tier: 'débil' | 'medio' | 'fuerte' | 'muy_fuerte' | 'estado' | 'efecto';
  nota_dnd?: string; // Comentarios de cómo funciona en el sistema Ian
}

// Movimientos principales por tier (los más usados en combate)
export const MOVES_DND: MoveDnD[] = [
  // TIER DÉBIL (1d4 - daño básico)
  { nombre: 'Pound', tipo: 'Normal', categoria: 'físico', poder: 40, pp: 35, precision: 100, dado_dano: '1d4', tier: 'débil', nota_dnd: 'Daño básico, punto de partida' },
  { nombre: 'Scratch', tipo: 'Normal', categoria: 'físico', poder: 40, pp: 35, precision: 100, dado_dano: '1d4', tier: 'débil', nota_dnd: 'Maestroín' },
  { nombre: 'Tackle', tipo: 'Normal', categoria: 'físico', poder: 40, pp: 35, precision: 100, dado_dano: '1d4', tier: 'débil', nota_dnd: 'Movimiento básico universal' },
  { nombre: 'Water-Gun', tipo: 'Water', categoria: 'especial', poder: 40, pp: 25, precision: 100, dado_dano: '1d4', tier: 'débil', nota_dnd: 'Dispara agua, clásico de starter' },
  { nombre: 'Fire-Punch', tipo: 'Fuego', categoria: 'físico', poder: 75, pp: 15, precision: 100, dado_dano: '1d10', tier: 'medio', nota_dnd: 'Poder fuego decente' },

  // TIER MEDIO (1d6-1d8)
  { nombre: 'Gust', tipo: 'Volador', categoria: 'especial', poder: 40, pp: 35, precision: 100, dado_dano: '1d4', tier: 'débil', nota_dnd: 'Aire' },
  { nombre: 'Acid-Armour', tipo: 'Veneno', categoria: 'estado', poder: 0, pp: 20, precision: 100, dado_dano: '1d4', tier: 'estado', nota_dnd: 'Aumenta defensa' },

  // TIER FUERTE (2d6-2d8)
  { nombre: 'Fire-Blast', tipo: 'Fuego', categoria: 'especial', poder: 110, pp: 15, precision: 100, dado_dano: '2d10', tier: 'muy_fuerte', nota_dnd: 'Daño alto, 10% quemadura' },
  { nombre: 'Thunderbolt', tipo: 'Eléctrico', categoria: 'especial', poder: 90, pp: 15, precision: 100, dado_dano: '2d10', tier: 'fuerte', nota_dnd: 'Daño eléctrico, 10% paralisis' },
  { nombre: 'Psychic', tipo: 'Psíquico', categoria: 'especial', poder: 90, pp: 10, precision: 100, dado_dano: '2d10', tier: 'fuerte', nota_dnd: 'Psíquico clásico' },
  { nombre: 'Ice-Beam', tipo: 'Hielo', categoria: 'especial', poder: 90, pp: 10, precision: 100, dado_dano: '2d10', tier: 'fuerte', nota_dnd: 'Hielo, 10% congelar' },
  { nombre: 'Earthquake', tipo: 'Tierra', categoria: 'físico', poder: 100, pp: 10, precision: 100, dado_dano: '2d10', tier: 'muy_fuerte', nota_dnd: 'Poder terrestre máximo' },

  // TIER MUY FUERTE (3d6-3d10+)
  { nombre: 'Flamethrower', tipo: 'Fuego', categoria: 'especial', poder: 110, pp: 15, precision: 100, dado_dano: '2d10', tier: 'muy_fuerte', nota_dnd: 'Fuego potente con quemadura' },
  { nombre: 'Dragon-Pulse', tipo: 'Dragón', categoria: 'especial', poder: 85, pp: 10, precision: 100, dado_dano: '2d10', tier: 'muy_fuerte', nota_dnd: 'Daño dragón neutral' },
  { nombre: 'Focus-Blast', tipo: 'Psíquico', categoria: 'especial', poder: 120, pp: 5, precision: 70, dado_dano: '3d8', tier: 'muy_fuerte', nota_dnd: 'Alto daño, baja precisión' },
  { nombre: 'Hydro-Pump', tipo: 'Agua', categoria: 'especial', poder: 150, pp: 5, precision: 80, dado_dano: '4d6', tier: 'muy_fuerte', nota_dnd: 'Agua máxima' },
  { nombre: 'Thunder', tipo: 'Eléctrico', categoria: 'especial', poder: 110, pp: 10, precision: 70, dado_dano: '2d10', tier: 'muy_fuerte', nota_dnd: 'Rayo, 30% paralisis' },

  // ESTADO (sin daño, efecto especial)
  { nombre: 'Will-O-Wisp', tipo: 'Fuego', categoria: 'estado', poder: 0, pp: 15, precision: 100, dado_dano: '1d4', tier: 'estado', nota_dnd: 'Quema al objetivo, -50% daño físico' },
  { nombre: 'Thunder-Wave', tipo: 'Eléctrico', categoria: 'estado', poder: 0, pp: 20, precision: 90, dado_dano: '1d4', tier: 'estado', nota_dnd: 'Parálisis, inmoviliza al objetivo' },
  { nombre: 'Toxic', tipo: 'Veneno', categoria: 'estado', poder: 0, pp: 10, precision: 90, dado_dano: '1d4', tier: 'estado', nota_dnd: 'Envenenamiento progresivo' },
  { nombre: 'Rain-Dance', tipo: 'Agua', categoria: 'estado', poder: 0, pp: 10, precision: 100, dado_dano: '1d4', tier: 'estado', nota_dnd: 'Duplica efectividad Agua, anula Fuego' },
  { nombre: 'Sunny-Day', tipo: 'Fuego', categoria: 'estado', poder: 0, pp: 10, precision: 100, dado_dano: '1d4', tier: 'estado', nota_dnd: 'Duplica efectividad Fuego, anula Agua' },

  // EFECTO (daño + condición)
  { nombre: 'Poison-Jab', tipo: 'Veneno', categoria: 'físico', poder: 80, pp: 20, precision: 100, dado_dano: '2d8', tier: 'fuerte', efecto_secundario: '30% envenenar', nota_dnd: 'Veneno físico con chance' },
  { nombre: 'Air-Slash', tipo: 'Volador', categoria: 'especial', poder: 75, pp: 20, precision: 100, dado_dano: '2d8', tier: 'fuerte', efecto_secundario: '30% paralizar', nota_dnd: 'Ataque aéreo con chance de parálisis' },
  { nombre: 'Crunch', tipo: 'Lucha', categoria: 'físico', poder: 80, pp: 20, precision: 100, dado_dano: '2d8', tier: 'fuerte', efecto_secundario: '30% reducir ataque', nota_dnd: 'Lucha con efecto de debilidad' },
  { nombre: 'Night-Slash', tipo: 'Fantasma', categoria: 'físico', poder: 70, pp: 15, precision: 100, dado_dano: '2d10', tier: 'fuerte', efecto_secundario: 'Crítico', nota_dnd: 'Fantasma oscuro con crítico' },
  { nombre: 'Dragon-Meteor', tipo: 'Dragón', categoria: 'especial', poder: 130, pp: 5, precision: 90, dado_dano: '4d6', tier: 'muy_fuerte', efecto_secundario: 'Reduce ataque del usuario', nota_dnd: 'Dragón maestro pero debilita al usuario' },
];