export const PROD_DOMAIN = 'hsslive.cn';

export const TENCENTCLOUD_APPID = 1305322458; // 腾讯云APPID
export const TENCENTCLOUD_COS = {
  [`res-${TENCENTCLOUD_APPID}`]: {
    url: `https://tencentcos-res.${PROD_DOMAIN}`,
    Bucket: `res-${TENCENTCLOUD_APPID}`,
    Region: 'ap-guangzhou',
    StorageClass: 'STANDARD',
    prefix: {
      'billd-live/client/common/': 'billd-live/client/common/',
      'billd-live/client/img/': 'billd-live/client/img/',
      'billd-live/client/msg-img/': 'billd-live/client/msg-img/',
    },
  },
};

export const LIVE_API =
  process.env.NODE_ENV === 'development'
    ? `http://localhost:4300`
    : // `https://live-api.${PROD_DOMAIN}`;
      `http:43.128.68.66:4300`;

export enum REDIS_DATABASE {
  blog,
  live,
}
