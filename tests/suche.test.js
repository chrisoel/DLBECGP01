import { describe, expect, test } from "vitest";
import { antworteMit, datenVerarbeitet, ladeVonPlatte, oeffneSeite, seiten, texte } from "./hilfen/seite.js";

function tippe({ window, document }, text) {
    const feld = document.getElementById("search");
    feld.value = text;
    feld.dispatchEvent(new window.Event("input", { bubbles: true }));
}

function treffer({ document }) {
    return texte(document.querySelectorAll("#results li a"));
}

describe("Suche", () => {
    test("zeigt Treffer während der Eingabe und leert sie mit dem Feld", async () => {
        const seite = await oeffneSeite(seiten.startseite);

        expect(treffer(seite)).toEqual([]);
        tippe(seite, "testb");
        expect(treffer(seite)).toEqual(["Testbasis", "Testbedingung"]);
        tippe(seite, "testbas");
        expect(treffer(seite)).toEqual(["Testbasis"]);
        tippe(seite, "   ");
        expect(treffer(seite)).toEqual([]);
    });

    test("berücksichtigt Text, der vor dem Eintreffen der Glossardaten getippt wurde", async () => {
        let gibDatenFrei;
        const freigabe = new Promise((resolve) => (gibDatenFrei = resolve));
        const seite = await oeffneSeite(seiten.startseite, {
            fetch: async (url) => {
                await freigabe;
                return ladeVonPlatte(url);
            },
            warten: false
        });

        tippe(seite, "testfall");
        expect(treffer(seite)).toEqual([]);
        gibDatenFrei();
        await datenVerarbeitet(seite.window);
        expect(treffer(seite)).toEqual(["Testfall"]);
    });

    test("ignoriert Groß- und Kleinschreibung, auch bei Umlauten, und findet Wortteile", async () => {
        const seite = await oeffneSeite(seiten.startseite);

        tippe(seite, " äQUI ");
        expect(treffer(seite)).toEqual(["Äquivalenzklassenbildung"]);
        tippe(seite, "FALL");
        expect(treffer(seite)).toEqual(["Testfall"]);
        tippe(seite, "gibt es nicht");
        expect(treffer(seite)).toEqual([]);
    });

    test.each([seiten.startseite, seiten.begriff, seiten.impressum])(
        "verlinkt von %s aus auf die Begriffsseite",
        async (pfad) => {
            const seite = await oeffneSeite(pfad);

            tippe(seite, "testbasis");
            expect(seite.document.querySelector("#results a").href).toMatch(
                /\/src\/begriffe\/testbasis\.html$/
            );
        }
    );

    test("fügt Begriffsnamen als Text ein, nicht als HTML", async () => {
        const name = '<img src="x" onerror="alert(1)">';
        const seite = await oeffneSeite(seiten.begriff, {
            fetch: antworteMit([{ name, link: "begriffe/testfall.html" }])
        });

        tippe(seite, "img");
        expect(treffer(seite)).toEqual([name]);
        expect(seite.document.querySelector("#results img")).toBeNull();
    });

    test("sperrt das Feld mit Hinweis, wenn die Glossardaten fehlen", async () => {
        const { document } = await oeffneSeite(seiten.begriff, {
            fetch: () => Promise.reject(new TypeError("Failed to fetch"))
        });
        const feld = document.getElementById("search");
        const hinweise = document.querySelectorAll(".search-box .search-error");

        expect(feld.disabled).toBe(true);
        expect(feld.placeholder).toBe("Suche derzeit nicht verfügbar");
        expect(texte(hinweise)).toEqual(["Glossardaten konnten nicht geladen werden."]);
        expect(hinweise[0].getAttribute("role")).toBe("alert");
    });

    test("bleibt auf Seiten ohne Kopfleiste still", async () => {
        const { document, skriptfehler } = await oeffneSeite(seiten.startseite, {
            html: (quelltext) => quelltext.replace('id="site-topbar"', "")
        });

        expect(document.getElementById("search")).toBeNull();
        expect(skriptfehler).toEqual([]);
    });
});
