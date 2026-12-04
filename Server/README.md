# Amplify deployment

Amplify reads the repository-root `amplify.yml`. Configure the app as a
monorepo with `AMPLIFY_MONOREPO_APP_ROOT` set to `Server`, matching the
build specification. The app must use the `WEB_COMPUTE` platform for its
Express server; a static `WEB` deployment cannot run it. Commit the root
build specification before redeploying.

The generated `fonts2.csv` is ignored and is not required for deployment.

The bundled CSV supplies the initial font search data. On Amplify, `/api/fonts`
writes its generated CSV to `/tmp`, which is temporary and isolated per
instance; it is not persistent storage. That endpoint requires `API_KEY` in
the server runtime. Amplify build environment variables are not necessarily
available at runtime; use an appropriate secrets solution rather than
embedding the key in deployment artifacts.
