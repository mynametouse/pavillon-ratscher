// The scenes of the production for the workbench: all of them, or those named in SZENEN=oel,leim (one file each: viz3/src/fert/fert_st_<name>.js, viz3/src/gg/gg_fs_<name>.js)
import { readdirSync } from "node:fs";
const D = new URL("../../viz3/src/", import.meta.url),
  da = (d) => readdirSync(new URL(d + "/", D)),
  nur = (process.env.SZENEN || "").split(",").filter(Boolean);
export const NAMEN = da('gg').filter(f => /^gg_fs_\w+\.js$/.test(f)).map(f => f.slice(6, -3)).filter(n => !nur.length || nur.includes(n)); // prettier-ignore
for (const n of NAMEN) {
  await import(new URL("fert/fert_st_" + n + ".js", D).href);
  await import(new URL("gg/gg_fs_" + n + ".js", D).href);
}
