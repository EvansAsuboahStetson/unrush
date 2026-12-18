export const stars = ['Sol', 'Vega', 'Lyra', 'Altair', 'Mira', 'Rigel'] as const;
export const gifts = ['Lantern', 'Flower', 'Moonstone'] as const;
type Gift = (typeof gifts)[number];
type Member = { id: string; star: number; gift?: Gift; chosen: string[]; blocked: string[] };
type Moment = {
  from: string;
  to: string;
  until: number;
  open: boolean;
  names: Record<string, string>;
  lights: Record<string, number>;
};
export type Circle = { members: Member[]; moments: Moment[] };
export type Action =
  | { op: 'read' | 'leave' | 'rest' | 'remove' }
  | { op: 'plant'; gift: Gift }
  | {
      op:
        | 'choose'
        | 'unlink'
        | 'invite'
        | 'accept'
        | 'close'
        | 'glow'
        | 'hide'
        | 'block'
        | 'report';
      to: string;
    }
  | { op: 'reveal'; to: string; name: string };
export const circle = (): Circle => ({ members: [], moments: [] });
function check(ok: unknown): asserts ok {
  if (!ok) throw Error('Unavailable');
}
export function addStar(c: Circle, id: string) {
  const star = stars.findIndex((_, i) => !c.members.some((m) => m.star === i));
  check(star >= 0 && !c.members.some((m) => m.id === id));
  c.members.push({ id, star, chosen: [], blocked: [] });
}
function member(c: Circle, id: string) {
  const m = c.members.find((x) => x.id === id);
  check(m);
  return m;
}
function visible(a: Member, b: Member) {
  return a !== b && !a.blocked.includes(b.id) && !b.blocked.includes(a.id);
}
function involves(m: Moment, id: string) {
  return m.from === id || m.to === id;
}
function expire(c: Circle, now: number) {
  c.moments = c.moments.filter((m) => m.until > now);
}
export function view(c: Circle, id: string, now: number) {
  expire(c, now);
  const a = member(c, id);
  const peers = c.members
    .filter((b) => visible(a, b))
    .map((b) => {
      const chosen = a.chosen.includes(b.id);
      const session = c.moments.find((m) => involves(m, id) && involves(m, b.id));
      const phase = !session
        ? 'idle'
        : session.open
          ? 'open'
          : session.from === id
            ? 'sent'
            : 'incoming';
      return {
        id: b.id,
        star: b.star,
        gift: b.gift,
        chosen,
        thread: chosen && b.chosen.includes(id),
        phase,
        name: session?.names[b.id],
        mine: session?.names[id],
        light: session?.lights[b.id] ?? 0,
        remaining: session ? session.until - now : 0,
      };
    });
  return { star: a.star, gift: a.gift, peers };
}
export type Sky = ReturnType<typeof view>;
export function change(c: Circle, id: string, action: Action, now: number) {
  expire(c, now);
  const a = member(c, id);
  const { op } = action;
  if (op === 'read') return;
  if (op === 'plant') {
    check(gifts.includes(action.gift));
    a.gift = action.gift;
    return;
  }
  if (op === 'remove') {
    delete a.gift;
    return;
  }
  if (op === 'leave' || op === 'rest') {
    c.moments = c.moments.filter((m) => !involves(m, id));
    if (op === 'leave') {
      c.members = c.members.filter((x) => x !== a);
      for (const b of c.members) {
        b.chosen = b.chosen.filter((x) => x !== id);
        b.blocked = b.blocked.filter((x) => x !== id);
      }
    }
    return;
  }
  check('to' in action);
  const b = member(c, action.to);
  check(visible(a, b));
  const pair = (m: Moment) => involves(m, id) && involves(m, b.id);
  if (op === 'choose') {
    if (!a.chosen.includes(b.id)) a.chosen.push(b.id);
    return;
  }
  if (op === 'unlink' || op === 'block' || op === 'report') {
    check(op !== 'unlink' || a.chosen.includes(b.id));
    a.chosen = a.chosen.filter((x) => x !== b.id);
    if (b.chosen.includes(id)) b.chosen = b.chosen.filter((x) => x !== id);
    if (op !== 'unlink') a.blocked.push(b.id);
    c.moments = c.moments.filter((m) => !pair(m));
    return;
  }
  check(a.chosen.includes(b.id) && b.chosen.includes(id));
  if (op === 'invite') {
    check(!c.moments.some((m) => involves(m, id) || involves(m, b.id)));
    c.moments.push({ from: id, to: b.id, open: false, until: now + 90000, names: {}, lights: {} });
    return;
  }
  const m = c.moments.find(pair);
  check(m);
  if (op === 'close') {
    c.moments = c.moments.filter((x) => x !== m);
    return;
  }
  if (op === 'accept') {
    check(!m.open && m.to === id);
    m.open = true;
    m.until = now + 180000;
    return;
  }
  check(m.open);
  if (op === 'glow') {
    m.lights[id] = (m.lights[id] ?? 0) + 1;
    return;
  }
  if (op === 'hide') {
    delete m.names[id];
    return;
  }
  check(
    op === 'reveal' &&
      typeof action.name === 'string' &&
      /^[\p{L}\p{M} '-]{1,24}$/u.test(action.name) &&
      action.name.trim(),
  );
  m.names[id] = action.name.trim();
}
