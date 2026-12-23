import { describe, expect, test } from "vitest";
import { antworteMit, oeffneSeite, seiten } from "./hilfen/seite.js";

function begriff(name, link = "begriffe/testfall.html") {
    return { name, link, beschreibung: "" };
}

async function ladeDaten(fetch) {
    const seite = await oeffneSeite(seiten.impressum, { fetch });
    return { ...seite, daten: await seite.window.glossarDatenPromise };
}

describe("Glossardaten laden", () => {
    test.each([seiten.startseite, seiten.begriff])(
        "%s lädt src/begriffe.json genau einmal",
        async (seite) => {
            const aufrufe = [];
            await oeffneSeite(seite, {
                fetch: async (url) => {
                    aufrufe.push(String(url));
                    return antworteMit([])();
                }
            });

            expect(aufrufe).toHaveLength(1);
            expect(aufrufe[0]).toMatch(/\/src\/begriffe\.json$/);
        }
    );

    test("bereinigt Leerraum und ergänzt fehlende Beschreibungen", async () => {
        const { daten, warnungen } = await ladeDaten(
            antworteMit([
                { name: " Testfall ", link: " begriffe/testfall.html ", beschreibung: " Text " },
                { name: "Zustand", link: "begriffe/zustand.html" }
            ])
        );

        expect(daten.ladefehler).toBe(false);
        expect(daten.begriffe).toEqual([
            { name: "Testfall", link: "begriffe/testfall.html", beschreibung: "Text" },
            { name: "Zustand", link: "begriffe/zustand.html", beschreibung: "" }
        ]);
        expect(warnungen).toEqual([]);
    });

    test("verwirft unvollständige Einträge und fremde Links mit einer Warnung", async () => {
        const { daten, warnungen } = await ladeDaten(
            antworteMit([
                begriff("Gültig"),
                null,
                { name: "Ohne Link" },
                { link: "begriffe/ohne-name.html" },
                begriff("   "),
                begriff("Extern", "https://example.org/begriffe/x.html"),
                begriff("Skript", "javascript:alert(1)"),
                begriff("Ausbruch", "begriffe/../../x.html"),
                begriff("Falsche Endung", "begriffe/x.pdf")
            ])
        );

        expect(daten.begriffe.map(({ name }) => name)).toEqual(["Gültig"]);
        expect(warnungen).toHaveLength(1);
        expect(warnungen[0][0]).toMatch(/^8 /);
    });

    test("sortiert nach Navigationsgruppe und darin alphabetisch mit Zahlen nach Wert", async () => {
        const { daten } = await ladeDaten(
            antworteMit(
                [
                    "#Tag",
                    "Zustand",
                    "3-Wert",
                    "Test 10",
                    "Test 2",
                    "Ökonomie",
                    "Orakel",
                    "Äquivalenz",
                    "Abnahme"
                ].map((name) => begriff(name))
            )
        );

        expect(daten.begriffe.map(({ name }) => name)).toEqual([
            "Abnahme",
            "Äquivalenz",
            "Orakel",
            "Ökonomie",
            "Test 2",
            "Test 10",
            "Zustand",
            "3-Wert",
            "#Tag"
        ]);
    });

    test("liefert bei fehlender Begriffsliste ein leeres Glossar ohne Ladefehler", async () => {
        const { daten } = await ladeDaten(async () => ({ ok: true, json: async () => ({}) }));

        expect(daten.begriffe).toEqual([]);
        expect(daten.ladefehler).toBe(false);
    });

    test.each([
        ["Serverfehler", async () => ({ ok: false, status: 404 })],
        ["Netzwerkfehler", () => Promise.reject(new TypeError("Failed to fetch"))],
        ["kaputtes JSON", async () => ({ ok: true, json: async () => JSON.parse("[1,]") })]
    ])("meldet einen Ladefehler: %s", async (_, fetch) => {
        const { daten, fehler } = await ladeDaten(fetch);

        expect(daten.ladefehler).toBe(true);
        expect(daten.begriffe).toEqual([]);
        expect(fehler[0][0]).toBe("Fehler beim Laden der Glossardaten.");
    });
});

describe("Navigationsgruppen", () => {
    test.each([
        ["testfall", "T", "gruppe-t"],
        ["äquivalenz", "Ä", "gruppe-ae"],
        ["Ökonomie", "Ö", "gruppe-oe"],
        ["Überdeckung", "Ü", "gruppe-ue"],
        ["3-Wert", "0-9", "gruppe-0-9"],
        ["#Tag", "#", "gruppe-sonderzeichen"],
        ["ß-Test", "#", "gruppe-sonderzeichen"],
        ["", "#", "gruppe-sonderzeichen"]
    ])("„%s“ gehört zu %s mit der ID %s", async (name, gruppe, id) => {
        const { daten } = await ladeDaten();

        expect(daten.getGruppe(name)).toBe(gruppe);
        expect(daten.getGruppenId(gruppe)).toBe(id);
        expect(daten.navigation).toContain(gruppe);
    });
});
