import { Elysia, t } from "elysia";
import { env } from "../env";

export const realtimeRoute = new Elysia({ prefix: "/realtime" }).post(
  "/session",
  async ({ body, set }) => {
    try {
      // Build instructions based on scenario and persona
      const instructions = `You are participating in a roleplay session.
Scenario: ${body.scenario}
Persona: ${body.persona}

Please act out your persona strictly based on the scenario. Be natural and conversational.`;

      const response = await fetch("https://api.openai.com/v1/realtime/sessions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: env.OPENAI_REALTIME_MODEL,
          voice: env.OPENAI_REALTIME_VOICE,
          instructions: instructions,
          turn_detection: {
            type: "server_vad",
          },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        console.error("OpenAI API Error:", errorData);
        set.status = response.status;
        return { 
          error: "Failed to fetch realtime session from OpenAI", 
          details: errorData 
        };
      }

      const data = await response.json();
      
      // OpenAI returns an ephemeral session object with a client_secret
      // Let's pass the whole object back to the client so they have the token.
      return {
        status: "success",
        data: data
      };

    } catch (error: any) {
      console.error("Internal Server Error:", error);
      set.status = 500;
      return { error: "Internal Server Error", details: error.message };
    }
  },
  {
    body: t.Object({
      userId: t.String(),
      sessionId: t.String(),
      scenario: t.String(),
      persona: t.String(),
    }),
  }
);
