import type { NextConfig } from 'next';
const backend=process.env.RATVION_BACKEND_INTERNAL_URL||'http://localhost:8081';
const nextConfig:NextConfig={
 async rewrites(){return [{source:'/api/:path*',destination:backend+'/api/:path*'}];}
};
export default nextConfig;
