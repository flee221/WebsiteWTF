# Amplify deployment

Configure Amplify to build from the `Server` directory using `amplify.yml`.
Include `amplify-entry.js` and `data/fonts-default.csv` in the repository;
the generated `fonts2.csv` is ignored and is not required for deployment.

The bundled CSV supplies the initial font search data. On Amplify, `/api/fonts`
writes its generated CSV to `/tmp`, which is temporary and isolated per
instance; it is not persistent storage. That endpoint requires `API_KEY` in
the server runtime. Amplify build environment variables are not necessarily
available at runtime; use an appropriate secrets solution rather than
embedding the key in deployment artifacts.
