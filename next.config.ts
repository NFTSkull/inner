import type { NextConfig } from "next";
import { REDIRECTS_LEGACY } from "./lib/data/rutas";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return ["/encuestas/:path*", "/api/encuestas/:path*", "/regresa-a-ti/:path*"].map(source=>({source,headers:[
      {key:"X-Robots-Tag",value:"noindex, nofollow, noarchive"},
      {key:"Referrer-Policy",value:source.startsWith("/regresa-a-ti")?"same-origin":"no-referrer"},
      {key:"Cache-Control",value:"private, no-store"},
    ]}));
  },
  async redirects() {
    return REDIRECTS_LEGACY.map(({ source, destination }) => ({
      source,
      destination,
      permanent: true,
    }));
  },
};

export default nextConfig;
