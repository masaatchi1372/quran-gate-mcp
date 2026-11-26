// Smoke test: starts the built server over stdio with the official MCP client
// and calls every tool. Run with `npm test` (builds first).
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const server = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const client = new Client({ name: "smoke-test", version: "0.0.0" });
await client.connect(new StdioClientTransport({ command: process.execPath, args: [server] }));

const call = async (name, args = {}) => {
  const res = await client.callTool({ name, arguments: args });
  const text = res.content[0].text;
  if (res.isError) return { error: text };
  return JSON.parse(text);
};

let passed = 0;
const check = async (label, fn) => {
  await fn();
  passed++;
  console.log(`ok  ${label}`);
};

const { tools } = await client.listTools();
await check("lists 5 tools", () =>
  assert.deepEqual(tools.map((t) => t.name).sort(), ["dua_dhikr", "juz_info", "khatam_plan", "ramadan_dates", "surah_info"])
);

const { resources } = await client.listResources();
await check("lists 5 dataset resources", () => assert.equal(resources.length, 5));

await check("khatam_plan: 30 days", async () => {
  const r = await call("khatam_plan", { days: 30, start_date: "2027-02-08" });
  assert.equal(r.pagesPerDay, 20.13);
  assert.equal(r.juzPerWeek, 7);
  assert.equal(r.finishDate, "2027-03-10");
  assert.match(r.attribution, /Quran Gate/);
});

await check("khatam_plan: 5 pages a day, with schedule", async () => {
  const r = await call("khatam_plan", { pages_per_day: 5, start_date: "2026-12-01", include_schedule: true });
  assert.equal(r.totalDays, 121); // ceil(604 / 5)
  assert.equal(r.schedule.length, 121);
  assert.deepEqual(r.schedule[0], { day: 1, date: "2026-12-01", pageStart: 1, pageEnd: 5 });
  assert.equal(r.schedule.at(-1).pageEnd, 604);
});

await check("khatam_plan: rejects both inputs", async () => {
  const r = await call("khatam_plan", { days: 10, pages_per_day: 5 });
  assert.ok(r.error);
});

await check("surah_info: by name spelling", async () => {
  const r = await call("surah_info", { surah: "Surah Mulk" });
  assert.equal(r.number, 67);
  assert.equal(r.ayahCount, 30);
  assert.equal(r.revelation, "Meccan");
  assert.equal(r.readOnline.en, "https://qurangate.app/surah/al-mulk");
  assert.ok(r.virtues.length > 0);
});

await check("surah_info: by number and Arabic name", async () => {
  assert.equal((await call("surah_info", { surah: 18 })).name, "Surah Al-Kahf");
  assert.equal((await call("surah_info", { surah: "الكهف" })).number, 18);
  assert.equal((await call("surah_info", { surah: "yaseen" })).number, 36);
});

await check("juz_info: juz 30", async () => {
  const r = await call("juz_info", { juz: 30 });
  assert.equal(r.starts, "An-Naba 78:1");
  assert.equal(r.ends, "An-Nas 114:6");
  assert.equal(r.pages, "582-604");
});

await check("juz_info: find juz of 2:255 (Ayat al-Kursi)", async () => {
  const r = await call("juz_info", { surah: 2, ayah: 255 });
  assert.equal(r.juz, 3);
});

await check("ramadan_dates: before Ramadan 1448", async () => {
  const r = await call("ramadan_dates", { today: "2026-11-26" });
  assert.equal(r.firstFast, "2027-02-08");
  assert.equal(r.phase, "before");
  assert.equal(r.daysUntilRamadan, 74);
  assert.equal(r.eidAlFitr, "2027-03-09");
});

await check("ramadan_dates: during Ramadan, by year", async () => {
  const r = await call("ramadan_dates", { year: 2027, today: "2027-02-10" });
  assert.equal(r.phase, "during");
  assert.equal(r.dayOfRamadan, 3);
});

await check("dua_dhikr: search", async () => {
  const r = await call("dua_dhikr", { query: "anxiety" });
  assert.ok(r.items.some((i) => i.id === "worry-and-grief"));
  assert.ok(r.items[0].source);
});

await check("dua_dhikr: Quran entry carries no verse text", async () => {
  const r = await call("dua_dhikr", { id: "rabbana-atina" });
  assert.equal(r.item.arabic, undefined);
  assert.match(r.item.textNote, /not included/);
});

await check("dua_dhikr: list all", async () => {
  const r = await call("dua_dhikr");
  assert.ok(r.count >= 50);
});

await client.close();
console.log(`\n${passed} checks passed`);
