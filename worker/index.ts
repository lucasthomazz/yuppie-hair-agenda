import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";
import {contentSecurityPolicy,secureHeaders} from '../lib/response-security.mjs';

const worker = {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    // Vinext reads the request CSP and applies its nonce to SSR bootstrap scripts.
    // Keep development's own HMR policy; production never allows unsafe-eval.
    const policy=import.meta.env.DEV?undefined:contentSecurityPolicy(crypto.randomUUID().replaceAll('-',''),new URL(request.url).protocol==='https:');
    const requestHeaders=new Headers(request.headers);
    if(policy)requestHeaders.set('Content-Security-Policy',policy);
    const securedRequest=new Request(request,{headers:requestHeaders});
    const response=await runWithConnectorBinding(binding,()=>handler.fetch(securedRequest,env,ctx));
    if(response.status===101)return response;
    const html=response.headers.get('Content-Type')?.includes('text/html');
    return new Response(response.body,{status:response.status,statusText:response.statusText,headers:secureHeaders(response.headers,html?policy:undefined,new URL(request.url).protocol==='https:')});
  },
};

export default worker;
