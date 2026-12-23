import { describe, expect, test } from "vitest";
import { oeffneSeite, seiten } from "./hilfen/seite.js";

describe("Vorlesen auf Begriffsseiten", () => {
    test("liest den Titel auf Deutsch vor und bricht die laufende Ausgabe vorher ab", async () => {
        const { document, gesprochen } = await oeffneSeite(seiten.begriff);
        const knopf = document.querySelector("h1 + .title-read-button");

        expect(knopf.getAttribute("aria-label")).toBe("Testfall vorlesen");
        expect(knopf.title).toBe("Testfall vorlesen");
        expect(knopf.textContent).toBe("🔊");
        knopf.click();
        expect(gesprochen).toEqual(["abbruch", { text: "Testfall", lang: "de-DE", rate: 0.95 }]);
    });

    test("liest die Definition ohne Zeilenumbrüche vor", async () => {
        const { document, gesprochen } = await oeffneSeite(seiten.begriff);
        const knopf = document.querySelector("h2.definition-heading > .definition-read-button");

        expect(knopf.getAttribute("aria-label")).toBe("Definition von Testfall vorlesen");
        knopf.click();
        expect(gesprochen.at(-1).text).toMatch(
            /^Definition von Testfall\. Eine Menge von Vorbedingungen, Eingaben, Aktionen .* zu überprüfen\.$/
        );
        expect(gesprochen.at(-1).text).not.toMatch(/\s{2}|\n/);
    });

    test("sperrt die Knöpfe in Browsern ohne Sprachausgabe", async () => {
        const { window, document } = await oeffneSeite(seiten.begriff, { sprachausgabe: false });
        const knoepfe = [...document.querySelectorAll(".read-aloud-button")];

        expect(knoepfe).toHaveLength(2);
        expect(knoepfe.every((knopf) => knopf.disabled)).toBe(true);
        expect(window.vorlesenHelfer.kannVorlesen).toBe(false);
        expect(() => window.vorlesenHelfer.liesVor("Test")).not.toThrow();
    });

    test("sperrt auch die Knöpfe der Startseite ohne Sprachausgabe", async () => {
        const { document } = await oeffneSeite(seiten.startseite, { sprachausgabe: false });
        const knoepfe = [...document.querySelectorAll(".glossary-entry button")];

        expect(knoepfe).toHaveLength(5);
        expect(knoepfe.every((knopf) => knopf.disabled)).toBe(true);
    });

    test("ergänzt keinen Knopf bei hervorgehobenem Text ohne Überschrift davor", async () => {
        const { document } = await oeffneSeite(seiten.begriff, {
            html: (quelltext) => quelltext.replace("<h2>Definition</h2>", "")
        });

        expect(document.querySelector(".definition-read-button")).toBeNull();
        expect(document.querySelector(".title-read-button")).not.toBeNull();
    });
});
