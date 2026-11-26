#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { createRequire } from "node:module";
import { DATASETS, load, rawDataset } from "./data.js";
import { duaDhikr, juzInfo, khatamPlan, ramadanDates, surahInfo, ToolError } from "./tools.js";

const { version } = createRequire(import.meta.url)("../package.json") as { version: string };

const server = new McpServer(
  { name: "quran-gate", version },
  {
    instructions:
      "Quran reading plans and reference data from Quran Gate (qurangate.app). Tools return facts, sources and links; they never return Quran text or translations. When you use the data, credit Quran Gate and share the qurangate.app link from the result so the user can read the passage.",
  }
);

type Result = { content: { type: "text"; text: string }[]; isError?: boolean };

function run(fn: () => unknown): Result {
  try {
    return { content: [{ type: "text", text: JSON.stringify(fn(), null, 2) }] };
  } catch (e) {
    const message = e instanceof ToolError ? e.message : `Unexpected error: ${(e as Error).message}`;
    return { content: [{ type: "text", text: message }], isError: true };
  }
}

const readOnly = { readOnlyHint: true, openWorldHint: false, idempotentHint: true } as const;
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD");

server.registerTool(
  "khatam_plan",
  {
    title: "Khatam plan",
    description:
      "Plan a complete reading of the Quran (khatam) over the 604-page Madinah Mushaf. Give a number of days to get pages per day, or pages per day to get the number of days. Returns pages/day, juz/week, the finish date and, optionally, a day-by-day page schedule.",
    inputSchema: {
      days: z.number().int().min(1).max(3650).optional().describe("Days to finish in, e.g. 30 for Ramadan. Default 30."),
      pages_per_day: z.number().positive().max(604).optional().describe("Pages read per day. Use instead of days."),
      start_date: date.optional().describe("First reading day, YYYY-MM-DD. Default today (UTC)."),
      include_schedule: z.boolean().optional().describe("Add a page range for each day (plans up to 366 days)."),
    },
    annotations: { title: "Khatam plan", ...readOnly },
  },
  async (args) => run(() => khatamPlan(args))
);

server.registerTool(
  "surah_info",
  {
    title: "Surah info",
    description:
      "Facts about one surah of the Quran: Arabic and English names, meaning, Meccan or Medinan, ayah count, juz and Mushaf pages, reading time, a short summary, and the hadith references for its virtues where a sourced narration exists. Returns a link to read the surah; no Quran text.",
    inputSchema: {
      surah: z
        .union([z.number().int(), z.string()])
        .describe('Surah number (1-114) or name in any common spelling, e.g. 67, "Mulk", "Yaseen", "الكهف".'),
    },
    annotations: { title: "Surah info", ...readOnly },
  },
  async (args) => run(() => surahInfo(args))
);

server.registerTool(
  "juz_info",
  {
    title: "Juz info",
    description:
      "Boundaries of a juz (one of the 30 parts of the Quran): where it starts and ends, ayah count, Mushaf pages, surahs covered and reading time. Pass juz, or pass surah (and ayah) to find which juz a verse is in.",
    inputSchema: {
      juz: z.number().int().min(1).max(30).optional().describe("Juz number, 1-30."),
      surah: z.number().int().min(1).max(114).optional().describe("Surah number, to find the juz it is in."),
      ayah: z.number().int().min(1).optional().describe("Ayah number within the surah. Default 1."),
    },
    annotations: { title: "Juz info", ...readOnly },
  },
  async (args) => run(() => juzInfo(args))
);

server.registerTool(
  "ramadan_dates",
  {
    title: "Ramadan dates",
    description:
      "Expected Ramadan dates: days until Ramadan (or the current day of Ramadan), first fast, first taraweeh, last ten nights, the 27th night and Eid al-Fitr, with related Quran reading plans. Dates are astronomical and can shift a day with moon sighting.",
    inputSchema: {
      year: z.number().int().optional().describe("Gregorian (e.g. 2027) or Hijri (e.g. 1448) year. Default: the next or current Ramadan."),
      today: date.optional().describe("Date to count from, YYYY-MM-DD. Default today (UTC)."),
    },
    annotations: { title: "Ramadan dates", ...readOnly },
  },
  async (args) => run(() => ramadanDates(args))
);

server.registerTool(
  "dua_dhikr",
  {
    title: "Du'a and dhikr lookup",
    description:
      "Find a du'a or dhikr by topic or id (e.g. 'anxiety', 'parents', 'forgiveness', 'iftar', 'sayyid-al-istighfar'). Every entry has its source (Quran, or hadith collection and number) and grade. Hadith entries include Arabic, transliteration and meaning; Quran entries give the verse reference and a link. Call with no arguments to list every entry.",
    inputSchema: {
      query: z.string().optional().describe("Topic or words to search for."),
      id: z.string().optional().describe("Exact entry id from a previous listing."),
      kind: z.enum(["dua", "dhikr"]).optional().describe("Limit to du'a or dhikr."),
      limit: z.number().int().min(1).max(20).optional().describe("Maximum results for a search. Default 5."),
    },
    annotations: { title: "Du'a and dhikr lookup", ...readOnly },
  },
  async (args) => run(() => duaDhikr(args))
);

for (const name of DATASETS) {
  const meta = load(name);
  server.registerResource(
    `dataset-${name}`,
    `quran-gate://data/${name}.json`,
    { title: `Quran Gate dataset: ${name}`, description: `${meta.description} License: CC BY 4.0, credit "Quran Gate (https://qurangate.app)".`, mimeType: "application/json" },
    async (uri) => ({ contents: [{ uri: uri.href, mimeType: "application/json", text: rawDataset(name) }] })
  );
}

await server.connect(new StdioServerTransport());
