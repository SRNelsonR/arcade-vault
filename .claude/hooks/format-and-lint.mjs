// Hook PostToolUse: formatea con Prettier, quita líneas en blanco y revisa con ESLint el archivo recién creado o editado.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import {
  dirname,
  extname,
  isAbsolute,
  relative,
  resolve,
  sep,
} from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const ignoredDirs = ["node_modules", ".next", "references"];
const lintable = [".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs"];
const input = JSON.parse(readFileSync(0, "utf8"));
const filePath = input.tool_input?.file_path;
if (!filePath) process.exit(0);
const file = resolve(root, filePath);
const rel = relative(root, file);
const outside = rel.startsWith("..") || isAbsolute(rel);
if (outside || ignoredDirs.includes(rel.split(sep)[0]) || !existsSync(file)) {
  process.exit(0);
}
function run(bin, args) {
  try {
    execFileSync(
      process.execPath,
      [resolve(root, "node_modules", bin), ...args],
      {
        cwd: root,
        stdio: "pipe",
      },
    );
  } catch (error) {
    // Exit 2 devuelve stderr a Claude para que corrija el problema.
    process.stderr.write(
      `${error.stdout ?? ""}${error.stderr ?? ""}` || error.message,
    );
    process.exit(2);
  }
}
// Quita las líneas en blanco, salvo las que forman parte de un string o template.
function removeBlankLines(isScript) {
  const code = readFileSync(file, "utf8");
  const literals = [];
  if (isScript) {
    const source = ts.createSourceFile(
      file,
      code,
      ts.ScriptTarget.Latest,
      true,
    );
    const visit = (node) => {
      if (ts.isStringLiteral(node) || ts.isTemplateLiteralToken(node)) {
        literals.push([node.getStart(source), node.end]);
      }
      node.getChildren(source).forEach(visit);
    };
    visit(source);
  }
  const result = code.replace(/^[ \t]*\r?\n/gm, (line, offset) =>
    literals.some(([start, end]) => offset > start && offset < end) ? line : "",
  );
  if (result !== code) writeFileSync(file, result);
}
run("prettier/bin/prettier.cjs", ["--write", "--ignore-unknown", file]);
const extension = extname(file).toLowerCase();
const isScript = lintable.includes(extension);
if (isScript || extension === ".css") removeBlankLines(isScript);
if (isScript) {
  run("eslint/bin/eslint.js", ["--fix", "--no-warn-ignored", file]);
}
