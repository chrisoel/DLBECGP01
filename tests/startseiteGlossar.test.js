import { describe, expect, test } from "vitest";
import { antworteMit, oeffneSeite, seiten, texte } from "./hilfen/seite.js";

const begriffe = ["Testfall", "Abnahme", "Äquivalenz", "Testbasis"].map((name) => ({
    name,
    link: `begriffe/${name.toLowerCase()}.html`
}));

function gruppen(document) {
    return texte(document.querySelectorAll(".glossary-letter-row"));
}

function namen(document) {
    return texte(document.querySelectorAll(".glossary-entry a"));
}

function filter(document, gruppe) {
    return [...document.querySelectorAll("#alphabet-nav button")].find(
        (element) => element.textContent === gruppe
    );
}

describe("Startseite", () => {
    test("zeigt alle Begriffe sortiert unter ihrem Buchstaben", async () => {
        const { document } = await oeffneSeite(seiten.startseite, { fetch: antworteMit(begriffe) });

        expect(gruppen(document)).toEqual(["A", "Ä", "T"]);
        expect(namen(document)).toEqual(["Abnahme", "Äquivalenz", "Testbasis", "Testfall"]);
        expect(document.getElementById("gruppe-ae").textContent).toBe("Ä");
        expect(document.querySelector(".glossary-entry a").getAttribute("href")).toBe(
            "begriffe/abnahme.html"
        );
    });

    test("bietet nur Buchstaben mit Begriffen als Filter an", async () => {
        const { document } = await oeffneSeite(seiten.startseite, { fetch: antworteMit(begriffe) });
        const navigation = document.getElementById("alphabet-nav");

        expect(navigation.children).toHaveLength(31);
        expect(texte(navigation.querySelectorAll("button"))).toEqual(["A", "Ä", "T"]);
        expect(texte(navigation.querySelectorAll("span"))).toContain("B");
    });

    test("filtert mit Mehrfachauswahl und hebt sie beim zweiten Klick auf", async () => {
        const { document } = await oeffneSeite(seiten.startseite, { fetch: antworteMit(begriffe) });
        const a = filter(document, "A");
        const t = filter(document, "T");

        expect(a.getAttribute("aria-pressed")).toBe("false");
        t.click();
        expect(namen(document)).toEqual(["Testbasis", "Testfall"]);
        a.click();
        expect(namen(document)).toEqual(["Abnahme", "Testbasis", "Testfall"]);
        expect(a.getAttribute("aria-pressed")).toBe("true");
        expect(a.classList.contains("is-active")).toBe(true);
        t.click();
        expect(namen(document)).toEqual(["Abnahme"]);
        a.click();
        expect(namen(document)).toHaveLength(4);
        expect(a.getAttribute("aria-pressed")).toBe("false");
        expect(a.classList.contains("is-active")).toBe(false);
    });

    test("liest einen Begriff aus der Tabelle vor", async () => {
        const { document, gesprochen } = await oeffneSeite(seiten.startseite, {
            fetch: antworteMit(begriffe)
        });
        const knopf = document.querySelector(".glossary-entry button");

        expect(knopf.getAttribute("aria-label")).toBe("Abnahme vorlesen");
        knopf.click();
        expect(gesprochen.at(-1).text).toBe("Abnahme");
    });

    test("fügt Begriffsnamen als Text ein, nicht als HTML", async () => {
        const name = "<b>Fett</b>";
        const { document } = await oeffneSeite(seiten.startseite, {
            fetch: antworteMit([{ name, link: "begriffe/x.html" }])
        });

        expect(namen(document)).toEqual([name]);
        expect(document.querySelector(".glossary-entry b")).toBeNull();
    });

    test("weist auf ein leeres Glossar hin", async () => {
        const { document } = await oeffneSeite(seiten.startseite, { fetch: antworteMit([]) });

        expect(texte(document.querySelectorAll("#glossary-table-body tr"))).toEqual([
            "Keine Begriffe für die aktuelle Auswahl vorhanden."
        ]);
    });

    test("zeigt einen Hinweis statt der Tabelle, wenn die Daten fehlen (z. B. beim Öffnen per Doppelklick)", async () => {
        const { document } = await oeffneSeite(seiten.startseite, {
            fetch: () => Promise.reject(new TypeError("Failed to fetch"))
        });

        expect(texte(document.querySelectorAll("#glossary-table-body tr"))).toEqual([
            "Glossardaten konnten nicht geladen werden."
        ]);
        expect(document.getElementById("alphabet-nav").children).toHaveLength(0);
    });

    test("bleibt ohne Tabelle still", async () => {
        const { document, skriptfehler } = await oeffneSeite(seiten.startseite, {
            html: (quelltext) => quelltext.replace('id="glossary-table-body"', "")
        });

        expect(document.getElementById("alphabet-nav").children).toHaveLength(0);
        expect(skriptfehler).toEqual([]);
    });
});
