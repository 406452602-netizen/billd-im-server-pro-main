import { ParameterizedContext } from 'koa';

import { CustomError } from '@/app/customError';
import { COMMON_HTTP_CODE, PROJECT_ENV, PROJECT_ENV_ENUM } from '@/constant';

export const apiVerifyEnv = (env: PROJECT_ENV_ENUM[]) => {
  return async (ctx: ParameterizedContext, next) => {
    if (!env.includes(PROJECT_ENV)) {
      throw new CustomError({
        msg: `只允许${env.join()}环境调用！`,
        httpStatusCode: COMMON_HTTP_CODE.forbidden,
        errorCode: COMMON_HTTP_CODE.forbidden,
      });
    } else {
      await next();
    }
  };
};
