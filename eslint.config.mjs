import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

export default defineConfig([
    ...nextVitals,
    ...nextTypeScript,
    prettier,
    {
        rules: {
            semi: "warn",
            quotes: ["warn", "double"],
            indent: ["warn", 4],
            "@next/next/no-assign-module-variable": "off",
            "react-hooks/set-state-in-effect": "off",
            "max-len": [
                "warn",
                {
                    code: 80,
                    tabWidth: 4,
                    ignoreUrls: true,
                    ignoreStrings: true,
                    ignoreTemplateLiterals: true,
                },
            ],
        },
    },
    globalIgnores([
        ".next/**",
        "node_modules/**",
        "dist/**",
        "build/**",
        ".git/**",
        "next-env.d.ts",
    ]),
]);
