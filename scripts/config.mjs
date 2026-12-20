// 两个脚本共用的设置。默认值就是 BuilderSpace 用的，什么都不配也能跑。
// 想改的人在自己的工作文件夹里放一个 brief.config.json，不用动 skill 目录，更新模板也不会冲突。
// 字段说明见 references/config.md。
import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

if (Number(process.versions.node.split(".")[0]) < 20) {
  console.error(`需要 Node.js 20 或以上，现在是 ${process.versions.node}。去 https://nodejs.org 装新版再跑。`);
  process.exit(2);
}

const args = process.argv.slice(2);
const i = args.indexOf("--config");
const file = path.resolve(i >= 0 && args[i + 1] ? args[i + 1] : "brief.config.json");
export const config = await readFile(file, "utf8").then(
  (t) => {
    try {
      return JSON.parse(t);
    } catch (e) {
      console.error(`${file} 不是合法的 JSON：${e.message}`);
      process.exit(2);
    }
  },
  (e) => {
    if (i < 0 && e.code === "ENOENT") return {};
    console.error(`读不了 ${file}：${e.message}`);
    process.exit(2);
  },
);

export const TZ = config.timezone ?? "Australia/Sydney";
try {
  new Intl.DateTimeFormat("en", { timeZone: TZ });
} catch {
  console.error(`brief.config.json 的 timezone 不对：${TZ}。要写成 Australia/Sydney、Asia/Shanghai 这种。`);
  process.exit(2);
}
export const TZ_LABEL = TZ === "Australia/Sydney" ? "悉尼时间" : `${TZ} 时间`;

const at = (d) => d.toLocaleString("sv-SE", { timeZone: TZ }); // 2026-12-21 02:07:00
export const localStamp = (d = new Date()) => at(d).slice(0, 16);
export const localHour = (d = new Date()) => Number(at(d).slice(11, 13));
// 那一天在 TZ 里的零点，夏令时也对，和电脑自己的时区无关
export const localMidnight = (ymd) => {
  const utc = new Date(`${ymd}T00:00:00Z`);
  const guess = new Date(utc - (new Date(`${at(utc).replace(" ", "T")}Z`) - utc));
  return new Date(utc - (new Date(`${at(guess).replace(" ", "T")}Z`) - guess));
};
export const expand = (p) => path.resolve(String(p).replace(/^~(?=$|[\\/])/, os.homedir()));
