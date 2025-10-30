#!/usr/bin/env bash
###
# Author: shuisheng
# Date: 2024-12-16 23:22:50
# Description:
# Email: 2274751790@qq.com
# FilePath: /billd-im-server-pro/deploy/node-pm2.sh
# Github: https://github.com/galaxy-s10
# LastEditors: shuisheng
# LastEditTime: 2025-03-19 13:59:01
###

BILLD_DEPLOY_CLUSTER_ID=$1

# 云效读取不了node，会报错：node: command not found，加上这个环境变量。

if [ $BILLD_DEPLOY_CLUSTER_ID = 'chat-hk' ]; then
    export NODE_HOME=/root/.nvm/versions/node/v18.19.0
elif [ $BILLD_DEPLOY_CLUSTER_ID = 'chat-gz' ]; then
    export NODE_HOME=/root/.nvm/versions/node/v18.19.0
else
    echo '错误的集群id'
fi

export PATH=$PATH:$NODE_HOME/bin

pnpm i

BILLD_DEPLOY_CLUSTER_ID=$BILLD_DEPLOY_CLUSTER_ID pm2 start ./deploy/ecosystem.config.js
