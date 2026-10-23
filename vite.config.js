import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
        },
    },
    base: "/",
    server: {
        host: "0.0.0.0",
        allowedHosts: true,
        proxy: {
            // Tous les préfixes API
            "/auth": {
                target: "https://rhmanager.site",
                changeOrigin: true,
                secure: false,
            },
            "/api": {
                target: "https://rhmanager.site",
                changeOrigin: true,
                secure: false,
            },
            '/extensions': {
                target: 'https://rhmanager.site',
                changeOrigin: true,
            },
            "/db_connect": {
                target: "https://rhmanager.site",
                changeOrigin: true,
                secure: false,
            },
            "/calendar": {
                target: "https://rhmanager.site",
                changeOrigin: true,
                secure: false,
            },
            "/video": {
                target: "https://rhmanager.site",
                changeOrigin: true,
                secure: false,
            },
            "/schedule": {
                target: "https://rhmanager.site",
                changeOrigin: true,
                secure: false,
            },
            "/abonnement": {
                target: "https://rhmanager.site",
                changeOrigin: true,
                secure: false,
            },
            "/entreprise": {
                target: "https://rhmanager.site",
                changeOrigin: true,
                secure: false,
            },
        },
    },
});
