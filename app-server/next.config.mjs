/** @type {import('next').NextConfig} */
const nextConfig = {
  // The middleware fetches the authz-server on every request. In Docker the
  // host is `authz-server:4000`; on the host `localhost:4000`. We read the
  // URL from env — see docker-compose.yml and .env.example.
  output: "standalone",
  reactStrictMode: true,
};

export default nextConfig;
