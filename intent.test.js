const fs = require("fs"), assert = require("assert");
require("./intent-engine.js");
const spec = fs.readFileSync(__dirname + "/intent-spec.txt", "utf8");
let calls = 0, clock = 0;
const handlers = {}; for (const l of spec.trim().split("\n")) handlers[l.split("~")[0]] = () => { calls++; return "ok"; };
const findExercise = (t) => (t.match(/жим\S*|присед\S*|станов\S*|подтяг\S*|махи|два упражнения/g) || []).flatMap((x) => x === "два упражнения" ? ["a", "b"] : [x]);
const E = GymIntent.create({ spec, handlers, findExercise, now: () => clock });
assert.strictEqual(E.list.length, 120);
const bad = [];
for (const i of E.list) {
  const r = E.route(i.example), want = GymIntent.WRITE.has(i.id) ? "confirm" : "ok";
  if (r.intentId !== i.id || r.status !== want) bad.push(`${i.id} «${i.example}» -> ${r.status} ${r.intentId || r.options || ""} ${r.missing || ""}`);
}
console.log(`intent: ${120 - bad.length}/120`); console.log(bad.join("\n"));
calls = 0;
let r = E.route("удали тренировку за 12.12"); assert.strictEqual(calls, 0, "без подтверждения");
E.confirm(r.token); E.confirm(r.token); assert.strictEqual(calls, 1, "один раз");
r = E.route("удали тренировку за 12.12"); clock += 61000; assert.strictEqual(E.confirm(r.token).status, "cancelled");
assert.strictEqual(E.route("не удаляй тренировку за 12.12").status, "cancelled");
assert.strictEqual(E.route("удали тренировку").status, "clarify");
assert.strictEqual(E.route("как сварить борщ").status, "outside");
assert.strictEqual(E.route("скок белка осталось").intentId, "NUT_001");
assert.strictEqual(E.route("снеси тренировку за 12.12").status, "confirm");
assert.strictEqual(E.route("болит плечо, удали тренировку за 12.12").intentId, "REC_005");
// регрессии аудита
for (const q of ["выключи анимации", "измени мой вес на 80", "поставь цель 100 кг в жиме"]) assert.strictEqual(E.route(q).status, "ok", q);
assert.strictEqual(E.route("удали тренировку за 12.12.25").params.date, "12.12.25");
assert.notStrictEqual(E.route("удали последний подход из тренировки за 12.12").intentId, "DAT_004");
assert.strictEqual(E.route("что я ел вчера").intentId, "DAT_005");
console.log("защитные проверки пройдены");
process.exit(bad.length ? 1 : 0);
