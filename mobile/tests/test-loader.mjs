import { register } from "node:module";

globalThis.__DEV__ = false;

const hooksSource = `
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const mobileRoot = ${JSON.stringify(new URL("..", import.meta.url).pathname)};

function resolveWithExt(basePath) {
  for (const ext of ["", ".ts", ".tsx", ".js"]) {
    const candidate = basePath + ext;
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return pathToFileURL(candidate).href;
    }
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "react-native") {
    return { url: "data:text/javascript,export const Platform = { OS: 'web' };", shortCircuit: true };
  }
  if (specifier.startsWith("@/")) {
    const resolved = resolveWithExt(path.join(mobileRoot, specifier.slice(2)));
    if (resolved) return nextResolve(resolved, context);
  }
  if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    const resolved = resolveWithExt(path.resolve(parentDir, specifier));
    if (resolved) return nextResolve(resolved, context);
  }
  return nextResolve(specifier, context);
}
`;

register("data:text/javascript," + encodeURIComponent(hooksSource));
