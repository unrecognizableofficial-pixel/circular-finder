"use client";

import * as React from "react";
import { Check, CircleAlert, CreditCard, Database, LoaderCircle, PlugZap, Unplug } from "lucide-react";
import {
  connectManagedIntegration,
  disconnectManagedIntegration,
  fetchManagedIntegrations,
  isForbiddenApiError,
  type IntegrationCredentials,
  type ManagedIntegrationId,
  type ManagedIntegrationStatus
} from "@/lib/api";

type FormDraft = { secretKey: string; publishableKey: string; url: string; serviceRoleKey: string };
const emptyDraft: FormDraft = { secretKey: "", publishableKey: "", url: "", serviceRoleKey: "" };

export default function IntegrationManagementPanel({ token, onAccessDenied }: { token: string; onAccessDenied: () => Promise<void> }) {
  const [integrations, setIntegrations] = React.useState<ManagedIntegrationStatus[]>([]);
  const [loading, setLoading] = React.useState(Boolean(token));
  const [busyIntegration, setBusyIntegration] = React.useState<ManagedIntegrationId | null>(null);
  const [editingIntegration, setEditingIntegration] = React.useState<ManagedIntegrationId | null>(null);
  const [draft, setDraft] = React.useState<FormDraft>(emptyDraft);
  const [error, setError] = React.useState("");
  const [statusMessage, setStatusMessage] = React.useState("");

  React.useEffect(() => {
    let cancelled = false;
    if (!token) {
      setIntegrations([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    void fetchManagedIntegrations(token)
      .then((items) => {
        if (!cancelled) setIntegrations(items);
      })
      .catch((nextError) => {
        if (!cancelled) {
          setIntegrations([]);
          setError(nextError instanceof Error ? nextError.message : "Integration status could not be loaded.");
          if (isForbiddenApiError(nextError)) void onAccessDenied();
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [onAccessDenied, token]);

  const updateIntegration = React.useCallback(async (id: ManagedIntegrationId, credentials: IntegrationCredentials) => {
    setBusyIntegration(id);
    setError("");
    setStatusMessage("");
    try {
      const next = await connectManagedIntegration(token, id, credentials);
      setIntegrations(next);
      setEditingIntegration(null);
      setDraft(emptyDraft);
      setStatusMessage(`${id === "stripe" ? "Stripe" : "Supabase"} is connected.`);
    } catch (nextError) {
      if (isForbiddenApiError(nextError)) void onAccessDenied();
      setError(nextError instanceof Error ? nextError.message : "Could not connect this integration.");
    } finally {
      setBusyIntegration(null);
    }
  }, [onAccessDenied, token]);

  const disconnect = React.useCallback(async (id: ManagedIntegrationId) => {
    setBusyIntegration(id);
    setError("");
    setStatusMessage("");
    try {
      const next = await disconnectManagedIntegration(token, id);
      setIntegrations(next);
      setEditingIntegration(null);
      setDraft(emptyDraft);
      setStatusMessage(`${id === "stripe" ? "Stripe" : "Supabase"} is disconnected.`);
    } catch (nextError) {
      if (isForbiddenApiError(nextError)) void onAccessDenied();
      setError(nextError instanceof Error ? nextError.message : "Could not disconnect this integration.");
    } finally {
      setBusyIntegration(null);
    }
  }, [onAccessDenied, token]);

  return (
    <article className="theme-shell cf-card-glass p-5 sm:p-6" aria-labelledby="integrations-title">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="cf-eyebrow">Platform services</p>
          <h2 id="integrations-title" className="cf-title-lg mt-2">Integrations</h2>
          <p className="cf-body mt-2 max-w-3xl">Manage the existing Stripe billing and Supabase data connections. Credentials are verified by their provider and encrypted on the server.</p>
        </div>
        <PlugZap className="h-5 w-5 shrink-0 text-forest-700" />
      </div>

      {!token ? (
        <div className="mt-4 rounded-2xl border border-dashed border-stone-200 bg-sand-50 px-4 py-5 text-sm leading-6 text-stone-600">
          Sign in with an authorized platform account to load provider status or manage credentials.
        </div>
      ) : loading ? (
        <div className="mt-4 grid gap-3 md:grid-cols-2" aria-label="Loading integrations">
          {["stripe", "supabase"].map((id) => <div key={id} className="h-48 animate-pulse rounded-[1.25rem] border border-stone-200 bg-sand-50" />)}
        </div>
      ) : error && integrations.length === 0 ? (
        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm leading-6 text-amber-900" role="alert">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{error}</p>
        </div>
      ) : (
        <>
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            {integrations.map((integration) => {
              const Icon = integration.id === "stripe" ? CreditCard : Database;
              const isEditing = editingIntegration === integration.id;
              const busy = busyIntegration === integration.id;
              return (
                <section key={integration.id} className="rounded-[1.25rem] border border-stone-200 bg-white p-4 sm:p-5" aria-labelledby={`${integration.id}-integration-title`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand-50 text-forest-800"><Icon className="h-5 w-5" /></span>
                      <div className="min-w-0">
                        <h3 id={`${integration.id}-integration-title`} className="text-base font-semibold text-stone-950">{integration.name}</h3>
                        <p className="mt-1 text-xs leading-5 text-stone-500">{integration.description}</p>
                      </div>
                    </div>
                    <IntegrationState state={integration.state} />
                  </div>

                  <p className="mt-3 text-sm leading-6 text-stone-600">{integration.message}</p>
                  {integration.id === "stripe" && integration.state === "connected" ? (
                    <p className="mt-2 text-xs text-stone-500">Publishable key: {integration.publishableKeyConfigured ? "Configured" : "Not configured"}</p>
                  ) : null}
                  {integration.id === "supabase" && integration.state === "connected" && integration.endpoint ? (
                    <p className="mt-2 text-xs text-stone-500">Project: {integration.endpoint}</p>
                  ) : null}

                  <div className="mt-4 flex flex-wrap gap-2">
                    {integration.canConnect ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setDraft(emptyDraft);
                          setError("");
                          setEditingIntegration(isEditing ? null : integration.id);
                        }}
                        className="cf-button-pill cf-button-secondary min-h-10 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isEditing ? "Close form" : integration.state === "connected" ? "Manage credentials" : "Connect"}
                      </button>
                    ) : null}
                    {integration.canDisconnect ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm(`Disconnect ${integration.name}? This disables the platform connection.`)) {
                            void disconnect(integration.id);
                          }
                        }}
                        className="cf-button-pill min-h-10 border border-rose-200 bg-white text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Unplug className="h-4 w-4" />}
                        Disconnect
                      </button>
                    ) : null}
                    {integration.state === "unavailable" && !integration.canConnect ? (
                      <span className="inline-flex min-h-10 items-center rounded-full bg-stone-100 px-4 text-xs font-semibold text-stone-500">Unavailable</span>
                    ) : null}
                  </div>

                  {isEditing ? (
                    <form
                      className="mt-4 grid gap-3 border-t border-stone-200 pt-4"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void updateIntegration(integration.id, integration.id === "stripe"
                          ? { secretKey: draft.secretKey, publishableKey: draft.publishableKey }
                          : { url: draft.url, serviceRoleKey: draft.serviceRoleKey });
                      }}
                    >
                      {integration.id === "stripe" ? (
                        <>
                          <label className="cf-field">Stripe secret key
                            <input required type="password" autoComplete="new-password" value={draft.secretKey} onChange={(event) => setDraft((current) => ({ ...current, secretKey: event.target.value }))} className="cf-input" placeholder="sk_test_… or sk_live_…" />
                          </label>
                          <label className="cf-field">Stripe publishable key <span className="font-normal text-stone-500">(optional)</span>
                            <input type="password" autoComplete="new-password" value={draft.publishableKey} onChange={(event) => setDraft((current) => ({ ...current, publishableKey: event.target.value }))} className="cf-input" placeholder="pk_test_… or pk_live_…" />
                          </label>
                        </>
                      ) : (
                        <>
                          <label className="cf-field">Supabase project URL
                            <input required type="url" autoComplete="url" value={draft.url} onChange={(event) => setDraft((current) => ({ ...current, url: event.target.value }))} className="cf-input" placeholder="https://project.supabase.co" />
                          </label>
                          <label className="cf-field">Supabase service role key
                            <input required type="password" autoComplete="new-password" value={draft.serviceRoleKey} onChange={(event) => setDraft((current) => ({ ...current, serviceRoleKey: event.target.value }))} className="cf-input" placeholder="Paste a service role key" />
                          </label>
                        </>
                      )}
                      {error ? <p className="text-sm leading-6 text-rose-700" role="alert">{error}</p> : null}
                      <div className="flex flex-wrap items-center gap-2">
                        <button type="submit" disabled={busy} className="cf-button-pill cf-button-primary min-h-10 disabled:cursor-wait disabled:opacity-60">
                          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                          {busy ? "Verifying…" : "Verify and connect"}
                        </button>
                        <p className="text-xs leading-5 text-stone-500">Secrets are sent only to the API and are never returned to the browser.</p>
                      </div>
                    </form>
                  ) : null}
                </section>
              );
            })}
          </div>
          {error && integrations.length ? <p className="mt-3 text-sm text-rose-700" role="alert">{error}</p> : null}
          {statusMessage ? <p className="mt-3 text-sm font-medium text-forest-800" role="status">{statusMessage}</p> : null}
        </>
      )}
    </article>
  );
}

function IntegrationState({ state }: { state: ManagedIntegrationStatus["state"] }) {
  const label = state === "connected" ? "Connected" : state === "disconnected" ? "Disconnected" : "Unavailable";
  const styles = state === "connected" ? "bg-emerald-50 text-emerald-800" : state === "disconnected" ? "bg-stone-100 text-stone-600" : "bg-amber-50 text-amber-800";
  return <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] ${styles}`}>{label}</span>;
}
