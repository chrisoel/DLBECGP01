import js from "@eslint/js";
import prettierConfig from "eslint-config-prettier";
import globals from "globals";

export default [
    { ignores: ["node_modules/", "coverage/"] },
    js.configs.recommended,
    {
        rules: {
            curly: "error",
            eqeqeq: "error",
            "no-var": "error",
            "prefer-const": "error"
        }
    },
    {
        // Die Seite bindet klassische Skripte ohne Module und ohne Build-Schritt ein.
        files: ["src/js/**/*.js"],
        languageOptions: {
            sourceType: "script",
            globals: globals.browser
        },
        rules: {
            "no-implied-eval": "error",
            strict: "off"
        }
    },
    {
        files: ["*.js", "tests/**/*.js"],
        languageOptions: {
            globals: globals.node
        }
    },
    prettierConfig
];
