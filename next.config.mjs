
/** @type {import('next').NextConfig} */
const nextConfig = {
    transpilePackages:['@langchain/community'],
      images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '', 
      },
    ],

  },
  reactStrictMode:false,
};
 
export default nextConfig;
