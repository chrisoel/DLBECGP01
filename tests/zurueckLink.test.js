import { describe, expect, test, vi } from "vitest";
import { oeffneSeite, seiten } from "./hilfen/seite.js";

async function klickeZurueck({ verlauf, referrer = "", taste = {} }) {
    const { window, document } = await oeffneSeite(seiten.begriff, {
        vorbereiten: (fenster) => Object.defineProperty(fenster.document, "referrer", { get: () => referrer })
    });

    if (verlauf) {
        window.history.pushState({}, "");
    }

    const zurueck = vi.spyOn(window.history, "back").mockImplementation(() => {});
    const klick = new window.MouseEvent("click", { bubbles: true, cancelable: true, ...taste });
    let folgtDemLink;

    // Läuft nach dem Skript der Seite und verhindert, dass jsdom selbst navigiert.
    window.addEventListener("click", (event) => {
        folgtDemLink = !event.defaultPrevented;
        event.preventDefault();
    });
    document.querySelector("[data-back-link]").dispatchEvent(klick);

    return { folgtDemLink, zurueckAufgerufen: zurueck.mock.calls.length };
}

describe("Zurück-Link", () => {
    test("geht mit Verlauf im Browser zurück", async () => {
        expect(await klickeZurueck({ verlauf: true })).toEqual({ folgtDemLink: false, zurueckAufgerufen: 1 });
    });

    test("führt ohne Verlauf zur Startseite", async () => {
        expect(await klickeZurueck({ verlauf: false })).toEqual({ folgtDemLink: true, zurueckAufgerufen: 0 });
    });

    test("führt in einem neu geöffneten Tab zur Startseite, obwohl es einen Referrer gibt", async () => {
        expect(await klickeZurueck({ verlauf: false, referrer: "https://example.org/" })).toEqual({
            folgtDemLink: true,
            zurueckAufgerufen: 0
        });
    });

    test.each(["ctrlKey", "metaKey", "shiftKey"])(
        "überlässt Klicks mit %s dem Browser (neuer Tab oder neues Fenster)",
        async (taste) => {
            expect(await klickeZurueck({ verlauf: true, taste: { [taste]: true } })).toEqual({
                folgtDemLink: true,
                zurueckAufgerufen: 0
            });
        }
    );

    test("bleibt auf Seiten ohne Zurück-Link still", async () => {
        const { skriptfehler } = await oeffneSeite(seiten.begriff, {
            html: (quelltext) => quelltext.replace(" data-back-link", "")
        });

        expect(skriptfehler).toEqual([]);
    });
});
