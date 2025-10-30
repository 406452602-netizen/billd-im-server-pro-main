import { LIVE_API } from '@/spec-config';
import { myaxios } from '@/utils/request';

/**
 * 验证jwt
 */
export const jwtVerify = async (token: string) => {
  const jwtres = { code: 0, data: {} };
  try {
    const res = await myaxios.get(`${LIVE_API}/user/get_user_info`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      timeout: 5000,
    });
    jwtres.code = res.code;
    jwtres.data = res.data;
  } catch (error) {
    console.error(error);
  }
  return jwtres;
};
