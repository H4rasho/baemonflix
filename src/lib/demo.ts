// Sample selections for design review. Durations and ranking are illustrative.
// Tile indexes refer to the two-column contact sheet in public/demo.
export const videos = [
  { id: "2wA_b6YHjqQ", title: "SHEESH", type: "Videoclip", year: 2024, time: "3:07", tile: -1 },
  { id: "Zp-Jhuhq0bQ", title: "DRIP", type: "Videoclip", year: 2024, time: "3:15", tile: 0 },
  { id: "M8r3x4Re8-I", title: "LIKE THAT", type: "Performance", year: 2024, time: "2:55", tile: 1 },
  { id: "eJCHKjt0MPw", title: "FOREVER", type: "Videoclip", year: 2024, time: "3:41", tile: 2 },
  { id: "olDWm2veCrM", title: "BATTER UP", type: "Videoclip", year: 2023, time: "3:09", tile: 3 },
  { id: "FpOzMBwjSK0", title: "SHEESH · It’s Live", type: "En vivo", year: 2024, time: "4:16", tile: 6 },
  { id: "JkGHAcrbnF0", title: "DRIP · Making Film", type: "Detrás de cámaras", year: 2024, time: "12:24", tile: 7 },
  { id: "GsV1i0QHi-o", title: "Stuck In The Middle", type: "Videoclip", year: 2024, time: "4:08", tile: 4 },
  { id: "kOanBE5Wg24", title: "SHEESH · Performance", type: "Performance", year: 2024, time: "3:05", tile: 5 },
];
export type Video = (typeof videos)[number];
export const featured = videos.slice(0, 4);
export const watch = (video: Video) => 'https://www.youtube.com/watch?v=' + video.id;
