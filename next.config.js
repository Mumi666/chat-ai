/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
      remotePatterns: [
          {
              protocol: 'https',
              hostname: 'res.bearbobo.com',
          },
          {
              protocol: 'https',
              hostname: '*.oss-cn-beijing.aliyuncs.com',
          },
          // 或者更宽泛地匹配所有阿里云 OSS 域名
          {
              protocol: 'https',
              hostname: '*.aliyuncs.com',
          },
      ],
  },
}

module.exports = nextConfig
