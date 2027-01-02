import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { Request, Response } from 'express';
import { Role } from '@prisma/client';
import { db } from './db';

const secret = () => process.env.AUTH_SECRET ?? ''; // unset = nobody can sign in

export async function login(req: Request, res: Response) {
  const { username, password } = req.body ?? {};
  if (!secret()) { res.status(503).json({ error: 'Sign-in is not configured' }); return; }
  const user = typeof username === 'string' ? await db.staff.findUnique({ where: { username } }) : null;
  if (!user?.active || typeof password !== 'string' || !(await argon2.verify(user.password, password))) {
    res.status(401).json({ error: 'Invalid credentials' }); return;
  }
  res.json({ token: jwt.sign({ sub: user.id }, secret(), { expiresIn: '15m' }) });
}

// returns the signed-in staff member, or sends 401/403 and returns null
export async function requireStaff(req: Request, res: Response, roles: Role[]) {
  let id = '';
  try {
    id = String((jwt.verify((req.headers.authorization ?? '').replace(/^Bearer /, ''), secret(), { algorithms: ['HS256'] }) as jwt.JwtPayload).sub);
  } catch { /* handled below */ }
  const user = id ? await db.staff.findUnique({ where: { id }, include: { outlet: true } }) : null;
  if (!user?.active) { res.status(401).json({ error: 'Sign in required' }); return null; }
  if (!roles.includes(user.role)) { res.status(403).json({ error: 'Not allowed for your role' }); return null; }
  return user;
}

type User = NonNullable<Awaited<ReturnType<typeof requireStaff>>>;
export const canUseOutlet = (user: User, outlet: string) => user.role === 'ADMINISTRATOR' || user.outlet?.code === outlet;
