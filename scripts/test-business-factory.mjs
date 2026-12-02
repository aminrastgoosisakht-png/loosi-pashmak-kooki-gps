import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const industrySource = fs.readFileSync("lib/industry-config.ts", "utf8");
const templateSource = fs.readFileSync("lib/site-templates.ts", "utf8");
const factorySource = fs.readFileSync("lib/business-factory.ts", "utf8");
const industryJs = ts.transpile(industrySource, { module: ts.ModuleKind.CommonJS });
const templateJs = ts.transpile(templateSource, { module: ts.ModuleKind.CommonJS });
const factoryJs = ts.transpile(factorySource, { module: ts.ModuleKind.CommonJS });
function load(source, imports = {}) {
  const sandbox = { exports: {}, require: (id) => imports[id] ?? {} };
  vm.runInNewContext(source, sandbox);
  return sandbox.exports;
}
const industry = load(industryJs);
const templates = load(templateJs);
const factory = load(factoryJs, {
  "@/lib/industry-config": industry,
  "@/lib/site-templates": templates,
});

for (const option of industry.industryOptions) {
  const preset = factory.getBusinessFactoryPreset(option.id);
  assert.ok(preset, `missing preset for ${option.id}`);
  assert.equal(preset.industryType, option.id);
  assert.ok(preset.sections.length > 0);
  assert.ok(preset.modules.length > 0);
  assert.ok(templates.getSiteTemplate(preset.templateId));
}
assert.equal(factory.getBusinessFactoryPreset("NOT_A_REAL_INDUSTRY"), null);

const starter = factory.buildStarterWebsiteContent("نمونه کسب‌وکار", { offerings: ["خدمت آزمایشی"], courses: ["دوره آزمایشی"] });
assert.equal(starter.heroTitle, "نمونه کسب‌وکار");
assert.equal(starter.locale, "fa");
assert.equal(starter.direction, "rtl");
assert.equal(starter.setupStatus, "NEEDS_OWNER_CONTENT");
assert.equal(starter.phone, "");
assert.deepEqual(Array.from(starter.gallery), []);
assert.equal(starter.setupChecklist.ownerApproval, false);
assert.equal(starter.services[0].title, "خدمت آزمایشی");
assert.equal(starter.courses[0].title, "دوره آزمایشی");

const valid = factory.validateBusinessFactoryInput({ name: "تالادیس", industryType: "BEAUTY_ACADEMY", offerings: "کاشت ناخن\nدوره آموزشی", courses: "آموزش مقدماتی\nآموزش پیشرفته" });
assert.equal(valid.ok, true);
assert.equal(valid.templateId, "beauty-academy");
assert.deepEqual(Array.from(valid.preset.modules), ["CONTENT", "CATALOG", "INQUIRIES", "BOOKINGS", "COURSES"]);
assert.deepEqual(Array.from(valid.offerings), ["کاشت ناخن", "دوره آموزشی"]);
assert.deepEqual(Array.from(valid.courses), ["آموزش مقدماتی", "آموزش پیشرفته"]);
assert.equal(factory.validateBusinessFactoryInput({ name: "x", industryType: "SERVICES" }).ok, false);
assert.equal(factory.validateBusinessFactoryInput({ name: "کلینیک نمونه", industryType: "CLINIC" }).ok, false);
assert.equal(factory.validateBusinessFactoryInput({ name: "شرکت نمونه", industryType: "SERVICES", templateId: "unknown" }).ok, false);

console.log("Business factory preset, starter content, and validation tests passed.");
