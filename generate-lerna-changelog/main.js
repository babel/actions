const cp = require("child_process");
cp.execSync(`cd ${__dirname}; npm ci`);

const fs = require("fs");

{
  // GitHub has a bug where their API says that the Copilot user URL is
  // https://api.github.com/users/Copilot, but it's actually
  // https://api.github.com/users/Copilot[bot]
  const fileToFix = require.resolve("lerna-changelog/lib/github-api.js");
  let text = fs.readFileSync(fileToFix, "utf-8");
  text = text.replace("_fetch(url) {\n", `_fetch(url) { if (url === "https://api.github.com/users/Copilot") url += "[bot]";\n`);
  fs.writeFileSync(fileToFix, text);
}

const core = require("@actions/core");
const lernaChangelog = require.resolve("lerna-changelog/bin/cli.js");

const tagFrom = core.getInput("from", { required: true });
const tagTo = core.getInput("to", { required: true });
const tagFilter = core.getInput("filter");

if (tagFilter) {
  // Patch lerna-changelog to keep only matching tags.
  const filepath = require.resolve("lerna-changelog/lib/changelog.js");
  let code = fs.readFileSync(filepath, "utf-8");
  const mapTags = ".map(ref => ref.substr(TAG_PREFIX.length))";
  code = code.replace(
    `${mapTags};`,
    `${mapTags}\n                    .filter(ref => ref.includes(${JSON.stringify(tagFilter)}));`,
  );
  fs.writeFileSync(filepath, code);
}

const changelog = cp.execFileSync(
  process.execPath,
  [lernaChangelog, "--from", tagFrom, "--to", tagTo],
  { encoding: "utf8" },
).trim();

core.setOutput("changelog", JSON.stringify(changelog));
