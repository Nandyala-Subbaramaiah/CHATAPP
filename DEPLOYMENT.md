# Domain and deployment configuration

DNS records are configured with your domain registrar or hosting provider, not in
FastAPI. The provider supplies the record type and target values for your deployment.

## Configure the app

1. Point your frontend hostname (for example, `chat.example.com`) and API hostname
   (for example, `api.example.com`) to the targets supplied by your hosting provider.
   Use the provider's recommended DNS record types and values; these vary by host.
2. Enable HTTPS for both hostnames in the hosting provider.
3. Configure the frontend build environment:
   - `VITE_API_BASE_URL=https://api.example.com`
   - `VITE_WS_BASE_URL=wss://api.example.com` (optional; derived automatically if omitted)
4. Configure the backend environment:
   - `CORS_ORIGINS=https://chat.example.com`
   - `JWT_SECRET_KEY` to a long, random secret stored in the hosting provider's secret settings.
   - `DATABASE_URL` to the PostgreSQL connection URL in `postgresql+asyncpg://` format
     (for Azure Database for PostgreSQL, use `?ssl=require`).
   - `REDIS_URL` to a reachable Redis instance for offline-message queues.
5. Configure the backend host or reverse proxy to forward HTTP requests and WebSocket
   connections to FastAPI. The WebSocket route is `/ws/{conversation_id}`.
6. Rebuild and redeploy the frontend after changing its `VITE_` variables. Vite embeds
   these values into the built frontend.

For local development, the frontend defaults to `http://127.0.0.1:8001` and the backend
allows `http://localhost:5173` and `http://127.0.0.1:5173`. Copy the example environment
files when you need to override those defaults. Start FastAPI with
`uvicorn app.main:app --env-file .env --port 8001` so it reads backend settings from
`Chat-APP/.env`. Without a reachable Redis instance, offline messages fall back to
process memory and won't survive a backend restart.

The backend defaults to its local SQLite file when `DATABASE_URL` is unset. Set
`DATABASE_URL` in Azure App Service to use persistent PostgreSQL storage; keep the URL
in App Service settings and URL-encode special characters in the username or password.

## Azure Pipelines

The root `azure-pipelines.yml` builds the backend and frontend and runs the backend
integration checks on pushes and pull requests targeting `main`. It checks out the
`Chat-APP` Git submodule, so Azure Pipelines must be able to access that repository.
Deployment is opt-in. To deploy from a manual run targeting `main`, set
`deployToAzure` to `true` and provide `azureServiceConnection`, `appServiceName`, and
`apiBaseUrl`. Add the Static Web Apps deployment token in Azure DevOps as the secret
pipeline variable `AZURE_STATIC_WEB_APPS_API_TOKEN`; do not commit or paste the token
into YAML.

Before deploying, configure the App Service settings `JWT_SECRET_KEY`, `DATABASE_URL`,
`REDIS_URL`, and `CORS_ORIGINS` with the production values. Set `CORS_ORIGINS` to the
Static Web App's public URL, and enable WebSockets on the App Service. Authorize the
service connection and make sure the pipeline can read the backend submodule. The
deployment tasks run only for `main`; normal CI and pull-request runs do not deploy.
