// Inlines @lucasmarkes/hairline into hairline-showcase.html (and showcase.template.html)
// between /*__HAIRLINE_START__*/ and /*__HAIRLINE_END__*/ markers so either file works directly from file://.
const fs = require("fs");
const path = require("path");

const REPO = path.resolve(__dirname, "../..");
const LIB = path.join(REPO, "node_modules/@lucasmarkes/hairline/dist/index.js");
const OUT = path.join(REPO, "hairline-showcase.html");
const TPL = path.join(__dirname, "showcase.template.html");

const lib = fs.readFileSync(LIB, "utf8");
const at = lib.lastIndexOf("export {");
if (at < 0) throw new Error("no export block in hairline dist");
const names = lib.slice(at + 8, lib.indexOf("}", at)).trim();
const body = `/*__HAIRLINE_START__*/\n(function () {\n"use strict";\n${lib.slice(0, at)}\nwindow.Hairline = { ${names.replace(/\s+/g, " ")} };\n})();\n/*__HAIRLINE_END__*/`;

for (const bad of ["</script", "<!--", "import.meta"]) {
  if (body.includes(bad)) throw new Error("unsafe to inline: " + bad);
}

let src = fs.readFileSync(TPL, "utf8");
const re = /\/\*__HAIRLINE_START__\*\/[\s\S]*?\/\*__HAIRLINE_END__\*\/|\/\*__HAIRLINE_LIB__\*\//;
if (!re.test(src)) throw new Error("hairline marker missing in template");

const built = src.replace(re, () => body);
fs.writeFileSync(TPL, built);
fs.writeFileSync(OUT, built);
console.log("wrote", OUT, "and", TPL, (fs.statSync(OUT).size / 1024).toFixed(1) + " KB", "exports:", names.split(",").length);
