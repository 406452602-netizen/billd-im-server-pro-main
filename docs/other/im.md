## 单机情况下

1. 当前业务是跟直播间走，不跟直播间里的用户走
2. 用户 a 进入直播间 ddd，redis 记录：直播间 ddd-存活，并且给这个 key 设置 30 秒存活时间
3. 用户 a 每隔 5 秒上报一次存活事件，更新 redis key：直播间 ddd-存活的存活时间为 30 秒
4. 也就是说只要有用户给直播间 ddd 上报存活事件，那么就代表该直播间有用户

## 集群情况下

1. 当前业务是跟直播间走，不跟直播间里的用户走
2. 用户 a 首先获取集群信息，随机连接一个集群，假设连接集群 cluster1
3. 用户 a 连接集群 cluster1，进入直播间 ddd，redis 记录：直播间 ddd-存活，并且给这个 key 设置值，值是当前集群 id，最后给这个 key 设置 30 秒存活时间
4. 用户 a 每隔 5 秒上报一次存活事件，更新 redis key：直播间 ddd-存活的存活时间为 30 秒
5. 也就是说只要有用户给直播间 ddd 上报存活事件，那么就代表该直播间有用户

redis 记录：直播间 ddd-存活，这个 key 里面有 2 个集群信息（cluster1，cluster2），那么就代表：

- 用户 a 连接集群 cluster1，进入直播间 ddd 发送消息时，要给 cluster1 和 cluster2 都发送事件，让 cluster1 和 cluster2 发送 socket 消息 message
- 用户 b 连接集群 cluster1，进入直播间 ddd 时，要给 cluster1 和 cluster2 都发送事件，让 cluster1 和 cluster2 发送 socket 消息 otherjoin
- 用户 c 连接集群 cluster2，进入直播间 ddd 时，要给 cluster1 和 cluster2 都发送事件，让 cluster1 和 cluster2 发送 socket 消息 otherjoin

其实可以看出来有个问题，otherjoin 的时候，用户 b 在 cluster1 的直播间 ddd，用户 b 自己进入直播间，也会给 cluster1 和 cluster2 集群的直播间 ddd 发送 otherjoin 事件，也就是用户 b 自己也会收到自己发送的 otherjoin 事件，其实不太合理，按道理自己进入直播间，只要给房间里的其他人发送 otherjoin。
