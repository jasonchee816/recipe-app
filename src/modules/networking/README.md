# Networking module

`HttpClient` is the shared GET-only native-fetch JSON transport. It handles encoded
queries, bearer headers, a 15-second timeout, caller cancellation, HTTP failures and
sanitized errors without logging keys or upstream bodies. RecipeAPI.io's fixed HTTPS
origin is configured in `onlineRecipes/src/dependencies.ts`; response-provided URLs
are never followed for pagination. React Native's native fetch redirect behavior is
platform-controlled; this client does not claim to block HTTP redirects.

Authentication remains device-local and does not use networking. Online browsing lives
in the separate flat `onlineRecipes` feature: a service validates/maps provider data,
hooks manage requests/pages, and screens render state without accessing fetch directly.

For this demo only, `RECIPE_API_KEY` comes from build-time `react-native-config`.
It is extractable from a distributed app. See the root README for provisioning,
rebuild instructions and accepted risk. A real project must keep the provider key
on its own authenticated, rate-limited backend instead.
