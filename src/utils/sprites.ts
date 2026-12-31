// URLs de sprites de Pokémon desde PokeAPI (repositorio oficial)
export const SPRITE_SOURCES = {
  // Sprites estáticos oficiales (Generación 5+)
  default: (id: number) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`,

  // Sprites animados (Generación 5 - Black/White)
  animated: (id: number) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/${id}.gif`,

  // Artwork oficial (Generación 7+)
  officialArtwork: (id: number) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`,

  // Artwork oficial shiny
  officialArtworkShiny: (id: number) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${id}.png`,

  // Sprites Home (Generación 8)
  home: (id: number) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/${id}.png`,

  // Sprites Home shiny
  homeShiny: (id: number) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/shiny/${id}.png`,

  // Dream World artwork (Generación 5)
  dreamWorld: (id: number) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/dream-world/${id}.svg`,

  // Showdown sprites (más completos, incluyen formas)
  showdown: (id: number) => `https://play.pokemonshowdown.com/sprites/ani/${id.toString().padStart(3, '0')}.gif`,
  showdownStatic: (id: number) => `https://play.pokemonshowdown.com/sprites/gen5/${id.toString().padStart(3, '0')}.png`,
};

// Función para obtener sprite con fallback
export function getPokemonSprite(id: number, options?: {
  animated?: boolean;
  shiny?: boolean;
  artwork?: boolean;
  fallback?: string;
}): string {
  const { animated = true, shiny = false, artwork = false } = options || {};

  // Si se pide que use la configuración del perfil, lo haremos desde el componente que llama
  // Esta función es puramente para obtener la URL

  if (artwork) {
    return shiny
      ? SPRITE_SOURCES.officialArtworkShiny(id)
      : SPRITE_SOURCES.officialArtwork(id);
  }

  if (animated) {
    // Los sprites animados de PokeAPI llegan hasta la Gen 5 (ID 649)
    if (id <= 649) {
      return SPRITE_SOURCES.animated(id);
    }
    // Para posteriores, usar artwork oficial o sprite estático
    return artwork ? SPRITE_SOURCES.officialArtwork(id) : SPRITE_SOURCES.default(id);
  }

  return SPRITE_SOURCES.default(id);
}

// Sprite silueta/oscuro para Pokédex (no capturado)
export function getSilhouetteSprite(id: number): string {
  // Usar el sprite por defecto pero aplicaremos filtro CSS
  return SPRITE_SOURCES.default(id);
}

// Tipos de sprite disponibles
export type SpriteType = 'default' | 'animated' | 'artwork' | 'home' | 'dreamWorld' | 'showdown';
export type SpriteVariant = 'normal' | 'shiny';