import { ParameterizedContext } from 'koa';

import { CustomError } from '@/app/customError';
import {
  COMMON_ERROE_MSG,
  COMMON_ERROR_CODE,
  COMMON_HTTP_CODE,
} from '@/constant';
import { strSlice } from '@/utils';
import { chalkERROR, chalkINFO } from '@/utils/chalkTip';

// 全局错误处理中间件
export const catchError = async (ctx: ParameterizedContext, next) => {
  let duration = -1;
  const startTime = performance.now();
  const url = ctx.request.path;
  const client_ip = strSlice(String(ctx.request.headers['x-real-ip']), 90);
  console.log(
    chalkINFO(`ip:${client_ip},收到请求 ${ctx.request.method} ${url}`)
  );
  console.log(chalkINFO('===== 中间件开始（catchError） ====='));
  const consoleEnd = () => {
    duration = Math.floor(performance.now() - startTime);
    console.log(chalkINFO(`===== 中间件通过（catchError） =====`));
    console.log(
      chalkINFO(
        `ip:${client_ip},响应请求 ${ctx.status} ${ctx.request.method} ${url} ,耗时:${duration}ms`
      )
    );
    console.log();
    if (ctx.status === COMMON_HTTP_CODE.notFound) {
      ctx.status = COMMON_HTTP_CODE.notFound;
      ctx.body = {
        code: COMMON_HTTP_CODE.notFound,
        errorCode: COMMON_HTTP_CODE.notFound,
        msg: COMMON_ERROE_MSG.notFound,
      };
    }
  };

  try {
    await next();
    consoleEnd();
  } catch (error: any) {
    console.error(chalkERROR(`===== catchError中间件捕获到错误 =====`));
    if (url.indexOf('/socket.io/') !== -1) {
      console.log('socket.io错误，return');
      return;
    }
    const { path, method } = ctx.request;

    // eslint-disable-next-line
    const errorLog = (error) => {
      console.error('httpStatusCode:', error.httpStatusCode);
      console.error('errorCode:', error.errorCode);
      console.error('message:', error.message);
      console.error('query:', { ...ctx.request.query });
      console.error('params:', ctx.params);
      console.error('body:', ctx.request.body);
      console.error('host:', ctx.request.header.host);
      console.error('referer:', ctx.request.header.referer);
      console.error('cookie:', ctx.request.header.cookie);
      console.error('token:', ctx.request.headers.authorization);
      console.error('error:', error);
      // console.log('ctx.body:', ctx.body);
    };
    const insertLog = (info: {
      httpStatusCode: number;
      errorCode: number;
      duration: number;
      error: string;
      msg: string;
    }) => {
      console.log('insertLog', info);
    };
    if (!(error instanceof CustomError)) {
      console.error(chalkERROR(`收到非自定义错误！`));
      const defaultError = {
        httpStatusCode: COMMON_HTTP_CODE.serverError,
        errorCode: COMMON_ERROR_CODE.serverError,
        error: error.message,
        msg: COMMON_ERROE_MSG.serverError,
      };
      ctx.status = defaultError.httpStatusCode;
      ctx.body = {
        code: defaultError.errorCode,
        errorCode: defaultError.errorCode,
        error: defaultError.error,
        msg: defaultError.msg,
      };
      errorLog(error);
      insertLog({ ...defaultError, duration });
      console.error(chalkERROR(`非自定义错误返回前端的数据`), defaultError);
    } else {
      // 不手动设置状态的话，默认是404（delete方法返回400），因此，即使走到了error-handle，且ctx.body返回了数据
      // 但是没有手动设置status的话，一样返回不了数据，因为status状态码都返回404了。
      ctx.status = error.httpStatusCode;
      ctx.body = {
        code: error.errorCode,
        errorCode: error.errorCode,
        msg: error?.message || COMMON_ERROE_MSG[error.httpStatusCode],
      };

      insertLog({
        httpStatusCode: error.httpStatusCode,
        error: error.message,
        errorCode: error.errorCode,
        msg: error.message,
        duration,
      });
      errorLog(error);
      console.error(
        chalkERROR(
          `===== 收到自定义错误: ip:${client_ip},${method} ${path} =====`
        )
      );
      // consoleEnd();
    }
  }
};
