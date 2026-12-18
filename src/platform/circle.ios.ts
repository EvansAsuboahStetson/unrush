import { requireNativeModule } from 'expo';
import { validSky, type CircleClient, type Reply } from '../domain/circle-client';
import { readCircle, saveCircle, clearCircle } from '../storage/key.ios';
const native = requireNativeModule<{
  circleLocal: boolean;
  circleOrigin: string;
  circleRequest: (host: string, token: string, body: string) => Promise<string>;
}>('UnrushPrivacy');
async function access(): Promise<{ host: string; token: string } | null> {
  const data = await readCircle();
  return data ? JSON.parse(data) : null;
}
const origin =
  native.circleLocal && process.env.EXPO_PUBLIC_CIRCLE_LOCAL === '1'
    ? 'http://127.0.0.1:8787'
    : native.circleOrigin;
export const client: CircleClient = {
  origin,
  restore: async () => (await access())?.host ?? null,
  forget: clearCircle,
  async post(host, command) {
    if (!origin || host !== origin) throw Error('Circle service unavailable');
    const member = await access();
    const entering = command.op === 'create' || command.op === 'join';
    if (entering ? !!member : !member || member.host !== host)
      throw Error('Membership unavailable');
    const reply: Reply & { token?: string } = JSON.parse(
      await native.circleRequest(host, member?.token ?? '', JSON.stringify(command)),
    );
    if (command.op === 'leave') {
      await clearCircle();
      return {};
    }
    if (
      !validSky(reply.sky) ||
      (reply.code !== undefined &&
        (typeof reply.code !== 'string' || !/^[A-F0-9]{16}$/.test(reply.code)))
    )
      throw Error('Invalid circle');
    if (entering) {
      const token = reply.token;
      if (typeof token !== 'string' || !/^[0-9a-f]{48}$/.test(token)) throw Error('Unavailable');
      try {
        await saveCircle(JSON.stringify({ host, token }));
      } catch {
        await native.circleRequest(host, token, '{"op":"leave"}').catch(() => undefined);
        throw Error('Unavailable');
      }
    }
    return { sky: reply.sky, code: reply.code, ticket: reply.ticket };
  },
};
