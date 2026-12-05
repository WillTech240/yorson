# Dumbouz Studio — private admin application

Independent password-protected admin project. Run `npm start` with Node 22.13+; default URL http://localhost:3001. Requires the separately running Dumbouz backend. The backend generates the first-run password or accepts its ADMIN_PASSWORD environment variable. The public site is not hosted by this app.

Server-side environment: PORT (3001), HOST (127.0.0.1 locally), BACKEND_URL (http://127.0.0.1:3002), GATEWAY_SECRET (same as backend; 32+ characters for remote connection), APP_ORIGIN (exact admin HTTPS origin in production), WEBSITE_URL (public site URL, defaults to http://localhost:3000). Deploy the Node server and enable HTTPS with COOKIE_SECURE=true on the backend. Use a distinct admin hostname and never expose the gateway secret in browser code. The admin app disallows indexing; authorization protects the data, not the URL itself.

## V5 deployment

Run `npm run check` before deployment. A Node 24 Dockerfile and example environment file are included. Configure variables in the hosting dashboard (the sample file is not automatically loaded). Use HTTPS and keep secrets server-side. Deploy this Node service as a web service. Set HOST=0.0.0.0, APP_ORIGIN to your actual HTTPS origin, BACKEND_URL to the trusted backend origin and GATEWAY_SECRET to the shared secret.
