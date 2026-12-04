# Amplify deployment

For Amplify Gen 3, configure the Git source with `Server` as the app root,
`npm ci` as the install command, `npm run build` as the build command, and
`dist` as the output directory. The build needs the full repository checkout
because it packages the sibling `Client` directory. It uses the AWS Node.js
adapter to build a server artifact, not a static site.

For Amplify Hosting, the repository-root `amplify.yml` configures the app as
a monorepo. Set `AMPLIFY_MONOREPO_APP_ROOT` to `Server` and use the
`WEB_COMPUTE` platform.

The generated `fonts2.csv` is ignored and is not required for deployment.

The bundled CSV supplies the initial font search data. On Amplify, `/api/fonts`
writes its generated CSV to `/tmp`, which is temporary and isolated per
instance; it is not persistent storage. That endpoint requires `API_KEY` in
the server runtime. Amplify build environment variables are not necessarily
available at runtime; use an appropriate secrets solution rather than
embedding the key in deployment artifacts.
