# Deploying the fork to Vercel

The Vercel project `quiescent-staging` tracks the `staging` branch of
`DucLe-2005/quiescent`. Push to that branch to update
[the staging site](https://quiescent-staging.vercel.app) after a successful build.

```sh
git switch staging
git pull --ff-only
# Make and commit your changes, then run the checks.
make lint
make test
make build
git push origin staging
```

Start feature branches from `staging` so they include the Vercel configuration.
Other branches trigger preview builds. The staging database, signing key and
photo credentials are scoped to the Vercel Production environment of this project.
Previews without their own credentials return 503 for backend requests other
than `/api/health`.

The web client uses `/api` on the same domain. If the staging domain changes,
update `WEB_ORIGIN` in Vercel and redeploy. Keep secrets out of Git and
client-side Vite variables. The Chrome extension is built separately.
