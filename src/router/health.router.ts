import Router from 'koa-router';

import successHandler from '@/app/handler/success-handle';

const healthRouter = new Router({ prefix: '/health' });

healthRouter.get('/check', (ctx, next) => {
  successHandler({ ctx });
  next();
});

export default healthRouter;
