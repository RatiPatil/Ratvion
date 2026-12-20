import type { NextConfig } from 'next';
const backend=process.env.RATVION_BACKEND_INTERNAL_URL||'http://localhost:8081';
const nextConfig:NextConfig={
 experimental:{proxyTimeout:60000},
 async headers(){return [{source:"/:path*",headers:[{key:"X-Content-Type-Options",value:"nosniff"},{key:"Referrer-Policy",value:"no-referrer"},{key:"X-Frame-Options",value:"DENY"},{key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"}]},{source:"/api/:path*",headers:[{key:"Cache-Control",value:"private, no-store"}]}];},
 async rewrites(){return [{source:'/api/:path*',destination:backend+'/api/:path*'}];}
};
export default nextConfig;
