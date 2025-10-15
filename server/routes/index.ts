import { Express } from "express";
import { registerReportRoutes } from "./reports";

export function registerAllRoutes(app: Express) {
  // Registrar todas as rotas modulares aqui
  registerReportRoutes(app);
}