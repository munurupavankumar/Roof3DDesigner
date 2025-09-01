import { sql } from "drizzle-orm";
import { pgTable, text, varchar, real, integer, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const projects = pgTable("projects", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  mapCenter: jsonb("map_center").$type<{lat: number, lon: number, zoom: number}>().notNull(),
  roofType: text("roof_type").$type<"rectangle" | "polygon">().notNull(),
  roofData: jsonb("roof_data").$type<{
    // Rectangle mode
    length?: number;
    breadth?: number;
    rotation?: number;
    // Polygon mode
    baseCoords?: Array<{lat: number, lon: number}>;
    sideLengths?: number[];
    // Common
    floors: number;
    floorHeight: number;
    parapetHeight: number;
    parapetThickness: number;
  }>().notNull(),
  obstacles: jsonb("obstacles").$type<Array<{
    id: string;
    type: "rectangle" | "circle" | "polygon";
    name: string;
    position: {x: number, y: number};
    dimensions: {width?: number, height?: number, radius?: number};
    height: number;
  }>>().default([]),
  exportFiles: jsonb("export_files").$type<{
    gltfUrl?: string;
    objUrl?: string;
    jsonUrl?: string;
  }>(),
});

export const insertProjectSchema = createInsertSchema(projects).pick({
  name: true,
  mapCenter: true,
  roofType: true,
  roofData: true,
  obstacles: true,
});

export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projects.$inferSelect;

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
