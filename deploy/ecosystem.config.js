module.exports = {
  apps: [
    {
      name: 'billd-im-server',
      exec_mode: 'fork',
      instances: '1',
      script: './dist/index.js',
      watch: false,
      env: {
        NODE_APP_RELEASE_PROJECT_NAME: 'billd-im-server',
        NODE_APP_RELEASE_PROJECT_ENV: 'prod',
        NODE_APP_RELEASE_PROJECT_PORT: '4201',
        NODE_ENV: 'production',
        NODE_APP_RELEASE_PROJECT_CLUSTER_ID:
          process.env.BILLD_DEPLOY_CLUSTER_ID,
      },
    },
  ],
};
