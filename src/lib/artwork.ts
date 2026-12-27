import type { ArtworkKey } from '../types';

export const ARTWORK_ASSETS: Record<
  ArtworkKey,
  { backdrop: string; thumbnail: string; gradient: string }
> = {
  scifi: {
    backdrop: '/src/assets/images/hero_scifi_odyssey_1795541068914.jpg',
    thumbnail: '/src/assets/images/hero_scifi_odyssey_1795541068914.jpg',
    gradient: 'from-amber-950/60 via-zinc-950/45 to-[#070709]',
  },
  noir: {
    backdrop: '/src/assets/images/hero_noir_thriller_1795541067292.jpg',
    thumbnail: '/src/assets/images/hero_noir_thriller_1795541067292.jpg',
    gradient: 'from-red-950/55 via-zinc-950/50 to-[#070709]',
  },
  epic: {
    backdrop: '/src/assets/images/hero_epic_action_1795541067491.jpg',
    thumbnail: '/src/assets/images/hero_epic_action_1795541067491.jpg',
    gradient: 'from-rose-950/60 via-zinc-950/45 to-[#070709]',
  },
  animation: {
    backdrop: '/src/assets/images/hero_animated_fantasy_1795541068826.jpg',
    thumbnail: '/src/assets/images/hero_animated_fantasy_1795541068826.jpg',
    gradient: 'from-indigo-950/55 via-zinc-950/45 to-[#070709]',
  },
  classic: {
    backdrop: '/src/assets/images/poster_cinema_classic_1795541068402.jpg',
    thumbnail: '/src/assets/images/poster_cinema_classic_1795541068402.jpg',
    gradient: 'from-stone-900/65 via-zinc-950/50 to-[#070709]',
  },
  horror: {
    backdrop: '/src/assets/images/hero_noir_thriller_1795541067292.jpg',
    thumbnail: '/src/assets/images/thumb_horror_dread_1795541581666.jpg',
    gradient: 'from-red-950/60 via-zinc-950/45 to-[#070709]',
  },
  crime: {
    backdrop: '/src/assets/images/hero_noir_thriller_1795541067292.jpg',
    thumbnail: '/src/assets/images/thumb_crime_heist_1795541582391.jpg',
    gradient: 'from-amber-950/55 via-zinc-950/50 to-[#070709]',
  },
  romance: {
    backdrop: '/src/assets/images/poster_cinema_classic_1795541068402.jpg',
    thumbnail: '/src/assets/images/thumb_romance_drama_1795541582536.jpg',
    gradient: 'from-stone-900/55 via-zinc-950/45 to-[#070709]',
  },
  cyberpunk: {
    backdrop: '/src/assets/images/hero_scifi_odyssey_1795541068914.jpg',
    thumbnail: '/src/assets/images/thumb_cyberpunk_matrix_1795541583345.jpg',
    gradient: 'from-emerald-950/55 via-zinc-950/45 to-[#070709]',
  },
  western: {
    backdrop: '/src/assets/images/hero_epic_action_1795541067491.jpg',
    thumbnail: '/src/assets/images/thumb_western_frontier_1795541583066.jpg',
    gradient: 'from-amber-950/55 via-zinc-950/45 to-[#070709]',
  },
  documentary: {
    backdrop: '/src/assets/images/hero_epic_action_1795541067491.jpg',
    thumbnail: '/src/assets/images/thumb_documentary_wild_1795541584664.jpg',
    gradient: 'from-sky-950/55 via-zinc-950/45 to-[#070709]',
  },
};

export const POSTER_PALETTES: Record<string, string> = {
  crimson: 'from-[#4a0b12] via-[#1c090d] to-[#0a0a0d]',
  amber: 'from-[#422808] via-[#1b1208] to-[#0a0a0d]',
  cobalt: 'from-[#0d1f3d] via-[#091220] to-[#0a0a0d]',
  emerald: 'from-[#0b3124] via-[#081713] to-[#0a0a0d]',
  slate: 'from-[#27272f] via-[#131318] to-[#0a0a0d]',
  plum: 'from-[#36112c] via-[#180a16] to-[#0a0a0d]',
};
