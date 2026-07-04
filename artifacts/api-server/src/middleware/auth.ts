import { type Request, type Response, type NextFunction } from "express";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const publicPaths = ["/auth/login", "/auth/logout", "/auth/me", "/healthz"];
  if (publicPaths.some((p) => req.path === p || req.path.startsWith(p))) {
    return next();
  }
  if ((req.session as any).authenticated) {
    return next();
  }
  res.status(401).json({ error: "Unauthorized" });
}
