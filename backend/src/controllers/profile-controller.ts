import type { Request, Response } from "express";
export function getProfile(_req: Request, res: Response) {
  res.json({ profile: res.locals.profile });
}
