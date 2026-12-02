import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { webcrypto } from "node:crypto";
import ts from "typescript";

Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
globalThis.btoa = value => Buffer.from(value, "binary").toString("base64");
globalThis.atob = value => Buffer.from(value, "base64").toString("binary");

const source = await readFile(new URL("../lib/client-crypto.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
const moduleUrl = "data:text/javascript;base64," + Buffer.from(compiled).toString("base64");
const cryptoModule = await import(moduleUrl);
const passphrase = "correct horse battery staple 2026";
const bundle = await cryptoModule.createBusinessKeyBundle(passphrase);
assert.equal(bundle.v, 1);
assert.ok(bundle.protectedPrivateKey.ciphertext);
const key = await cryptoModule.unlockBusinessDataKey(bundle, passphrase);
const privateKey = await cryptoModule.unlockBusinessPrivateKey(bundle, passphrase);
const privateData = { name: "نمونه آزمایشی", phone: "+989120000000", address: "نشانی غیرواقعی" };
const encrypted = await cryptoModule.encryptPrivatePayload(privateData, key, 1);
assert.equal(JSON.stringify(await cryptoModule.decryptPrivatePayload(encrypted, key)), JSON.stringify(privateData));
const publicEncrypted = await cryptoModule.encryptPublicPayload(bundle.publicKeyJwk, { customer: privateData }, 1);
// The owner can decrypt public-form payloads using the same business data key.
const publicPlain = await cryptoModule.decryptPublicPayload(publicEncrypted, privateKey);
assert.deepEqual(publicPlain.payload, { customer: privateData });
const tampered = { ...encrypted, ciphertext: encrypted.ciphertext.slice(0, -4) + "AAAA" };
await assert.rejects(() => cryptoModule.decryptPrivatePayload(tampered, key));
await assert.rejects(() => cryptoModule.unlockBusinessDataKey(bundle, "this is the wrong passphrase"));
await assert.rejects(() => cryptoModule.createBusinessKeyBundle("short"));
console.log("PASS: key generation, encrypted private-key backup, unlock, payload round-trip, public encryption, tamper detection, wrong-passphrase rejection, passphrase policy");
