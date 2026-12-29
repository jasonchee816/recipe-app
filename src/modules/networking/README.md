# Networking module

Authentication is device-local and does not use networking or environment variables.

The recipe networking bonus will use native `fetch` with a public data source that
does not require embedding a secret key. Provider selection is pending. RecipeAPI.io
requires a secret key and therefore is not suitable for direct mobile calls here.

Online recipe lists must support pagination/infinite scrolling, filter resets,
request cancellation, duplicate-load prevention, sanitized errors and retry states.
Keep fetching in services/hooks, never screen components. Do not add Express or
store API secrets in the mobile bundle.
