import Router from 'koa-router';

// import wsController from '@/controller/ws.controller';

const wsRouter = new Router({ prefix: '/ws' });

// wsRouter.post('/init_ws_map', wsController.initWsMap);

// wsRouter.get('/get_ws_info', wsController.getWsInfo);

// wsRouter.post('/send_msg', wsController.sendMsg);

// wsRouter.post('/join', wsController.join);

// wsRouter.post('/keep_joined', wsController.keepJoined);

export default wsRouter;
