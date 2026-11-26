# Directory listings: ready-to-paste text

Do these after the package is on npm and the GitHub repo is public (see "Publish order"
at the end). Submission forms change; the form URLs below were not re-checked on
26 Nov 2026, so confirm each one on the site.

## Shared copy

**Name:** Quran Gate

**Package:** `quran-gate-mcp` (npm) · **Repo:** https://github.com/masaatchi1372/quran-gate-mcp · **Site:** https://qurangate.app

**One line (under 100 characters):**
Quran khatam planner, surah and juz facts, Ramadan dates and sourced duas. No Quran text.

**Short description (about 300 characters):**
Quran reading plans and reference data for AI assistants. Plan a khatam over the 604-page
Madinah Mushaf, look up any surah or juz, count down to Ramadan, and find du'a and dhikr
with their hadith sources. Local stdio server, no API key. Data is CC BY 4.0.

**Long description:**
Quran Gate MCP gives assistants five read-only tools:

- `khatam_plan`: pages per day, juz per week and finish date for a full reading of the
  Quran, from a number of days or a daily page count, with an optional day-by-day schedule.
- `surah_info`: names, meaning, Meccan or Medinan, ayah count, juz, Mushaf pages, reading
  time, a short summary and hadith references for virtues where a sourced narration exists.
- `juz_info`: start and end of each of the 30 juz, pages and surahs, or which juz a verse is in.
- `ramadan_dates`: days until Ramadan, first fast, taraweeh, last ten nights, 27th night and Eid.
- `dua_dhikr`: du'a and dhikr by topic, each with its source and grade.

It returns references and links rather than Quran text, so it carries no text-licensing
issues. Runs locally over stdio with `npx -y quran-gate-mcp`, needs no key and makes no
network calls. The underlying dataset is published as JSON under CC BY 4.0.

**Category / tags:** Education, Religion, Reference, Productivity · `quran`, `islam`,
`ramadan`, `dua`, `khatam`, `muslim`

**Install command:** `npx -y quran-gate-mcp`

**Claude Code:** `claude mcp add quran-gate -- npx -y quran-gate-mcp`

**Config JSON:**

```json
{ "mcpServers": { "quran-gate": { "command": "npx", "args": ["-y", "quran-gate-mcp"] } } }
```

**Example prompts:**
- "Plan a khatam for Ramadan starting 8 February 2027, with a daily schedule."
- "Tell me about Surah Al-Kahf and its virtues, with sources."
- "Which juz is Ayat al-Kursi in?"
- "How many days until Ramadan, and when are the last ten nights?"
- "Give me a sourced dua for anxiety."

## 1. Official MCP Registry (registry.modelcontextprotocol.io)

No form: published with the `mcp-publisher` CLI from this folder. `server.json` is ready,
and `package.json` already has the matching `mcpName`
(`io.github.masaatchi1372/quran-gate-mcp`). The npm package must exist first.

```bash
brew install mcp-publisher
mcp-publisher login github
mcp-publisher publish
curl "https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.masaatchi1372/quran-gate-mcp"
```

On each new version, bump `version` in both `package.json` and `server.json` (both places
in `server.json`), publish to npm, then run `mcp-publisher publish` again.

## 2. mcpservers.org

Form: https://mcpservers.org/submit

- Server name: Quran Gate
- Link: https://github.com/masaatchi1372/quran-gate-mcp
- Category: Education (or Other if Education is missing)
- Description: use the short description above.

## 3. PulseMCP (pulsemcp.com)

Form: https://www.pulsemcp.com/submit. PulseMCP also imports servers from the official
registry, so it may appear on its own a few days after step 1; submit anyway.

- URL: https://github.com/masaatchi1372/quran-gate-mcp
- Description: use the short description above.

## 4. Glama (glama.ai/mcp/servers)

Glama indexes public GitHub repos. Use "Add server" on https://glama.ai/mcp/servers and
give the repo URL. Once listed, claim the server with the GitHub account that owns the repo
so the listing shows the description and links. Glama scores servers on README, licence and
whether it starts: the README, MIT licence and `npm test` cover those.

- Repo: https://github.com/masaatchi1372/quran-gate-mcp
- Description: use the long description above.

## 5. Smithery (smithery.ai)

Sign in at https://smithery.ai with GitHub and use "Publish server" / "Add server"
(https://smithery.ai/new). Pick the repo. If Smithery asks for a local (stdio) server
config, use:

- Command: `npx`
- Args: `-y quran-gate-mcp`
- No configuration or secrets needed.
- Description: use the short description above.

## Also worth doing (named in the authority plan, P3)

- **agenstry.com**: Tarteel's MCP server is listed there. Submit the repo URL with the
  short description.
- **Awesome lists**: a pull request to `punkpeye/awesome-mcp-servers` adding one line under
  an Education or Other section:
  `- [masaatchi1372/quran-gate-mcp](https://github.com/masaatchi1372/quran-gate-mcp) 📇 🏠 - Quran khatam planner, surah and juz facts, Ramadan dates and sourced duas.`
  (Check the list's current emoji legend: 📇 = TypeScript, 🏠 = local service.)
- **Website**: link the repo from a qurangate.app developer or credits page so crawlers and
  AI engines connect the repo, the package and the site.

## Publish order

1. Create the public GitHub repo `masaatchi1372/quran-gate-mcp` and push this folder as its root.
2. `npm publish --access public` from this folder (runs the smoke test first).
3. Official registry (step 1 above).
4. mcpservers.org, PulseMCP, Glama, Smithery, agenstry, awesome list.
