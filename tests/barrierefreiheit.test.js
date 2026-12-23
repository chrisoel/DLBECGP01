import { HtmlValidate } from "html-validate";
import { describe, expect, test } from "vitest";
import { oeffneSeite, seiten } from "./hilfen/seite.js";

// Prüft die fertige Seite; `npm run lint:html` sieht nur den Quelltext ohne die Teile aus den Skripten.
const pruefer = new HtmlValidate({ extends: ["html-validate:a11y"] });

describe.each([...Object.values(seiten), "datenschutz.html", "begriffe/_vorlage.html"])("%s", (pfad) => {
    test("besteht nach dem Aufbau durch die Skripte die Regeln zur Barrierefreiheit", async () => {
        const { document } = await oeffneSeite(pfad);
        const bericht = await pruefer.validateString(document.documentElement.outerHTML);
        const befunde = bericht.results.flatMap(({ messages }) => messages);

        expect(befunde.map(({ ruleId, selector }) => `${ruleId}: ${selector}`)).toEqual([]);
    });

    test("kennzeichnet den Hauptinhalt und benennt das Suchfeld", async () => {
        const { document } = await oeffneSeite(pfad);

        expect(document.querySelectorAll("main")).toHaveLength(1);
        expect(document.querySelector("main #site-topbar, main #site-footer")).toBeNull();
        expect(document.getElementById("search").getAttribute("aria-label")).toBe("Begriff suchen");
    });
});
