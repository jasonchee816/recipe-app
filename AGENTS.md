# RecipeApp conventions

-   Use TypeScript and React Native functional components with hooks.
-   Use Yarn, not npm, for project dependencies and scripts. Keep `yarn.lock` up to date.
-   Shared UI belongs in `src/components`; feature code belongs in flat `src/modules`.
-   Shared theme tokens and hooks belong in `src/theme`, outside components and feature modules.
-   Within modules, put logic in `src`, screens in `views`, and tests in `tests`.
-   Use PascalCase for components/classes and camelCase for functions/variables; hooks start with `use`.
-   Use repository/service interfaces and composition for business logic; do not add inheritance just to demonstrate OOP.
-   Screens consume hooks/services; keep fetch calls and storage access out of screen components.
-   Use native `fetch` for networking.
-   Use Redux Toolkit for shared client state; keep form and transient UI state local.
-   Never put passwords, session tokens, service-role keys, or other privileged credentials in source, logs, or AsyncStorage.
-   Respect safe areas, system text scaling, small screens, and both orientations. Import SafeAreaView from `react-native-safe-area-context`.
-   Clean up requests, subscriptions, and timers in lifecycle hooks.
