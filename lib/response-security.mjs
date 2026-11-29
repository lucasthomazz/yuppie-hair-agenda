export function contentSecurityPolicy(nonce,https=true){
 return ["default-src 'self'",`script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,"style-src 'self' 'unsafe-inline'","img-src 'self' data: blob:","font-src 'self' data:","connect-src 'self'","media-src 'self' blob:","worker-src 'self' blob:","object-src 'none'","base-uri 'self'","form-action 'self'","frame-ancestors 'self' https://chatgpt.com https://*.chatgpt.com https://chat.openai.com",...(https?['upgrade-insecure-requests']:[])].join('; ');
}
export function secureHeaders(original,policy,https=true){
 const headers=new Headers(original);
 headers.set('X-Content-Type-Options','nosniff');
 headers.set('Referrer-Policy','strict-origin-when-cross-origin');
 headers.set('Permissions-Policy','camera=(self), microphone=(), geolocation=(), payment=()');
 if(https)headers.set('Strict-Transport-Security','max-age=31536000');
 if(policy)headers.set('Content-Security-Policy',policy);
 return headers;
}
