export const seasons = ["spring", "summer", "autumn", "winter"] as const;
export type Season = typeof seasons[number];
export const seasonNames = { spring: "春", summer: "夏", autumn: "秋", winter: "冬" };
export const weatherNames = { clear: "晴天", clouds: "阴天", wind: "有风", rain: "下雨", fog: "起雾", snow: "降雪", gale: "大风落叶", downpour: "暴雨" };
export type Weather = keyof typeof weatherNames;
const ordinary:Weather[]=["clear","clouds","wind","rain","fog"];
export const seasonWeather:Record<Season,Weather[]> = {
  spring:ordinary, summer:[...ordinary,"downpour"], autumn:[...ordinary,"gale"], winter:[...ordinary,"snow"],
};
export function allowedWeather(value:Weather|"auto",season:Season) {
  return value==="auto" || seasonWeather[season].includes(value) ? value : "auto";
}
export type Settings = { season: Season | "auto"; weather: Weather | "auto"; hour: number | "auto" };
export type Interior = { building: string; floor: number };
export const buildings = [
  { id: "house-0", name: "阳台住宅", floors: 2, rooms:["亲子客厅","儿童房"] }, { id: "house-1", name: "蓝灰住宅", floors: 2, rooms:["家庭画室","榻榻米卧房"] },
  { id: "house-2", name: "坡顶住宅", floors: 2, rooms:["暖桌茶间","琴房与卧间"] }, { id: "store", name: "春樱便利店", floors: 1 },
  { id: "shrine", name: "神社正殿", floors: 1 },
];
export function initialSettings(query: URLSearchParams): Settings {
  const season = seasons.find(s => s === query.get("season")) ?? "auto";
  const weather = (Object.keys(weatherNames) as Weather[]).find(w => w === query.get("weather")) ?? "auto";
  const time = query.get("time");
  return { season, weather:allowedWeather(weather,season==="auto"?"spring":season), hour: time === "day" ? 11.5 : time === "night" ? 22 : "auto" };
}
export function clockLabel(hour: number) {
  const minutes = Math.floor(hour * 60) % 1440;
  return [Math.floor(minutes / 60), minutes % 60].map(n => String(n).padStart(2, "0")).join(":");
}
