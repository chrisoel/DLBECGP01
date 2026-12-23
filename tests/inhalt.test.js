import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { describe, expect, test } from "vitest";
import { oeffneSeite, srcOrdner } from "./hilfen/seite.js";

const { begriffe } = JSON.parse(readFileSync(path.join(srcOrdner, "begriffe.json"), "utf8"));
const vorlage = "begriffe/_vorlage.html";
// readdir statt existsSync: Die Schreibweise muss auch auf Systemen ohne Groß-/Kleinschreibung stimmen.
const dateien = new Set(
    readdirSync(srcOrdner, { recursive: true }).map((datei) => datei.split(path.sep).join("/"))
);
const htmlSeiten = [...dateien].filter((datei) => datei.endsWith(".html")).sort();
const begriffsSeiten = htmlSeiten.filter((datei) => datei.startsWith("begriffe/") && datei !== vorlage);

function lies(seite) {
    return new JSDOM(readFileSync(path.join(srcOrdner, seite), "utf8")).window.document;
}

// Alle href- und src-Ziele innerhalb von src/, relativ zu src/.
function interneZiele(document, seite) {
    const basis = new URL(seite, "file:///");
    return [...document.querySelectorAll("[href], [src]")]
        .map((element) => new URL(element.getAttribute("href") ?? element.getAttribute("src"), basis))
        .filter((url) => url.protocol === "file:")
        .map((url) => decodeURIComponent(url.pathname).slice(1));
}

describe("begriffe.json", () => {
    test("jeder Begriff hat Name, Link und Beschreibung, nichts ist doppelt", () => {
        for (const { name, link, beschreibung } of begriffe) {
            expect(name.trim(), link).not.toBe("");
            expect(beschreibung.trim(), name).not.toBe("");
        }

        expect(new Set(begriffe.map(({ name }) => name)).size).toBe(begriffe.length);
        expect(new Set(begriffe.map(({ link }) => link)).size).toBe(begriffe.length);
    });

    test("zu jedem Begriff gibt es eine Seite und zu jeder Seite einen Begriff", () => {
        expect(begriffe.map(({ link }) => link).sort()).toEqual(begriffsSeiten);
    });

    test("begriffeDaten.js übernimmt jeden Eintrag unverändert und ohne Warnung", async () => {
        const { window, warnungen, fehler } = await oeffneSeite("index.html");
        const { begriffe: geladen } = await window.glossarDatenPromise;
        const nachLink = (a, b) => a.link.localeCompare(b.link);

        expect([...geladen].sort(nachLink)).toEqual([...begriffe].sort(nachLink));
        expect(warnungen).toEqual([]);
        expect(fehler).toEqual([]);
    });
});

describe.each(begriffe)("Begriffsseite $link", ({ name, link }) => {
    const document = lies(link);

    test("Titel und Überschrift nennen den Begriff", () => {
        expect(document.title).toBe(`${name} – Glossar`);
        expect(document.querySelector("h1").textContent).toBe(name);
    });

    test("hat Definition, weitere Informationen und einen Verweis auf einen anderen Begriff", () => {
        const ueberschriften = [...document.querySelectorAll("h2")].map(({ textContent }) => textContent);
        const verweise = interneZiele(document, link).filter(
            (ziel) => begriffsSeiten.includes(ziel) && ziel !== link
        );

        expect(ueberschriften).toEqual(expect.arrayContaining(["Definition", "Weitere Informationen"]));
        expect(document.querySelector("h2 + .highlight").textContent.trim()).not.toBe("");
        expect(verweise).not.toEqual([]);
    });
});

describe.each(htmlSeiten)("%s", (seite) => {
    test("alle internen Links, Bilder, Stile und Skripte existieren", async () => {
        // Nach dem Laden sind auch Logo, Footer und Glossartabelle geprüft.
        const { document, skriptfehler } = await oeffneSeite(seite);
        const ziele = interneZiele(document, seite);

        expect(ziele).toEqual(expect.arrayContaining(["index.html", "logo.png", "style.css"]));
        expect(ziele.filter((ziel) => !dateien.has(ziel))).toEqual([]);
        expect(skriptfehler).toEqual([]);
    });
});

describe("Wartungsanleitung", () => {
    const anleitung = readFileSync(
        fileURLToPath(new URL("../docs/wartungsanleitung.md", import.meta.url)),
        "utf8"
    );

    test("der Beispieleintrag hat dieselben Felder wie die echten Einträge", () => {
        const beispiele = [...anleitung.matchAll(/```json\n(\{[\s\S]*?\n\})\n```/g)].map(([, json]) =>
            JSON.parse(json)
        );

        expect(beispiele).not.toEqual([]);
        for (const eintrag of [...beispiele, ...begriffe]) {
            expect(Object.keys(eintrag)).toEqual(["name", "link", "beschreibung"]);
        }
    });

    test("genannte Dateien und die Stellen der Vorlage gibt es", () => {
        const genannt = [...anleitung.matchAll(/`src\/([\w/.]+\.(?:html|js|json|css))`/g)]
            .map(([, datei]) => datei)
            .filter((datei) => datei !== "begriffe/regressionstest.html");
        const quelltext = readFileSync(path.join(srcOrdner, vorlage), "utf8");

        expect(genannt.filter((datei) => !dateien.has(datei))).toEqual([]);
        for (const stelle of [
            "<title>Neuer Begriff",
            "<h1>Neuer Begriff</h1>",
            "<h2>Definition</h2>",
            '<p class="highlight">',
            "<h2>Weitere Informationen</h2>"
        ]) {
            expect(quelltext).toContain(stelle);
        }
    });
});
