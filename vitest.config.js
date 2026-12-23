import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        environment: "node",
        include: ["tests/**/*.test.js"],
        coverage: {
            provider: "v8",
            include: ["src/js/**/*.js"],
            reporter: ["text", "json-summary"],
            thresholds: {
                statements: 90,
                branches: 90,
                functions: 90,
                lines: 90
            }
        }
    }
});
