import { Elysia, t } from "elysia";
import { db } from "../db";
import { roleplaySessions } from "../db/schema";
import { eq } from "drizzle-orm";

export const roleplayRoute = new Elysia({ prefix: "/roleplay" })
  .post(
    "/start",
    async ({ body, set }) => {
      try {
        const sessionId = crypto.randomUUID();
        await db.insert(roleplaySessions).values({
          id: sessionId,
          userId: body.userId,
          scenario: body.scenario,
          persona: body.persona,
          status: "started",
        });

        return {
          sessionId,
          status: "started",
        };
      } catch (error: any) {
        set.status = 500;
        return { error: "Failed to start session", details: error.message };
      }
    },
    {
      body: t.Object({
        userId: t.String(),
        scenario: t.String(),
        persona: t.String(),
      }),
    }
  )
  .post(
    "/end",
    async ({ body, set }) => {
      try {
        await db
          .update(roleplaySessions)
          .set({ status: "ended", endedAt: new Date() })
          .where(eq(roleplaySessions.id, body.sessionId));

        return {
          sessionId: body.sessionId,
          status: "ended",
        };
      } catch (error: any) {
        set.status = 500;
        return { error: "Failed to end session", details: error.message };
      }
    },
    {
      body: t.Object({
        sessionId: t.String(),
      }),
    }
  );
